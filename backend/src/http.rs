//! A polite HTTP client.
//!
//! - Sends a clear User-Agent (`UptoDateBot/1.0`) and nothing that pretends to be a browser.
//! - Reads robots.txt once per site and follows it, on every redirect hop too.
//! - Waits between two requests to the same site (longer if robots.txt asks for a Crawl-delay).
//! - Gives up, and says why, on a block, a bot check (CAPTCHA) or an error. It never retries those.

use std::cell::{Cell, RefCell};
use std::collections::HashMap;
use std::fmt;
use std::io::Read;
use std::thread::sleep;
use std::time::{Duration, Instant};

use url::Url;

use crate::robots::Robots;

pub const BOT_TOKEN: &str = "uptodatebot";
const MAX_BYTES: u64 = 5_000_000;
const MAX_REDIRECTS: usize = 5;
/// A robots.txt Crawl-delay longer than this means the site is skipped for this run.
const MAX_CRAWL_DELAY: f64 = 60.0;

#[derive(Debug)]
pub enum FetchError {
    Robots,
    BotCheck(u16),
    Http(u16),
    Network(String),
    TooLarge,
    CrawlDelay(f64),
    BadUrl,
}

impl fmt::Display for FetchError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            FetchError::Robots => write!(f, "robots.txt does not allow it"),
            FetchError::BotCheck(s) => write!(f, "the site showed a bot check (HTTP {s}), so it was left alone"),
            FetchError::Http(s) => write!(f, "HTTP {s}"),
            FetchError::Network(e) => write!(f, "network error: {e}"),
            FetchError::TooLarge => write!(f, "the response was too large"),
            FetchError::CrawlDelay(d) => write!(f, "robots.txt asks for {d}s between requests, longer than this run allows"),
            FetchError::BadUrl => write!(f, "not an http(s) address"),
        }
    }
}

pub struct Page {
    pub url: String,
    pub body: String,
}

pub struct Polite {
    agent: ureq::Agent,
    min_delay: Duration,
    /// Per site: its rules, or why robots.txt couldn't be read (then the site is left alone this run).
    robots: RefCell<HashMap<String, Result<Robots, String>>>,
    last: RefCell<HashMap<String, Instant>>,
    pub requests: Cell<u32>,
}

/// Pages that are a challenge ("Just a moment…", CAPTCHA) instead of the content.
pub fn looks_like_bot_check(body: &str) -> bool {
    let head: String = body.chars().take(20_000).collect::<String>().to_ascii_lowercase();
    ["<title>just a moment", "cf-chl", "challenge-platform", "attention required! | cloudflare", "g-recaptcha", "h-captcha", "captcha-delivery", "px-captcha"]
        .iter()
        .any(|m| head.contains(m))
}

impl Polite {
    pub fn new(user_agent: &str, min_delay: Duration) -> Self {
        let agent = ureq::AgentBuilder::new()
            .user_agent(user_agent)
            .timeout(Duration::from_secs(25))
            .redirects(0) // followed by hand, so robots.txt is checked on every hop
            .try_proxy_from_env(true)
            .build();
        Polite { agent, min_delay, robots: RefCell::new(HashMap::new()), last: RefCell::new(HashMap::new()), requests: Cell::new(0) }
    }

    fn pace(&self, host: &str, delay: Duration) {
        let wait = self.last.borrow().get(host).map(|t| delay.saturating_sub(t.elapsed()));
        if let Some(w) = wait {
            if !w.is_zero() {
                sleep(w);
            }
        }
        self.last.borrow_mut().insert(host.to_string(), Instant::now());
    }

    /// One raw request. Returns (status, location header, body).
    fn raw(&self, url: &str, accept: &str) -> Result<(u16, Option<String>, String), FetchError> {
        self.requests.set(self.requests.get() + 1);
        let res = self.agent.get(url).set("Accept", accept).set("Accept-Language", "en").call();
        let resp = match res {
            Ok(r) => r,
            Err(ureq::Error::Status(_, r)) => r,
            Err(ureq::Error::Transport(t)) => return Err(FetchError::Network(t.to_string())),
        };
        let status = resp.status();
        let location = resp.header("location").map(str::to_string);
        let mut bytes = Vec::new();
        resp.into_reader().take(MAX_BYTES + 1).read_to_end(&mut bytes).map_err(|e| FetchError::Network(e.to_string()))?;
        if bytes.len() as u64 > MAX_BYTES {
            return Err(FetchError::TooLarge);
        }
        Ok((status, location, String::from_utf8_lossy(&bytes).into_owned()))
    }

    /// The site's robots.txt rules, read once per run. It is the first request to a
    /// site, so it doesn't wait; the first page follows right after it.
    fn robots_for(&self, origin: &Url) -> Result<Robots, FetchError> {
        let key = origin.origin().ascii_serialization();
        if let Some(r) = self.robots.borrow().get(&key) {
            return r.clone().map_err(FetchError::Network);
        }
        let mut url = format!("{key}/robots.txt");
        let mut rules: Result<Robots, String> = Err("robots.txt could not be read".into());
        for _ in 0..MAX_REDIRECTS {
            match self.raw(&url, "text/plain") {
                Ok((s, Some(loc), _)) if (300..400).contains(&s) => match Url::parse(&url).and_then(|u| u.join(&loc)) {
                    Ok(next) => {
                        url = next.to_string();
                        continue;
                    }
                    Err(_) => break,
                },
                Ok((s, _, body)) if (200..300).contains(&s) => {
                    // A bot check instead of robots.txt: treat as "stay away".
                    rules = Ok(if looks_like_bot_check(&body) { Robots::disallow_all() } else { Robots::parse(&body) });
                    break;
                }
                // RFC 9309: a missing robots.txt (4xx) allows everything; a server error disallows everything.
                Ok((s, _, _)) if (400..500).contains(&s) => {
                    rules = Ok(Robots::allow_all());
                    break;
                }
                Ok((s, _, _)) => {
                    rules = Ok(if s >= 500 { Robots::disallow_all() } else { Robots::allow_all() });
                    break;
                }
                Err(e) => {
                    rules = Err(format!("robots.txt could not be read ({e})"));
                    break;
                }
            }
        }
        self.robots.borrow_mut().insert(key, rules.clone());
        rules.map_err(FetchError::Network)
    }

    /// GET a page as text, following up to 5 redirects.
    pub fn get(&self, url: &str, accept: &str) -> Result<Page, FetchError> {
        let mut current = Url::parse(url).map_err(|_| FetchError::BadUrl)?;
        for _ in 0..=MAX_REDIRECTS {
            if current.scheme() != "https" && current.scheme() != "http" {
                return Err(FetchError::BadUrl);
            }
            let robots = self.robots_for(&current)?;
            let path = match current.query() {
                Some(q) => format!("{}?{}", current.path(), q),
                None => current.path().to_string(),
            };
            if !robots.allowed(BOT_TOKEN, &path) {
                return Err(FetchError::Robots);
            }
            let delay = robots.crawl_delay(BOT_TOKEN).unwrap_or(0.0);
            if delay > MAX_CRAWL_DELAY {
                return Err(FetchError::CrawlDelay(delay));
            }
            let delay = self.min_delay.max(Duration::from_secs_f64(delay));
            self.pace(current.host_str().unwrap_or(""), delay);
            let (status, location, body) = self.raw(current.as_str(), accept)?;
            match status {
                300..=399 => {
                    let loc = location.ok_or(FetchError::Http(status))?;
                    current = current.join(&loc).map_err(|_| FetchError::BadUrl)?;
                }
                200..=299 if looks_like_bot_check(&body) => return Err(FetchError::BotCheck(status)),
                200..=299 => return Ok(Page { url: current.to_string(), body }),
                403 | 429 | 503 if looks_like_bot_check(&body) => return Err(FetchError::BotCheck(status)),
                _ => return Err(FetchError::Http(status)),
            }
        }
        Err(FetchError::Http(310))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn spots_bot_checks() {
        assert!(looks_like_bot_check("<!DOCTYPE html><html><head><title>Just a moment...</title>"));
        assert!(looks_like_bot_check("<script src=\"/cdn-cgi/challenge-platform/h/g/orchestrate\"></script>"));
        assert!(!looks_like_bot_check("<html><head><title>Funding | EU-Startups</title></head><body>News</body></html>"));
    }
}

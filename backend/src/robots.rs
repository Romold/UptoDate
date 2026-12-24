//! A small robots.txt reader (RFC 9309): user-agent groups, Allow/Disallow with
//! `*` and `$`, longest match wins (Allow on a tie), and Crawl-delay.

#[derive(Debug, Default, Clone)]
struct Group {
    agents: Vec<String>,
    rules: Vec<(bool, String)>, // (allow, pattern)
    crawl_delay: Option<f64>,
}

#[derive(Debug, Default, Clone)]
pub struct Robots {
    groups: Vec<Group>,
}

impl Robots {
    /// Rules that allow everything (no robots.txt, or a 4xx answer).
    pub fn allow_all() -> Self {
        Robots::default()
    }

    /// Rules that allow nothing (robots.txt could not be read: RFC 9309 says stay away).
    pub fn disallow_all() -> Self {
        Robots {
            groups: vec![Group { agents: vec!["*".into()], rules: vec![(false, "/".into())], crawl_delay: None }],
        }
    }

    pub fn parse(text: &str) -> Self {
        let mut groups: Vec<Group> = Vec::new();
        let mut current: Option<Group> = None;
        let mut last_was_agent = false;
        for raw in text.lines() {
            let line = raw.split('#').next().unwrap_or("").trim();
            let Some((key, value)) = line.split_once(':') else { continue };
            let key = key.trim().to_ascii_lowercase();
            let value = value.trim();
            match key.as_str() {
                "user-agent" => {
                    if !last_was_agent {
                        if let Some(g) = current.take() {
                            groups.push(g);
                        }
                        current = Some(Group::default());
                    }
                    if let Some(g) = current.as_mut() {
                        g.agents.push(value.to_ascii_lowercase());
                    }
                    last_was_agent = true;
                }
                "allow" | "disallow" => {
                    last_was_agent = false;
                    if let Some(g) = current.as_mut() {
                        // An empty Disallow means "allow everything": it adds no rule.
                        if !value.is_empty() {
                            g.rules.push((key == "allow", value.to_string()));
                        }
                    }
                }
                "crawl-delay" => {
                    last_was_agent = false;
                    if let (Some(g), Ok(d)) = (current.as_mut(), value.parse::<f64>()) {
                        g.crawl_delay = Some(d);
                    }
                }
                _ => last_was_agent = false,
            }
        }
        if let Some(g) = current {
            groups.push(g);
        }
        Robots { groups }
    }

    /// The groups that apply to `token` (e.g. "uptodatebot"): those naming it, else the `*` groups.
    fn groups_for(&self, token: &str) -> Vec<&Group> {
        let token = token.to_ascii_lowercase();
        let named: Vec<&Group> = self.groups.iter().filter(|g| g.agents.iter().any(|a| a != "*" && token.starts_with(a.as_str()))).collect();
        if !named.is_empty() {
            return named;
        }
        self.groups.iter().filter(|g| g.agents.iter().any(|a| a == "*")).collect()
    }

    /// May `token` fetch `path` (path plus query, starting with "/")?
    pub fn allowed(&self, token: &str, path: &str) -> bool {
        let mut best: Option<(usize, bool)> = None;
        for g in self.groups_for(token) {
            for (allow, pattern) in &g.rules {
                if matches(pattern, path) {
                    let len = pattern.len();
                    best = match best {
                        Some((l, a)) if l > len || (l == len && a) => Some((l, a)),
                        _ => Some((len, *allow)),
                    };
                }
            }
        }
        best.map(|(_, a)| a).unwrap_or(true)
    }

    pub fn crawl_delay(&self, token: &str) -> Option<f64> {
        self.groups_for(token).iter().filter_map(|g| g.crawl_delay).reduce(f64::max)
    }
}

/// Robots pattern match: `*` is any run of characters, a final `$` anchors the end.
fn matches(pattern: &str, path: &str) -> bool {
    let (pattern, anchored) = match pattern.strip_suffix('$') {
        Some(p) => (p, true),
        None => (pattern, false),
    };
    let parts: Vec<&str> = pattern.split('*').collect();
    if parts.len() == 1 {
        return if anchored { path == pattern } else { path.starts_with(pattern) };
    }
    if !path.starts_with(parts[0]) {
        return false;
    }
    let mut pos = parts[0].len();
    let last = parts.len() - 1;
    for part in &parts[1..last] {
        match path[pos..].find(part) {
            Some(found) => pos += found + part.len(),
            None => return false,
        }
    }
    let tail = parts[last];
    if anchored { path.len() >= pos + tail.len() && path.ends_with(tail) } else { path[pos..].contains(tail) }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn empty_disallow_allows_everything() {
        let r = Robots::parse("User-agent: *\nDisallow:\n\nSitemap: https://example.com/sitemap.xml");
        assert!(r.allowed("uptodatebot", "/category/fundin/feed/"));
    }

    #[test]
    fn named_group_replaces_the_star_group() {
        let r = Robots::parse("User-agent: *\nDisallow: /private/\n\nUser-agent: UptoDateBot\nDisallow: /no-bots/\nCrawl-delay: 7");
        assert!(!r.allowed("uptodatebot", "/no-bots/page"));
        assert!(r.allowed("uptodatebot", "/private/x"));
        assert!(!r.allowed("otherbot", "/private/x"));
        assert_eq!(r.crawl_delay("uptodatebot"), Some(7.0));
    }

    #[test]
    fn longest_match_wins_and_allow_wins_ties() {
        let r = Robots::parse("User-agent: *\nDisallow: /wp-admin/\nAllow: /wp-admin/admin-ajax.php\nDisallow: /*.pdf$\nAllow: /a\nDisallow: /a");
        assert!(!r.allowed("x", "/wp-admin/options.php"));
        assert!(r.allowed("x", "/wp-admin/admin-ajax.php"));
        assert!(!r.allowed("x", "/files/report.pdf"));
        assert!(r.allowed("x", "/files/report.pdf?download=1"));
        assert!(r.allowed("x", "/a"));
    }

    #[test]
    fn unreadable_robots_means_stay_away() {
        assert!(!Robots::disallow_all().allowed("uptodatebot", "/"));
        assert!(Robots::allow_all().allowed("uptodatebot", "/anything"));
    }
}

//! UptoDate backend: reads EU-Startups' funding news and writes the Explore
//! page's cards to data/eu-startups.txt.
//!
//!   cargo run --release                      (from backend/; `npm start` does this for you)
//!   cargo run --release -- --pages 3         read 3 pages of the feed (30 articles)
//!   cargo run --release -- --help
//!
//! Source: https://www.eu-startups.com/category/fundin/ . The listing page is
//! read for its thumbnails when EU-Startups serves it; the articles themselves
//! come from the category's public RSS feed.

mod extract;
mod feed;
mod http;
mod images;
mod listing;
mod robots;
mod sheet;

use std::collections::{HashMap, HashSet};
use std::path::PathBuf;
use std::process::ExitCode;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

const FEED_URL: &str = "https://www.eu-startups.com/category/fundin/feed/";
const LISTING_URL: &str = "https://www.eu-startups.com/category/fundin/";
const NOT_FOUND: &str = "not found";

struct Args {
    out: PathBuf,
    pages: u32,
    keep: usize,
    company_images: bool,
    max_company_lookups: usize,
    contact: Option<String>,
}

const USAGE: &str = "\
Reads EU-Startups' funding news and writes the Explore cards to data/eu-startups.txt.

Options:
  --out PATH              where to write the cards (default: data/eu-startups.txt in the project)
  --pages N               pages of the funding feed to read, 10 articles each (1-5, default 2)
  --keep N                most cards to keep in the file (default 100)
  --no-company-images     don't look up a company's own share image when EU-Startups' thumbnail
                          can't be read
  --contact TEXT          a URL or email added to the User-Agent, so site owners can reach you
                          (or set CRAWLER_CONTACT)
  -h, --help              show this help";

fn parse_args() -> Result<Args, String> {
    let mut a = Args {
        out: PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("..").join("data").join("eu-startups.txt"),
        pages: 2,
        keep: 100,
        company_images: true,
        max_company_lookups: 15,
        contact: std::env::var("CRAWLER_CONTACT").ok().filter(|s| !s.trim().is_empty()),
    };
    let mut it = std::env::args().skip(1);
    while let Some(k) = it.next() {
        let mut val = || it.next().ok_or(format!("{k} needs a value"));
        match k.as_str() {
            "--out" => a.out = PathBuf::from(val()?),
            "--pages" => a.pages = val()?.parse::<u32>().map_err(|_| "--pages takes a number")?.clamp(1, 5),
            "--keep" => a.keep = val()?.parse::<usize>().map_err(|_| "--keep takes a number")?.max(1),
            "--no-company-images" => a.company_images = false,
            "--contact" => a.contact = Some(val()?),
            "-h" | "--help" => {
                println!("{USAGE}");
                std::process::exit(0);
            }
            other => return Err(format!("unknown option {other}\n\n{USAGE}")),
        }
    }
    Ok(a)
}

/// Current time as 2026-12-24T08:15:00Z.
fn now_iso() -> String {
    let secs = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs() as i64).unwrap_or(0);
    let (days, rem) = (secs.div_euclid(86_400), secs.rem_euclid(86_400));
    // Civil date from days since 1970-01-01 (Howard Hinnant's algorithm).
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = yoe + era * 400 + i64::from(m <= 2);
    format!("{y:04}-{m:02}-{d:02}T{:02}:{:02}:{:02}Z", rem / 3600, rem % 3600 / 60, rem % 60)
}

fn main() -> ExitCode {
    let args = match parse_args() {
        Ok(a) => a,
        Err(e) => {
            eprintln!("{e}");
            return ExitCode::from(2);
        }
    };
    let ua = match &args.contact {
        Some(c) => format!("UptoDateBot/1.0 (+{})", c.trim()),
        None => "UptoDateBot/1.0".to_string(),
    };
    println!("Reading EU-Startups funding news as {ua}");
    let client = http::Polite::new(&ua, Duration::from_secs(5));

    // 1. The funding category's RSS feed: the articles.
    let mut items = Vec::new();
    for p in 1..=args.pages {
        let url = if p == 1 { FEED_URL.to_string() } else { format!("{FEED_URL}?paged={p}") };
        let got = client.get(&url, "application/rss+xml, application/xml;q=0.9, text/xml;q=0.8").map_err(|e| e.to_string()).and_then(|pg| feed::parse(&pg.body));
        match got {
            Ok(v) => {
                println!("  feed page {p}: {} articles", v.len());
                items.extend(v);
            }
            Err(e) => {
                println!("  feed page {p}: {e}");
                if p == 1 {
                    eprintln!("Could not read the EU-Startups feed, so {} was left as it is.", args.out.display());
                    return ExitCode::from(1);
                }
                break;
            }
        }
    }
    let mut seen = HashSet::new();
    items.retain(|it| seen.insert(it.link.clone()));

    // 2. The listing page: its thumbnails (data-img-url), when EU-Startups serves the page to us.
    let mut thumbs: HashMap<String, String> = HashMap::new();
    for p in 1..=args.pages {
        let url = if p == 1 { LISTING_URL.to_string() } else { format!("{LISTING_URL}page/{p}/") };
        match client.get(&url, "text/html,application/xhtml+xml") {
            Ok(pg) => {
                let t = listing::thumbnails(&pg.body, &pg.url);
                println!("  listing page {p}: {} thumbnails", t.len());
                if t.is_empty() {
                    break;
                }
                thumbs.extend(t);
            }
            Err(e) => {
                println!("  listing page {p}: {e}");
                break;
            }
        }
    }

    // 3. One card per funding story.
    let mut fresh = Vec::new();
    let mut skipped = Vec::new();
    let mut from_listing = 0;
    for it in &items {
        match extract::card(it) {
            Ok(mut c) => {
                if let Some(img) = thumbs.get(&c.link) {
                    c.image = img.clone();
                    c.image_source = "EU-Startups".into();
                    from_listing += 1;
                }
                fresh.push(c);
            }
            Err(why) => skipped.push(format!("{} ({why})", it.title)),
        }
    }

    // 4. Merge with the cards already in the file.
    let old = sheet::read(&args.out);
    let (mut cards, added) = sheet::merge(old, fresh, args.keep);

    // 5. Pictures still missing: EU-Startups' thumbnail if we have it, else the company's share image.
    let (mut from_company, mut lookups) = (0, 0);
    for c in cards.iter_mut().filter(|c| c.image.is_empty()) {
        if let Some(img) = thumbs.get(&c.link) {
            c.image = img.clone();
            c.image_source = "EU-Startups".into();
            from_listing += 1;
            continue;
        }
        if !args.company_images || c.website.is_empty() || c.image_source == NOT_FOUND || lookups >= args.max_company_lookups {
            continue;
        }
        lookups += 1;
        match images::company_image(&client, &c.website) {
            Ok(Some(img)) => {
                c.image = img;
                c.image_source = "company website".into();
                from_company += 1;
            }
            Ok(None) => c.image_source = NOT_FOUND.into(),
            // Robots, a bot check or a missing page won't change soon: don't ask again.
            Err(e @ (http::FetchError::Robots | http::FetchError::BotCheck(_) | http::FetchError::Http(400..=499))) => {
                println!("  {}: picture not looked up ({e})", c.name);
                c.image_source = NOT_FOUND.into();
            }
            // Network trouble or a server error: try again next run.
            Err(e) => println!("  {}: website not reached ({e}); will try again next time", c.name),
        }
    }

    // 6. Write the file.
    if let Err(e) = sheet::write(&args.out, &cards, &now_iso()) {
        eprintln!("Could not write {}: {e}", args.out.display());
        return ExitCode::from(1);
    }
    let with_image = cards.iter().filter(|c| !c.image.is_empty()).count();
    println!(
        "Wrote {} cards to {} ({added} new). {with_image} of {} have a picture ({from_listing} from EU-Startups' listing and {from_company} from company websites seen this run). {} requests.",
        cards.len(),
        args.out.display(),
        cards.len(),
        client.requests.get()
    );
    if !skipped.is_empty() {
        let n = skipped.len();
        println!("Left out {n} {} that {} a startup's funding round:", if n == 1 { "article" } else { "articles" }, if n == 1 { "isn't" } else { "aren't" });
        for s in &skipped {
            println!("  - {s}");
        }
    }
    ExitCode::SUCCESS
}

#[cfg(test)]
mod tests {
    #[test]
    fn iso_time_looks_right() {
        let t = super::now_iso();
        assert_eq!(t.len(), 20);
        assert!(t.starts_with("20") && t.ends_with('Z'));
    }
}

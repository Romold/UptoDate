//! The cards file (data/eu-startups.txt): one block of "field: value" lines per
//! Explore card, blank line between cards. Easy to read, edit and diff by hand.

use std::collections::HashMap;
use std::fs;
use std::io;
use std::path::Path;

use crate::extract::Card;

const HEADER: &str = "\
# UptoDate · Explore cards from EU-Startups' funding news
# Written by the backend in backend/ (Rust) each time `npm start` or `npm run fetch-data` runs.
# Source: https://www.eu-startups.com/category/fundin/ (read through its public RSS feed).
#
# One card per block of \"field: value\" lines; a blank line starts the next card.
#   name          the company
#   description   the article's headline (credited to EU-Startups and linked on the card)
#   industry      ai, devtools, fintech, health, climate, security, hardware, consumer,
#                 productivity or education; guessed from keywords, empty when unsure
#   stage         Pre-seed, Seed, Series A…, Growth, Debt, Grant or Funding round (not stated)
#   amount        in millions of the currency below; empty when not disclosed
#   currency      EUR, GBP, USD, CHF, SEK…
#   city, country where the company is based
#   date          the article's date (YYYY-MM-DD)
#   image         picture for the card; image_source says where it comes from
#   image_bg      dark or light: the box behind a startup logo (from scripts/fetch-logos.mjs)
#   website       the company's site, as linked in the article
#   link          the EU-Startups article
#
# You can edit or delete cards by hand: the backend keeps the cards it already
# has as they are, adds new ones and fills in missing pictures.
";

pub const FIELDS: [&str; 15] =
    ["name", "description", "industry", "stage", "amount", "currency", "city", "country", "date", "image", "image_source", "image_bg", "website", "link", "source"];

fn one_line(s: &str) -> String {
    s.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn fmt_amount(a: Option<f64>) -> String {
    a.map(|x| format!("{}", (x * 1000.0).round() / 1000.0)).unwrap_or_default()
}

fn get(card: &Card, field: &str) -> String {
    match field {
        "name" => one_line(&card.name),
        "description" => one_line(&card.description),
        "industry" => card.industry.clone(),
        "stage" => card.stage.clone(),
        "amount" => fmt_amount(card.amount),
        "currency" => card.currency.clone(),
        "city" => one_line(&card.city),
        "country" => one_line(&card.country),
        "date" => card.date.clone(),
        "image" => card.image.trim().to_string(),
        "image_source" => card.image_source.clone(),
        "image_bg" => card.image_bg.clone(),
        "website" => card.website.trim().to_string(),
        "link" => card.link.trim().to_string(),
        "source" => card.source.clone(),
        _ => String::new(),
    }
}

fn set(card: &mut Card, field: &str, value: &str) {
    let v = value.to_string();
    match field {
        "name" => card.name = v,
        "description" => card.description = v,
        "industry" => card.industry = v,
        "stage" => card.stage = v,
        "amount" => card.amount = value.replace(',', ".").parse().ok(),
        "currency" => card.currency = v,
        "city" => card.city = v,
        "country" => card.country = v,
        "date" => card.date = v,
        "image" => card.image = v,
        "image_source" => card.image_source = v,
        "image_bg" => card.image_bg = v,
        "website" => card.website = v,
        "link" => card.link = v,
        "source" => card.source = v,
        _ => {}
    }
}

/// Format the whole file.
pub fn render(cards: &[Card], updated: &str) -> String {
    let mut out = String::from(HEADER);
    out.push_str(&format!("\nupdated: {updated}\n"));
    for c in cards {
        out.push('\n');
        for f in FIELDS {
            out.push_str(&format!("{f}: {}\n", get(c, f)));
        }
    }
    out
}

/// Read a cards file. Comment lines start with '#'; a block without a name holds file details.
pub fn parse(text: &str) -> Vec<Card> {
    let mut cards = Vec::new();
    let mut current: Option<Card> = None;
    let mut flush = |c: &mut Option<Card>| {
        if let Some(card) = c.take() {
            if !card.name.is_empty() && !card.link.is_empty() {
                cards.push(card);
            }
        }
    };
    for line in text.lines() {
        let line = line.trim_end();
        if line.trim().is_empty() {
            flush(&mut current);
            continue;
        }
        if line.trim_start().starts_with('#') {
            continue;
        }
        let Some((k, v)) = line.split_once(':') else { continue };
        let k = k.trim().to_ascii_lowercase();
        if FIELDS.contains(&k.as_str()) {
            set(current.get_or_insert_with(Card::default), &k, v.trim());
        }
    }
    flush(&mut current);
    cards
}

pub fn read(path: &Path) -> Vec<Card> {
    fs::read_to_string(path).map(|t| parse(&t)).unwrap_or_default()
}

/// Write via a temporary file and a rename, so the website never reads half a file.
pub fn write(path: &Path, cards: &[Card], updated: &str) -> io::Result<()> {
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir)?;
    }
    let tmp = path.with_extension("txt.tmp");
    fs::write(&tmp, render(cards, updated))?;
    fs::rename(&tmp, path)
}

/// Keep the cards already in the file (hand edits survive), add the new ones,
/// fill in missing pictures, newest first, at most `keep` cards.
/// Returns the cards and how many were added.
pub fn merge(old: Vec<Card>, fresh: Vec<Card>, keep: usize) -> (Vec<Card>, usize) {
    let mut by_link: HashMap<String, usize> = HashMap::new();
    let mut out: Vec<Card> = Vec::new();
    for c in old {
        by_link.insert(c.link.clone(), out.len());
        out.push(c);
    }
    let mut added = 0;
    for c in fresh {
        match by_link.get(&c.link) {
            Some(&i) => {
                if out[i].image.is_empty() && !c.image.is_empty() {
                    out[i].image = c.image;
                    out[i].image_source = c.image_source;
                    out[i].image_bg = c.image_bg;
                }
            }
            None => {
                by_link.insert(c.link.clone(), out.len());
                out.push(c);
                added += 1;
            }
        }
    }
    out.sort_by(|a, b| b.date.cmp(&a.date).then_with(|| a.name.to_lowercase().cmp(&b.name.to_lowercase())));
    out.truncate(keep);
    (out, added)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn card(name: &str, link: &str, date: &str) -> Card {
        Card { name: name.into(), description: format!("{name} raises €4 million"), stage: "Seed".into(), amount: Some(4.0), currency: "EUR".into(),
            city: "Lisbon".into(), country: "Portugal".into(), date: date.into(), link: link.into(), source: "EU-Startups".into(), ..Card::default() }
    }

    #[test]
    fn round_trip() {
        let mut c = card("Lumora", "https://www.eu-startups.com/a/", "2026-12-08");
        c.amount = Some(18.72);
        c.image = "assets/img/logos/lumora.svg".into();
        c.image_bg = "dark".into();
        c.description = "Headline with: a colon\nand a line break".into();
        let text = render(&[c.clone(), card("Other", "https://www.eu-startups.com/b/", "2026-12-07")], "2026-12-24T08:00:00Z");
        let back = parse(&text);
        assert_eq!(back.len(), 2);
        assert_eq!(back[0].amount, Some(18.72));
        assert_eq!((back[0].image.as_str(), back[0].image_bg.as_str()), ("assets/img/logos/lumora.svg", "dark"));
        assert_eq!(back[0].description, "Headline with: a colon and a line break");
        assert_eq!(back[0].name, c.name);
        assert!(text.contains("\nupdated: 2026-12-24T08:00:00Z\n"));
    }

    #[test]
    fn merge_keeps_hand_edits_and_adds_new_cards() {
        let mut edited = card("Lumora (edited)", "https://www.eu-startups.com/a/", "2026-12-08");
        edited.image.clear();
        let mut again = card("Lumora", "https://www.eu-startups.com/a/", "2026-12-08");
        again.image = "https://www.eu-startups.com/wp-content/uploads/x.png".into();
        again.image_source = "EU-Startups".into();
        let (cards, added) = merge(vec![edited], vec![again, card("Newco", "https://www.eu-startups.com/c/", "2026-12-20")], 10);
        assert_eq!(added, 1);
        assert_eq!(cards[0].name, "Newco"); // newest first
        assert_eq!(cards[1].name, "Lumora (edited)");
        assert_eq!(cards[1].image_source, "EU-Startups");
        let (cards, _) = merge(cards, vec![], 1);
        assert_eq!(cards.len(), 1);
    }
}

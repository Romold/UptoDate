//! Turns one feed item into the fields of an Explore card, with plain rules
//! (no AI). EU-Startups writes its funding news in a steady house style that
//! the rules lean on:
//!   - the company is in bold, linked to its website, in the first sentence;
//!   - posts are tagged with a "<Country>-Startups" category;
//!   - the first sentence says "<City>-based";
//!   - the headline carries the amount ("raises €4.5 million").

use std::sync::LazyLock;

use regex::Regex;
use scraper::{ElementRef, Html, Selector};
use url::Url;

use crate::feed::Item;

#[derive(Debug, Clone, Default, PartialEq)]
pub struct Card {
    pub name: String,
    /// The article's headline, credited to EU-Startups and linked on the card.
    pub description: String,
    /// One of the site's industry slugs (ai, devtools, fintech, health, climate, security, hardware,
    /// consumer, productivity, education), guessed from keywords; empty when nothing matched.
    pub industry: String,
    pub stage: String,
    /// Millions in `currency`; None when the article doesn't say.
    pub amount: Option<f64>,
    pub currency: String,
    pub city: String,
    pub country: String,
    pub date: String,
    pub image: String,
    pub image_source: String,
    /// "dark" or "light": the box behind a startup logo (set by scripts/fetch-logos.mjs).
    pub image_bg: String,
    pub website: String,
    pub link: String,
    pub source: String,
}

macro_rules! re {
    ($name:ident, $pat:expr) => {
        static $name: LazyLock<Regex> = LazyLock::new(|| Regex::new($pat).unwrap());
    };
}

re!(FUNDING_VERB, r"(?i)\b(rais(e|es|ed|ing)|secur(e|es|ed|ing)|clos(e|es|ed|ing)|bag(s|ged)?|land(s|ed)|nab(s|bed)|grab(s|bed)|snap(s|ped) up|pick(s|ed) up|receiv(e|es|ed|ing)|attract(s|ed)|back(s|ed)|bank(s|ed)|net(s|ted)|collect(s|ed)|obtain(s|ed)|complet(e|es|ed)|scor(e|es|ed)|lands|tops up|extends)\b");
re!(TITLE_VERB, r"\b(raises|secures|closes|bags|lands|nabs|grabs|snaps up|picks up|receives|attracts|banks|nets|collects|obtains|completes|scores|tops up|extends|gets|wins|announces)\b");
re!(INVESTOR_SUBJECT, r"(?i)\b(investors?|VC firm|venture capital firm|venture firm|fund manager|investment firm|asset manager|private equity|family office)\b");
re!(ROUND_UP, r"(?i)\b(round-?up|roundup|this week in|weekly funding|funding recap)\b");
re!(FUND_STORY, r"(?i)\b(fund\s+(I|II|III|IV|V|VI|\d+)\b|new fund\b|first close of (its|a|the) [^.]{0,40}fund|launches [^.]{0,30}fund|debut fund|closes [^.]{0,30}fund\b)");
re!(MONEY, r"(?i)(€|£|\$|\b(?:EUR|GBP|USD|CHF|SEK|NOK|DKK|PLN|CZK|HUF|RON|ISK)\s?)\s?(\d{1,3}(?:,\d{3})+|\d+(?:[.,]\d+)?)\s?(million|billion|mn|bn|m|b|k)?\b");
re!(VALUATION_AFTER, r"(?i)^\s*(valuation|post-money|pre-money|market cap)");
re!(VALUATION_BEFORE, r"(?i)(valuation of|valued at|valuing it at|worth)\s*(about|around|over|more than|nearly|almost)?\s*$");
re!(STAGE, r"(?i)\b(pre[- ]?seed|seed|series[- ][a-h]|growth (?:round|equity|funding|capital|investment)|pre-ipo|venture debt|debt (?:financing|facility|round)|credit facility|grants?)\b");
re!(BASED, r"\b([A-Z][\p{L}’'.]*(?:-[A-Z][\p{L}]*)?)-based\b");
re!(TITLE_POSSESSIVE, r"^([A-Z][\p{L}]+(?: [A-Z][\p{L}]+)?)[’']s\s");
re!(COUNTRY_TAG, r"(?i)^(.+?)[\s-]+start-?ups?$");

/// (country, words that point to it: adjectives and other names)
const COUNTRIES: &[(&str, &[&str])] = &[
    ("Austria", &["Austrian"]), ("Belgium", &["Belgian"]), ("Bulgaria", &["Bulgarian"]), ("Croatia", &["Croatian"]),
    ("Cyprus", &["Cypriot"]), ("Czechia", &["Czech", "Czech Republic"]), ("Denmark", &["Danish"]), ("Estonia", &["Estonian"]),
    ("Finland", &["Finnish"]), ("France", &["French"]), ("Germany", &["German"]), ("Greece", &["Greek"]),
    ("Hungary", &["Hungarian"]), ("Ireland", &["Irish"]), ("Italy", &["Italian"]), ("Latvia", &["Latvian"]),
    ("Lithuania", &["Lithuanian"]), ("Luxembourg", &["Luxembourgish"]), ("Malta", &["Maltese"]),
    ("Netherlands", &["Dutch", "Netherland", "Holland"]), ("Poland", &["Polish"]), ("Portugal", &["Portuguese"]),
    ("Romania", &["Romanian"]), ("Slovakia", &["Slovak", "Slovakian"]), ("Slovenia", &["Slovenian"]), ("Spain", &["Spanish"]),
    ("Sweden", &["Swedish"]), ("Norway", &["Norwegian"]), ("Iceland", &["Icelandic"]), ("Switzerland", &["Swiss"]),
    ("United Kingdom", &["British", "UK", "Britain", "England", "English", "Scotland", "Scottish", "Wales", "Welsh", "Northern Ireland"]),
    ("Ukraine", &["Ukrainian"]), ("Serbia", &["Serbian"]), ("Bosnia and Herzegovina", &["Bosnian", "Bosnia"]),
    ("Montenegro", &["Montenegrin"]), ("North Macedonia", &["Macedonian"]), ("Albania", &["Albanian"]), ("Kosovo", &["Kosovar"]),
    ("Moldova", &["Moldovan"]), ("Liechtenstein", &[]), ("Monaco", &["Monegasque"]), ("Andorra", &["Andorran"]),
    ("Turkey", &["Turkish", "Türkiye"]), ("Israel", &["Israeli"]),
];

/// Startup cities that EU-Startups often mentions.
const CITIES: &[(&str, &str)] = &[
    ("Amsterdam", "Netherlands"), ("Rotterdam", "Netherlands"), ("Delft", "Netherlands"), ("Utrecht", "Netherlands"), ("Eindhoven", "Netherlands"),
    ("The Hague", "Netherlands"), ("Leiden", "Netherlands"), ("Groningen", "Netherlands"), ("Enschede", "Netherlands"),
    ("Berlin", "Germany"), ("Munich", "Germany"), ("Hamburg", "Germany"), ("Frankfurt", "Germany"), ("Cologne", "Germany"), ("Stuttgart", "Germany"),
    ("Düsseldorf", "Germany"), ("Leipzig", "Germany"), ("Dresden", "Germany"), ("Karlsruhe", "Germany"), ("Heidelberg", "Germany"),
    ("Darmstadt", "Germany"), ("Aachen", "Germany"), ("Hanover", "Germany"), ("Nuremberg", "Germany"), ("Bonn", "Germany"), ("Potsdam", "Germany"),
    ("London", "United Kingdom"), ("Manchester", "United Kingdom"), ("Cambridge", "United Kingdom"), ("Oxford", "United Kingdom"),
    ("Edinburgh", "United Kingdom"), ("Glasgow", "United Kingdom"), ("Bristol", "United Kingdom"), ("Leeds", "United Kingdom"),
    ("Birmingham", "United Kingdom"), ("Coventry", "United Kingdom"), ("Belfast", "United Kingdom"), ("Cardiff", "United Kingdom"),
    ("Newcastle", "United Kingdom"), ("Sheffield", "United Kingdom"), ("Liverpool", "United Kingdom"), ("Nottingham", "United Kingdom"),
    ("Paris", "France"), ("Lyon", "France"), ("Marseille", "France"), ("Toulouse", "France"), ("Nantes", "France"), ("Bordeaux", "France"),
    ("Lille", "France"), ("Grenoble", "France"), ("Nice", "France"), ("Montpellier", "France"), ("Rennes", "France"), ("Strasbourg", "France"),
    ("Madrid", "Spain"), ("Barcelona", "Spain"), ("Valencia", "Spain"), ("Seville", "Spain"), ("Bilbao", "Spain"), ("Malaga", "Spain"),
    ("Málaga", "Spain"), ("San Sebastián", "Spain"), ("Zaragoza", "Spain"),
    ("Lisbon", "Portugal"), ("Porto", "Portugal"), ("Braga", "Portugal"), ("Coimbra", "Portugal"),
    ("Milan", "Italy"), ("Rome", "Italy"), ("Turin", "Italy"), ("Bologna", "Italy"), ("Florence", "Italy"), ("Naples", "Italy"), ("Trento", "Italy"),
    ("Padua", "Italy"), ("Genoa", "Italy"), ("Venice", "Italy"), ("Bergamo", "Italy"),
    ("Stockholm", "Sweden"), ("Gothenburg", "Sweden"), ("Malmö", "Sweden"), ("Malmo", "Sweden"), ("Lund", "Sweden"), ("Uppsala", "Sweden"), ("Umeå", "Sweden"),
    ("Copenhagen", "Denmark"), ("Aarhus", "Denmark"), ("Odense", "Denmark"),
    ("Oslo", "Norway"), ("Bergen", "Norway"), ("Trondheim", "Norway"), ("Stavanger", "Norway"),
    ("Helsinki", "Finland"), ("Espoo", "Finland"), ("Tampere", "Finland"), ("Oulu", "Finland"), ("Turku", "Finland"),
    ("Tallinn", "Estonia"), ("Tartu", "Estonia"), ("Riga", "Latvia"), ("Vilnius", "Lithuania"), ("Kaunas", "Lithuania"),
    ("Warsaw", "Poland"), ("Kraków", "Poland"), ("Krakow", "Poland"), ("Wrocław", "Poland"), ("Wroclaw", "Poland"), ("Gdańsk", "Poland"),
    ("Gdansk", "Poland"), ("Poznań", "Poland"), ("Poznan", "Poland"), ("Łódź", "Poland"),
    ("Prague", "Czechia"), ("Brno", "Czechia"), ("Bratislava", "Slovakia"), ("Budapest", "Hungary"),
    ("Vienna", "Austria"), ("Graz", "Austria"), ("Linz", "Austria"), ("Innsbruck", "Austria"), ("Salzburg", "Austria"),
    ("Zurich", "Switzerland"), ("Zürich", "Switzerland"), ("Geneva", "Switzerland"), ("Lausanne", "Switzerland"), ("Basel", "Switzerland"),
    ("Bern", "Switzerland"), ("Zug", "Switzerland"), ("Lugano", "Switzerland"),
    ("Brussels", "Belgium"), ("Antwerp", "Belgium"), ("Ghent", "Belgium"), ("Leuven", "Belgium"), ("Liège", "Belgium"),
    ("Dublin", "Ireland"), ("Cork", "Ireland"), ("Galway", "Ireland"), ("Limerick", "Ireland"),
    ("Athens", "Greece"), ("Thessaloniki", "Greece"), ("Sofia", "Bulgaria"), ("Plovdiv", "Bulgaria"),
    ("Bucharest", "Romania"), ("Cluj-Napoca", "Romania"), ("Cluj", "Romania"), ("Iași", "Romania"), ("Timișoara", "Romania"),
    ("Belgrade", "Serbia"), ("Novi Sad", "Serbia"), ("Zagreb", "Croatia"), ("Split", "Croatia"), ("Ljubljana", "Slovenia"),
    ("Luxembourg", "Luxembourg"), ("Valletta", "Malta"), ("Nicosia", "Cyprus"), ("Limassol", "Cyprus"),
    ("Kyiv", "Ukraine"), ("Kiev", "Ukraine"), ("Lviv", "Ukraine"), ("Kharkiv", "Ukraine"), ("Reykjavik", "Iceland"), ("Reykjavík", "Iceland"),
    ("Sarajevo", "Bosnia and Herzegovina"), ("Skopje", "North Macedonia"), ("Tirana", "Albania"), ("Podgorica", "Montenegro"),
    ("Chișinău", "Moldova"), ("Chisinau", "Moldova"), ("Istanbul", "Turkey"), ("Ankara", "Turkey"), ("Tel Aviv", "Israel"),
];

/// (industry slug, keywords). Matched case-insensitively, except "AI".
const INDUSTRIES: &[(&str, &str)] = &[
    ("ai", r"\bAI\b|(?i:artificial intelligence|machine learning|\bLLMs?\b|generative|large language|\bagents?\b|\bagentic\b|computer vision)"),
    ("devtools", r"(?i)\bdevelopers?\b|open[- ]source|devops|\bAPIs?\b|software development|\bcoding\b|cloud infrastructure|data cent(re|er)|observability"),
    ("fintech", r"(?i)fintech|payments?|banking|\bbank\b|insurtech|insurance|lending|\bcredit\b|crypto|blockchain|trading|wealth|accounting|invoic|neobank|regtech"),
    ("health", r"(?i)health|medtech|medical|hospital|patient|biotech|pharma|clinical|therap|diagnos|genomic|\bdrugs?\b|bionic|prosthe|healthtech|femtech|mental"),
    ("climate", r"(?i)climate|energy|solar|batter(y|ies)|carbon|hydrogen|electric|\bEVs?\b|emission|renewable|cleantech|climatetech|sustainab|recycl|wastewater|heat pump|\bgrid\b|circular"),
    ("security", r"(?i)cyber|security|defen[cs]e|defencetech|defensetech|fraud|identity|privacy"),
    ("hardware", r"(?i)robot|drones?|quantum|\bchips?\b|semiconductor|hardware|unmanned|satellite|\bspace\b|spacetech|sensors?|photonic|manufactur|3d print|deeptech"),
    ("consumer", r"(?i)consumer|e-?commerce|retail|fashion|\bfood\b|foodtech|travel|gaming|\bgames?\b|music|dating|beauty|\bpets?\b|marketplace|d2c"),
    ("productivity", r"(?i)\bB2B\b|saas|workflow|productivity|\bHR\b|recruit|hiring|\bsales\b|revenue|marketing|legal|legaltech|procurement|collaboration|enterprise software|proptech"),
    ("education", r"(?i)edtech|education|learning|school|\bstudents?\b|tutor|universit|upskill"),
];
static INDUSTRY_RES: LazyLock<Vec<(&'static str, Regex)>> =
    LazyLock::new(|| INDUSTRIES.iter().map(|(s, p)| (*s, Regex::new(p).unwrap())).collect());

/// One pattern per country, matching its name or any of its words as whole words.
static COUNTRY_WORD_RES: LazyLock<Vec<(&'static str, Regex)>> = LazyLock::new(|| {
    COUNTRIES
        .iter()
        .map(|(k, words)| {
            let alts: Vec<String> = words.iter().chain(std::iter::once(k)).map(|w| regex::escape(w)).collect();
            (*k, Regex::new(&format!(r"\b({})\b", alts.join("|"))).unwrap())
        })
        .collect()
});

fn country_by_word(word: &str) -> Option<&'static str> {
    let w = word.trim();
    COUNTRIES.iter().find(|(c, words)| c.eq_ignore_ascii_case(w) || words.iter().any(|x| x.eq_ignore_ascii_case(w))).map(|(c, _)| *c)
}

fn city_country(city: &str) -> Option<(&'static str, &'static str)> {
    CITIES.iter().find(|(c, _)| c.eq_ignore_ascii_case(city.trim())).copied()
}

/// The first paragraph's text, plus the bold names in it with the link around or inside each.
struct Lead {
    text: String,
    bold: Vec<(String, Option<String>)>,
}

fn clean_name(s: &str) -> String {
    let s = s.split_whitespace().collect::<Vec<_>>().join(" ");
    s.trim_matches(|c: char| c.is_whitespace() || ",.;:()’'\"".contains(c)).to_string()
}

fn company_site(href: &str) -> Option<String> {
    let u = Url::parse(href.trim()).ok()?;
    if !matches!(u.scheme(), "http" | "https") {
        return None;
    }
    let host = u.host_str()?.trim_start_matches("www.").to_ascii_lowercase();
    const NOT_COMPANY: &[&str] = &["eu-startups.com", "linkedin.com", "twitter.com", "x.com", "facebook.com", "instagram.com", "youtube.com",
        "crunchbase.com", "wikipedia.org", "dealroom.co", "techcrunch.com", "medium.com", "bit.ly", "europa.eu"];
    if NOT_COMPANY.iter().any(|h| host == *h || host.ends_with(&format!(".{h}"))) {
        return None;
    }
    Some(u.to_string())
}

fn lead(html: &str) -> Lead {
    let doc = Html::parse_fragment(html);
    let p_sel = Selector::parse("p").unwrap();
    let bold_sel = Selector::parse("strong, b").unwrap();
    let a_sel = Selector::parse("a[href]").unwrap();
    let text_of = |e: ElementRef| e.text().collect::<String>().split_whitespace().collect::<Vec<_>>().join(" ");
    let Some(p) = doc.select(&p_sel).find(|p| text_of(*p).len() > 40) else {
        let text = text_of(doc.root_element());
        return Lead { text, bold: vec![] };
    };
    let mut bold = Vec::new();
    for b in p.select(&bold_sel).take(4) {
        let name = clean_name(&text_of(b));
        if name.chars().count() < 2 || name.chars().count() > 60 || name.contains('€') || name.contains('$') {
            continue;
        }
        // A link around the bold name, or inside it.
        let mut href = None;
        let mut node = b.parent();
        while let Some(n) = node {
            if let Some(e) = ElementRef::wrap(n) {
                if e.value().name() == "a" {
                    href = e.value().attr("href").map(str::to_string);
                    break;
                }
                if e.value().name() == "p" {
                    break;
                }
            }
            node = n.parent();
        }
        if href.is_none() {
            href = b.select(&a_sel).next().and_then(|a| a.value().attr("href")).map(str::to_string);
        }
        bold.push((name, href.and_then(|h| company_site(&h))));
    }
    Lead { text: text_of(p), bold }
}

/// The company named before the verb in a headline: "Dutch AI startup Desert Ant Labs raises …" -> "Desert Ant Labs".
pub fn name_from_title(title: &str) -> Option<String> {
    let m = TITLE_VERB.find(title)?;
    let mut left = &title[..m.start()];
    if let Some(i) = left.rfind(": ") {
        left = &left[i + 2..];
    }
    let words: Vec<&str> = left.split_whitespace().collect();
    let mut name: Vec<&str> = Vec::new();
    for w in words.iter().rev() {
        let first = w.chars().next().unwrap_or(' ');
        let is_name = first.is_uppercase() || first.is_ascii_digit();
        if !is_name || w.ends_with("-based") || w.ends_with("’s") || w.ends_with("'s") || w.ends_with(',') {
            break;
        }
        name.push(w);
    }
    name.reverse();
    let n = clean_name(&name.join(" "));
    (!n.is_empty()).then_some(n)
}

fn parse_number(s: &str) -> Option<f64> {
    if let Some((_, tail)) = s.rsplit_once(',') {
        if tail.len() == 3 && !s.contains('.') {
            return s.replace(',', "").parse().ok();
        }
        return s.replace(',', ".").parse().ok();
    }
    s.parse().ok()
}

/// The round's amount in millions and its currency, skipping valuations.
pub fn money(text: &str) -> Option<(f64, String)> {
    let mut skipped_until = None;
    for c in MONEY.captures_iter(text) {
        let whole = c.get(0).unwrap();
        // "a valuation of €10 billion ($11 billion)": the conversion in brackets is the valuation too.
        let converts_skipped = skipped_until.is_some_and(|end: usize| text[end..whole.start()].trim() == "(");
        if converts_skipped || VALUATION_AFTER.is_match(&text[whole.end()..]) || VALUATION_BEFORE.is_match(&text[..whole.start()]) {
            skipped_until = Some(whole.end());
            continue;
        }
        let Some(n) = parse_number(c.get(2).unwrap().as_str()) else { continue };
        let unit = c.get(3).map(|u| u.as_str().to_ascii_lowercase()).unwrap_or_default();
        let millions = match unit.as_str() {
            "billion" | "bn" | "b" => n * 1000.0,
            "million" | "mn" | "m" => n,
            "k" => n / 1000.0,
            _ if n >= 10_000.0 => n / 1_000_000.0, // "€800,000"
            _ => continue,                           // a bare small number is not an amount
        };
        let cur = match c.get(1).unwrap().as_str().trim() {
            "€" => "EUR".to_string(),
            "£" => "GBP".to_string(),
            "$" => "USD".to_string(),
            other => other.to_ascii_uppercase(),
        };
        return Some(((millions * 1000.0).round() / 1000.0, cur));
    }
    None
}

fn stage_in(text: &str) -> Option<String> {
    let m = STAGE.find(text)?;
    let s = m.as_str().to_ascii_lowercase().replace('-', " ");
    Some(if s.starts_with("pre seed") || s.starts_with("preseed") {
        "Pre-seed".into()
    } else if s == "seed" {
        "Seed".into()
    } else if let Some(letter) = s.strip_prefix("series ") {
        format!("Series {}", letter.to_ascii_uppercase())
    } else if s.starts_with("growth") || s == "pre ipo" {
        "Growth".into()
    } else if s.starts_with("grant") {
        "Grant".into()
    } else {
        "Debt".into()
    })
}

fn industry(title: &str, lead: &str, cats: &[String]) -> String {
    let cats = cats.join(" · ");
    let mut best = ("", 0);
    for (slug, re) in INDUSTRY_RES.iter() {
        let score = re.find_iter(title).count() * 3 + re.find_iter(&cats).count() * 2 + re.find_iter(lead).count();
        if score > best.1 {
            best = (slug, score);
        }
    }
    best.0.to_string()
}

fn place(title: &str, lead: &str, cats: &[String]) -> (String, String) {
    let mut city = String::new();
    let mut country = String::new();
    // "Barcelona-based", "a Stockholm-based company"
    'found: for src in [lead, title] {
        for c in BASED.captures_iter(src) {
            let m = c.get(1).unwrap();
            if let Some(k) = country_by_word(m.as_str()) {
                if country.is_empty() {
                    country = k.to_string();
                }
                continue;
            }
            // Two-word cities ("Novi Sad-based"): look at the word before.
            let before = src[..m.start()].split_whitespace().last().unwrap_or("");
            let two = format!("{before} {}", m.as_str());
            city = match city_country(&two).filter(|_| !before.is_empty()).or_else(|| city_country(m.as_str())) {
                Some((known, _)) => known.to_string(),
                None => m.as_str().to_string(),
            };
            break 'found;
        }
    }
    // "Stockholm’s CytaCoat …", "Sweden’s Einride …"
    if let Some(c) = TITLE_POSSESSIVE.captures(title) {
        let w = c.get(1).unwrap().as_str();
        if let Some(k) = country_by_word(w) {
            if country.is_empty() {
                country = k.to_string();
            }
        } else if city.is_empty() && city_country(w).is_some() {
            city = w.to_string();
        }
    }
    // Tags: "Spain-Startups", and often the city in lower case ("barcelona").
    for cat in cats {
        if country.is_empty() {
            if let Some(c) = COUNTRY_TAG.captures(cat) {
                let w = c.get(1).unwrap().as_str();
                country = country_by_word(w).map(str::to_string).unwrap_or_else(|| w.to_string());
            }
        }
        if city.is_empty() {
            if let Some((c, _)) = city_country(cat) {
                city = c.to_string();
            }
        }
    }
    if country.is_empty() {
        if let Some((_, k)) = city_country(&city) {
            country = k.to_string();
        }
    }
    if country.is_empty() {
        // "Dutch AI startup …", "an Austrian startup …"
        if let Some((k, _)) = COUNTRY_WORD_RES.iter().find(|(_, re)| re.is_match(title) || re.is_match(lead)) {
            country = k.to_string();
        }
    }
    (city, country)
}

/// Build the card for one feed item, or say why it isn't a startup's funding round.
pub fn card(item: &Item) -> Result<Card, String> {
    if ROUND_UP.is_match(&item.title) {
        return Err("a round-up of many rounds, not one startup's".into());
    }
    let lead = lead(&item.html);
    let both = format!("{} \n {}", item.title, lead.text);
    if !FUNDING_VERB.is_match(&both) {
        return Err("doesn't say that a company raised money".into());
    }
    let subject = TITLE_VERB.find(&item.title).map(|m| &item.title[..m.start()]).unwrap_or("");
    if FUND_STORY.is_match(&item.title) || (INVESTOR_SUBJECT.is_match(subject) && !subject.to_lowercase().contains("startup")) {
        return Err("an investor raising a fund, not a startup round".into());
    }
    // The bold name that the headline also mentions, else the first bold name, else the headline's subject.
    let title_lc = item.title.to_lowercase();
    let picked = lead.bold.iter().find(|(n, _)| title_lc.contains(&n.to_lowercase())).or_else(|| lead.bold.first());
    let (name, website) = match picked {
        Some((n, w)) => (n.clone(), w.clone().unwrap_or_default()),
        None => (name_from_title(&item.title).ok_or("no company name found")?, String::new()),
    };
    let (amount, currency) = match money(&item.title).or_else(|| money(&lead.text)) {
        Some((a, c)) => (Some(a), c),
        None => (None, String::new()),
    };
    let stage = stage_in(&item.title)
        .or_else(|| stage_in(&lead.text))
        .or_else(|| item.categories.iter().find_map(|c| stage_in(c)))
        .unwrap_or_else(|| "Funding round".into());
    let (city, country) = place(&item.title, &lead.text, &item.categories);
    Ok(Card {
        name,
        description: item.title.clone(),
        industry: industry(&item.title, &lead.text, &item.categories),
        stage,
        amount,
        currency,
        city,
        country,
        date: item.date.clone(),
        website,
        link: item.link.clone(),
        source: "EU-Startups".into(),
        ..Card::default()
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn item(title: &str, html: &str, cats: &[&str]) -> Item {
        Item { title: title.into(), link: "https://www.eu-startups.com/2026/12/x/".into(), date: "2026-12-08".into(), categories: cats.iter().map(|s| s.to_string()).collect(), html: html.into() }
    }

    #[test]
    fn reads_a_typical_funding_story() {
        let c = card(&item(
            "Lisbon-based Lumora raises €4.5 million Seed round to map urban heat",
            r#"<p>Lisbon-based climate startup <a href="https://lumora.example/" target="_blank"><strong>Lumora</strong></a>, which builds street-level heat maps for city planners, has raised €4.5 million.</p><p>More text.</p>"#,
            &["Funding", "Portugal-Startups", "climate"],
        ))
        .unwrap();
        assert_eq!(c.name, "Lumora");
        assert_eq!(c.website, "https://lumora.example/");
        assert_eq!((c.amount, c.currency.as_str()), (Some(4.5), "EUR"));
        assert_eq!(c.stage, "Seed");
        assert_eq!((c.city.as_str(), c.country.as_str()), ("Lisbon", "Portugal"));
        assert_eq!(c.industry, "climate");
    }

    #[test]
    fn skips_valuations_and_reads_other_currencies() {
        assert_eq!(money("Example raises Series D capital with €10 billion valuation"), None);
        assert_eq!(money("reaching a valuation of €10 billion after raising £30m"), Some((30.0, "GBP".into())));
        assert_eq!(money("has raised around €6.23 million (SEK 70 million)"), Some((6.23, "EUR".into())));
        assert_eq!(money("secures $20M"), Some((20.0, "USD".into())));
        assert_eq!(money("raises €800,000 pre-seed"), Some((0.8, "EUR".into())));
        assert_eq!(money("a 27% decline and 3 new hires"), None);
        assert_eq!(money("reaching a valuation of €10 billion ($11 billion) after the close"), None);
        assert_eq!(money("Sweden’s Example raises €978.14K to build wafers"), Some((0.978, "EUR".into())));
    }

    #[test]
    fn finds_the_company_in_the_headline_when_nothing_is_bold() {
        assert_eq!(name_from_title("Dutch AI startup Desert Example Labs raises €21 million").as_deref(), Some("Desert Example Labs"));
        assert_eq!(name_from_title("Delft-based OASYS EXAMPLE raises €3 million").as_deref(), Some("OASYS EXAMPLE"));
        assert_eq!(name_from_title("Stockholm’s Coatex secures €6 million").as_deref(), Some("Coatex"));
        assert_eq!(name_from_title("Saving the bees: Hivemind bags €2 million").as_deref(), Some("Hivemind"));
    }

    #[test]
    fn place_from_possessives_tags_and_adjectives() {
        let (city, country) = place("Sweden’s Freightly secures €18 million", "Freightly, a Stockholm-based company, has raised more.", &[]);
        assert_eq!((city.as_str(), country.as_str()), ("Stockholm", "Sweden"));
        let (city, country) = place("Example raises €23 million", "Example, an Austrian startup building agents, has raised €23 million.", &["vienna".into()]);
        assert_eq!((city.as_str(), country.as_str()), ("Vienna", "Austria"));
        let (_, country) = place("Example raises €5 million", "Example has raised €5 million.", &["Netherland-Startups".into()]);
        assert_eq!(country, "Netherlands");
    }

    #[test]
    fn leaves_out_what_is_not_a_startup_round() {
        let fund = item("Irish investor Example Capital raises €50 million to back AgriFood startups", "<p>Irish investor <strong>Example Capital</strong> has closed a €50 million fund to back startups.</p>", &["Funding"]);
        assert!(card(&fund).unwrap_err().contains("fund"));
        let call = item("Example Mobility outlines €16 million funding opportunity", "<p>Example Mobility announced that up to €16 million will be available over two years for early-stage startups.</p>", &["Funding"]);
        assert!(card(&call).unwrap_err().contains("raised money"));
    }

    #[test]
    fn stages() {
        assert_eq!(stage_in("record-breaking pre-Seed round").as_deref(), Some("Pre-seed"));
        assert_eq!(stage_in("as part of its Series A round").as_deref(), Some("Series A"));
        assert_eq!(stage_in("in Seed funding").as_deref(), Some("Seed"));
        assert_eq!(stage_in("a €5 million venture debt facility").as_deref(), Some("Debt"));
        assert_eq!(stage_in("has raised €3 million"), None);
        assert_eq!(stage_in("converting a €4.5 million participatory loan into equity"), None);
    }
}

//! Reads the WordPress RSS feed of EU-Startups' funding category.

const CONTENT_NS: &str = "http://purl.org/rss/1.0/modules/content/";

#[derive(Debug, Clone, Default)]
pub struct Item {
    pub title: String,
    pub link: String,
    /// Publication date as YYYY-MM-DD.
    pub date: String,
    pub categories: Vec<String>,
    /// The article body (HTML) from <content:encoded>, or the summary when that is missing.
    pub html: String,
}

fn text_of(node: roxmltree::Node) -> String {
    node.descendants().filter(|d| d.is_text()).filter_map(|d| d.text()).collect::<String>().trim().to_string()
}

fn child<'a, 'i>(node: roxmltree::Node<'a, 'i>, name: &str, ns: Option<&str>) -> Option<roxmltree::Node<'a, 'i>> {
    node.children().find(|c| c.is_element() && c.tag_name().name() == name && (ns.is_none() || c.tag_name().namespace() == ns))
}

/// "Wed, 23 Dec 2026 13:48:05 +0000" -> "2026-12-23"
pub fn rfc2822_date(s: &str) -> Option<String> {
    let parts: Vec<&str> = s.split_whitespace().collect();
    let (day, mon, year) = match parts.as_slice() {
        [_, d, m, y, ..] if parts[0].ends_with(',') => (*d, *m, *y),
        [d, m, y, ..] => (*d, *m, *y),
        _ => return None,
    };
    let months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
    let m = months.iter().position(|x| mon.to_ascii_lowercase().starts_with(x))? + 1;
    let d: u32 = day.parse().ok()?;
    let y: u32 = year.parse().ok()?;
    if !(1..=31).contains(&d) || y < 1990 {
        return None;
    }
    Some(format!("{y:04}-{m:02}-{d:02}"))
}

pub fn parse(xml: &str) -> Result<Vec<Item>, String> {
    let doc = roxmltree::Document::parse(xml).map_err(|e| format!("not a readable RSS feed ({e})"))?;
    let channel = doc.descendants().find(|n| n.has_tag_name("channel")).ok_or("not an RSS feed (no <channel>)")?;
    let mut items = Vec::new();
    for it in channel.children().filter(|n| n.has_tag_name("item")) {
        let title = child(it, "title", None).map(text_of).unwrap_or_default();
        let link = child(it, "link", None).map(text_of).unwrap_or_default();
        if title.is_empty() || !link.starts_with("http") {
            continue;
        }
        let date = child(it, "pubDate", None).and_then(|n| rfc2822_date(&text_of(n))).unwrap_or_default();
        let categories = it.children().filter(|c| c.has_tag_name("category")).map(text_of).filter(|c| !c.is_empty()).collect();
        let html = child(it, "encoded", Some(CONTENT_NS)).or_else(|| child(it, "description", None)).map(text_of).unwrap_or_default();
        items.push(Item { title, link, date, categories, html });
    }
    Ok(items)
}

#[cfg(test)]
mod tests {
    use super::*;

    const FEED: &str = r#"<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel><title>Funding Archives</title>
<item>
  <title>Lisbon&#8217;s Lumora raises &#8364;4 million to map urban heat</title>
  <link>https://www.eu-startups.com/2026/12/lumora/</link>
  <pubDate>Tue, 08 Dec 2026 09:15:00 +0000</pubDate>
  <category><![CDATA[Funding]]></category>
  <category><![CDATA[Portugal-Startups]]></category>
  <description><![CDATA[<p>Short summary.</p>]]></description>
  <content:encoded><![CDATA[<p>Lisbon-based <a href="https://lumora.example/"><strong>Lumora</strong></a> has raised €4 million.</p>]]></content:encoded>
</item>
<item><title></title><link>https://www.eu-startups.com/empty/</link></item>
</channel></rss>"#;

    #[test]
    fn reads_items() {
        let items = parse(FEED).unwrap();
        assert_eq!(items.len(), 1);
        let it = &items[0];
        assert_eq!(it.title, "Lisbon’s Lumora raises €4 million to map urban heat");
        assert_eq!(it.date, "2026-12-08");
        assert_eq!(it.categories, vec!["Funding", "Portugal-Startups"]);
        assert!(it.html.contains("<strong>Lumora</strong>"));
    }

    #[test]
    fn dates() {
        assert_eq!(rfc2822_date("Wed, 23 Dec 2026 13:48:05 +0000").as_deref(), Some("2026-12-23"));
        assert_eq!(rfc2822_date("nonsense"), None);
    }

    #[test]
    fn rejects_html() {
        assert!(parse("<!DOCTYPE html><html><head><title>Just a moment...</title></head></html>").is_err());
    }
}

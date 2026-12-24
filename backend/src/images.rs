//! Fallback picture: the share image a company sets for its own homepage
//! (`og:image` / `twitter:image`). Used only when EU-Startups' listing
//! thumbnail can't be read. The picture itself isn't downloaded: the card
//! links to it.

use scraper::{Html, Selector};
use url::Url;

use crate::http::{FetchError, Polite};

pub fn share_image_in(html: &str, page_url: &str) -> Option<String> {
    let doc = Html::parse_document(html);
    let base = Url::parse(page_url).ok()?;
    for sel in [
        r#"meta[property="og:image:secure_url"]"#,
        r#"meta[property="og:image"]"#,
        r#"meta[name="og:image"]"#,
        r#"meta[name="twitter:image"]"#,
        r#"meta[name="twitter:image:src"]"#,
        r#"meta[property="twitter:image"]"#,
    ] {
        let s = Selector::parse(sel).unwrap();
        for m in doc.select(&s) {
            let Some(content) = m.value().attr("content").map(str::trim).filter(|c| !c.is_empty()) else { continue };
            if let Ok(u) = base.join(content) {
                if matches!(u.scheme(), "http" | "https") {
                    return Some(u.to_string());
                }
            }
        }
    }
    None
}

pub fn company_image(client: &Polite, website: &str) -> Result<Option<String>, FetchError> {
    let page = client.get(website, "text/html,application/xhtml+xml")?;
    Ok(share_image_in(&page.body, &page.url))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_and_resolves_share_images() {
        let html = r#"<html><head><meta property="og:title" content="Lumora"><meta property="og:image" content="/img/share.png"></head></html>"#;
        assert_eq!(share_image_in(html, "https://lumora.example/en/").as_deref(), Some("https://lumora.example/img/share.png"));
        let tw = r#"<meta name="twitter:image" content="https://cdn.example/card.jpg">"#;
        assert_eq!(share_image_in(tw, "https://lumora.example/").as_deref(), Some("https://cdn.example/card.jpg"));
        assert_eq!(share_image_in("<html><head></head></html>", "https://lumora.example/"), None);
    }
}

//! Reads the thumbnails on EU-Startups' category listing page
//! (`<span class="entry-thumb …" data-img-url="…">` inside the link to each article).
//! Only used when the page is served to the backend; EU-Startups may show a bot
//! check instead, and then the listing is simply skipped.

use std::collections::HashMap;

use scraper::{ElementRef, Html, Selector};
use url::Url;

/// Article URL -> thumbnail URL.
pub fn thumbnails(html: &str, page_url: &str) -> HashMap<String, String> {
    let doc = Html::parse_document(html);
    let base = Url::parse(page_url).ok();
    let abs = |s: &str| -> Option<String> {
        let u = match &base {
            Some(b) => b.join(s.trim()).ok()?,
            None => Url::parse(s.trim()).ok()?,
        };
        matches!(u.scheme(), "http" | "https").then(|| u.to_string())
    };
    let thumbs = Selector::parse("[data-img-url], img.entry-thumb[src]").unwrap();
    let title_link = Selector::parse(".entry-title a[href], h3 a[href]").unwrap();
    let mut out = HashMap::new();
    for el in doc.select(&thumbs) {
        let Some(img) = el.value().attr("data-img-url").or_else(|| el.value().attr("src")).and_then(abs) else { continue };
        // The nearest link around the thumbnail; failing that, the title link in the same module.
        let mut link = None;
        let mut node = el.parent();
        let mut depth = 0;
        while let Some(n) = node {
            if let Some(e) = ElementRef::wrap(n) {
                if e.value().name() == "a" {
                    link = e.value().attr("href").and_then(abs);
                    break;
                }
                // The first container around the thumbnail that holds a title link is its module.
                if let Some(a) = e.select(&title_link).next() {
                    link = a.value().attr("href").and_then(abs);
                    break;
                }
            }
            depth += 1;
            if depth > 8 {
                break;
            }
            node = n.parent();
        }
        if let Some(l) = link {
            out.entry(l).or_insert(img);
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_the_thumbnail_for_each_article() {
        // Shaped like EU-Startups' listing markup (tagDiv theme).
        let html = r#"<div class="td_module_10 td_module_wrap td-animation-stack">
  <div class="td-module-thumb"><a href="https://www.eu-startups.com/2026/12/lumora/" rel="bookmark" class="td-image-wrap" title="Lumora raises">
    <span class="entry-thumb td-thumb-css td-animation-stack-type0-2" data-type="css_image" data-img-url="https://www.eu-startups.com/wp-content/uploads/2026/12/Lumora-696x410.png" style="background-image: url(&quot;https://www.eu-startups.com/wp-content/uploads/2026/12/Lumora-696x410.png&quot;)"></span></a></div>
  <div class="item-details"><h3 class="entry-title td-module-title"><a href="https://www.eu-startups.com/2026/12/lumora/">Lumora raises €4 million</a></h3></div>
</div>
<div class="td_module_10"><div class="td-module-thumb"><span class="entry-thumb" data-img-url="/wp-content/uploads/2026/12/Other.jpg"></span></div>
  <div class="item-details"><h3 class="entry-title"><a href="/2026/12/other/">Other</a></h3></div></div>"#;
        let t = thumbnails(html, "https://www.eu-startups.com/category/fundin/");
        assert_eq!(t.get("https://www.eu-startups.com/2026/12/lumora/").map(String::as_str), Some("https://www.eu-startups.com/wp-content/uploads/2026/12/Lumora-696x410.png"));
        assert_eq!(t.get("https://www.eu-startups.com/2026/12/other/").map(String::as_str), Some("https://www.eu-startups.com/wp-content/uploads/2026/12/Other.jpg"));
    }
}

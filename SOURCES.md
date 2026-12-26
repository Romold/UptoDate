# Sources, credits and originality log

This file records where UptoDate's ideas came from and what was used. It is meant to be kept up to date. When you add content from anywhere else, log it here at the time you add it, with the link, the author if known, and the date you accessed it.

_Log started: 9 December 2026. Last updated: 24 December 2026 (EU-Startups cards on the Explore page)._

---

## 1. Inspiration

| Source | Author / owner | What it informed | Accessed | Notes |
| --- | --- | --- | --- | --- |
| [startups.gallery](https://startups.gallery/) | Startups Gallery | The overall **concept**: a visual, browsable showcase of startups that recently raised, with sections for investors, jobs and funding updates. | 9 Dec 2026 (attempted) | The site **could not be opened** from the build environment: the network policy blocked the domain. No text, images, code, layout files or data were taken from it. UptoDate is independent and not affiliated with or endorsed by it. |

### Third-party descriptions of the reference site

The reference site couldn't be opened, so the concept was understood from public descriptions of it. They were seen only as **search-engine result summaries**; the pages themselves were also blocked.

| Source | What it said (paraphrased) | Accessed |
| --- | --- | --- |
| [AlternativeTo: Startups Gallery](https://alternativeto.net/software/startups-gallery/about) | Listed as free. Listings in the same search results described it as a curated showcase of early-stage startups backed by well-known investors, with jobs and funding updates. | 9 Dec 2026 |
| [Fazier: Startups Gallery launch](https://fazier.com/launches/startups-gallery) | Says it covers companies from pre-seed to Series D and groups them into collections by theme and industry. | 9 Dec 2026 |

### Visual style brief

| Source | Author / owner | What it informed | Received | Notes |
| --- | --- | --- | --- | --- |
| Written style brief | The project owner | The **look and feel** of the redesign: colour values, type sizes and weights, spacing, corner radii, a non-sticky header with a segmented nav and a blue sign-up button, a three-row funding ticker, a three-column card grid with centred captions, and a floating Filter button. | 10 Dec 2026 | Implemented in this project's own CSS and JavaScript. The brief said to use an original name, logo and content, so none of its example wording (for example its sample headline and badge text) was used on the site. |

**How the third-party descriptions were used:** as a feature checklist only. The site would need a gallery, investor pages, a jobs list, a funding feed, and filters by industry and stage. None of their wording was reused. UptoDate's labels and copy were written fresh, and phrases that matched these descriptions too closely were reworded during review (for example, the funding-rounds page avoids the phrase "funding news").

---

## 2. Content created for this project

| Item | Where | Origin |
| --- | --- | --- |
| Name ("UptoDate") | Page titles, header and footer | Original |
| Logo (a single-colour line mark) | `assets/img/logo.svg`, `LOGO` in `assets/js/core.js`, and the icons made from it in `assets/img/` | Supplied by the project owner (13 Dec 2026). The file's embedded Content Credentials (C2PA) record that Claude provided it and may have created or edited it. It replaced the earlier pink smiling-sprout logo drawn for the redesign. |
| All interface copy and page text | `*.html`, `assets/js/pages/*.js` | Original, written for this project |
| Demo dataset: 40 startups, 15 investors, 85 rounds, 86 jobs, founders | `assets/js/data.js` | **Fictional**, invented for this project. Any resemblance to real organisations or people is coincidental. |
| Company icons | Generated at runtime by `UD.logo()` in `assets/js/core.js` | Original geometric shapes |
| Card and profile cover images (demo data) | Generated at runtime by `UD.cover()` in `assets/js/core.js` | Original procedural SVG paintings (landscapes, seas, lakes, skies, hills and colour fields) from hand-picked palettes. No photos, stock images or screenshots are used for the demo data. The Explore page's EU-Startups cards show EU-Startups' story pictures instead (section 5). |
| Icons | `UD.icon()` in `assets/js/core.js` | Original inline SVG strokes |
| Layout and visual design | `assets/css/styles.css` | Original code, following the owner's style brief (section 1) |
| Code (site, server, validator) | All `.js` files | Original, with no third-party libraries |
| README screenshots | `docs/*.png` | Screenshots of this project, taken by its test script |

### Standards and references

| Source | Used for | Accessed |
| --- | --- | --- |
| [RFC 2606: Reserved Top Level DNS Names](https://www.rfc-editor.org/rfc/rfc2606) | Using the reserved `.example` domain for fictional company websites, so no link points at a real site. | 9 Dec 2026 |

### Fonts

| Font | Author | Obtained from | Licence | Accessed |
| --- | --- | --- | --- | --- |
| [Nunito](https://github.com/googlefonts/nunito) (variable, weights 200–1000, Latin and Latin Extended subsets) | The Nunito Project Authors | npm package [`@fontsource-variable/nunito`](https://fontsource.org/fonts/nunito) 5.3.1 (Fontsource) | SIL Open Font License 1.1. The licence text ships with the font as `assets/fonts/OFL.txt`. | 10 Dec 2026 |

Only the two `.woff2` files the site needs were copied into `assets/fonts/`; they are unmodified. The OFL allows bundling and redistributing the font with the site, provided the licence travels with it and the font is not sold on its own. Figtree and Rubik are named only as fallbacks in the CSS and are not bundled; if a visitor doesn't have them, their system font is used.

---

## 3. Plagiarism-avoidance guidance followed

The project owner supplied these guides as the standard for this site. The practices they describe shaped how the content above was produced.

| Guide | Link |
| --- | --- |
| Harvard Guide to Using Sources: How to Avoid Plagiarism | <https://usingsources.fas.harvard.edu/how-avoid-plagiarism> |
| UCLA Library: Avoiding plagiarism | <https://guides.library.ucla.edu/citing/plagiarism/avoid> |
| University of Oxford: Plagiarism | <https://www.ox.ac.uk/students/academic/guidance/skills/plagiarism> |
| APA Style: Avoiding plagiarism (PDF) | <https://apastyle.apa.org/instructional-aids/avoiding-plagiarism.pdf> |
| Compilatio: How to avoid plagiarism | <https://www.compilatio.net/en/blog/how-to-avoid-plagiarism/> |
| Elsevier: 7 ways to avoid academic plagiarism | <https://www.elsevier.com/connect/7-ways-to-avoid-academic-plagiarism> |
| Grammarly Plagiarism Checker | <https://www.grammarly.com/plagiarism-checker> |
| Video guides supplied by the owner | <https://www.youtube.com/watch?v=7eOvNs4Ju6M>, <https://www.youtube.com/watch?v=2LQ6rtGUjzg>, <https://www.youtube.com/shorts/tPf2pfTgddg> |

How each practice was applied:

- **Write from scratch.** Every sentence on the site was drafted fresh. Nothing was pasted from another website.
- **Paraphrase genuinely.** The only outside descriptions available were search summaries. Where UptoDate's wording ended up close to them, both the words and the sentence structure were changed.
- **Quote and link clearly.** The site contains no direct quotations. Sources are linked on the About page and in this file.
- **Credit non-text media.** No outside images, charts or datasets are used; all visuals are generated by the project's own code. The one downloaded file set, the Nunito font, is credited above with its licence.
- **Log URLs as you go.** This file, with access dates.

---

## 4. AI assistance disclosure

The code, interface copy, cover-art generator and sample data were drafted with an AI coding assistant (Claude, made by Anthropic) at the project owner's request, following the guidance above and, for the redesign, the owner's style brief. The assistant did the following during the build:

- It tried to open the reference site, could not, and recorded that above.
- It checked the site's copy for phrases that overlapped the third-party descriptions it had seen, and reworded them.
- It made sure every factual-looking claim in the demo data (funding amounts, investors, founders) belongs to a fictional company, so the site doesn't present invented facts about real businesses. The Explore page's EU-Startups cards are real. Their facts come from EU-Startups' articles, read by the backend's rules rather than by AI, and each card links to its source (section 5).
- For the redesign, it wrote new headlines and labels rather than reusing the example text in the style brief, drew a new logo (since replaced by the owner's line mark), and checked the result against each point of the brief with automated browser tests.

**Not yet done:** an independent similarity scan. The assistant could not run a third-party plagiarism checker from its environment, so the owner should do that before publishing (see the checklist below).

The same disclosure appears on the site's About page (`about.html#ai`).

---

## 5. EU-Startups funding news (Explore page)

When the site runs with `npm start`, the Explore page shows real startups from EU-Startups. The Rust backend in `backend/` collects them and writes them to `data/eu-startups.txt`. These are the only real-world facts on the site.

| Source | What is used | How it is read | Accessed |
| --- | --- | --- | --- |
| [EU-Startups: Funding](https://www.eu-startups.com/category/fundin/) feed, `/category/fundin/feed/` | Each story's headline, link, date and category tags, and from the first paragraph the company's name, website and city. | Its public RSS feed, two pages (20 stories) per run. | Each time the site starts; first on 24 Dec 2026 |
| [EU-Startups: Funding](https://www.eu-startups.com/category/fundin/) listing page | The thumbnail each story shows there (the `data-img-url` of its `entry-thumb`), as the card's picture. | Two pages per run, when EU-Startups serves them to the backend. | Each time the site starts; first on 24 Dec 2026 |
| Each company's own website | Its share image (`og:image` or `twitter:image`), only when EU-Startups' thumbnail isn't available. | One request to the homepage, plus robots.txt. | When a card has no picture yet |

| Each startup's own website (logos) | The startup's logo from its site header, or failing that its structured-data logo, app icon or favicon, saved in `assets/img/logos/`. The website is the one the EU-Startups article links on the company's name. | `scripts/fetch-logos.mjs`, once; the full list with each logo's address is in `data/logos-report.md`. | 26 Dec 2026 |

How it was collected and how it is used:

- **Robots and politeness.** EU-Startups' robots.txt (checked 24 Dec 2026) allows all crawlers. The backend still reads robots.txt on every run, identifies itself as `UptoDateBot/1.0`, and waits 5 seconds between requests to the same site.
- **Bot checks.** During the build, a one-off `curl` request for the listing page, EU-Startups' WordPress JSON API and its sitemap all got a Cloudflare "Just a moment…" check. None of these was worked around, and the backend doesn't use the JSON API or the sitemap. The feed was always served. The listing page was served to the backend itself. If it isn't, the backend skips it and uses the companies' own share images instead.
- **Text.** The card's description is the article's headline, shown as EU-Startups wrote it, credited ("via EU-Startups") and linked to the article. No article text beyond the headline is shown. The other fields (name, round, amount, place, industry) are facts read from the story by simple rules, with no AI.
- **Pictures.** The thumbnails belong to EU-Startups or the companies pictured, and the share images to the companies. They are shown from where they are published, not copied into this project, and each card credits EU-Startups and links to the article. Take any picture down by clearing its `image` line in `data/eu-startups.txt`.
- **Logos.** Each card's logo is the startup's own. It was taken from the header of the website the article links to, and never redrawn or generated. It is used only to identify that company next to its own news, and the logos remain their owners' trademarks. Logos of customers, partners, investors and cookie banners were excluded, and the result was checked by eye. Cards whose site couldn't be read keep their EU-Startups picture and are listed for a manual check.
- **Accuracy.** Rules can misread an unusual story, for example a public loan converted to equity, or a valuation next to the amount raised. The About page asks readers to check the article before relying on a figure.

---

## Before you publish

- [ ] Read through the copy yourself and adjust anything that doesn't sound like you.
- [ ] Paste the page text into a similarity checker such as [Grammarly's](https://www.grammarly.com/plagiarism-checker), and rewrite any flagged passages.
- [ ] If you replace the demo data with real companies, log the source of every funding fact (press release, company blog, regulatory filing) in a new table here, with the link and access date.
- [ ] If you add images, logos or screenshots of real companies, check you have permission or that the licence allows it, and credit them here.
- [ ] Follow your organisation's rules on disclosing AI-assisted content, and keep or adjust section 4 accordingly.
- [ ] Keep the "not affiliated" note about startups.gallery on the About page and in the footer.
- [ ] Keep the "via EU-Startups" credit and article link on every Explore card. Before putting the site online with EU-Startups' pictures, consider asking EU-Startups whether it's happy for its thumbnails to be shown this way.
- [ ] Keep `assets/fonts/OFL.txt` next to the font files if you move or re-host them.

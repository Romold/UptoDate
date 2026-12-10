# Sources, credits and originality log

This file records where UptoDate's ideas came from and what was used. It is meant to be kept up to date. When you add content from anywhere else, log it here at the time you add it, with the link, the author if known, and the date you accessed it.

_Log started: 9 December 2026._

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

**How these were used:** as a feature checklist only. The site would need a gallery, investor pages, a jobs list, a funding feed, and filters by industry and stage. None of their wording was reused. UptoDate's labels and copy were written fresh, and phrases that matched these descriptions too closely were reworded during review (for example, the section called "Funding feed").

---

## 2. Content created for this project

| Item | Where | Origin |
| --- | --- | --- |
| Name and branding ("UptoDate", the arrow mark, colours) | `assets/img/favicon.svg`, `assets/js/core.js`, `assets/css/styles.css` | Original |
| All interface copy and page text | `*.html`, `assets/js/pages/*.js` | Original, written for this project |
| Demo dataset: 40 startups, 15 investors, 85 rounds, 86 jobs, founders | `assets/js/data.js` | **Fictional**, invented for this project. Any resemblance to real organisations or people is coincidental. |
| Company logos | Generated at runtime by `UD.logo()` in `assets/js/core.js` | Original geometric shapes |
| "Website screenshot" previews | Generated at runtime by `UD.preview()` in `assets/js/core.js` and `.pv-*` styles | Original CSS illustrations. No real screenshots are used. |
| Icons | `UD.icon()` in `assets/js/core.js` | Original inline SVG strokes |
| Layout and visual design | `assets/css/styles.css` | Original |
| Code (site, server, validator) | All `.js` files | Original, with no third-party libraries |
| README screenshots | `docs/*.png` | Screenshots of this project, taken by its test script |

### Standards and references

| Source | Used for | Accessed |
| --- | --- | --- |
| [RFC 2606: Reserved Top Level DNS Names](https://www.rfc-editor.org/rfc/rfc2606) | Using the reserved `.example` domain for fictional company websites, so no link points at a real site. | 9 Dec 2026 |

### Fonts

No font files are included or downloaded. The site uses each visitor's built-in system fonts (`system-ui`, Segoe UI, Roboto, Helvetica and similar), so no font licence applies.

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
- **Credit non-text media.** No outside images, charts, datasets or downloads are used. All visuals are generated by the project's own code.
- **Log URLs as you go.** This file, with access dates.

---

## 4. AI assistance disclosure

The code, interface copy and sample data were drafted with an AI coding assistant (Claude, made by Anthropic) at the project owner's request, following the guidance above. The assistant did the following during the build:

- It tried to open the reference site, could not, and recorded that above.
- It checked the site's copy for phrases that overlapped the third-party descriptions it had seen, and reworded them.
- It made sure every factual-looking claim (funding amounts, investors, founders) belongs to a fictional company, so the site doesn't present invented facts about real businesses.

**Not yet done:** an independent similarity scan. The assistant could not run a third-party plagiarism checker from its environment, so the owner should do that before publishing (see the checklist below).

The same disclosure appears on the site's About page (`about.html#ai`).

---

## Before you publish

- [ ] Read through the copy yourself and adjust anything that doesn't sound like you.
- [ ] Paste the page text into a similarity checker such as [Grammarly's](https://www.grammarly.com/plagiarism-checker), and rewrite any flagged passages.
- [ ] If you replace the demo data with real companies, log the source of every funding fact (press release, company blog, regulatory filing) in a new table here, with the link and access date.
- [ ] If you add images, logos or screenshots of real companies, check you have permission or that the licence allows it, and credit them here.
- [ ] Follow your organisation's rules on disclosing AI-assisted content, and keep or adjust section 4 accordingly.
- [ ] Keep the "not affiliated" note about startups.gallery on the About page and in the footer.

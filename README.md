# UptoDate

A calm, hand-picked gallery of startups that have just raised money. Browse what each company builds, who backed it and where it is hiring.

![The UptoDate Explore page: headline, funding ticker and startup cards](docs/screenshot-gallery.jpg)

- **Soft and friendly design.** Neutral surfaces, rounded shapes, very soft shadows and plenty of white space. The colour comes from painted cover images.
- **Plain HTML, CSS and JavaScript.** No framework, no build step, no dependencies.
- **Works offline.** The font is bundled and the site makes no network requests.
- **Opens anywhere.** Double-click `index.html`, or run the built-in local server.

> **Where the data comes from.** Out of the box the site shows invented demo data, so no real company is misrepresented. A daily tracker replaces it with **real European startups and their funding rounds**, read from startup news, through a pull request you review first. See [Daily data updates](#daily-data-updates), and [SOURCES.md](SOURCES.md) for credits and the originality notes.

---

## Contents

1. [What's inside](#whats-inside)
   - [The design](#the-design)
2. [Quick start](#quick-start)
3. [Step-by-step setup on a brand-new computer](#step-by-step-setup-on-a-brand-new-computer)
   - [Step 1: Get the project files](#step-1-get-the-project-files)
   - [Step 2: Open the site with nothing installed](#step-2-open-the-site-with-nothing-installed)
   - [Step 3 (recommended): Install Node.js and run the local server](#step-3-recommended-install-nodejs-and-run-the-local-server)
   - [Alternative: use Python instead of Node.js](#alternative-use-python-instead-of-nodejs)
4. [Everyday commands](#everyday-commands)
5. [Project structure](#project-structure)
6. [Daily data updates](#daily-data-updates)
7. [Replacing the demo data](#replacing-the-demo-data)
8. [Putting the site online](#putting-the-site-online)
9. [Troubleshooting](#troubleshooting)
10. [Making the demo features real](#making-the-demo-features-real)
11. [Credits, originality and AI disclosure](#credits-originality-and-ai-disclosure)

---

## What's inside

The header has three tabs, **Explore**, **Jobs** and **News**, plus a **Join for free** button. The other pages are linked from the footer.

| Page | What it does |
| --- | --- |
| **Explore** (`index.html`) | The gallery. A headline, three slowly scrolling rows of recent funding rounds, then a grid of company cards, each with a painted cover image, name, one-line description and a meta line such as "AI · Seed · Onsite · Based in San Francisco". |
| **Startup profile** (`startup.html?s=…`) | Cover image, about, key facts, funding history, founders, investors (who led what), open roles and similar companies. |
| **Jobs** (`jobs.html`) | Every open role across the gallery, newest funding first. |
| **News** (`news.html`) | Every funding round, month by month, with the lead investor and who joined them. |
| **Investors** (`investors.html`, `investor.html?i=…`) | Every fund, accelerator and angel network, plus a profile with portfolio and deal history. |
| **Submit a startup** (`submit.html`) | A validated form that turns a suggestion into a ready-to-paste data entry (stored in your browser only). |
| **About** (`about.html`) | What the project is, why the data is fictional, credits and sources. |

![A startup profile page with its cover image, details and funding history](docs/screenshot-startup.jpg)

On Explore, Jobs, News and Investors, a floating **Filter** button sits at the bottom centre of the screen. It opens a rounded sheet with a search box and filter chips (industry, stage and location; team and workplace on Jobs; type and focus on Investors). Each chip shows how many results it would leave, and active filters are kept in the address bar so a filtered view can be shared.

Also included: a mobile layout, keyboard and screen-reader support, a "Join for free" sign-up dialog (demo only) and a custom 404 page.

### The design

The look follows a written style brief from the project owner: soft, calm and airy.

- **Colours, sizes and motion are CSS variables** at the top of `assets/css/styles.css` (`--bg`, `--text`, `--accent-blue`, `--shadow-soft`, `--radius-card` and so on). Change them there to restyle the whole site.
- **Font:** [Nunito](https://github.com/googlefonts/nunito), bundled in `assets/fonts/` (SIL Open Font License), with Figtree and Rubik as fallbacks.
- **Colour sparingly:** blue is used only for the main button. Everything else is neutral (the logo is a single line in the text colour), so the cover images carry the colour.
- **Funding ticker:** three rows of pills that loop slowly in alternating directions, built with CSS animation. Hover over a row to pause it.
- **Cover images** are painted by code (`UD.cover` in `assets/js/core.js`): each company gets a landscape, seascape, lake, cloudy sky, rolling hills or colour field from a hand-picked palette, with brushy edges and a little grain. Set `image` on a startup to use your own picture instead.
- **Accessibility:** soft blue focus rings for keyboard users, and if your system asks for reduced motion the ticker stops and becomes a row you can scroll.

---

## Quick start

If you already have the folder on your computer:

- **Nothing installed?** Double-click **`index.html`**. That's it.
- **Have Node.js?** Open a terminal in the folder and run:

  ```bash
  npm start
  ```

  Then open <http://localhost:3000>. There is **no `npm install` step**: the project has zero dependencies.

The rest of this guide assumes a brand-new computer with nothing installed.

---

## Step-by-step setup on a brand-new computer

### Step 1: Get the project files

You need a copy of this folder on the computer. Pick **one** of these options.

#### Option A: Download a ZIP (no tools needed, easiest)

1. Open the repository page in a web browser: <https://github.com/Romold/UptoDate>
   - The repository is private, so sign in to a GitHub account that has access.
2. Make sure you're on the branch that contains these files. If the branch drop-down near the top-left doesn't show them, choose **`claude/eloquent-euler-ipgllu`**.
3. Click the green **Code** button, then **Download ZIP**.
4. Unzip it:
   - **Windows:** right-click the ZIP, choose **Extract All…**, then **Extract**.
   - **macOS:** double-click the ZIP.
   - **Linux:** right-click and choose **Extract Here**, or run `unzip UptoDate-*.zip` in a terminal.
5. You now have a folder (for example `UptoDate-main`) containing `index.html`. **Use the extracted folder**, not the inside of the ZIP preview. Windows can show ZIP contents without extracting them, and the site won't load properly from there.

#### Option B: Clone with Git (handy if you'll update it later)

1. Install Git:
   - **Windows:** download it from <https://git-scm.com/download/win> and run the installer with the default options. Or, in PowerShell:

     ```bash
     winget install --id Git.Git -e
     ```

   - **macOS:** open **Terminal** and run the command below. If Git isn't installed, macOS offers to install it.

     ```bash
     git --version
     ```

   - **Ubuntu / Debian Linux:**

     ```bash
     sudo apt update && sudo apt install -y git
     ```

   - **Fedora Linux:**

     ```bash
     sudo dnf install -y git
     ```

2. Clone the repository (you'll be asked to sign in to GitHub, because it is private):

   ```bash
   git clone -b claude/eloquent-euler-ipgllu https://github.com/Romold/UptoDate.git
   ```

3. Move into the folder:

   ```bash
   cd UptoDate
   ```

   If these files have since been merged into the main branch, you can leave out `-b claude/eloquent-euler-ipgllu`.

---

### Step 2: Open the site with nothing installed

Double-click **`index.html`** in the folder. It opens in your default browser and everything works: the ticker, filters and search, profiles, the join dialog and the submit form.

**One small limitation:** when a page is opened straight from a file, some browsers won't keep filters in the address bar, so you can't copy a link to a filtered view. The local server in Step 3 fixes that, and it's also closer to how the site behaves once it's online.

Use an up-to-date browser: Chrome, Edge, Firefox or Safari from 2023 or later.

---

### Step 3 (recommended): Install Node.js and run the local server

`npm` comes bundled with Node.js, so installing Node.js gives you both.

#### 3.1 Install Node.js (choose the LTS version)

**Windows**

1. Go to <https://nodejs.org> and download the **LTS** installer (`.msi`).
2. Run it and click **Next** through the defaults. Keep **Add to PATH** ticked.
3. **Close and reopen** any terminal windows so they pick up the new install.

Or install it from PowerShell:

```bash
winget install OpenJS.NodeJS.LTS
```

**macOS**

1. Go to <https://nodejs.org> and download the **LTS** macOS installer (`.pkg`).
2. Open it and follow the prompts.

Or, if you use Homebrew:

```bash
brew install node
```

**Linux**

On Ubuntu or Debian, the simplest route:

```bash
sudo apt update && sudo apt install -y nodejs npm
```

On Fedora:

```bash
sudo dnf install -y nodejs npm
```

Any Node.js version from 14 upwards works. For the newest version, use the install instructions at <https://nodejs.org/en/download> (for example via `nvm`).

#### 3.2 Check that it worked

Open a **new** terminal and run each of these. Each should print a version number such as `v22.x.x` or `10.x.x`:

```bash
node -v
```

```bash
npm -v
```

If you see "not recognized" or "command not found", see [Troubleshooting](#troubleshooting).

#### 3.3 Open a terminal inside the project folder

- **Windows:** open the folder in File Explorer, click the address bar, type `cmd` and press **Enter**. Or right-click an empty area of the folder and choose **Open in Terminal**.
- **macOS:** in Finder, right-click the folder and choose **New Terminal at Folder**. If you don't see that option, open Terminal, type `cd ` (with a trailing space), drag the folder onto the window and press **Enter**.
- **Linux:** right-click inside the folder and choose **Open in Terminal**.

To confirm you're in the right place, the folder should contain `index.html` and `package.json`. You can list the files with `dir` on Windows or `ls` on macOS and Linux.

#### 3.4 Start the site

```bash
npm start
```

You'll see:

```text
  UptoDate is running at http://localhost:3000/
  Press Ctrl+C to stop.
```

Open <http://localhost:3000> in your browser. To stop the server, click the terminal window and press **Ctrl+C**.

Prefer to have the browser open for you?

```bash
npm run open
```

> **Do I need `npm install`?** No. The project has no dependencies, so there is nothing to download. Running `npm install` anyway is harmless; it just finishes instantly.

#### Double-click launchers

These do the same as `npm start` and open your browser. If Node.js isn't installed, they open `index.html` directly instead.

- **Windows:** double-click **`start-windows.bat`**.
- **macOS / Linux:** in a terminal inside the folder, run:

  ```bash
  sh start-mac-linux.sh
  ```

---

### Alternative: use Python instead of Node.js

Python ships with most macOS and Linux systems. On Windows, install it from <https://www.python.org/downloads/> and tick **Add python.exe to PATH**. Then, from inside the project folder:

**macOS / Linux**

```bash
python3 -m http.server 8000
```

**Windows**

```bash
py -m http.server 8000
```

Then open <http://localhost:8000>.

---

## Everyday commands

Run these from inside the project folder.

| Command | What it does |
| --- | --- |
| `npm start` | Serve the site at <http://localhost:3000> |
| `npm run open` | Same, and open your browser automatically |
| `npm run check` | Validate `assets/js/data.js` and check every page for broken local links |

To use a different port on macOS or Linux:

```bash
PORT=4000 npm start
```

The same in Windows PowerShell:

```bash
$env:PORT=4000; npm start
```

And in the Windows Command Prompt:

```bash
set PORT=4000 && npm start
```

If port 3000 is already busy, the server automatically tries 3001, 3002 and so on.

---

## Project structure

```text
UptoDate/
├── index.html            Explore: hero, funding ticker and startup gallery (home page)
├── startup.html          Startup profile         (startup.html?s=<slug>)
├── jobs.html             Jobs board
├── news.html             Funding rounds by month
├── investors.html        Investor directory
├── investor.html         Investor profile        (investor.html?i=<slug>)
├── submit.html           Submit-a-startup form
├── about.html            About, credits & sources
├── 404.html              "Page not found" page
├── manifest.json         App icons for phones' home screens
├── assets/
│   ├── css/styles.css    All styling; design tokens (colours, sizes, motion) at the top
│   ├── fonts/            Nunito font files + OFL.txt licence
│   ├── img/logo.svg      The logo artwork (the site shows an inline copy: LOGO in core.js)
│   ├── img/icon*.png, icon.svg, apple-touch-icon.png   Browser-tab and app icons made from it
│   ├── img/startups/     Website images of tracked startups (written by the tracker)
│   └── js/
│       ├── data.js       ← ALL CONTENT LIVES HERE (demo data until the tracker's first update)
│       ├── core.js       Shared helpers, header/footer, cover art, ticker, cards, filter sheet
│       └── pages/        One small script per page
├── data/
│   ├── tracker.json      The tracker's full record: every startup, round and source (written by the tracker)
│   ├── last-run.json     What the latest daily run did (written by the tracker)
│   └── overrides.json    Your hand corrections, applied on every update
├── pipeline/             The daily tracker (Node.js; only needed to update the data)
│   ├── run.mjs           Entry point: node run.mjs
│   ├── lib/              Feeds, polite fetching, Claude extraction, merging, images, data.js writer
│   └── test/             Tests on made-up feeds (npm test)
├── .github/workflows/update-data.yml   Runs the tracker every day and opens a pull request
├── scripts/check.js      Data and link validator (npm run check)
├── server.js             Zero-dependency local web server (npm start)
├── start-windows.bat     Double-click launcher for Windows
├── start-mac-linux.sh    Launcher for macOS / Linux
├── docs/                 Screenshots used in this README
├── package.json          npm scripts (the site itself has no dependencies)
├── README.md             This guide
└── SOURCES.md            Credits, sources log and originality notes
```

Why plain scripts instead of a framework? So the site keeps working when `index.html` is opened straight from disk. Browsers block JavaScript modules and `fetch()` on `file://` pages, so the data is a normal `<script>` and each page builds itself from it.

---

## Daily data updates

The site can fill itself with **real European startups and their funding rounds**. A small program in `pipeline/` reads startup news every morning, and a GitHub Actions workflow puts what it found in a pull request for you to review.

### What it does

1. **Reads news feeds.** It checks four sources:
   - [EU-Startups](https://www.eu-startups.com/): the funding category feed, and the main feed for launches only.
   - [Tech.eu](https://tech.eu/): its news sitemap, then the free article pages. Its robots.txt asks bots not to read `/feed/`, so the feed is not used.
   - [Trending Topics](https://www.trendingtopics.eu/): English posts only.
   - [Silicon Canals](https://siliconcanals.com/).

   Maddyness is left out: its feed has short French excerpts and some premium posts. Members-only EU-Startups posts (CLUB) and anything behind a paywall are skipped.
2. **Filters cheaply first.** Headlines that aren't about funding or a launch are skipped before any AI call.
3. **Extracts facts with Claude.** Each remaining article goes to the Claude API with a fixed JSON schema. The schema covers name, one-line description, round type, amount, currency, investors, HQ city and country, sector, date and source. There are no per-site scraping rules.
4. **Keeps Europe only.** A deal is kept only when the company is a startup headquartered in Europe: the EU, Norway, Iceland, Liechtenstein, the UK, Switzerland, the Western Balkans, Ukraine, Moldova, Monaco, Andorra or San Marino. Turkey and Israel are not included, and the list is `EUROPE` in `pipeline/lib/config.mjs`. Product news is kept only when a new startup leaves stealth or launches its first product. Every dropped deal is listed in the pull request with the reason.
5. **Merges duplicates.** Two reports are the same startup when they share a website or the same name in the same country. They are the same round when the stage fits, the dates are within 45 days and the amounts agree within 25% in euros. Each round keeps every source link.
6. **Writes descriptions fresh.** Descriptions are checked against the article for copied phrases of six or more words. One that copies gets rewritten once; if it still copies, it is replaced by a plain line such as "Climate & Energy startup from Lisbon".
7. **Takes a website picture.** Each new startup with a website gets a homepage screenshot from a headless browser, saved as a small WebP in `assets/img/startups/`. If the screenshot comes out blank, the site's own share image is used. Cookie banners are hidden, never clicked. Pages showing a bot check or CAPTCHA, and pages that don't show the company's name, are skipped.
8. **Rebuilds `assets/js/data.js`** in the same shape the site already reads, with `live: true`. Pages then switch their wording from demo to live, show amounts in the currency of the announcement (€, £, $ …) and add up totals in euros at [European Central Bank](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html) rates.

**Being polite to the sites it reads.**
- The program identifies itself as `UptoDateBot/1.0`, plus your contact if you set one.
- It follows robots.txt everywhere, including each redirect and Crawl-delay.
- It waits at least 5 seconds between requests to the same site.
- It opens at most 8 article pages per news site per run and sends at most 40 articles to Claude per run.
- It never retries a block, a CAPTCHA or a paywall. A source that fails is logged and skipped.

### Set it up (once)

1. **Add your Claude API key.** In the repository, go to **Settings → Secrets and variables → Actions → New repository secret**. Name it `ANTHROPIC_API_KEY` and paste a key from the [Claude Console](https://platform.claude.com/). Until the key is set, the daily run stops at the start with a warning and changes nothing.
2. **(Recommended) Say who runs the crawler.** On the **Variables** tab of the same page, add `CRAWLER_CONTACT` with a web page or email address where site owners can reach you. It's added to the crawler's user agent. Without it, the crawler sends only `UptoDateBot/1.0`.
3. **Let the workflow open pull requests.** Go to **Settings → Actions → General → Workflow permissions**, tick **Allow GitHub Actions to create and approve pull requests**, then **Save**.
4. **Run the first fill.** Open the **Actions** tab and choose **Update startup data**, then **Run workflow**. Set **backfill_pages** to `4` and start it. That reads the last 4 pages of the EU-Startups funding feed (about 40 articles) as well as the newest news. It can take up to an hour: after 45 minutes the run stops sending articles to Claude and leaves the rest for the next day.

After that it runs by itself every day at 05:17 UTC. (In a public repository, GitHub pauses scheduled workflows after 60 days without any activity in the repository. If that happens, open **Actions → Update startup data** and choose **Enable workflow**.)

### Review and publish

- The workflow keeps **one pull request** open, called "Startup data updates", from the `data-updates` branch into the repository's default branch. Each day it adds that day's finds to the pull request. When a run finds something, it also leaves a comment listing the new startups and rounds, what was left out and why, and the API cost.
- **Merge** the pull request to publish. **Close** it to throw the changes away; the next run starts again from the default branch.
- Don't commit to `data-updates` by hand: it is rebuilt every day.
- Would you rather skip the review? Add the variable `UPDATE_MODE` with the value `commit`, and the workflow commits straight to the default branch instead.

### Fix or hide an entry

Edit **`data/overrides.json`** on the default branch. The next update applies it, and so does a rebuild on your computer.

```json
{
  "hide": ["some-startup-slug"],
  "startups": { "lumora": { "tagline": "Better words, by hand", "city": "Porto" } },
  "investors": {},
  "add": { "startups": [], "investors": [] }
}
```

- `hide` takes slugs of startups to leave off the site. They stay in `data/tracker.json`, so they aren't added again.
- `startups` and `investors` replace fields by slug. `null` removes a field: `"image": null` takes a startup's website picture off the site.
- `add` takes whole entries the tracker missed, in the `data.js` shape. The **Submit a startup** page writes these for you.

Don't edit `assets/js/data.js` or `data/tracker.json` by hand once the tracker is running: the next update rewrites them.

### What it costs

- **Claude API:** each article is one call, with a second call when a description needs rewriting. The model and effort level are set in `pipeline/lib/config.mjs` (`MODEL` and `EFFORT`, low by default). Each run's comment shows the tokens used and an estimated cost. To use another model, add the variable `TRACKER_MODEL` with a model id.
- **GitHub Actions:** probably 10–20 minutes a day (an estimate; each run's log shows the real time). Public repositories pay nothing for Actions; private ones use their monthly free minutes.
- **Repository size:** each website image is roughly 20–40 KB.

### Run it on your own computer

You need [Node.js](https://nodejs.org/) 22 or newer. From the project folder:

```bash
cd pipeline
```

```bash
npm ci
```

```bash
npx playwright install chromium
```

Sign in to Claude with `ant auth login` (Anthropic's `ant` command-line tool), or set `ANTHROPIC_API_KEY` in your terminal. Then:

| Command | What it does |
| --- | --- |
| `node run.mjs --dry-run` | Read the feeds and extract, but write nothing |
| `node run.mjs` | A normal daily run |
| `node run.mjs --backfill 4` | Also read 4 older pages of the EU-Startups funding feed |
| `node run.mjs --no-images` | Skip the website pictures |
| `node run.mjs --regenerate` | Only rebuild `assets/js/data.js` from `data/tracker.json` and `data/overrides.json` (no network, no Claude, and it works without `npm ci`) |
| `npm test` | Run the tracker's tests (made-up feeds, no network, no Claude) |

Run `npm run check` from the project folder afterwards to validate the result.

> If you're behind a corporate proxy, Node.js ignores the usual proxy settings unless you also set `NODE_USE_ENV_PROXY=1`.

---

## Replacing the demo data

> Using the daily tracker? Then you don't edit `data.js` yourself: see [Daily data updates](#daily-data-updates). The generated file explains its live format in the comment at its top: amounts in the original currency, sources on every round, and so on. This section covers editing the demo data by hand.

All content is in **`assets/js/data.js`**. Each startup looks like this:

```js
{
  slug: "lumenloop",                 // used in the URL: startup.html?s=lumenloop
  name: "Lumenloop",
  industry: "ai",                    // must match an industry slug
  city: "San Francisco",             // must be in the `cities` map
  founded: 2025,
  team: 14,
  color: "#6d4aff",                  // brand colour for the small company icon
  domain: "lumenloop.example",       // a real domain becomes a working "Visit" button
  featured: true,                    // optional: shows a yellow "★ Featured" badge
  image: "assets/img/lumenloop.jpg", // optional: your own cover image (about 1.9:1); otherwise one is painted
  tagline: "Test harness for teams shipping AI agents",
  about: "Two or three sentences in your own words…",
  tags: ["Agents", "LLM evaluation"],
  founders: [["Maya Okafor", "CEO"], ["Theo Lindqvist", "CTO"]],
  rounds: [
    // [stage, amount in US$ millions, "YYYY-MM-DD", [investor slugs, lead first]]
    ["Seed", 6.5, "2026-12-08", ["parallel-studio", "northbeam"]]
  ],
  jobs: [
    // [title, department, location, "Remote" | "Hybrid" | "On-site"]
    ["Founding Engineer", "Engineering", "San Francisco", "On-site"]
  ]
}
```

Investors, industries and cities are defined at the top of the same file. After editing, run:

```bash
npm run check
```

It reports problems such as unknown investor slugs, bad dates or duplicate slugs, and tells you exactly which entry is wrong. The **Submit a startup** form generates entries in this format, ready to paste.

When you switch to real companies:

- Only publish funding information that has been publicly announced, and keep a note of where each fact came from.
- Write descriptions in your own words. Don't copy them from company websites or other directories.
- Update the `updated` date at the top of the file, and add `live: true` next to it. The site then drops its fictional-data wording (in the footer, on the home page and on the About page).
- For real logos and photos, add the files under `assets/img/`, point each startup's `image` at them, and credit them in `SOURCES.md` and on the About page.

---

## Putting the site online

Because it's a static site, any static host works. You upload the folder as it is, with no build command.

- **GitHub Pages:** in the repository, go to **Settings → Pages**, choose **Deploy from a branch**, pick your branch and the `/ (root)` folder, and save. After a minute the site is live at the address GitHub shows.
- **Netlify Drop:** go to <https://app.netlify.com/drop> and drag the project folder onto the page.
- **Any web server** (Apache, Nginx, a shared host): upload all the files, keeping the same folder structure.

Before publishing publicly, read the checklist in [SOURCES.md](SOURCES.md#before-you-publish).

---

## Troubleshooting

**`'node' is not recognized…` (Windows) or `node: command not found` (macOS/Linux)**
Node.js isn't installed, or the terminal was opened before installing it. Close every terminal window, open a new one and try `node -v` again. On Windows, if it still fails, rerun the installer and make sure **Add to PATH** is ticked.

**PowerShell says "running scripts is disabled on this system" when running `npm`**
Use the **Command Prompt** (`cmd`) instead. Or allow local scripts for your user, once:

```bash
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

**`npm start` says "Missing script: start" or "Could not read package.json"**
You're not in the project folder. Use `cd` to move into the folder that contains `package.json` (see [step 3.3](#33-open-a-terminal-inside-the-project-folder)).

**The page looks unstyled or blank, or the font looks different**
Make sure you extracted the whole ZIP and the `assets` folder (including `assets/fonts`) sits next to `index.html`. Then hard-refresh the browser with Ctrl+F5, or Cmd+Shift+R on a Mac.

**The funding rows don't move**
Your system is set to reduce motion, so the site keeps them still on purpose. You can still scroll each row sideways. To see the animation, turn off **Reduce motion** on macOS (System Settings → Accessibility → Display) or turn on **Animation effects** on Windows 11 (Settings → Accessibility → Visual effects).

**Port 3000 is already in use**
The server moves to the next free port by itself and prints the address. To choose a port yourself, see [Everyday commands](#everyday-commands).

**macOS won't run `start-mac-linux.sh` by double-clicking**
That's expected. Run it from Terminal with `sh start-mac-linux.sh`, or just use `npm start`.

**I want to view the site on my phone (same Wi-Fi)**
Start the server so other devices can reach it, then visit `http://<your-computer's-IP>:3000` on the phone. On macOS or Linux:

```bash
HOST=0.0.0.0 npm start
```

In Windows PowerShell:

```bash
$env:HOST="0.0.0.0"; npm start
```

**My submissions disappeared**
They're stored in your browser's local storage. Clearing browsing data, using a private window or switching browsers starts you fresh.

---

## Making the demo features real

These parts are deliberately demo-only, because the site has no back end:

- **"Join for free" dialog:** checks the email address and shows a thank-you message, but sends and stores nothing. To make it real, point the form (`join-form` in `assets/js/core.js`) at an email provider's signup form or API.
- **Submit form:** keeps submissions in the visitor's browser and generates a `data.js` entry. To collect submissions from others, connect it to a form service or your own API.
- **Job listings:** illustrative, with no application flow. Real listings would link to each company's careers page.

---

## Credits, originality and AI disclosure

- **Inspiration:** the idea of a visual showcase of startups that have just raised, with investor, jobs and funding-update sections, was inspired by [startups.gallery](https://startups.gallery/). UptoDate is independent and not affiliated with it. No text, images, code or data were copied from it. The site couldn't even be opened from the environment where this project was built.
- **Visual style:** follows a written style brief supplied by the project owner (colours, type sizes, spacing, radii and layout), implemented in this project's own code.
- **Font:** [Nunito](https://github.com/googlefonts/nunito) by the Nunito Project Authors, self-hosted from the [Fontsource](https://fontsource.org/fonts/nunito) package `@fontsource-variable/nunito` 5.3.1, under the SIL Open Font License 1.1 (`assets/fonts/OFL.txt`).
- **Logo:** a line mark supplied by the project owner (`assets/img/logo.svg`). The file's embedded Content Credentials (C2PA) record that Claude provided it and may have created or edited it.
- **News sources for the live data:** [EU-Startups](https://www.eu-startups.com/), [Tech.eu](https://tech.eu/), [Trending Topics](https://www.trendingtopics.eu/) and [Silicon Canals](https://siliconcanals.com/). Every round links to the reports it came from. Exchange rates come from the [European Central Bank](https://www.ecb.europa.eu/). Website pictures are screenshots of each company's own homepage, or the share image the company publishes for its site.
- **Everything else** was made for this project: the name, copy, sample data, painted cover images, company icons and interface icons.
- **AI assistance:** the code, copy, artwork generator and sample data were drafted with an AI coding assistant (Claude, by Anthropic) following the project owner's instructions, style brief and plagiarism-avoidance checklist. In live mode, the facts on each startup page are extracted from the credited news reports by Claude, and its descriptions are written by Claude and checked for copied phrases. The site says so on the About page and on each startup page. Review it yourself, and run the copy through a similarity checker, before publishing.

The full sources log, with URLs and access dates, is in **[SOURCES.md](SOURCES.md)**.

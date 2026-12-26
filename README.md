# UptoDate

A calm, hand-picked gallery of startups that have just raised money. Browse what each company builds, who backed it and where it is hiring.

![The UptoDate Explore page: headline, funding ticker and startup cards](docs/screenshot-gallery.jpg)

- **Soft and friendly design.** Neutral surfaces, rounded shapes, very soft shadows and plenty of white space. The colour comes from painted cover images.
- **Plain HTML, CSS and JavaScript.** No framework, no build step, no dependencies.
- **Real European startups on Explore.** A small Rust backend reads [EU-Startups' funding news](https://www.eu-startups.com/category/fundin/) each time you run `npm start`, and the Explore page shows those startups as cards. See [The EU-Startups backend](#the-eu-startups-backend-rust).
- **Works offline.** The font is bundled. Only the Explore page's EU-Startups cards reach out, for their pictures; offline they fall back to painted covers.
- **Opens anywhere.** Double-click `index.html`, or run the built-in local server.

> **Heads-up: most of the content is fictional.** Every startup, founder, investor, job and funding round in the demo data was invented for this project, so no real company is misrepresented. The exception is the Explore page when the site runs with `npm start`: its cards are real startups from EU-Startups' funding news, each credited and linked to its article. See [Replacing the demo data](#replacing-the-demo-data) to use real listings elsewhere, and [SOURCES.md](SOURCES.md) for credits and the originality notes.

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
6. [The EU-Startups backend (Rust)](#the-eu-startups-backend-rust)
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
| **Explore** (`index.html`) | The gallery. A headline, three slowly scrolling rows of recent funding rounds, then a grid of company cards, each with a cover image, name, one-line description and a meta line such as "AI · Seed · Onsite · Based in San Francisco". With `npm start` the cards are real startups from EU-Startups' funding news (picture, name, headline, round, amount and place), each linking to its article. |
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

  If [Rust](#install-rust) is installed too, `npm start` also refreshes the Explore page from EU-Startups (see [The EU-Startups backend](#the-eu-startups-backend-rust)). Without Rust, the site uses the cards saved in `data/eu-startups.txt`.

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
| `npm start` | Serve the site at <http://localhost:3000>, and refresh the Explore cards from EU-Startups if Rust is installed |
| `npm run open` | Same, and open your browser automatically |
| `npm start -- --no-fetch` | Serve the site without running the backend |
| `npm run fetch-data` | Only refresh `data/eu-startups.txt` from EU-Startups (needs Rust) |
| `npm run check` | Validate `assets/js/data.js` and `data/eu-startups.txt`, and check every page for broken local links |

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
│   └── js/
│       ├── data.js       ← ALL CONTENT LIVES HERE (demo data)
│       ├── core.js       Shared helpers, header/footer, cover art, ticker, cards, filter sheet
│       └── pages/        One small script per page
├── data/
│   ├── eu-startups.txt   The Explore page's cards, written by the backend (you can edit it by hand)
│   └── logos-report.md   Which logo each card got, and which need a manual check
├── assets/img/logos/     Startup logos for the cards (scripts/fetch-logos.mjs)
├── backend/              The EU-Startups backend, in Rust (run by npm start)
│   ├── Cargo.toml        Its name and the libraries it uses
│   └── src/              main.rs runs the steps; feed, listing, extract, sheet, images, http, robots
├── scripts/check.js      Data and link validator (npm run check)
├── server.js             Zero-dependency local web server (npm start); also starts the backend
├── start-windows.bat     Double-click launcher for Windows
├── start-mac-linux.sh    Launcher for macOS / Linux
├── docs/                 Screenshots used in this README
├── package.json          npm scripts (no npm dependencies)
├── README.md             This guide
└── SOURCES.md            Credits, sources log and originality notes
```

Why plain scripts instead of a framework? So the site keeps working when `index.html` is opened straight from disk. Browsers block JavaScript modules and `fetch()` on `file://` pages, so the data is a normal `<script>` and each page builds itself from it.

---

## The EU-Startups backend (Rust)

`npm start` does two things at once:

1. It serves the site, straight away.
2. It runs a small program in `backend/`, written in Rust. The program reads EU-Startups' funding news at <https://www.eu-startups.com/category/fundin/> and writes the Explore page's cards to **`data/eu-startups.txt`**.

The Explore page reads that file. While it's open, it checks the file every few seconds for five minutes, so it updates itself when the backend finishes. There is nothing to click and no real-time connection: the data changes only when you start the site, or run `npm run fetch-data`.

You'll see the backend's progress in the same terminal, marked `[backend]`:

```text
  [backend] Reading EU-Startups funding news as UptoDateBot/1.0
  [backend]   feed page 1: 10 articles
  [backend]   listing page 1: 19 thumbnails
  [backend] Wrote 17 cards to …/data/eu-startups.txt (3 new). 14 of 17 have a picture …
  [backend] Done. An open Explore page updates itself within a few seconds.
```

### What it collects

For each funding story it writes one card: the company's name, the article's headline, an industry (guessed from keywords), the round (Seed, Series A…), the amount and currency, the city and country, the date, a picture, the company's website and the link to the article. The fields are worked out with plain rules from EU-Startups' house style, with no AI:
- the company appears in bold, linked to its website, in the first sentence;
- posts are tagged "Spain-Startups" and so on;
- the first sentence says "Barcelona-based";
- the headline gives the amount. Valuations are ignored.

Stories that aren't one startup's round, such as weekly round-ups, investors raising a fund or funding calls, are left out, and the run says which ones and why. The rules can misread an unusual story, so treat the cards as a starting point and check the article before relying on a figure.

**Pictures** come from EU-Startups' listing page: the `data-img-url` thumbnail each story shows there. If EU-Startups doesn't serve the listing page to the backend (it sometimes shows a "Just a moment…" bot check), or a story isn't on it, the card uses the share image from the company's own website instead, and otherwise a painted cover. The pictures aren't downloaded: the cards show them from where they're published, and credit EU-Startups.

**Being polite.**
- The backend reads EU-Startups' public RSS feed for the articles, and the listing page only for its thumbnails.
- It follows each site's robots.txt, says who it is (`UptoDateBot/1.0`), waits 5 seconds between requests to the same site, and reads two pages of each by default.
- It never works around a bot check, a CAPTCHA or a paywall. If a site blocks it, that step is skipped and the run says so.
- To add a contact address to the user agent, set `CRAWLER_CONTACT`. On macOS or Linux, for example:

  ```bash
  CRAWLER_CONTACT=you@example.com npm start
  ```

### The cards file

`data/eu-startups.txt` is plain text: one block of `field: value` lines per card, with a blank line between cards. The comment at the top lists every field. You can fix or delete a card by hand. On the next run the backend keeps the cards that are already in the file as they are, adds new stories, and fills in missing pictures. It keeps the newest 100 cards.

```text
name: Earendil
description: Lord of the Rings-inspired Earendil raises €23 million for open-source AI agents
industry: ai
stage: Seed
amount: 23
currency: EUR
city: Vienna
country: Austria
date: 2026-12-22
image: https://www.eu-startups.com/wp-content/uploads/2026/12/….png
image_source: EU-Startups
website: https://earendil.com/
link: https://www.eu-startups.com/2026/12/lord-of-the-rings-inspired-earendil-raises-e23-million-for-open-source-ai-agents/
source: EU-Startups
```

`image_source: not found` means the company's website had no share image, so that card isn't looked up again. Clear the field to try again. Run `npm run check` after editing to catch typos.

### Install Rust

The backend needs Rust once per computer. Without it, `npm start` still serves the site, with the cards already in `data/eu-startups.txt`.

- **Windows:** download and run `rustup-init.exe` from <https://rustup.rs>, and accept the defaults. If it offers to install the Visual Studio C++ build tools, say yes: Rust needs them to build programs. Or, in PowerShell:

  ```bash
  winget install --id Rustlang.Rustup -e
  ```

- **macOS:** install Apple's command-line tools first (skip this if you already have them):

  ```bash
  xcode-select --install
  ```

  Then install Rust:

  ```bash
  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
  ```

- **Ubuntu / Debian Linux:** install a C compiler first, then Rust:

  ```bash
  sudo apt install build-essential
  ```

  ```bash
  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
  ```

Close the terminal and open a new one, then check it worked:

```bash
cargo --version
```

The first `npm start` after installing builds the backend before it runs. That takes about a minute (longer on older computers), and the site is already up while it does. Later starts take a few seconds.

### Run it on its own

```bash
npm run fetch-data
```

Options go after `--`. For example, to read three pages of the feed (30 stories):

```bash
npm run fetch-data -- --pages 3
```

`npm run fetch-data -- --help` lists them all. The backend's own tests run from the `backend` folder:

```bash
cd backend
```

```bash
cargo test
```

### Startup logos on the cards (one-time script)

`scripts/fetch-logos.mjs` swaps each card's picture for the startup's own logo, saved in `assets/img/logos/`. It works in three steps:

1. It reads each card's EU-Startups article to find the startup's website, never guessing one.
2. It opens that website in a headless browser and finds the logo in its header. If there's none, it tries the site's structured data, then its app icon or favicon.
3. It downloads the logo and points the card at it.

The card shows the whole logo, centred, on a light box, or a dark one for white logos (the `image_bg` field). Cards it can't do keep their picture and are listed in `data/logos-report.md`, with the reason.

It needs Playwright, which the site itself doesn't:

```bash
npm install --no-save playwright
```

```bash
npx playwright install chromium
```

```bash
node scripts/fetch-logos.mjs
```

It only does cards that don't have a logo yet, so run it again after `npm start` has added new stories. `--only "Name,Name"` and `--limit 5` try a few cards first, and `--force` redoes cards that already have a logo.

**Opened from disk instead?** If you double-click `index.html`, the browser won't let the page read `data/eu-startups.txt` (`file://` pages can't load files), so Explore shows the demo gallery. Use `npm start` to see the EU-Startups cards.

---

## Replacing the demo data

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
- Update the `updated` date at the top of the file. Remove the "Demo data · fictional companies" pill above the headline in `index.html` (search for `hero-note`) and the fictional-data sentence in the footer in `assets/js/core.js` (search for `footer-note`).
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

**The terminal says `[backend] Rust (cargo) is not installed`**
The site still works, with the cards already saved in `data/eu-startups.txt`. To refresh them from EU-Startups, [install Rust](#install-rust), open a new terminal and run `npm start` again.

**The Explore page shows the demo startups, not EU-Startups'**
Explore reads `data/eu-startups.txt` only when the site runs with `npm start` (or another local server). Opened by double-clicking `index.html`, it shows the demo gallery. If `[backend]` lines in the terminal mention an error, the cards file was left as it was; run `npm run fetch-data` to try again.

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
- **EU-Startups:** the Explore page's cards come from [EU-Startups' funding news](https://www.eu-startups.com/category/fundin/): its headlines, article links, dates and story pictures, credited ("via EU-Startups") and linked on every card. Where EU-Startups' picture isn't available, the card shows the share image from the company's own website. UptoDate is not affiliated with EU-Startups.
- **Everything else** was made for this project: the name, copy, sample data, painted cover images, company icons and interface icons.
- **AI assistance:** the code, copy, artwork generator and sample data were drafted with an AI coding assistant (Claude, by Anthropic) following the project owner's instructions, style brief and plagiarism-avoidance checklist. Review it yourself, and run the copy through a similarity checker, before publishing.

The full sources log, with URLs and access dates, is in **[SOURCES.md](SOURCES.md)**.

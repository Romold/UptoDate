# UptoDate

A calm, hand-picked gallery of startups that have just raised money. Browse what each company builds, who backed it and where it is hiring.

![The UptoDate Explore page: headline, funding ticker and startup cards](docs/screenshot-gallery.jpg)

- **Soft and friendly design.** Neutral surfaces, rounded shapes, very soft shadows and plenty of white space. The colour comes from painted cover images.
- **Plain HTML, CSS and JavaScript.** No framework, no build step, no dependencies.
- **Works offline.** The font is bundled and the site makes no network requests.
- **Opens anywhere.** Double-click `index.html`, or run the built-in local server.

> **Heads-up: the content is fictional.** Every startup, founder, investor, job and funding round in the demo data was invented for this project, so no real company is misrepresented. See [Replacing the demo data](#replacing-the-demo-data) to use real listings, and [SOURCES.md](SOURCES.md) for credits and the originality notes.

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
6. [Replacing the demo data](#replacing-the-demo-data)
7. [Putting the site online](#putting-the-site-online)
8. [Troubleshooting](#troubleshooting)
9. [Making the demo features real](#making-the-demo-features-real)
10. [Credits, originality and AI disclosure](#credits-originality-and-ai-disclosure)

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
│   └── js/
│       ├── data.js       ← ALL CONTENT LIVES HERE (demo data)
│       ├── core.js       Shared helpers, header/footer, cover art, ticker, cards, filter sheet
│       └── pages/        One small script per page
├── scripts/check.js      Data and link validator (npm run check)
├── server.js             Zero-dependency local web server (npm start)
├── start-windows.bat     Double-click launcher for Windows
├── start-mac-linux.sh    Launcher for macOS / Linux
├── docs/                 Screenshots used in this README
├── package.json          npm scripts (no dependencies)
├── README.md             This guide
└── SOURCES.md            Credits, sources log and originality notes
```

Why plain scripts instead of a framework? So the site keeps working when `index.html` is opened straight from disk. Browsers block JavaScript modules and `fetch()` on `file://` pages, so the data is a normal `<script>` and each page builds itself from it.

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
- **Everything else** was made for this project: the name, copy, sample data, painted cover images, company icons and interface icons.
- **AI assistance:** the code, copy, artwork generator and sample data were drafted with an AI coding assistant (Claude, by Anthropic) following the project owner's instructions, style brief and plagiarism-avoidance checklist. Review it yourself, and run the copy through a similarity checker, before publishing.

The full sources log, with URLs and access dates, is in **[SOURCES.md](SOURCES.md)**.

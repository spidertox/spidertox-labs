<div align="center">

<img src="assets/logo-3d.webp" alt="SpiderTox Labs logo" width="180" />

# SpiderTox Labs

### We don't chase the future. We spin it.

**Developer tools that fit in your pocket.**

[![Telegram](https://img.shields.io/badge/Telegram-Announcements-2CA5E0?style=for-the-badge&logo=telegram&logoColor=white)](https://t.me/spidertoxlabs)
[![Discord](https://img.shields.io/badge/Discord-Community-5865F2?style=for-the-badge&logo=discord&logoColor=white)](https://discord.gg/TvtxRqtPv)
[![GitHub](https://img.shields.io/badge/GitHub-spidertox-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/spidertox)

</div>

---

## About

SpiderTox Labs builds developer tools, especially coding on a phone. Our flagship product, **Intelli**, is a coding workspace for Android — AI coding agents, a Linux terminal, an editor, and the tools around them, all in your pocket.

We build in the open and publish the source. No fake users, no fake clients, no fake awards — just real tools, honest status, and steady releases.

This repository contains the official **SpiderTox Labs website**: a fast, static, animated site with a liquid-glass UI, a live Intelli phone preview, screenshot lightbox, repository filters, and opt-in mobile 3D tilt effects.

## Products

### Flagship

| Product | What it is |
| --- | --- |
| [**Intelli**](https://github.com/spidertox/Intelli) | AI coding workspace for Android — coding agents, terminal, editor, and browser tools on your phone. |
| [**Intelli for VS Code**](https://github.com/spidertox/Intelli-vscode-extension) | Intelli integration for Visual Studio Code. |
| [**Intelli Browser Bridge**](https://github.com/spidertox/Intelli-browser-extension) | Chrome extension that connects your browser to Intelli. |

### Ecosystem

| Product | What it is |
| --- | --- |
| [**Intelli Plugins**](https://github.com/spidertox/Intelli-plugins) | Plugins that extend Intelli. |
| [**Intelli Pets**](https://github.com/spidertox/Intelli-pets) | Companion pets for the Intelli workspace. |
| [**Intelli Mini Apps**](https://github.com/spidertox/Intelli-mini-apps) | Small apps that run inside Intelli. |
| [**Intelli Languages**](https://github.com/spidertox/Intelli-languages) | Language support for Intelli. |

### Companion tools

| Product | What it is |
| --- | --- |
| [**Intelli Termux:X12**](https://github.com/spidertox/Termux-x12) | X11 display companion for the Intelli terminal. |
| [**Intelli Termux:API**](https://github.com/spidertox/Termux-api) | Android device API access from the terminal. |
| [**Intelli Bootstrap**](https://github.com/spidertox/Termux-botstrap) | Bootstrap packages for the Intelli Linux environment. |

> Companion tools build on the upstream [Termux](https://termux.dev) projects — full credit and licenses belong to their original authors.

### Labs

| Product | What it is |
| --- | --- |
| [**KSHANA (क्षण)**](https://github.com/spidertox/kshana) | A fast, symbol-based programming language designed exclusively for AI coding agents. It compiles to native binaries and is built in the open. **Status: experimental and still maturing — not yet proven in production.** |

## Tech stack

The website is intentionally simple and dependency-free:

- **HTML** — semantic page structure, Open Graph metadata, accessible tabs & lightbox (`index.html`, `404.html`)
- **CSS** — consolidated dark poster + liquid-glass design system (`style.css`)
- **JavaScript** — lightweight interactions, phone demo, synced console, lightbox, repo filters, Live Search & Share Bloom, hero-only throttled web canvas, and opt-in tilt (`script.js`)
- **SEO & structured data** — absolute Open Graph card (`https://spidertox-labs.pages.dev/assets/og-card.jpg`), canonical URL, and JSON-LD linking SpiderTox Labs, Krishna, Intelli, and real Hacker News / DEV.to / Reddit posts
- **Assets** — optimized, metadata-stripped WebP/PNG images and a 1200×630 social preview card (`assets/`)
- **Hosting config** — security and caching headers for Cloudflare Pages (`_headers`)

No framework, no build step, no tracking scripts.

## Project structure

```text
spidertox-labs/
├── index.html      # Main page structure, SEO & Open Graph tags
├── style.css       # Design system, dark poster + liquid-glass UI
├── script.js       # Lightweight interactions, Live Search, Share Bloom & tilt
├── 404.html        # Custom 404 page
├── _headers        # Cloudflare Pages security & cache headers
├── .github/workflows/deploy.yml  # Auto-deploy to Cloudflare Pages on push to main
├── assets/         # Optimized WebP artwork, favicons, screenshots, OG card
└── README.md       # You are here
```

## Run locally

Serve the folder with any static server:

```bash
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## Deploy (Cloudflare Pages)

Live at **<https://spidertox-labs.pages.dev/>** via GitHub Actions (`.github/workflows/deploy.yml`). Pushing to `main` stages only public site files into `_site/` and deploys automatically using repo secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

## Community

- 📢 **Telegram** — release announcements: <https://t.me/spidertoxlabs>
- 💬 **Discord** — questions, bug reports, and feedback: <https://discord.gg/TvtxRqtPv>

## Status & honesty

- This website is a work in progress and changes often.
- Product descriptions reflect what actually exists today; experimental work (like KSHANA) is labelled as experimental.
- Download links point to real GitHub releases.

## License

No license has been declared for this website repository yet, so all rights are reserved by default. Individual products have their own licenses in their own repositories — please check there before reuse.

---

<div align="center">

**SpiderTox Labs** — Developer tools that fit in your pocket.

*We don't chase the future. We spin it.*

</div>

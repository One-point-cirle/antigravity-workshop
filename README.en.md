<div align="center">

<img src="./assets/logo.svg" alt="Antigravity Plugin Workshop Icon" width="84" height="84" />

# Antigravity Plugin Workshop

A Steam-Workshop-style native side-pane plugin marketplace, semantic GitHub explorer, and subscription manager for **Google Antigravity**.<br>
Zero LLM token local engine, interactive visual telemetry dashboard, CN↔EN semantic search with sanitization, in-sidebar README translation, and one-click install.

[![Version](https://img.shields.io/badge/release-v2.0.0-91adff?style=flat-square&labelColor=252936)](https://github.com/One-point-cirle/antigravity-workshop/releases)
[![Platforms](https://img.shields.io/badge/host-Windows%20%7C%20macOS%20%7C%20Linux-83d8b9?style=flat-square&labelColor=252936)](#quick-install)
[![Architecture](https://img.shields.io/badge/architecture-Native%20Sidecar%20%C2%B7%20Zero%20Patch-c5a0ff?style=flat-square&labelColor=252936)](#architecture--development)
[![Runtime](https://img.shields.io/badge/runtime-0%20LLM%20Token%20%C2%B7%20Zero%20Deps-f2b880?style=flat-square&labelColor=252936)](#quick-install)
[![License](https://img.shields.io/badge/license-MIT-d4d9e6?style=flat-square&labelColor=252936)](./LICENSE)

[Core Features](#core-features) · [Quick Install](#quick-install) · [Common Workflows](#common-workflows) · [Security & Privacy](#security--privacy) · [Architecture](#architecture--development) · [FAQ](#faq) · [Changelog](#changelog) · [简体中文](./README.md)

</div>

> [!NOTE]
> **Scope**: A native `AUX_PANE` Sidecar plugin marketplace for **Google Antigravity**. Powered directly by Antigravity's built-in runtime and `sidecar_sdk` — **never patches `app.asar`, injects zero MCP/Agent context, and consumes 0 LLM tokens at runtime** with zero third-party dependencies.

> [!TIP]
> **What's New in v2.0.0**: Interactive SVG donut/ring telemetry dashboard with 4 frosted-glass themes; zero-token CN↔EN semantic alignment, relevance scoring, direct GitHub URL lookup, and political spam / mojibake sanitization; 5 sort modes with in-place reload (no scroll jumping) and batch pagination; user-defined custom tags, card tagging, and full dark/light contrast parity.

---

## Core Features

> <sub>All 5 screenshots are captured at 3× Retina (740px native width) directly from this repo's real frontend source (<code>sidecars/workshop_ui/index.html</code>) using sanitized demo data with zero private local paths or personal identifiers.</sub>

### 1. Interactive Visual Dashboard & Four Frosted-Glass Themes

- **Interactive SVG Donut Chart**: Displays category distribution across 34+ curated plugins (**click any slice to filter immediately**) and switches automatically to live **Star-tier distribution** after GitHub search; collapsible anytime.
- **Dual Progress Rings & KPI Tiles**: Tracks local **Enabled Rate**, **Dependency Readiness**, curated count, active search batch size, and custom tags at a glance.
- **Four High-Contrast Themes**: Includes **Pine Gold**, **Aurora**, **Cinnabar**, and **Cobalt**, persisted locally and synced with Antigravity host dark/light themes.
- **Immediate Action Feedback**: **Refresh / Hot Reload / Cold Restart / Open Folder** all provide spinner states, bottom floating toasts, and an in-page confirmation modal (avoiding sandbox-blocked `window.confirm`).

<p align="center">
  <img src="./docs/screenshots/01-dashboard-discover.png?v=2.0.0-hd" width="740" alt="Visual Dashboard & Discover View: Pine Gold frosted-glass theme, interactive SVG donut chart, dual progress rings, KPI tiles, and curated cards" />
</p>

### 2. Zero-Token Semantic Search, Content Sanitization & Five Sort Modes

- **CN↔EN Semantic Alignment & Relevance Verification**: Local glossary + free translation dual-path search with multi-concept relevance scoring; also supports direct lookup via `https://github.com/owner/repo`, `owner/repo`, or user profile URLs.
- **Automatic Spam & Mojibake Sanitization**: Filters known political spam repos (keeping legitimate news/RSS tools), strips mojibake tails and Base64 noise, caps overly long descriptions, and batch-translates non-Chinese summaries (EN/JA/KO auto-detection).
- **Manual Search Trigger & In-Place Sort Reload**: Triggers only on `Enter` or **Search** (eliminating IME typing lag). Supports **Stars / Relevance / Recently Updated / Forks / Random**, refreshing results directly beneath the toolbar with an update timestamp (no viewport jumping) and a manual **Reload** button (`nocache=1`).
- **Color-Coded Metrics & Batch Pager**: Distinguishes usefulness tier, Star tier, Fork count, freshness, and relevance percentage at a glance, paired with bottom **`← Prev` / `Next Batch →` / `Random Batch`** pagination.

<p align="center">
  <img src="./docs/screenshots/02-github-search-sort.png?v=2.0.0-hd" width="740" alt="Semantic GitHub Search & In-Place Sort Reload: CN-EN semantic alignment, live Star-tier donut chart, color-coded metric badges, and live update timestamp" />
</p>

### 3. Extensible Custom Tags, Card Tagging & Light-Mode High Contrast

- **User-Defined Category Tags**: Click **`+ Custom Tag`** in the category bar to create personal tags (with 8 one-click presets: Video, Image, Skills, Audio, Office Docs, Research, News, Desktop Pet), persisted in local `user_tags.json`.
- **Tag-Driven Discovery & Card Assignment**: Clicking any custom tag runs semantically aligned GitHub discovery; every card supports **`+Tag`** assignment for personal organization.
- **Expandable Details Drawer & Dual-Theme Contrast**: Keeps card summaries compact while expanding core features, scenarios, requirements, and risk alerts on demand; high-contrast hover/active pill styles prevent text-background blending in both dark and light modes.

<p align="center">
  <img src="./docs/screenshots/03-custom-tags-light.png?v=2.0.0-hd" width="740" alt="Custom Tags & Light Mode High Contrast: Aurora daylight theme, custom tag creator with 8 presets, and expanded card details drawer" />
</p>

### 4. In-Sidebar Native Web README Reader & One-Click Translation

- **Native GitHub Web Layout**: Clicking a card title or **Read README in Sidebar** fetches and cleans GitHub's rendered `<article class="markdown-body">`, preserving tables, collapsible blocks, callouts, code fences, and badges.
- **Local Image Proxy**: Routes remote images through `/api/proxy-img` with proxy/mirror fallback to prevent broken images in the sidebar.
- **Code-Safe In-Place DOM Translation**: Switches freely across **Simplified Chinese / Traditional Chinese / Japanese / Korean / Original**, translating prose nodes while automatically skipping `<pre>` and `<code>` blocks.

<p align="center">
  <img src="./docs/screenshots/04-readme-reader.png?v=2.0.0-hd" width="740" alt="In-Sidebar Native Web README Reader: rich tables, code blocks, callouts, and one-click code-safe translation" />
</p>

### 5. One-Click Subscription, Capability Breakdown & Runtime Diagnostics

- **Mirror Acceleration & Isolated Extraction**: Downloads archives via mirror first with automatic direct-GitHub fallback; extracts inside an external temp folder to prevent Windows `ENOTEMPTY` file-lock errors, and synthesizes a valid `plugin.json` whenever a community repo lacks one.
- **Capability Breakdown & Dependency Checks**: Visualizes installed **MCP / Skills / Sidecar / Rules** composition, detects missing `Node.js (npx)` or `uv (uvx)` executables with clear card warnings, and supports one-click **Enable / Disable / Update / Uninstall** and **Cold Restart**.

<p align="center">
  <img src="./docs/screenshots/05-installed-manager.png?v=2.0.0-hd" width="740" alt="Installed Plugin Manager & Diagnostics: capability breakdown donut chart, enabled/readiness rings, custom tags, and one-click lifecycle actions" />
</p>

---

## Quick Install

### One-Sentence Install via Antigravity (Recommended)

Send this prompt directly to Antigravity to clone the repo into a standalone directory and run the matching installer:

```text
Please install and enable this Antigravity plugin (clone it to a standalone directory outside ~/.gemini/config/plugins, then run the matching install script): https://github.com/One-point-cirle/antigravity-workshop
```

### Prerequisites

Works on **Windows / macOS / Linux** with **Google Antigravity** desktop (native `AUX_PANE` Sidecar support). Driven directly by Antigravity's built-in runtime and `sidecar_sdk` — **no external npm packages or Python runtime required**.

### Manual Install

> [!IMPORTANT]
> Clone the repository into a **standalone directory** (e.g. `E:\src\` or `~/src/`). **Do not clone directly into `~/.gemini/config/plugins/`** to avoid duplicate plugin conflicts.

<table>
<tr>
  <th width="50%">Windows (PowerShell · Zero C-Drive Bloat)</th>
  <th width="50%">macOS / Linux</th>
</tr>
<tr>
  <td width="50%" valign="top">

```powershell
git clone https://github.com/One-point-cirle/antigravity-workshop.git
Set-Location antigravity-workshop
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

<sub>Automatically stores files on <code>E:\</code> / <code>D:\</code> and creates an NTFS Junction to <code>%USERPROFILE%\.gemini\config\plugins</code>. Pass <code>-TargetDrive "D:\MyPlugins"</code> to customize or <code>-DirectCopy</code> for direct C-drive copy.</sub>

  </td>
  <td width="50%" valign="top">

```bash
git clone https://github.com/One-point-cirle/antigravity-workshop.git
cd antigravity-workshop
chmod +x ./install.sh
./install.sh
```

<sub>Deploys to <code>~/.gemini/config/plugins/workshop/</code> by default.</sub>

  </td>
</tr>
</table>

After installation, **fully restart Google Antigravity**, then click **`+` → `创意工坊`** in the right auxiliary pane.

---

## Common Workflows

| Scenario | How to Use |
| :--- | :--- |
| **Browse Curated Catalog** | Click any slice on the **Category Donut Chart** or category pill; use bottom **Next Batch / Random Shuffle** controls. |
| **Cross-Language GitHub Search** | Type Chinese or English keywords and press `Enter` or click **Search** for zero-token semantic alignment and relevance filtering. |
| **Direct Repo Lookup** | Paste `https://github.com/owner/repo`, `owner/repo`, or a user profile URL in the search bar to inspect or install directly. |
| **Sort & Force Reload** | Switch the **Sort** dropdown (Stars / Relevance / Updated / Forks / Random) to refresh in place below the toolbar; click **Reload** to bypass cache. |
| **Organize with Custom Tags** | Click **`+ Custom Tag`** to add custom categories (or pick from 8 presets), search GitHub by tag, and tag individual cards via **`+Tag`**. |
| **Read & Translate READMEs** | Click any card title or **Read README in Sidebar**, then click **Translate** to translate prose in place while keeping code blocks intact. |

---

## Security & Privacy

| Safeguard | Mechanism |
| :--- | :--- |
| **Zero LLM Token Cost** | `sidecar.json` sets `"allows_user_interactions": false` and registers no MCP tools — zero prompt injection, zero context bloat, 100% local processing. |
| **Content & Mojibake Sanitization** | Blocks known off-topic political spam repos locally (preserving legitimate news/RSS tools), strips garbled/Base64 tails, and clamps descriptions. |
| **Zero Credential Access** | Uses only public read-only GitHub endpoints and public archives; never reads, stores, or forwards cookies, tokens, or OAuth credentials. |
| **Transparent Risk & Dependency Alerts** | Displays clear risk badges (Official/Low vs Community vs Credential Notice) and automatically checks `npx` / `uvx` availability before enabling MCP tools. |

---

## Architecture & Development

```mermaid
flowchart LR
    UI["Antigravity Sidebar UI<br/>(index.html · AUX_PANE)"] <-->|Local REST API · 0 Token| BE["Zero-Dep Local Sidecar<br/>(main.mjs)"]
    BE -->|Aligned Search / 5 Sorts / 5m Cache| GH["GitHub Public API"]
    BE -->|Spam Filter / Mojibake Clean / Batch Translate| CLEAN["Content Purification Engine"]
    BE -->|Mirror-First + Isolated Extract| PLUGINS["~/.gemini/config/plugins/<br/>(Windows NTFS Junction)"]
    BE <-->|Local Persistence| DATA["subscriptions.json / user_tags.json"]
```

<details>
<summary>Local Sidecar REST API Reference</summary>

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/catalog` | `GET` | Return curated catalog, installed plugin states, runtime checks, and custom tags |
| `/api/search-github` | `GET` | Direct URL lookup, CN↔EN semantic alignment, spam filtering, relevance scoring, 5 sort modes, 5-minute cache & `nocache=1` |
| `/api/readme` | `GET` | Fetch and sanitize GitHub web HTML README (falling back to raw Markdown) |
| `/api/proxy-img` | `GET` | Proxy remote README images with mirror fallback to prevent broken images |
| `/api/translate` | `POST` | Batched translation for summaries and README prose nodes (3,000-entry cache) |
| `/api/tags` / `add` / `delete` / `assign` | `GET/POST` | Manage custom category tags and card assignments (`user_tags.json`) |
| `/api/install` / `toggle` / `uninstall` | `POST` | Mirror download, isolated extraction, `plugin.json` synthesis, toggle, and uninstall |
| `/api/reload-self` / `restart-host` / `open-dir` | `POST` | Hot-reload sidecar, trigger host cold restart, and open local plugins directory |

</details>

<details>
<summary>Repository Structure</summary>

```text
antigravity-workshop/
├── assets/logo.svg                    # Plugin SVG logo
├── docs/screenshots/                  # 3× Retina sanitized module screenshots
├── plugin.json                        # Antigravity plugin manifest
├── install.ps1 / install.sh           # Windows (non-C junction) / macOS / Linux installers
├── LICENSE                            # MIT License
├── README.md / README.en.md           # Bilingual documentation
└── sidecars/
    └── workshop_ui/
        ├── sidecar.json               # AUX_PANE Sidecar config (0 Token, no agent injection)
        ├── package.json               # ESM module manifest
        ├── main.mjs                   # Zero-dependency local Node backend
        ├── index.html                 # Single-file frosted-glass responsive frontend
        └── catalog.json               # 34+ curated plugin entries
```

</details>

---

## FAQ

- **Does this plugin consume any Antigravity LLM tokens?** **Zero (0 tokens).** `sidecar.json` disables agent interactions and registers no MCP tools; all search, alignment, filtering, translation, telemetry, and sorting run locally.
- **Panel doesn't appear after installation?** Fully quit and restart Antigravity once after initial installation, then open **`+` → `创意工坊`** in the right side pane.
- **Why does a card warn about missing `npx` or `uvx`?** That repo includes an MCP server launched via Node.js (`npx`) or Python `uv` (`uvx`). Bundled `skills/` still work immediately; install the missing runtime and click **Cold Restart** to activate its MCP tools.
- **Where are custom tags and subscriptions stored?** Locally in `user_tags.json` and `subscriptions.json` (excluded via `.gitignore`), preserved across source updates.

---

## Changelog

| Version | Highlights |
| :--- | :--- |
| **v2.0.0** | Major UX & visual overhaul (0 LLM Token): interactive SVG donut/ring telemetry dashboard & 4 frosted-glass themes; CN↔EN semantic alignment, relevance verification, direct GitHub URL lookup, political spam & mojibake sanitization, and batched translation; 5 sort modes with in-place reload (no scroll jumping), manual reload button, and batch pagination; user-defined custom tags & card tagging; light/dark hover contrast fixes and full toast/modal feedback on all top actions. |
| **v1.1.0** | Native GitHub HTML README rendering with local image proxy, code-safe in-place DOM translation, and 3-line summary clamping with scrollable detail drawers. |
| **v1.0.0** | Initial release: dual Discover/Installed views, 7 curated categories, live GitHub search, mirror download with isolated extraction, auto `plugin.json` synthesis, `npx`/`uvx` detection, and Windows junction installer. |

---

## License & Disclaimer

Released under the [MIT License](./LICENSE). Issues and pull requests are welcome! This is an independent open-source community plugin and is not affiliated with or endorsed by Google / Antigravity or GitHub. Third-party repositories installed via search or external URLs are maintained by their respective authors; please review their README and permissions before enabling unknown MCP tools.

## Star History

<a href="https://www.star-history.com/#One-point-cirle/antigravity-workshop&type=date&legend=top-left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=One-point-cirle/antigravity-workshop&type=date&theme=dark&legend=top-left" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=One-point-cirle/antigravity-workshop&type=date&legend=top-left" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=One-point-cirle/antigravity-workshop&type=date&legend=top-left" />
  </picture>
</a>

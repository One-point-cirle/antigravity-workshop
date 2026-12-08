<div align="center">

<img src="./assets/logo.svg" alt="Antigravity Plugin Workshop Logo" width="88" height="88" />

# Antigravity Plugin Workshop

**A Zero-Token, Steam-Workshop-style sidebar plugin marketplace, semantic GitHub explorer, and subscription manager built natively for Google Antigravity.**

[![Version](https://img.shields.io/badge/Version-v2.0.0-4f46e5?style=flat-square)](#-changelog)
[![Architecture](https://img.shields.io/badge/Architecture-Native%20Sidecar-0ea5e9?style=flat-square)](#-architecture--project-structure)
[![Token Cost](https://img.shields.io/badge/Runtime-0%20LLM%20Token-10b981?style=flat-square)](#-zero-llm-token-guarantee)
[![License](https://img.shields.io/badge/License-MIT-f59e0b?style=flat-square)](./LICENSE)

[简体中文](./README.md) | **English**

</div>

---

## 💡 Why Plugin Workshop?

Managing community Skills, MCP servers, and Sidecars in **Google Antigravity** often involves friction across browsers, terminals, and local plugin folders:

- **No built-in visual sidebar catalog** for browsing curated plugins by category, comparing stars/freshness/risk tiers, and subscribing with one click;
- **Noisy cross-language GitHub search**: Chinese queries often return irrelevant repos, spam/off-topic repositories, mojibake descriptions, or untranslated READMEs;
- **Installation & runtime friction**: unstable GitHub downloads, missing `plugin.json` manifests, Windows file-lock errors during extraction, and silent missing `npx` / `uvx` dependencies;
- **Zero wasted AI tokens**: discovering plugins, translating docs, and organizing tags should run locally with **0 LLM token overhead**.

**Plugin Workshop** embeds directly into Antigravity's right-hand `AUX_PANE` as a lightweight zero-dependency Sidecar covering **Visual Telemetry Dashboard + Semantic Search & Noise Filtering + Custom Tags + Native Web README Translator + One-Click Subscription & Runtime Diagnostics**.

---

## 🖼️ Core Modules Overview

### 1. Interactive Visual Dashboard & Four Frosted-Glass Themes

<table>
<tr>
<td width="46%" valign="top">
<img src="./docs/screenshots/01-dashboard-discover.png" alt="Visual Dashboard & Discover View" width="100%" />
</td>
<td width="54%" valign="top">

- **Interactive SVG Donut Chart**: Displays category distribution across 34+ curated plugins (**click any slice to filter immediately**) and automatically switches to live **Star-tier distribution** after GitHub search.
- **Dual Progress Rings & KPI Tiles**: Tracks local **Enabled Rate**, **Dependency Readiness**, curated count, active search batch size, and custom tags at a glance.
- **Four High-Contrast Themes**: Includes **Pine Gold**, **Aurora**, **Cinnabar**, and **Cobalt**, synced with Antigravity host dark/light modes.
- **Immediate Action Feedback**: **Refresh / Hot Reload / Cold Restart / Open Folder** all provide spinner states, non-blocking toasts, and an in-page confirmation modal (working reliably inside sandboxed sidecar iframes).

</td>
</tr>
</table>

---

### 2. Zero-Token Semantic Alignment, Content Sanitization & Five Sort Modes

<table>
<tr>
<td width="46%" valign="top">
<img src="./docs/screenshots/02-github-search-sort.png" alt="Semantic GitHub Search & Sort Modes" width="100%" />
</td>
<td width="54%" valign="top">

- **CN↔EN Semantic Alignment & Relevance Scoring**: Local glossary + free translation dual-path search with multi-concept relevance filtering; also supports direct lookup via `https://github.com/owner/repo`, `owner/repo`, or user profile URLs.
- **Automatic Content Sanitization**: Filters off-topic political spam repos (while keeping legitimate news/RSS tools), strips mojibake/garbled tails and Base64 noise, caps long summaries, and batch-translates non-Chinese descriptions.
- **Manual Search Trigger & In-Place Sort Reload**: Triggers only on `Enter` or **Search** (zero IME lag). Supports **Stars / Relevance / Recently Updated / Forks / Random**, refreshing results directly beneath the toolbar with an update timestamp (no viewport jumping) and a manual **Reload** button (`nocache=1`).
- **Color-Coded Metrics & Batch Pager**: Highlights usefulness tier, Star tier, Fork count, update freshness, and relevance score, paired with bottom **`← Prev` / `Next Batch →` / `Random Batch`** controls.

</td>
</tr>
</table>

---

### 3. Extensible Custom Tags, Card Tagging & Light-Mode High Contrast

<table>
<tr>
<td width="46%" valign="top">
<img src="./docs/screenshots/03-custom-tags-light.png" alt="Custom Tags & Light Theme" width="100%" />
</td>
<td width="54%" valign="top">

- **User-Defined Category Tags**: Create custom tags right in the category bar (with 8 one-click presets such as Video, Image, Skills, Audio, Docs, Research, News, Desktop Pet), persisted locally in `user_tags.json`.
- **Tag-Driven Search & Card Assignment**: Clicking a custom tag runs semantically aligned GitHub discovery; every card supports **`+Tag`** assignment for personal organization.
- **Expandable Details Drawer**: Keeps cards compact while offering full descriptions, key features, scenarios, requirements, and risk alerts on demand.
- **Dark & Light Theme Contrast Parity**: Distinct hover and active styles ensure legibility on both light and dark backgrounds.

</td>
</tr>
</table>

---

### 4. In-Sidebar Native Web README Reader & One-Click Translation

<table>
<tr>
<td width="46%" valign="top">
<img src="./docs/screenshots/04-readme-reader.png" alt="In-Sidebar README Reader" width="100%" />
</td>
<td width="54%" valign="top">

- **GitHub Web README Rendering**: Fetches and sanitizes GitHub's rendered `<article class="markdown-body">`, preserving tables, collapsible blocks, callouts, badges, and code fences.
- **Local Image Proxy**: Routes remote images through `/api/proxy-img` with proxy/mirror fallback to prevent broken images in the sidebar.
- **In-Place DOM Translation (Code-Safe)**: Translates prose nodes on the fly into Simplified/Traditional Chinese, Japanese, or Korean while automatically skipping `<pre>` and `<code>` blocks.

</td>
</tr>
</table>

---

### 5. One-Click Subscription, Capability Breakdown & Runtime Diagnostics

<table>
<tr>
<td width="46%" valign="top">
<img src="./docs/screenshots/05-installed-manager.png" alt="Installed Plugin Manager" width="100%" />
</td>
<td width="54%" valign="top">

- **Mirror Acceleration with Direct Fallback**: Downloads archives via mirror first and seamlessly falls back to direct GitHub; extracts inside an isolated external temp folder to prevent Windows `ENOTEMPTY` file-lock errors.
- **Automatic `plugin.json` Synthesis**: Generates a valid Antigravity manifest automatically when subscribing to community Skill/MCP repos that lack one.
- **Capability Breakdown & Dependency Checks**: Visualizes installed **MCP / Skills / Sidecar / Rules** composition, detects missing `Node.js (npx)` or `uv (uvx)` executables, and supports one-click **Enable / Disable / Update / Uninstall** and **Cold Restart**.

</td>
</tr>
</table>

---

## 📦 Quick Install

### Requirements
1. **Google Antigravity** desktop app (with native `AUX_PANE` Sidecar support).
2. **Zero external dependencies**: powered directly by Antigravity's built-in runtime and `sidecar_sdk`.

### Windows (PowerShell · Recommended, Zero C-Drive Bloat)

```powershell
git clone https://github.com/One-point-cirle/antigravity-workshop.git
Set-Location antigravity-workshop
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

> Automatically stores plugin files on `E:\` or `D:\` (if available) and links `%USERPROFILE%\.gemini\config\plugins` via NTFS Junction. Pass `-TargetDrive "D:\MyPlugins"` to customize or `-DirectCopy` to install directly to `C:`.

### macOS / Linux

```bash
git clone https://github.com/One-point-cirle/antigravity-workshop.git
cd antigravity-workshop
chmod +x ./install.sh
./install.sh
```

Restart **Google Antigravity** once, then open **`+` → `创意工坊`** in the right-hand pane.

---

## ⚡ Zero LLM Token Guarantee

- `sidecar.json` explicitly sets `"allows_user_interactions": false` and registers no MCP tools, injecting **0 tokens** into your conversations.
- All semantic alignment, relevance scoring, noise/mojibake sanitization, sorting, telemetry aggregation, custom tags, and runtime diagnostics execute locally in `main.mjs`.

---

## 🔧 Architecture & Project Structure

```mermaid
flowchart LR
    UI["Antigravity Sidebar UI<br/>(index.html · AUX_PANE)"] <-->|Local REST API · 0 Token| BE["Zero-Dep Local Sidecar<br/>(main.mjs)"]
    BE -->|Aligned Search / Sort / Cache| GH["GitHub Public API"]
    BE -->|Sanitize / Mojibake Clean / Batch Translate| CLEAN["Content Purification Engine"]
    BE -->|Mirror-First + Isolated Extract| PLUGINS["~/.gemini/config/plugins/"]
    BE <-->|Local Persistence| DATA["subscriptions.json / user_tags.json"]
```

---

## 📋 Changelog

| Version | Highlights |
| :--- | :--- |
| **v2.0.0** | Major UX & visual overhaul (0 LLM Token): interactive SVG donut/ring telemetry dashboard & 4 frosted-glass themes; CN↔EN semantic alignment, relevance verification, direct GitHub URL lookup, political spam & mojibake sanitization, and batched translation; 5 sort modes with in-place reload, manual reload button, and batch pagination; user-defined custom tags & card tagging; light/dark hover contrast fixes and full toast/modal feedback on all top actions. |
| **v1.1.0** | Native GitHub HTML README rendering with local image proxy, code-safe in-place DOM translation, and 3-line summary clamping with scrollable detail drawers. |
| **v1.0.0** | Initial release: dual Discover/Installed views, 7 curated categories, live GitHub search, mirror download with isolated extraction, auto `plugin.json` synthesis, `npx`/`uvx` detection, and Windows junction installer. |

---

## 🤝 Contributing

Issues and Pull Requests are welcome! Licensed under [MIT](./LICENSE).

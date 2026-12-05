<div align="center">

# 🛠️ Antigravity Plugin Workshop

**A native "Steam Workshop"-style plugin store & subscription manager in the Google Antigravity sidebar**

[![Platform](https://img.shields.io/badge/Built%20for-Google%20Antigravity-4f46e5?style=flat-square)](https://antigravity.google)
[![Architecture](https://img.shields.io/badge/Architecture-Native%20Sidecar%20UI-0ea5e9?style=flat-square)](#-system-architecture)
[![Runtime](https://img.shields.io/badge/Dependencies-Zero%20External%20Deps-10b981?style=flat-square)](#-quick-install)
[![License](https://img.shields.io/badge/License-MIT-f59e0b?style=flat-square)](./LICENSE)

[简体中文](./README.md) | **English**

</div>

---

> ### 💡 Why This Project?
>
> **Built on Google Antigravity's native plugin and Sidecar architecture, specifically for Antigravity users.**
>
> Right now, **Google Antigravity does not include a built-in sidebar "Workshop" for community plugins**, which leaves users dealing with a few common headaches:
> 1. **No visual sidebar store**: There is no built-in panel to browse plugins by category, search GitHub, and subscribe/install with one click.
> 2. **Network & mirror friction**: Downloading GitHub repos directly can time out in restricted network regions without automatic mirror fallback.
> 3. **Documentation language barrier**: Most open-source skills and MCP servers only have English READMEs, forcing constant tab-switching to read or translate docs.
> 4. **Missing manifests & restart friction**: Many community Skill/MCP repos lack Antigravity's `plugin.json`, causing manual installs to fail silently, and checking runtime dependencies (`npx` / `uvx`) is guesswork.
>
> **Antigravity Plugin Workshop** embeds directly into the right sidebar (alongside `Swarm`) as a zero-dependency Antigravity Sidecar to solve all of these in one place.

---

## ✨ Key Features

| Module | What It Does | Why It Matters |
| :--- | :--- | :--- |
| **🧭 Dual Tabs + 7 Categories** | **Discover (Workshop)** and **Installed (My Subscriptions)** views across *Agent Enhancement / Resource Search / Memory & Context / Channels & Notifications / Tool Integrations / Fun & Interactive / Curated Lists* | Find the right plugin by practical use case |
| **🌐 Curated + Live GitHub Search** | 34+ curated plugins pinned at the top, plus **Discover More / Search GitHub** with paginated live search results that keep curated cards intact | Never limited to a static list |
| **📖 In-Sidebar GitHub README + Image Proxy** | Click **View Original README in Sidebar** to render GitHub's native HTML README (tables, `<details>`, badges, and images) via a local image proxy, with built-in **One-Click Translate** (skipping code blocks) | Read full project docs without broken images or leaving the IDE |
| **📑 Smart Summary Clamping** | List cards show a clean 3-line summary, while long descriptions tuck neatly into an expandable scrollable drawer | Keeps the feed tidy even for verbose repos |
| **🗣️ Multi-Language Translation** | Translate descriptions and READMEs into **Simplified Chinese / Traditional Chinese / Bilingual (ZH+EN) / Original / 日本語 / 한국어** | Read in your preferred language or side-by-side |
| **🚀 Mirror Acceleration + Fallback** | Supports `ghfast.top` mirror downloads with automatic fallback to direct GitHub; also supports pasting any GitHub repo URL to install | Higher install success rate across networks |
| **🛡️ Isolated Unpack + Auto-Manifest** | Extracts updates in a sibling `workshop_tmp` directory to avoid Windows `ENOTEMPTY` file-lock errors, and auto-generates `plugin.json` when missing | Community repos work cleanly out of the box |
| **🔍 Runtime Dependency Check** | Scans `mcp_config.json` / `mcp.json` / `skills/` on install to show whether a plugin is a ready-to-use Skill or needs `Node.js (npx)` / `uv (uvx)` | Know immediately if a runtime is missing |
| **⚡ Hot Reload & Cold Restart** | Hot-reload the Workshop backend from the sidebar, or trigger an IDE refresh to mount newly installed plugins | Less manual closing and reopening |
| **💾 Zero C-Drive Bloat (Windows)** | Automatically prefers non-system drives (`E:\` or `D:\`) and links via NTFS Junction to `~/.gemini/config/plugins` | Keeps your system drive clean |

---

## 🖼️ Screenshots (1:1 Sidebar Capture)

<table>
  <tr>
    <td align="center" width="50%">
      <strong>1. Discover: Curated Categories & Expandable Details</strong><br/><br/>
      <img src="./docs/images/preview-discover.png" alt="Discover view and expandable drawer" width="360"/>
    </td>
    <td align="center" width="50%">
      <strong>2. Live GitHub Search with Pagination</strong><br/><br/>
      <img src="./docs/images/preview-github-live.png" alt="Live GitHub search results" width="360"/>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <strong>3. In-Sidebar README Reader & One-Click Translate</strong><br/><br/>
      <img src="./docs/images/preview-reader.png" alt="Sidebar README reader and translation" width="360"/>
    </td>
    <td align="center" width="50%">
      <strong>4. Installed Manager & Runtime Dependency Check</strong><br/><br/>
      <img src="./docs/images/preview-installed.png" alt="Installed plugins management view" width="360"/>
    </td>
  </tr>
</table>

---

## 🏗️ System Architecture

> The diagram below shows how the plugin runs on Antigravity's built-in `sidecar_sdk` (bundled inside the Antigravity desktop runtime—**no local Node.js or external npm packages required**):

<div align="center">
  <img src="./docs/images/architecture.svg" alt="Antigravity Plugin Workshop Architecture" width="900"/>
</div>

<details>
<summary>Expand Mermaid Flowchart</summary>

```mermaid
flowchart LR
  UI["Antigravity Right Sidebar UI<br/>(index.html · AUX_PANE)"] -->|REST API| Backend["Local Sidecar Engine<br/>(main.mjs · Zero External Deps)"]
  Backend -->|Search / Raw README| GitHub["GitHub Open-Source Repos"]
  Backend -->|Mirror first / Direct fallback| Mirror["ghfast.top Mirror"]
  Backend -->|Isolated unpack| Tmp["workshop_tmp Staging Dir"]
  Tmp -->|Auto-generate plugin.json| Plugins["~/.gemini/config/plugins/<br/>(Junction to non-system drive)"]
  Plugins -->|Scan skills / mcp_config| RuntimeCheck["inspectPluginRuntime()<br/>Check npx / uvx availability"]
```

</details>

---

## 📦 Quick Install

### Prerequisites

- **Google Antigravity** desktop app (with native plugin & `AUX_PANE` Sidecar support).
- **No external dependencies**—Workshop runs directly on Antigravity's built-in runtime and `sidecar_sdk` (no Node.js, Python, or `npm install` needed).

### Option A: Windows One-Click Installer (Recommended · Saves C-Drive Space)

1. Click **`Code`** → **`Download ZIP`** on this repo and extract it (or `git clone` to any folder).
2. Open **PowerShell** in the extracted project root and run:

```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

> **What the script does:**
> - Checks for `E:\` or `D:\`, stores plugin files in `E:\AntigravityPlugins\workshop` (or `D:\AntigravityPlugins\workshop`), and creates an NTFS **Directory Junction** at `%USERPROFILE%\.gemini\config\plugins` so C: stays clean. (Pass `-TargetDrive "D:\MyPlugins"` to choose a custom path, or `-DirectCopy` to install directly on C:.)
> - After installation, **fully quit and restart Google Antigravity**, then open **`Plugins` → `创意工坊` (Plugin Workshop)** in the right sidebar.

### Option B: macOS / Linux Installer

```bash
chmod +x ./install.sh
./install.sh
```

Installs to `~/.gemini/config/plugins/workshop/`. Restart Google Antigravity once after installing.

### Option C: Manual Install

Copy the following files into `%USERPROFILE%\.gemini\config\plugins\workshop\` (or `~/.gemini/config/plugins/workshop/` on macOS/Linux):

```text
workshop/
├── plugin.json
└── sidecars/
    └── workshop_ui/
        ├── sidecar.json
        ├── package.json
        ├── main.mjs
        ├── index.html
        └── catalog.json
```

---

## 🚀 How to Use

1. **Open the Sidebar**: In Google Antigravity, open the right auxiliary bar's Plugins menu (or click `+` next to the tabs) and select **创意工坊 (Plugin Workshop)**.
2. **Browse Curated & Search GitHub**:
   - Curated plugins appear at the top—filter them using any **category pill**.
   - Enter keywords and click **Search GitHub**, or click **Discover More on GitHub** at the bottom to load additional pages while keeping curated cards visible.
3. **Read Docs & Translate in the Sidebar**:
   - Click **Details ∨** on any card for a quick summary, key features, use cases, and risk notes.
   - Click **View Original README →** to read the full GitHub README inside the sidebar, use **One-Click Translate** at the top if desired, or click **Open in Browser ↗** to jump to GitHub.
4. **Subscribe, Manage & Refresh**:
   - Click **Subscribe / Install** (or paste any `https://github.com/owner/repo` URL into the top input bar).
   - Switch to the **Installed** tab to **Disable / Enable / Update / Uninstall** plugins. When adding new MCP tools, click **Cold Restart** at the top so the host app reloads them.

---

## ⚠️ Plugin Types & Runtime Notes

Community repositories on GitHub generally fall into two categories:

1. **Pure Skill / Rule / Index Repos (Ready Out of the Box ✅)**
   - E.g., skill packs or curated `awesome-mcp-servers` lists. If a repo contains a `skills/` directory or Markdown docs without `plugin.json`, Workshop auto-generates the manifest so it works immediately.
2. **MCP Server Plugins (Check Local Runtime ⚙️)**
   - Many MCP servers launch via `npx` (Node.js) or `uvx` (Python `uv`). Workshop automatically scans `mcp_config.json` / `mcp.json` against your local `PATH` on install:
   - If `Node.js` or `uv` is missing, the card displays a clear runtime notice (bundled `skills/` still work right away, and MCP tools activate once you install the missing runtime and restart).

---

## 🛡️ Security & Disclaimer

- This tool only provides **local plugin discovery, GitHub/mirror archive fetching, local manifest completion, and document translation**.
- Community plugins found via **live GitHub search** or **external URLs** are maintained by their respective authors and are **not manually audited line-by-line**. Cards display source/risk badges (well-known orgs vs. community repos)—always review a repo's `README`, required environment variables, and permissions before enabling unknown MCP tools.

---

## 📁 Repository Structure

```text
antigravity-plugin-workshop/
├── .gitignore
├── LICENSE                         # MIT License
├── README.md                       # Chinese documentation
├── README.en.md                    # English documentation
├── install.ps1                     # Windows smart installer (NTFS Junction support)
├── install.sh                      # macOS / Linux installer
├── plugin.json                     # Antigravity plugin manifest
├── docs/
│   └── images/                     # Architecture diagram & sidebar screenshots
└── sidecars/
    └── workshop_ui/
        ├── sidecar.json            # Sidecar AUX_PANE mount config
        ├── package.json            # ESM module manifest
        ├── main.mjs                # Zero-dep backend (catalog, GitHub search, mirror fetch, translate, runtime check)
        ├── index.html              # Single-file responsive sidebar UI
        └── catalog.json            # Curated plugin catalog
```

---

## 📋 Changelog

### v1.1.0
- **Native GitHub HTML README & Image Proxy**: `/api/readme` extracts GitHub's rendered `<article class="markdown-body">` (preserving tables, `<details>`, and formatting); `/api/proxy-img` routes images through system proxy / mirror to prevent broken images in the sidebar.
- **In-Place DOM Translation**: Translates rendered HTML text nodes while automatically skipping code blocks, and avoids re-translating repos already written in Chinese.
- **Summary Card Clamping**: `.card-summary` clamps to 3 lines (2 lines each in bilingual mode), placing full descriptions in a scrollable `max-height: 300px` drawer.

### v1.0.0
- Initial release: native Discover/Installed sidebar views, 7 categories, paginated live GitHub search, mirror acceleration with `ENOTEMPTY`-safe isolated unpacking, auto-generated `plugin.json`, `npx`/`uvx` runtime detection, and Windows non-system-drive Junction installer.

---

## 🤝 Contributing

Issues and Pull Requests are welcome:
- Add high-quality plugins to `catalog.json`
- Suggest reliable GitHub download mirrors
- Improve Markdown/DOM translation formatting

If this project saves you time finding and installing Antigravity plugins, consider giving it a ⭐ **Star**!

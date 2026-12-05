<div align="center">

# 🛠️ Antigravity Plugin Workshop · 插件创意工坊

**专为 Google Antigravity 打造的原生中文侧边栏「Steam 创意工坊」式插件商店与订阅管理器**

[![Platform](https://img.shields.io/badge/Built%20for-Google%20Antigravity-4f46e5?style=flat-square)](https://antigravity.google)
[![Architecture](https://img.shields.io/badge/Architecture-Native%20Sidecar%20UI-0ea5e9?style=flat-square)](#-系统架构)
[![Runtime](https://img.shields.io/badge/Dependencies-Zero%20External%20Deps-10b981?style=flat-square)](#-快速安装)
[![License](https://img.shields.io/badge/License-MIT-f59e0b?style=flat-square)](./LICENSE)

**简体中文** | [English](./README.en.md)

</div>

---

> ### 💡 为什么需要这个项目？（重要背景说明）
>
> **本项目基于 Google Antigravity 原生插件与 Sidecar 架构独立开发，专门服务于 Google Antigravity 用户。**
>
> 截至目前，**Google Antigravity 本体尚未提供原生的「侧边栏中文创意工坊」功能**——在实际使用中，用户仍面临以下痛点：
> 1. **无内置中文商店面板**：缺少像 Steam 创意工坊一样可直接在侧边栏按用途分类浏览、搜索并一键订阅安装的可视化面板；
> 2. **网络拉取门槛高**：国内网络访问 GitHub 仓库或 Swarm 插件经常超时或失败，缺少一键切换镜像加速与自动回退通道；
> 3. **英文文档阅读成本高**：开源插件主页与 README 普遍为英文，来回切换浏览器并逐段机翻极耗精力；
> 4. **安装规范与更新繁琐**：许多社区开源 Skill/MCP 仓库缺少 Antigravity 标准 `plugin.json`，手动拷贝容易报错，且每次安装都要完全退出重启 IDE；
> 5. **缺少运行依赖提示**：部分第三方 MCP 插件依赖本机 `npx` 或 `uvx`，缺环境时只见后台报错却不知原因。
>
> **Plugin Workshop（插件创意工坊）** 以轻量零依赖的 Antigravity Sidecar 形式直接嵌入右侧边栏（与 `Swarm` 同级标签），一次性解决上述全部问题。

---

## ✨ 核心特性一览

| 模块 | 功能亮点 | 解决痛点 |
| :--- | :--- | :--- |
| **🧭 双标签 + 七大分类** | 分为 **「发现（创意工坊）」** 与 **「已安装（我的订阅）」** 两大视图，覆盖 *Agent 增强 / 资源检索 / 记忆上下文 / 通道通知 / 工具集成 / 趣味互动 / 资源导航* | 按实际工程用途精准找插件 |
| **🌐 精选 + GitHub 实时翻页** | 精选 34+ 汉化高赞插件常驻置顶；点击 **「发现更多 / 搜 GitHub」** 可全站实时检索并支持多页连续加载，精选卡片不丢失 | 告别死板静态列表与重复翻找 |
| **📖 原网页版 README + 图片代理** | 点击「侧边栏看原项目介绍」直接抓取并渲染 GitHub 原网页版 README（完整保留表格、折叠块、徽章与高清图），由后端代理加载防裂图；内置原位 **「一键翻译正文」**（跳过代码块） | 告别纯文本乱码与图裂，也不用切出浏览器 |
| **📑 摘要智能折叠** | 列表卡片统一截取前 3 行摘要，超长描述收进「详细介绍」限高滚动抽屉，避免单卡撑满整页 | 应对描述过长的 GitHub 仓库依然清爽整齐 |
| **🗣️ 多语种自由切换** | 支持自动译为 **简体中文 / 繁體中文 / 中英双语对照 / 保持原文 / 日本語 / 한국어** | 满足中英对照阅读或纯外语需求 |
| **🚀 镜像加速 + 自动回退** | 支持 `ghfast.top` 等镜像通道下载 ZIP，失败自动切回 GitHub 直连；支持粘贴任意 GitHub URL 订阅 | 显著提升国内环境安装成功率 |
| **🛡️ 隔离解压 + 清单补全** | 在 `plugins` 同级外部目录 `workshop_tmp` 中解压覆盖，规避 Windows 文件监控锁造成的 `ENOTEMPTY` 报错；缺失 `plugin.json` 时自动补全 | 解决社区项目无法直接被 Antigravity 识别的问题 |
| **🔍 运行环境缺口检测** | 安装时自动扫描 `mcp_config.json` / `mcp.json` / `skills/`，精准提示是开箱即用 Skill 还是缺少 `Node.js (npx)` / `uv (uvx)` 等 MCP 运行环境 | 一目了然判断插件为何生效或需补何依赖 |
| **⚡ 热重载 & 一键冷启动** | 支持侧边栏内工坊后端热重载，以及一键触发主程序刷新挂载新插件 | 减少手动来回关闭打开窗口 |
| **💾 零 C 盘膨胀设计** | Windows 安装脚本自动优先选用非系统盘（如 `E:\` / `D:\`）并通过 NTFS 目录联接（Junction）映射至 `~/.gemini/config/plugins` | C 盘再也不被大量插件塞满 |

---

## 🖼️ 界面实景展示（侧边栏 1:1 实拍）

<table>
  <tr>
    <td align="center" width="50%">
      <strong>1. 发现页：精选汉化分类 + 折叠详情抽屉</strong><br/><br/>
      <img src="./docs/images/preview-discover.png" alt="发现页与下拉详情抽屉" width="360"/>
    </td>
    <td align="center" width="50%">
      <strong>2. GitHub 全站实时检索与翻译翻页</strong><br/><br/>
      <img src="./docs/images/preview-github-live.png" alt="GitHub 实时检索结果" width="360"/>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <strong>3. 侧边栏 README 阅读器 + 一键正文翻译</strong><br/><br/>
      <img src="./docs/images/preview-reader.png" alt="侧边栏 README 一键翻译" width="360"/>
    </td>
    <td align="center" width="50%">
      <strong>4. 已安装管理 + 停用/更新/卸载与环境检测</strong><br/><br/>
      <img src="./docs/images/preview-installed.png" alt="已安装插件管理视图" width="360"/>
    </td>
  </tr>
</table>

---

## 🏗️ 系统架构

> 下图展示了插件如何依托 Antigravity 原生 `sidecar_sdk`（内置于 Antigravity 客户端自身运行环境，**无需用户电脑预先安装 Node.js 或任何 npm 第三方包**）协同工作：

<div align="center">
  <img src="./docs/images/architecture.svg" alt="Antigravity Plugin Workshop 系统架构图" width="900"/>
</div>

<details>
<summary>展开查看 Mermaid 文字版流程图</summary>

```mermaid
flowchart LR
  UI["Antigravity 右侧边栏 UI<br/>(index.html · AUX_PANE)"] -->|REST API| Backend["Sidecar 本地引擎<br/>(main.mjs · 零外部依赖)"]
  Backend -->|Search / Raw README| GitHub["GitHub 社区开源仓库"]
  Backend -->|镜像优先 / 失败回退直连| Mirror["ghfast.top 镜像加速链路"]
  Backend -->|隔离解压防锁| Tmp["workshop_tmp 缓存区"]
  Tmp -->|自动补全 plugin.json| Plugins["~/.gemini/config/plugins/<br/>(Junction 映射非系统盘)"]
  Plugins -->|扫描 skills / mcp_config| RuntimeCheck["inspectPluginRuntime()<br/>检测 npx / uvx 环境缺口"]
```

</details>

---

## 📦 快速安装

### 前提条件
- 已安装 **Google Antigravity** 桌面端（支持原生长驻插件与 `AUX_PANE` Sidecar 面板）。
- 创意工坊自身 **不依赖** Node.js、Python 或第三方 npm 包——它直接由 Antigravity 内置的运行时与 `sidecar_sdk` 驱动。

### 方式 A：Windows 一键安装脚本（推荐 · 默认不占 C 盘）

1. 点击本仓库页面右上角绿色的 **`Code`** -> **`Download ZIP`** 并解压（或使用 `git clone` 克隆到任意文件夹）。
2. 在解压后的项目根目录右键打开 **PowerShell** 终端，执行：

```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

> **脚本会自动完成：**
> - 优先检测电脑是否存在 `E:\` 或 `D:\` 非系统盘，将插件实体存放于 `E:\AntigravityPlugins\workshop`（或 `D:\AntigravityPlugins\workshop`），并在 `%USERPROFILE%\.gemini\config\plugins` 自动建立 **目录联接（Junction）**，完全不占用 C 盘空间（如希望指定盘符，可传 `-TargetDrive "D:\MyPlugins"`；如只想直接放在 C 盘默认位置，可传 `-DirectCopy`）。
> - 安装完成后，**完全退出并重启一次 Google Antigravity**，即可在右侧边栏 **`插件` → `创意工坊`** 中打开使用！

### 方式 B：macOS / Linux 安装

```bash
chmod +x ./install.sh
./install.sh
```

脚本会将工坊安装至 `~/.gemini/config/plugins/workshop/`，随后重启一次 Google Antigravity 即可。

### 方式 C：手动安装（通用）

将本仓库中的以下文件拷贝到 Antigravity 全局插件目录 `%USERPROFILE%\.gemini\config\plugins\workshop\`（macOS/Linux 为 `~/.gemini/config/plugins/workshop/`）：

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

## 🚀 使用指南

1. **打开面板**：打开 Google Antigravity 后，在右侧扩展侧栏点击「插件」菜单（或标签页旁的 `+` 号），选择 **「创意工坊」**。
2. **浏览精选与全网搜**：
   - 上半部分直接展示精选汉化插件卡片，可点击任意 **分类胶囊**（如 Agent 增强、记忆上下文、通道通知等）筛选。
   - 输入关键词点击 **「搜 GitHub」**，或点击列表底部的 **「在 GitHub 发现更多同类插件」** 无限向后翻页追加，上方的精选卡片不会丢失。
3. **侧边栏看文档与翻译**：
   - 点击卡片下方 **「详细介绍 ∨」** 展开一句话总结、核心功能、适用场景与风险提示；
   - 点击 **「侧边栏看原项目介绍 →」** 在插件内部阅读完整 README，点击顶部 **「一键翻译正文」** 即可获得中文排版；如需跳转原网页可点击右上角 **「浏览器直达 ↗」**。
4. **订阅安装与冷启动刷新**：
   - 点击 **「订阅安装」**（默认开启国内镜像加速），也可直接在顶部输入框粘贴任意 `https://github.com/owner/repo` 仓库地址一键安装；
   - 安装成功后切换至 **「已安装」** 标签即可查看已订阅插件，支持一键 **停用 / 启用 / 更新 / 卸载**；若新增了 MCP 工具需要主程序识别，点击顶部 **「冷启动」** 按钮即可刷新重载。

---

## ⚠️ 插件类型与运行环境说明（必读）

从 GitHub 订阅的社区插件通常包含以下几类，兼容表现各有差异：

1. **纯 Skill / Rule / 导航文档类仓库（开箱即用 ✅）**
   - 例如官方/社区技能包、`awesome-mcp-servers` 索引集等。只要仓库内含 `skills/` 规范目录或 Markdown 文档，创意工坊会在缺失 `plugin.json` 时自动补全，挂载后立刻可用。
2. **MCP Server 工具插件类仓库（按需补齐运行环境 ⚙️）**
   - 许多开源 MCP 服务通过 `npx`（Node.js）或 `uvx`（Python uv）启动。创意工坊会在安装完成时自动扫描其 `mcp_config.json` / `mcp.json` 并对比本机 `PATH`：
   - 如果您的电脑尚未安装 Node.js 或 `uv`，创意工坊会在卡片上明确给出 **「运行环境提示：缺少 Node.js (npx) / uv (uvx)」**（其随附的 `skills/` 仍可直接使用，补装对应运行环境并冷启动后即可完整启用 MCP 工具）。

---

## 🛡️ 开源风险提示与免责声明

- 本工具仅提供 **本地插件目录可视化检索、GitHub/镜像数据包拉取、本地清单补全与文档翻译辅助**。
- 所有从 **GitHub 实时搜索** 或 **外部 URL 订阅** 的社区开源插件均由各自原作者维护，**未经过逐行人工安全审计**。工坊会在卡片中用彩色徽标提示来源与风险等级（低风险知名组织 vs 中风险社区开源），请在执行安装和开启未知 MCP 工具前，先在侧边栏查阅其 `README`、所需环境变量与权限范围。

---

## 📁 目录结构

```text
antigravity-plugin-workshop/
├── .gitignore
├── LICENSE                         # MIT 开源协议
├── README.md                       # 项目图文说明文档
├── install.ps1                     # Windows 智能安装脚本（支持非系统盘目录联接）
├── install.sh                      # macOS / Linux 安装脚本
├── plugin.json                     # Antigravity 插件声明清单
├── docs/
│   └── images/                     # 架构图与侧边栏实机截图资源
└── sidecars/
    └── workshop_ui/
        ├── sidecar.json            # Sidecar AUX_PANE 侧边栏挂载配置
        ├── package.json            # ESM 模块声明
        ├── main.mjs                # 零依赖 Node 后端（目录、GitHub 检索、镜像下载、翻译与依赖检测）
        ├── index.html              # 侧边栏单文件响应式交互前端
        └── catalog.json            # 精选分类与预汉化插件索引目录
```

---

## 📋 更新日志 (Changelog)

### v1.1.0
- **原网页版 README 直出与图片本地代理**：`/api/readme` 优先提取 GitHub 服务端渲染的 `<article class="markdown-body">`，保留完整表格、折叠 `<details>` 与图文排版；新增 `/api/proxy-img` 结合系统代理与国内镜像加载图片，解决侧边栏图裂问题。
- **网页 DOM 原位翻译优化**：支持对渲染后的 HTML README 文本节点进行原位翻译并自动跳过代码块；已包含充足中文的仓库不再重复自动机翻。
- **长简介卡片排版加固**：`.card-summary` 限制 3 行预览（双语模式各限 2 行），完整长简介收入带 `max-height: 300px` 滚动条的「详细介绍」抽屉，避免长描述占满整页。

### v1.0.0
- 首次发布：原生侧边栏发现/已安装双视图、7 类中文目录、GitHub 全站实时翻页检索、国内镜像加速与 `ENOTEMPTY` 隔离解压、自动补全 `plugin.json`、`npx`/`uvx` 运行环境检测与 Windows 免占 C 盘目录联接脚本。

---

## 🤝 参与贡献

欢迎提交 Issue 或 Pull Request：
- 补充优质中文译注插件到 `catalog.json`
- 新增更稳定的国内 GitHub 下载镜像节点
- 优化复杂 README 的 Markdown 分段翻译排版

如果这个项目帮你省去了在 Antigravity 里找插件和翻译文档的时间，欢迎点一个右上角的 ⭐ **Star**！

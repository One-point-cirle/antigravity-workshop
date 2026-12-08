<div align="center">

<img src="./assets/logo.svg" alt="Antigravity Plugin Workshop 图标" width="84" height="84" />

# Antigravity Plugin Workshop · 插件创意工坊

专为 **Google Antigravity** 打造的原生中文侧边栏「Steam 创意工坊」式插件商店、语义检索与订阅管理器。<br>
全流程 0 LLM Token 本地引擎，可视化生态仪表盘，中英语义对齐净化检索，侧边栏原网页文档翻译与一键订阅安装。

[![Version](https://img.shields.io/badge/release-v2.0.0-91adff?style=flat-square&labelColor=252936)](https://github.com/One-point-cirle/antigravity-workshop/releases)
[![Platforms](https://img.shields.io/badge/host-Windows%20%7C%20macOS%20%7C%20Linux-83d8b9?style=flat-square&labelColor=252936)](#快速安装)
[![Architecture](https://img.shields.io/badge/architecture-Native%20Sidecar%20%C2%B7%20Zero%20Patch-c5a0ff?style=flat-square&labelColor=252936)](#架构与二次开发)
[![Runtime](https://img.shields.io/badge/runtime-0%20LLM%20Token%20%C2%B7%20Zero%20Deps-f2b880?style=flat-square&labelColor=252936)](#快速安装)
[![License](https://img.shields.io/badge/license-MIT-d4d9e6?style=flat-square&labelColor=252936)](./LICENSE)

[核心功能](#核心功能) · [快速安装](#快速安装) · [常用操作](#常用操作) · [隐私与安全](#隐私与安全边界) · [架构与开发](#架构与二次开发) · [常见问题](#常见问题) · [更新日志](#更新日志) · [English](./README.en.md)

</div>

> [!NOTE]
> **项目定位**：面向 **Google Antigravity** 的原生 `AUX_PANE` Sidecar 侧边栏插件商店。直接由 Antigravity 内置运行环境与 `sidecar_sdk` 驱动，**不修改宿主 `app.asar`、不注入 MCP / Agent 上下文、运行全程 0 LLM Token 消耗**，零外部第三方依赖即可开箱使用。

> [!TIP]
> **v2.0.0 关键能力**：新增交互式 SVG 生态饼图/双环仪表盘与 4 套毛玻璃撞色主题；升级零 Token 中英语义对齐检索、相关性二次校验、GitHub 链接直查与涉政/乱码自动净化；支持 5 种排序切换原地刷新（不跳屏）与底部分批翻页；支持自定义标签拓展、卡片打标及深浅双主题高对比适配。

---

## 核心功能

> <sub>以下 5 张截图均由本仓库真实前端源码（<code>sidecars/workshop_ui/index.html</code>）以 3× Retina（740px 原生宽度）截取；图中本地路径与示例状态已做脱敏处理，不含任何个人隐私信息。</sub>

### 1. 可视化生态仪表盘与四套毛玻璃主题（Visual Dashboard & Themes）

- **交互式 SVG 生态饼图**：发现页自动统计 34+ 精选插件分类占比（**点击任意扇区直接筛选对应分类**），执行 GitHub 检索后自动切换为本批仓库的**实时星级分布与均星指标**；支持随时折叠收起。
- **双环健康度 + KPI 瓷砖**：实时呈现本地插件**启用率**、**依赖就绪度**、精选目录数、本批实时检索数与自定义标签数，一眼掌握工作区插件健康状态。
- **四套高对比撞色主题**：内置**松烟赤金 / 极昼原版 / 朱砂曜石 / 钴蓝蜜柚**四套毛玻璃配色并持久化记忆，自动跟随 Antigravity 宿主深浅色切换。
- **顶部全动作即时反馈**：顶部**刷新 / 热重载 / 冷启动 / 目录**均配备旋转加载态、底部悬浮 Toast 与内置确认弹窗，彻底解决侧边栏 iframe 拦截 `window.confirm` 导致的“点击无反应”。

<p align="center">
  <img src="./docs/screenshots/01-dashboard-discover.png?v=2.0.0-hd" width="740" alt="可视化生态仪表盘与发现工坊：松烟赤金毛玻璃主题、交互式分类饼图、启用率与就绪度双环、KPI 瓷砖与精选插件卡片" />
</p>

### 2. 零 Token 中英语义对齐检索、净化过滤与五种排序原地刷新（Semantic Search & Sort）

- **中英语义对齐 + 相关性二次校验**：纯本地领域词表 + 免费翻译双路检索（如输入「思维链汉化」自动对齐 `thinking translate`），按多概念命中度打分并剔除不相关杂库；同时支持直接输入 `https://github.com/owner/repo`、`owner/repo` 或用户主页链接精准直查。
- **自动净化涉政垃圾库与乱码简介**：本地拦截已知涉政/反动/锐评刷屏源（保留正常新闻/RSS 仓库），自动清洗异常乱码尾段与 Base64 噪声，统一限长并批量极速译为简体中文（支持英/日/韩自动识别）。
- **手动触发防卡顿 + 五种排序原地刷新**：输入关键词不再逐字自动发请求（彻底消除中文输入法卡顿），按回车或点**搜索**触发；支持**高 Star 优先 / 综合相关度 / 最近更新 / 最多 Fork / 随机抽取**，切换排序或点**重新加载**（强制绕过缓存）直接在工具栏正下方原地刷新并标注更新时间，不再跳屏。
- **彩色指标体系 + 底部分批翻页**：用不同颜色直观区分**强烈推荐 / 值得一看**、**Star 档位**、**Fork 数**、**活跃度**与**相关度%**；底部提供 **`← 上一批` / `看另一批 →` / `随机看一批`** 翻页器，告别无限下拉。

<p align="center">
  <img src="./docs/screenshots/02-github-search-sort.png?v=2.0.0-hd" width="740" alt="中英语义对齐检索与五种排序原地刷新：思维链汉化语义对齐、实时星级分布饼图、彩色指标条与原地刷新时间标注" />
</p>

### 3. 自定义标签拓展、卡片打标与浅色模式高对比适配（Custom Tags & Light Mode）

- **可扩展自定义分类标签**：在分类栏点击 **`+ 自定义标签`** 即可创建个人标签（内置**视频类 / 图片类 / 技能类 / 音频类 / 文档办公 / 学术科研 / 新闻类 / 桌宠** 8 项快捷预设），持久化保存至本地 `user_tags.json`。
- **标签即检索 + 卡片自由打标**：点击任意自定义标签会自动按中英语义对齐检索全网对应仓库；每张插件卡片均支持点击 **`+打标签`** 给常用插件归类标记。
- **可折叠详情抽屉 + 双主题高对比**：列表摘要严格限行保持清爽，点击**详细介绍**展开核心功能、适用场景、环境要求与风险提示；深浅双主题均对胶囊按钮悬停与选中态做独立高对比加固，杜绝文字与背景融合。

<p align="center">
  <img src="./docs/screenshots/03-custom-tags-light.png?v=2.0.0-hd" width="740" alt="自定义标签与浅色模式高对比适配：极昼原版浅色主题、自定义标签创建器、8 项快捷预设与展开的详细介绍抽屉" />
</p>

### 4. 侧边栏原网页版 README 阅读器与一键翻译（In-Sidebar README Reader）

- **原生还原 GitHub 网页排版**：点击卡片标题或**侧边栏阅读 README**，直接拉取并清洗 GitHub 原网页版 `<article class="markdown-body">`，完整保留表格、折叠块、引用框、代码块与徽章。
- **本地图片代理防裂图**：内置 `/api/proxy-img` 结合系统代理与国内加速通道加载远程配图，侧边栏内看图清晰不裂图。
- **DOM 原位一键翻译（跳过代码块）**：支持**简体中文 / 繁體中文 / 日本語 / 한국어 / 原文**自由切换，翻译正文时自动跳过代码块、命令与行内代码，保持技术文档准确可读。

<p align="center">
  <img src="./docs/screenshots/04-readme-reader.png?v=2.0.0-hd" width="740" alt="侧边栏原网页版 README 阅读器：完整保留表格、代码块与引用框排版，支持多语种一键正文翻译" />
</p>

### 5. 一键订阅安装、能力构成分析与运行环境自检（Installed Manager & Diagnostics）

- **国内镜像加速 + 隔离解压防锁**：订阅任意精选插件或粘贴任意 GitHub URL 时，优先走镜像通道下载 ZIP，失败自动平滑回退 GitHub 直连；在外部临时目录隔离解压，彻底避开 Windows 文件监控锁造成的 `ENOTEMPTY` 报错，并在缺失 `plugin.json` 时自动补全。
- **已安装能力分析与依赖缺口检测**：切至**已安装**页自动统计本机**MCP 工具 / Skills 技能 / Sidecar 面板 / Rules 规范**能力占比，自动扫描 `mcp_config.json` 并比对本机 `PATH`，缺少 `Node.js (npx)` / `uv (uvx)` 时在卡片上明确告警，支持一键**停用 / 启用 / 更新 / 卸载**与顶部**冷启动**重载。

<p align="center">
  <img src="./docs/screenshots/05-installed-manager.png?v=2.0.0-hd" width="740" alt="已安装插件管理与能力分析：已安装能力构成饼图、启用率与就绪度双环、自定义标签与一键启停更新卸载" />
</p>

---

## 快速安装

### 一句话让 Antigravity 自动安装（推荐）

把下面这句话直接发给 Antigravity，即可自动拉取仓库并运行对应平台的安装脚本：

```text
帮我安装并启用这个 Antigravity 插件（克隆到 ~/.gemini/config/plugins 之外的独立目录后执行对应的安装脚本）：https://github.com/One-point-cirle/antigravity-workshop
```

### 环境要求

适用于 **Windows / macOS / Linux**，仅需 **Google Antigravity** 桌面端（支持原生长驻插件与 `AUX_PANE` Sidecar 面板）。工坊直接由 Antigravity 内置运行环境与 `sidecar_sdk` 驱动，**无需预先安装任何第三方 npm 包或 Python 依赖**。

### 手动安装

> [!IMPORTANT]
> 请将仓库克隆到**独立目录**（如 `E:\src\` 或 `~/src/`），**切勿直接克隆到 `~/.gemini/config/plugins/`**，以免触发同名插件冲突。

<table>
<tr>
  <th width="50%">Windows（PowerShell · 默认不占 C 盘）</th>
  <th width="50%">macOS / Linux</th>
</tr>
<tr>
  <td width="50%" valign="top">

```powershell
git clone https://github.com/One-point-cirle/antigravity-workshop.git
Set-Location antigravity-workshop
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

<sub>优先检测 <code>E:\</code> / <code>D:\</code> 建立目录联接（Junction），不占 C 盘空间；可传 <code>-TargetDrive "D:\MyPlugins"</code> 自定义路径，或 <code>-DirectCopy</code> 直接拷贝至 C 盘默认目录。</sub>

  </td>
  <td width="50%" valign="top">

```bash
git clone https://github.com/One-point-cirle/antigravity-workshop.git
cd antigravity-workshop
chmod +x ./install.sh
./install.sh
```

<sub>默认部署至 <code>~/.gemini/config/plugins/workshop/</code>。</sub>

  </td>
</tr>
</table>

安装完成后，**完全重启一次 Google Antigravity**，点击右侧辅助栏 **`+` → `创意工坊`** 即可打开面板（后续更新插件可直接点面板顶部**热重载**或**冷启动**）。

---

## 常用操作

| 使用场景 | 操作方式 |
| :--- | :--- |
| **按用途逛精选插件** | 点击仪表盘**分类饼图扇区**或分类栏胶囊，底部支持「看另一批 / 随机换批」。 |
| **中文语义搜全网仓库** | 顶部输入框输入中文短语（如 `思维链汉化`）按回车或点**搜索**，自动中英语义对齐并过滤低相关/涉政噪声。 |
| **直查任意 GitHub 仓库** | 顶部搜索框直接输入 `https://github.com/owner/repo`、`owner/repo` 或用户主页链接回车精准直查。 |
| **切换排序与强制刷新** | 切换**排序**下拉框（高 Star / 综合相关度 / 最近更新 / 最多 Fork / 随机抽取）直接在正下方原地刷新；点击右侧**重新加载**强制跳过缓存拉取最新数据。 |
| **自建垂直分类标签** | 点击 **`+ 自定义标签`** 选择预设或输入新标签（如 `视频类` / `图片类`），既可点标签检索全网，也可在任意卡片点 **`+打标签`** 归类。 |
| **侧边栏读文档并翻译** | 点击卡片标题或**侧边栏阅读 README**，右上角点**一键翻译**原地转中文且自动跳过代码块。 |
| **一键安装与挂载 MCP** | 勾选**国内镜像加速**点击**订阅安装**（或粘贴任意仓库 URL 安装）；新增 MCP 服务需主程序识别时点顶部**冷启动**。 |

---

## 隐私与安全边界

| 防护维度 | 实现机制 |
| :--- | :--- |
| **零 LLM Token 消耗** | `sidecar.json` 显式设置 `"allows_user_interactions": false` 且不注册任何 MCP 工具，绝不向对话注入提示词或消耗大模型额度；语义对齐、打分、净化、统计与排序全部本地完成。 |
| **内容净化与乱码清洗** | 本地拦截已知涉政/反动/锐评刷屏源（保留正常新闻与 RSS 仓库），自动清洗简介乱码尾段与 Base64 噪声并统一限长。 |
| **零凭证接触** | 全程仅访问 GitHub 公开只读接口与公开仓库压缩包，绝不读取、存储或转发任何账号 Cookie / Token / OAuth 凭证。 |
| **开源风险与依赖透明** | 卡片彩色徽标明确标注来源风险等级（官方/低风险 vs 社区开源 vs 注意凭据），并在安装时自动检测 `npx` / `uvx` 缺失依赖；建议启用未知 MCP 工具前先在侧边栏查阅其 `README`。 |

---

## 架构与二次开发

```mermaid
flowchart LR
    UI["Antigravity 右侧边栏 UI<br/>(index.html · AUX_PANE)"] <-->|本地 REST API · 0 Token| BE["零依赖本地 Sidecar 引擎<br/>(main.mjs)"]
    BE -->|语义对齐 / 5 种排序 / 5 分钟缓存| GH["GitHub 公开搜索与仓库 API"]
    BE -->|涉政拦截 / 乱码清洗 / 批量翻译| CLEAN["内容净化与多语种模块"]
    BE -->|镜像优先 · 失败回退直连| DL["隔离解压与 plugin.json 补全"]
    DL -->|自动扫描 skills & mcp_config| PLUGINS["~/.gemini/config/plugins/<br/>(Windows Junction 映射非系统盘)"]
    BE <-->|本地持久化| DATA["subscriptions.json / user_tags.json"]
```

<details>
<summary>展开查看本地 Sidecar REST API 一览</summary>

| 端点 | 方法 | 作用说明 |
| :--- | :--- | :--- |
| `/api/catalog` | `GET` | 读取精选目录、本地已安装插件状态、依赖检测结果与自定义标签 |
| `/api/search-github` | `GET` | 支持直查链接、中英语义对齐、涉政过滤、相关性打分、5 种排序、5 分钟缓存与 `nocache=1` |
| `/api/readme` | `GET` | 拉取 GitHub 原网页版 README（回退 Raw Markdown）并清洗排版 |
| `/api/proxy-img` | `GET` | 代理加载 README 远程图片（支持国内镜像回退），防止侧边栏图裂 |
| `/api/translate` | `POST` | 批量分片翻译简介与 README 正文节点（内置 3000 条内存缓存） |
| `/api/tags` / `add` / `delete` / `assign` | `GET/POST` | 管理自定义分类标签与卡片打标映射（持久化于 `user_tags.json`） |
| `/api/install` / `toggle` / `uninstall` | `POST` | 镜像加速下载、隔离解压、自动补全 `plugin.json`、启停与卸载插件 |
| `/api/reload-self` / `restart-host` / `open-dir` | `POST` | 工坊后端热重载、触发 Antigravity 主程序冷启动与打开本地插件目录 |

</details>

<details>
<summary>展开查看项目目录结构</summary>

```text
antigravity-workshop/
├── assets/logo.svg                    # 插件矢量图标
├── docs/screenshots/                  # 五大核心模块 3× Retina 脱敏高清截图
├── plugin.json                        # Antigravity 插件清单
├── install.ps1 / install.sh           # Windows（非系统盘目录联接）/ macOS / Linux 安装脚本
├── LICENSE                            # MIT 开源协议
├── README.md / README.en.md           # 中英文图文说明文档
└── sidecars/
    └── workshop_ui/
        ├── sidecar.json               # Sidecar AUX_PANE 侧边栏配置（0 Token 无 Agent 注入）
        ├── package.json               # ESM 模块声明
        ├── main.mjs                   # 零依赖 Node 本地后端
        ├── index.html                 # 单文件响应式毛玻璃交互前端
        └── catalog.json               # 34+ 中文精选插件目录
```

</details>

<details>
<summary>展开查看插件类型与运行环境说明</summary>

1. **纯 Skill / Rule / 导航文档类仓库（开箱即用 ✅）**：包含 `skills/` 规范目录或 Markdown 规则的仓库，工坊会在缺失 `plugin.json` 时自动补全，订阅后立即可用。
2. **MCP Server 工具类仓库（按需补齐运行环境 ⚙️）**：部分开源 MCP 服务依赖本机 `npx`（Node.js）或 `uvx`（Python uv）。工坊会在安装时自动扫描 `mcp_config.json` / `mcp.json` 并比对本机 `PATH`，缺少依赖时在卡片上明确提示，补装后点击顶部**冷启动**即可生效。

</details>

---

## 常见问题

- **这个插件运行时会消耗 Antigravity 的大模型 Token 吗？**：**完全不会（0 Token）**。`sidecar.json` 已禁用 Agent 交互且不注册任何 MCP 工具，搜索、对齐、过滤、翻译、统计与排序全部由本地 Node Sidecar 独立完成。
- **安装后右侧栏没出现「创意工坊」？**：请确认已**完全退出并重启**一次 Antigravity（首次安装需要宿主扫描新插件目录），随后点击右侧辅助栏 `+` 号或插件菜单选择「创意工坊」。
- **为什么有的 GitHub 仓库提示“缺少 `npx` / `uvx`”？**：说明该仓库包含需要 Node.js 或 Python `uv` 启动的 MCP 服务。其随附的 `skills/` 规则仍可直接使用；按提示补装对应环境并点顶部**冷启动**即可完整启用 MCP 工具。
- **自定义标签与订阅记录存在哪里？更新插件会丢吗？**：分别保存在本地插件目录的 `user_tags.json` 与 `subscriptions.json` 中，已被 `.gitignore` 隔离且覆盖更新源码时不会清空个人配置。

---

## 更新日志

| 版本 | 更新内容 |
| :--- | :--- |
| **v2.0.0** | **全面体验与视觉大升级（全程 0 Token）**：新增可交互 SVG 生态饼图/双环仪表盘与 4 套毛玻璃撞色主题；新增中英语义对齐检索、相关性二次校验、GitHub 链接直查、涉政/乱码自动净化与批量加速翻译；支持 5 种排序模式切换原地刷新（不跳屏）+ 手动「重新加载」按钮与底部分批翻页；新增可扩展自定义标签与卡片打标；修复深浅主题悬停对比度，完善顶部按钮（刷新/热重载/冷启动/目录）Toast 与内置确认弹窗反馈。 |
| **v1.1.0** | 新增 GitHub 原网页版 README 抓取渲染与本地图片防裂图代理；新增 DOM 原位一键翻译（自动跳过代码块）；优化超长简介 3 行折叠与限高滚动抽屉。 |
| **v1.0.0** | 首个版本发布：原生侧边栏发现/已安装双视图、7 大中文精选分类、GitHub 实时检索、国内镜像加速与隔离解压、自动补全 `plugin.json`、`npx`/`uvx` 环境检测与 Windows 免占 C 盘目录联接安装脚本。 |

---

## 许可与免责声明

本项目基于 [MIT License](./LICENSE) 开源，欢迎通过 Issue 或 PR 参与改进。本项目为独立开源社区插件，与 Google / Antigravity 及 GitHub 官方无隶属或背书关系；通过全网检索或外部 URL 安装的第三方开源仓库均由其原作者维护，请在启用未知 MCP 工具前仔细查阅其源码与权限说明。

## Star History

<a href="https://www.star-history.com/#One-point-cirle/antigravity-workshop&type=date&legend=top-left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=One-point-cirle/antigravity-workshop&type=date&theme=dark&legend=top-left" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=One-point-cirle/antigravity-workshop&type=date&legend=top-left" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=One-point-cirle/antigravity-workshop&type=date&legend=top-left" />
  </picture>
</a>

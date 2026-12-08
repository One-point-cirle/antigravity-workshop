<div align="center">

<img src="./assets/logo.svg" alt="Antigravity 插件创意工坊图标" width="88" height="88" />

# Antigravity Plugin Workshop · 插件创意工坊

**专为 Google Antigravity 打造的零 Token 侧边栏「Steam 创意工坊」式中文插件商店、语义检索与订阅管理器。**

[![Version](https://img.shields.io/badge/Version-v2.0.0-4f46e5?style=flat-square)](#-更新日志)
[![Architecture](https://img.shields.io/badge/Architecture-Native%20Sidecar-0ea5e9?style=flat-square)](#-架构与目录结构)
[![Token Cost](https://img.shields.io/badge/Runtime-0%20LLM%20Token-10b981?style=flat-square)](#-零-token-运行保障)
[![License](https://img.shields.io/badge/License-MIT-f59e0b?style=flat-square)](./LICENSE)

**简体中文** | [English](./README.en.md)

</div>

---

## 💡 这是用来干嘛的？

在 **Google Antigravity** 里折腾社区 Skills / MCP / Sidecar 插件，最耗精力的往往不是写代码，而是「找插件、看懂它、装上去」：

- **缺少原生中文侧边栏商店**：想按用途逛插件、对比 Star / 活跃度 / 风险评级并一键订阅安装，只能在浏览器和本地目录之间反复横跳；
- **中文搜 GitHub 容易跑偏**：直接搜中文短语常刷出毫不相干的杂库、涉政/垃圾仓库，甚至出现简介乱码、长达上万字或未汉化的英文/日文描述；
- **网络与安装门槛高**：国内直连 GitHub 经常超时，许多社区仓库又缺少 Antigravity 标准 `plugin.json`，手动复制容易踩 Windows 文件锁报错，缺 `npx`/`uvx` 依赖也无从察觉；
- **不想多花一分 AI Token**：找插件、翻译简介和整理标签本来就该是本地工具的事，绝不该额外消耗大模型额度。

**Plugin Workshop（插件创意工坊）** 以轻量零依赖的 Antigravity 原生 Sidecar 直接常驻右侧辅助栏，围绕 **「全流程 0 Token 本地引擎 + 可视化仪表盘 + 中英语义对齐净化检索 + 侧边栏原网页文档翻译 + 一键订阅与环境自检」** 打造五大核心能力。

---

## 🖼️ 五大核心模块一览

### 1. 可视化生态仪表盘与四套毛玻璃主题

<table>
<tr>
<td width="46%" valign="top">
<img src="./docs/screenshots/01-dashboard-discover.png" alt="可视化仪表盘与发现工坊" width="100%" />
</td>
<td width="54%" valign="top">

- **交互式 SVG 生态饼图**：发现页自动统计 34+ 精选插件分类占比（**点击任意扇区直接筛选对应分类**），执行 GitHub 检索后自动切换为本批仓库的**实时星级分布与均星指标**；支持随时折叠收起。
- **双环健康度 + KPI 瓷砖**：实时展示本地插件 **启用率**、**依赖就绪度**、精选目录数、实时批次数与自定义标签数，一眼掌握工作区插件健康状态。
- **四套高对比撞色主题**：内置 **松烟赤金 / 极昼原版 / 朱砂曜石 / 钴蓝蜜柚** 四套毛玻璃配色并持久化记忆，自动跟随 Antigravity 宿主明暗主题切换。
- **顶部全动作即时反馈**：顶部 **刷新 / 热重载 / 冷启动 / 目录** 均配旋转加载态、底部悬浮 Toast 与内置确认弹窗（彻底规避侧边栏 iframe 拦截 `window.confirm` 导致的“点击无反应”）。

</td>
</tr>
</table>

---

### 2. 零 Token 中英语义对齐检索、净化过滤与五种排序原地刷新

<table>
<tr>
<td width="46%" valign="top">
<img src="./docs/screenshots/02-github-search-sort.png" alt="中英语义对齐检索与五种排序" width="100%" />
</td>
<td width="54%" valign="top">

- **中英语义对齐 + 相关性二次校验**：纯本地领域词表 + 免费翻译双路检索（如输入「思维链汉化」自动对齐 `thinking translate`），按多概念命中度打分并剔除不相关杂库；同时支持直接输入 `https://github.com/owner/repo`、`owner/repo` 或用户主页链接精准直查。
- **自动净化涉政垃圾库与乱码简介**：本地拦截已知涉政/反动/锐评刷屏源（保留正常新闻/RSS 仓库），自动清洗异常乱码尾段与 Base64 噪声，统一限长并批量极速译为简体中文（含英/日/韩自动识别）。
- **手动触发防卡顿 + 五种排序原地刷新**：输入关键词不再逐字自动发请求（消除中文输入法卡顿），按回车或点 **搜索** 触发；支持 **高 Star 优先 / 综合相关度 / 最近更新 / 最多 Fork / 随机抽取**，切换排序或点 **重新加载** 直接在工具栏正下方原地刷新（附时间戳，不跳屏），并带 5 分钟本地缓存加速。
- **彩色指标体系 + 分批翻页器**：用不同颜色直观区分 **强烈推荐 / 值得一看**、**Star 档位**、**Fork 数**、**活跃度** 与 **相关度%**；底部提供 **`← 上一批` / `看另一批 →` / `随机看一批`** 分批切换，告别无限下拉。

</td>
</tr>
</table>

---

### 3. 自定义标签拓展、卡片打标与浅色模式高对比适配

<table>
<tr>
<td width="46%" valign="top">
<img src="./docs/screenshots/03-custom-tags-light.png" alt="自定义标签与浅色模式适配" width="100%" />
</td>
<td width="54%" valign="top">

- **可扩展自定义分类标签**：在分类栏点击 **`+ 自定义标签`** 即可新建个人标签（内置 **视频类 / 图片类 / 技能类 / 音频类 / 文档办公 / 学术科研 / 新闻类 / 桌宠** 一键预设），持久化保存至本地 `user_tags.json`。
- **标签即检索 + 卡片自由打标**：点击任意自定义标签会自动做中英语义对齐检索全网对应仓库；每张插件卡片均支持点击 **`+打标签`** 给常用插件归类标记。
- **可折叠详情抽屉**：列表摘要严格限行保持整齐，点击 **详细介绍** 展开核心功能、适用场景、环境要求、风险提示与项目直达链接。
- **深浅双主题高对比加固**：针对浅色/深色模式下胶囊按钮悬停与选中态做独立高对比配色，避免文字与背景融合。

</td>
</tr>
</table>

---

### 4. 侧边栏原网页版 README 阅读器与一键正文翻译

<table>
<tr>
<td width="46%" valign="top">
<img src="./docs/screenshots/04-readme-reader.png" alt="侧边栏原网页版 README 阅读器" width="100%" />
</td>
<td width="54%" valign="top">

- **原生还原 GitHub 网页排版**：点击卡片标题或 **侧边栏阅读 README**，直接拉取并清洗 GitHub 原网页版 `<article class="markdown-body">`，完整保留表格、折叠块、引用框、代码块与徽章。
- **本地图片代理防裂图**：内置 `/api/proxy-img` 结合系统代理与国内加速通道加载 README 远程配图，侧边栏内看图清晰不裂图。
- **DOM 原位一键翻译（跳过代码块）**：支持 **简体中文 / 繁體中文 / 日本語 / 한국어 / 原文** 自由切换，翻译正文时自动跳过代码块、命令与行内代码，保持技术文档可读性。

</td>
</tr>
</table>

---

### 5. 一键订阅安装、能力构成分析与运行环境缺口检测

<table>
<tr>
<td width="46%" valign="top">
<img src="./docs/screenshots/05-installed-manager.png" alt="已安装插件管理与环境检测" width="100%" />
</td>
<td width="54%" valign="top">

- **国内镜像加速 + 自动回退直连**：订阅任意精选插件或直接粘贴 GitHub URL 时，优先走镜像通道下载 ZIP，失败自动平滑切回 GitHub 直连；采用外部临时目录隔离解压，彻底避开 Windows 文件监控锁导致的 `ENOTEMPTY` 报错。
- **自动补全 `plugin.json` 清单**：遇到社区纯 Skill / MCP 仓库缺少 Antigravity 标准清单时，安装器自动生成合规 `plugin.json` 使其立即可被扫描识别。
- **已安装能力分析与依赖自检**：切至 **已安装** 页自动分析本机已装插件的 **MCP 工具 / Skills 技能 / Sidecar 面板 / Rules 规范** 占比，精准检测是否缺少 `Node.js (npx)` / `uv (uvx)` 运行环境并在卡片上明确告警，支持一键 **停用 / 启用 / 更新 / 卸载** 与顶部 **冷启动** 重载。

</td>
</tr>
</table>

---

## 📦 快速安装

### 环境要求

1. **Google Antigravity** 桌面端（支持原生长驻插件与 `AUX_PANE` Sidecar 面板）。
2. **零外部运行时依赖**：创意工坊直接由 Antigravity 内置运行环境与原生 `sidecar_sdk` 驱动，无需预先安装任何第三方 npm 包。

### Windows（PowerShell · 推荐，默认不占 C 盘）

```powershell
git clone https://github.com/One-point-cirle/antigravity-workshop.git
Set-Location antigravity-workshop
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

> 脚本会优先检测 `E:\` 或 `D:\` 非系统盘，将插件实体安放至 `E:\AntigravityPlugins\workshop` 并自动在 `%USERPROFILE%\.gemini\config\plugins` 建立 **NTFS 目录联接（Junction）**，避免 C 盘空间膨胀。如需指定目录可传 `-TargetDrive "D:\MyPlugins"`，如需直接拷贝到 C 盘默认目录可传 `-DirectCopy`。

### macOS / Linux

```bash
git clone https://github.com/One-point-cirle/antigravity-workshop.git
cd antigravity-workshop
chmod +x ./install.sh
./install.sh
```

> 默认安装至 `~/.gemini/config/plugins/workshop/`。

安装完成后，**完全重启一次 Google Antigravity**，在右侧辅助栏点击 **`+` → `创意工坊`** 即可使用（后续更新可直接点击面板顶部 **热重载** 或 **冷启动**）。

---

## ⚡ 零 Token 运行保障

创意工坊的设计底线是 **「插件自身运行绝不消耗任何大模型 Token」**：

- **无 MCP 注入、无 Agent 交互权限**：`sidecar.json` 显式声明 `"allows_user_interactions": false`，不会向主对话注入任何提示词或工具 Schema，零上下文开销。
- **100% 本地运算 + 公开免费接口**：中英语义对齐（本地词典 + 免费翻译）、多概念相关性打分、涉政/乱码清洗、5 种排序、统计仪表盘、自定义标签持久化与运行环境扫描，全部在本地 `main.mjs` 进程中完成。

---

## 🛡️ 内容净化、安全与隐私边界

- **内容净化**：内置常见涉政/反动/刷屏源过滤与乱码检测清洗，保留正常技术新闻与 RSS 信息流工具。
- **零凭证接触**：全程仅访问 GitHub 公开只读接口与公开仓库压缩包，绝不读取、存储或转发任何账号 Cookie / Token / OAuth 凭证。
- **开源风险提示**：社区开源仓库与外部 URL 插件由各自原作者维护，工坊会在卡片上用徽标提示风险等级（官方/低风险 vs 社区开源 vs 注意凭据），建议安装未知 MCP 工具前先在侧边栏查阅其 `README` 与权限范围。

---

## 🔧 架构与目录结构

```mermaid
flowchart LR
    UI["Antigravity 右侧边栏 UI<br/>(index.html · AUX_PANE)"] <-->|本地 REST API · 0 Token| BE["零依赖本地 Sidecar 引擎<br/>(main.mjs)"]
    BE -->|语义对齐 / 排序 / 缓存| GH["GitHub 公开搜索与仓库 API"]
    BE -->|涉政拦截 / 乱码清洗 / 批量翻译| CLEAN["内容净化与多语种模块"]
    BE -->|镜像优先 · 失败回退直连| DL["ZIP 隔离解压与清单补全"]
    DL -->|自动扫描 skills & mcp_config| PLUGINS["~/.gemini/config/plugins/<br/>(Windows Junction 映射非系统盘)"]
    BE <-->|本地持久化| DATA["subscriptions.json / user_tags.json"]
```

<details>
<summary>展开查看本地 Sidecar REST API 一览</summary>

| 端点 | 方法 | 作用说明 |
| :--- | :--- | :--- |
| `/api/catalog` | `GET` | 读取精选目录、本地已安装插件状态、依赖检测结果与自定义标签 |
| `/api/search-github` | `GET` | 支持直查链接、中英语义对齐、涉政过滤、相关性打分、5 种排序与 5 分钟缓存 |
| `/api/readme` | `GET` | 拉取 GitHub 原网页版 README（回退 Raw Markdown）并清洗排版 |
| `/api/proxy-img` | `GET` | 代理加载 README 远程图片（支持国内镜像回退），防止侧边栏图裂 |
| `/api/translate` | `POST` | 批量分片翻译简介与 README 正文节点（内置 3000 条内存缓存） |
| `/api/tags` / `add` / `delete` / `assign` | `GET/POST` | 管理自定义分类标签与卡片打标映射（落盘 `user_tags.json`） |
| `/api/install` / `toggle` / `uninstall` | `POST` | 镜像加速下载、隔离解压、补全 `plugin.json`、启停与卸载插件 |
| `/api/reload-self` / `restart-host` / `open-dir` | `POST` | 工坊后端热重载、触发 Antigravity 主程序冷启动与打开插件目录 |

</details>

<details>
<summary>展开查看项目目录结构</summary>

```text
antigravity-workshop/
├── assets/
│   └── logo.svg                        # 插件矢量图标
├── docs/
│   └── screenshots/                    # v2.0.0 五大核心模块 2x 高清实机截图
├── plugin.json                         # Antigravity 插件声明清单
├── install.ps1 / install.sh            # Windows（不占 C 盘联接）/ macOS / Linux 安装脚本
├── LICENSE                             # MIT 开源协议
├── README.md / README.en.md            # 中英文图文说明文档
└── sidecars/
    └── workshop_ui/
        ├── sidecar.json                # Sidecar AUX_PANE 侧边栏配置（0 Token 无 Agent 注入）
        ├── package.json                # ESM 模块声明
        ├── main.mjs                    # 零依赖 Node 本地后端
        ├── index.html                  # 单文件响应式毛玻璃交互前端
        └── catalog.json                # 34+ 中文精选插件目录
```

</details>

<details>
<summary>展开查看插件类型与运行环境说明</summary>

1. **纯 Skill / Rule / 导航文档类仓库（开箱即用 ✅）**：包含 `skills/` 规范目录或 Markdown 规则的仓库，工坊会在缺失 `plugin.json` 时自动补全，订阅后立即可用。
2. **MCP Server 工具类仓库（按需补齐运行环境 ⚙️）**：部分开源 MCP 服务依赖本机 `npx`（Node.js）或 `uvx`（Python uv）。工坊会在安装时自动扫描 `mcp_config.json` / `mcp.json` 并比对本机 `PATH`，缺少依赖时在卡片上明确提示，补装后点击顶部 **冷启动** 即可生效。

</details>

---

## 📋 更新日志

| 版本 | 更新内容 |
| :--- | :--- |
| **v2.0.0** | **全面体验与视觉大升级（全程 0 Token）**：新增可交互 SVG 生态饼图/双环仪表盘与 4 套毛玻璃撞色主题；新增中英语义对齐检索、相关性二次校验、GitHub 链接直查、涉政/乱码自动净化与批量加速翻译；支持 5 种排序模式切换原地刷新 + 手动「重新加载」按钮与底部分批翻页；新增可扩展自定义标签与卡片打标；修复深浅主题悬停对比度与顶部操作按钮（刷新/热重载/冷启动）即时反馈与内置确认弹窗。 |
| **v1.1.0** | 新增 GitHub 原网页版 README 抓取渲染与本地图片防裂图代理；新增 DOM 原位一键翻译（自动跳过代码块）；优化超长简介 3 行折叠与限高滚动抽屉。 |
| **v1.0.0** | 首个版本发布：原生侧边栏发现/已安装双视图、7 大中文精选分类、GitHub 实时检索、国内镜像加速与隔离解压、自动补全 `plugin.json`、`npx`/`uvx` 环境检测与 Windows 免占 C 盘目录联接安装脚本。 |

---

## 🤝 参与贡献

欢迎通过 Issue 反馈检索词库扩充、新镜像源、跨平台兼容或界面体验建议，也欢迎直接提 PR 补充优质中文插件条目到 `catalog.json`。本项目采用 [MIT 许可证](./LICENSE)。

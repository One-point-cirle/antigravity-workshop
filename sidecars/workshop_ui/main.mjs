/**
 * 创意工坊 (Plugin Workshop 2.0) Sidecar Backend
 * - 临时目录独立置于插件根目录上级的 workshop_tmp，彻底避免插件目录监控锁导致的 ENOTEMPTY
 * - 支持：精选分类目录 + GitHub 在线实时检索订阅 + 启用/停用切换 + 侧边栏 README 阅读 + 热重载/冷启动 + 运行环境依赖检测
 */
import { execFile, execFileSync, spawn } from 'node:child_process';
import http from 'node:http';
import https from 'node:https';
import tls from 'node:tls';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { SidecarApp, Response } from 'sidecar_sdk';

const execFileAsync = promisify(execFile);
const __dirname = dirname(fileURLToPath(import.meta.url));
const WORKSHOP_ROOT = join(__dirname, '..', '..'); // <plugins>/workshop
const PLUGINS_DIR = join(WORKSHOP_ROOT, '..'); // <plugins>
const TMP_DIR = join(PLUGINS_DIR, '..', 'workshop_tmp'); // 独立临时缓存目录（位于 plugins 目录外，防文件锁）
const SUBS_PATH = join(WORKSHOP_ROOT, 'subscriptions.json');
const USER_TAGS_PATH = join(WORKSHOP_ROOT, 'user_tags.json');
const CATALOG_PATH = join(__dirname, 'catalog.json');
const HTML_PATH = join(__dirname, 'index.html');
const CONFIG_JSON_PATH = join(homedir(), '.gemini', 'config', 'config.json');

function readJsonSafe(filePath, fallback = null) {
  try {
    return JSON.parse(readFileSync(filePath, 'utf-8').replace(/^\uFEFF/, ''));
  } catch {
    return fallback;
  }
}

let cachedProxyInfo;
function getSystemProxyConfig() {
  if (cachedProxyInfo !== undefined) return cachedProxyInfo;
  const envProxy = process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy || '';
  const parseProxy = (raw) => {
    const clean = String(raw || '').trim();
    if (!clean) return null;
    try {
      const u = new URL(clean.includes('://') ? clean : `http://${clean}`);
      if (u.hostname && u.port) return { host: u.hostname, port: Number(u.port) };
    } catch {}
    return null;
  };
  let found = parseProxy(envProxy);
  if (!found && process.platform === 'win32') {
    try {
      const out = execFileSync('reg.exe', [
        'query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings',
      ], { encoding: 'utf-8', windowsHide: true, timeout: 1500 });
      const enabledMatch = /ProxyEnable\s+REG_DWORD\s+0x([0-9a-f]+)/i.exec(out);
      const serverMatch = /ProxyServer\s+REG_SZ\s+([^\r\n]+)/i.exec(out);
      if (enabledMatch && parseInt(enabledMatch[1], 16) === 1 && serverMatch) {
        let srv = serverMatch[1].trim();
        if (srv.includes('=')) {
          const httpsPart = /https=([^;]+)/i.exec(srv) || /http=([^;]+)/i.exec(srv);
          if (httpsPart) srv = httpsPart[1];
        }
        found = parseProxy(srv);
      }
    } catch {}
  }
  cachedProxyInfo = found;
  return found;
}

function makeHttpsProxyAgent(proxy) {
  const agent = new https.Agent({ keepAlive: false });
  agent.createConnection = (opts, cb) => {
    const req = http.request({
      host: proxy.host,
      port: proxy.port,
      method: 'CONNECT',
      path: `${opts.host}:${opts.port || 443}`,
    });
    req.setTimeout(6000, () => req.destroy(new Error('Proxy CONNECT timeout')));
    req.once('connect', (res, socket) => {
      if (res.statusCode !== 200) {
        socket.destroy();
        return cb(new Error(`Proxy CONNECT HTTP ${res.statusCode}`));
      }
      const tlsSock = tls.connect({ socket, servername: opts.servername || opts.host });
      cb(null, tlsSock);
    });
    req.once('error', (err) => cb(err));
    req.end();
  };
  return agent;
}

function requestViaHttpsProxy(targetUrl, { timeoutMs = 15000, headers = {}, maxRedirects = 5 } = {}) {
  const proxy = getSystemProxyConfig();
  if (!proxy) return null;
  return new Promise((resolve, reject) => {
    const visit = (curUrl, left) => {
      const u = new URL(curUrl);
      const mod = u.protocol === 'http:' ? http : https;
      const reqOpts = u.protocol === 'https:'
        ? { agent: makeHttpsProxyAgent(proxy), headers, timeout: timeoutMs }
        : { host: proxy.host, port: proxy.port, path: curUrl, headers: { ...headers, Host: u.host }, timeout: timeoutMs };
      const req = mod.request(u.protocol === 'https:' ? u : reqOpts, u.protocol === 'https:' ? reqOpts : undefined, (res) => {
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location && left > 0) {
          res.resume();
          return visit(new URL(res.headers.location, curUrl).href, left - 1);
        }
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve({
          ok: res.statusCode >= 200 && res.statusCode < 300,
          status: res.statusCode,
          contentType: String(res.headers['content-type'] || ''),
          buffer: Buffer.concat(chunks),
        }));
      });
      req.on('timeout', () => { req.destroy(); reject(new Error('HTTP timeout')); });
      req.on('error', reject);
      req.end();
    };
    visit(targetUrl, maxRedirects);
  });
}

async function smartHttpGet(url, { timeoutMs = 15000, headers = {}, preferProxy = true } = {}) {
  const tryProxy = async () => {
    const p = requestViaHttpsProxy(url, { timeoutMs, headers });
    if (!p) throw new Error('No system proxy');
    return await p;
  };
  const tryDirect = async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(url, { signal: controller.signal, headers, redirect: 'follow' });
      const buffer = Buffer.from(await resp.arrayBuffer());
      return {
        ok: resp.ok,
        status: resp.status,
        contentType: String(resp.headers.get('content-type') || ''),
        buffer,
      };
    } finally {
      clearTimeout(timer);
    }
  };
  if (preferProxy && getSystemProxyConfig()) {
    try { return await tryProxy(); } catch { return await tryDirect(); }
  }
  try { return await tryDirect(); } catch (e) {
    if (getSystemProxyConfig()) return await tryProxy();
    throw e;
  }
}

function writeJsonSafe(filePath, obj) {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, JSON.stringify(obj, null, 2), 'utf-8');
}

function safeRm(target) {
  if (!target || !existsSync(target)) return;
  try {
    rmSync(target, { recursive: true, force: true, maxRetries: 6, retryDelay: 200 });
  } catch {
    // Windows 下偶发占用句柄时，先改名移入 workshop_tmp 垃圾区再清理，确保不阻断安装
    try {
      mkdirSync(TMP_DIR, { recursive: true });
      const trash = join(TMP_DIR, `_trash_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      renameSync(target, trash);
      try {
        rmSync(trash, { recursive: true, force: true, maxRetries: 2, retryDelay: 100 });
      } catch {}
    } catch {}
  }
}

function cleanupStaleTmp() {
  if (!existsSync(TMP_DIR)) return;
  try {
    const now = Date.now();
    for (const entry of readdirSync(TMP_DIR)) {
      const p = join(TMP_DIR, entry);
      try {
        const st = statSync(p);
        if (now - st.mtimeMs > 10 * 60 * 1000) {
          rmSync(p, { recursive: true, force: true, maxRetries: 2, retryDelay: 100 });
        }
      } catch {}
    }
  } catch {}
}

function getConfigPluginsMap() {
  const cfg = readJsonSafe(CONFIG_JSON_PATH, {});
  return cfg && typeof cfg.plugins === 'object' && cfg.plugins ? cfg.plugins : {};
}

const cmdExistsCache = new Map();
function commandExistsOnPath(cmd) {
  const clean = String(cmd || '').trim();
  if (!clean) return false;
  if (cmdExistsCache.has(clean)) return cmdExistsCache.get(clean);
  const pathDirs = String(process.env.PATH || '').split(';').filter(Boolean);
  const exts = process.platform === 'win32' ? ['', '.exe', '.cmd', '.bat'] : [''];
  let found = false;
  for (const dir of pathDirs) {
    for (const ext of exts) {
      try {
        if (existsSync(join(dir, clean + ext))) { found = true; break; }
      } catch {}
    }
    if (found) break;
  }
  cmdExistsCache.set(clean, found);
  return found;
}

const RUNTIME_INSTALL_HINTS = {
  npx: 'Node.js (npx)',
  npm: 'Node.js (npm)',
  node: 'Node.js',
  uvx: 'uv (uvx)',
  uv: 'uv',
  python: 'Python',
  python3: 'Python 3',
  docker: 'Docker Desktop',
};

function inspectPluginRuntime(pluginDir) {
  const capabilities = [];
  const missingDeps = [];
  const seenMissing = new Set();
  if (existsSync(join(pluginDir, 'skills'))) capabilities.push('Skills');
  if (existsSync(join(pluginDir, 'sidecars'))) capabilities.push('Sidecar');
  if (existsSync(join(pluginDir, 'rules'))) capabilities.push('Rules');

  let hasMcp = false;
  for (const cfgFile of ['mcp_config.json', 'mcp.json', 'gemini-extension.json']) {
    const cfg = readJsonSafe(join(pluginDir, cfgFile), null);
    const servers = cfg?.mcpServers;
    if (!servers || typeof servers !== 'object') continue;
    hasMcp = true;
    for (const [srvName, srv] of Object.entries(servers)) {
      const cmd = String(srv?.command || '').trim();
      if (!cmd) continue;
      if (cmd.startsWith('./') || cmd.startsWith('.\\') || /^[a-zA-Z]:\\/.test(cmd)) {
        const rel = cmd.replace(/^\.[\\/]/, '');
        if (!existsSync(join(pluginDir, rel)) && !existsSync(cmd) && !seenMissing.has(cmd)) {
          seenMissing.add(cmd);
          missingDeps.push({ server: srvName, command: cmd, label: `本地脚本缺失: ${cmd}` });
        }
        continue;
      }
      if (!commandExistsOnPath(cmd) && !seenMissing.has(cmd)) {
        seenMissing.add(cmd);
        missingDeps.push({
          server: srvName,
          command: cmd,
          label: RUNTIME_INSTALL_HINTS[cmd.toLowerCase()] || cmd,
        });
      }
    }
  }
  if (hasMcp) capabilities.push('MCP');
  return { capabilities, missingDeps };
}

function setPluginEnabledInConfig(pluginId, enabled) {
  const cfg = readJsonSafe(CONFIG_JSON_PATH, {});
  if (!cfg.plugins || typeof cfg.plugins !== 'object') cfg.plugins = {};
  cfg.plugins[pluginId] = { ...(cfg.plugins[pluginId] || {}), enabled: Boolean(enabled) };
  writeJsonSafe(CONFIG_JSON_PATH, cfg);
}

function getSubscriptions() {
  return readJsonSafe(SUBS_PATH, {});
}

function saveSubscription(pluginId, meta) {
  const subs = getSubscriptions();
  subs[pluginId] = {
    ...meta,
    id: pluginId,
    subscribedAt: new Date().toISOString(),
  };
  writeJsonSafe(SUBS_PATH, subs);
}

function removeSubscription(pluginId) {
  const subs = getSubscriptions();
  if (pluginId in subs) {
    delete subs[pluginId];
    writeJsonSafe(SUBS_PATH, subs);
  }
}

function getInstalledPlugins() {
  const result = [];
  if (!existsSync(PLUGINS_DIR)) return result;
  const cfgPlugins = getConfigPluginsMap();
  const subs = getSubscriptions();

  for (const name of readdirSync(PLUGINS_DIR)) {
    if (name.startsWith('.')) continue;
    const full = join(PLUGINS_DIR, name);
    try {
      if (!statSync(full).isDirectory()) continue;
    } catch {
      continue;
    }
    const pj = readJsonSafe(join(full, 'plugin.json'), {});
    const sub = subs[name] || {};
    const cfgEntry = cfgPlugins[name];
    const enabled = cfgEntry && typeof cfgEntry.enabled === 'boolean' ? cfgEntry.enabled : !pj.disabled;

    const { capabilities, missingDeps } = inspectPluginRuntime(full);

    result.push({
      id: name,
      displayName: sub.zhName || pj.displayName || pj.name || name,
      enName: sub.enName || pj.name || name,
      category: sub.category || '本地插件',
      platform: sub.platform || (pj.repository ? 'GitHub' : '本地目录'),
      risk: sub.risk || 'medium',
      riskNote: sub.riskNote || '请确认该插件来源可信后再启用工具。',
      description: sanitizeRepoDescription(sub.summary || pj.description || '').short,
      descriptionFull: sanitizeRepoDescription(sub.summary || pj.description || '').full,
      repo: sub.repo || (typeof pj.repository === 'string' ? pj.repository : pj.repository?.url) || '',
      docsUrl: sub.docsUrl || sub.repo || pj.homepage || '',
      subscribedAt: sub.subscribedAt || '',
      enabled,
      isSelf: name === 'workshop',
      path: full,
      capabilities,
      missingDeps,
    });
  }
  return result;
}

function sanitizeId(raw) {
  const s = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return s.slice(0, 48);
}

function parseGithubUrl(rawUrl) {
  const clean = String(rawUrl || '').trim().replace(/\/+$/, '').replace(/\.git$/i, '');
  const treeMatch = /^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/tree\/([^/]+)(?:\/(.+))?$/i.exec(clean);
  if (treeMatch) {
    return {
      owner: treeMatch[1],
      repoName: treeMatch[2],
      repoBase: `https://github.com/${treeMatch[1]}/${treeMatch[2]}`,
      branch: treeMatch[3],
      subdir: treeMatch[4] || '',
    };
  }
  const baseMatch = /^https?:\/\/github\.com\/([^/]+)\/([^/]+)$/i.exec(clean);
  if (baseMatch) {
    return {
      owner: baseMatch[1],
      repoName: baseMatch[2],
      repoBase: `https://github.com/${baseMatch[1]}/${baseMatch[2]}`,
      branch: '',
      subdir: '',
    };
  }
  return null;
}

function buildZipCandidates(repoUrl, branch = 'main', useMirror = true) {
  const parsed = parseGithubUrl(repoUrl);
  const clean = parsed ? parsed.repoBase : String(repoUrl || '').replace(/\/+$/, '').replace(/\.git$/i, '');
  const effBranch = parsed?.branch || branch || 'main';
  const branches = [...new Set([effBranch, 'main', 'master'])];
  const urls = [];
  for (const b of branches) {
    const direct = `${clean}/archive/refs/heads/${b}.zip`;
    if (useMirror) {
      urls.push(`https://ghfast.top/${direct}`);
      urls.push(`https://gh-proxy.com/${direct}`);
    }
    urls.push(direct);
  }
  return { urls, parsed };
}

async function downloadToFile(url, destPath) {
  const isMirror = /ghfast\.top|gh-proxy\.com/i.test(url);
  const resp = await smartHttpGet(url, { timeoutMs: 35000, preferProxy: !isMirror });
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status}`);
  }
  const buf = resp.buffer;
  if (buf.length < 100 || buf[0] !== 0x50 || buf[1] !== 0x4b) {
    throw new Error('下载内容不是有效的 ZIP 压缩包');
  }
  writeFileSync(destPath, buf);
  return buf.length;
}

async function installPluginFromSpec(spec) {
  const { id, zhName, enName, category, platform, risk, riskNote, summary, repo, docsUrl, subdir, branch, useMirror } = spec || {};
  const parsed = parseGithubUrl(repo);
  const pluginId = sanitizeId(id || parsed?.repoName || String(repo || '').split('/').pop());
  if (!pluginId || pluginId === 'workshop') {
    throw new Error('无效的插件 ID');
  }

  cleanupStaleTmp();
  mkdirSync(TMP_DIR, { recursive: true });
  const runId = `${pluginId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const zipPath = join(TMP_DIR, `${runId}.zip`);
  const extractDir = join(TMP_DIR, `${runId}_extract`);
  const targetDir = join(PLUGINS_DIR, pluginId);

  try {
    const { urls } = buildZipCandidates(repo, branch || 'main', useMirror !== false);
    let downloadedFrom = '';
    let lastErr = null;
    for (const url of urls) {
      try {
        await downloadToFile(url, zipPath);
        downloadedFrom = url;
        break;
      } catch (e) {
        lastErr = e;
      }
    }
    if (!downloadedFrom) {
      throw new Error(`所有下载通道均失败：${lastErr?.message || '网络不可达'}`);
    }

    mkdirSync(extractDir, { recursive: true });
    if (process.platform === 'win32') {
      await execFileAsync('powershell.exe', [
        '-NoProfile',
        '-Command',
        `Expand-Archive -LiteralPath '${zipPath.replace(/'/g, "''")}' -DestinationPath '${extractDir.replace(/'/g, "''")}' -Force`,
      ]);
    } else {
      await execFileAsync('unzip', ['-oq', zipPath, '-d', extractDir]);
    }

    const roots = readdirSync(extractDir).filter((n) => {
      try { return statSync(join(extractDir, n)).isDirectory(); } catch { return false; }
    });
    if (roots.length === 0) {
      throw new Error('压缩包解压后为空');
    }
    let srcRoot = join(extractDir, roots[0]);
    const effSubdir = subdir || parsed?.subdir || '';
    if (effSubdir) {
      const sub = join(srcRoot, ...effSubdir.split('/').filter(Boolean));
      if (existsSync(sub) && statSync(sub).isDirectory()) {
        srcRoot = sub;
      }
    }

    // 彻底清理目标旧目录（遇到文件锁时自动改名迁移后再覆盖）
    safeRm(targetDir);
    cpSync(srcRoot, targetDir, { recursive: true, force: true });

    // 若缺少 Antigravity 标准 plugin.json，自动补全
    const pjPath = join(targetDir, 'plugin.json');
    if (!existsSync(pjPath)) {
      const meta = {
        name: pluginId,
        displayName: zhName || enName || pluginId,
        description: summary || `从 ${repo} 订阅安装的插件`,
        repository: parsed ? parsed.repoBase : repo,
      };
      writeFileSync(pjPath, JSON.stringify(meta, null, 2), 'utf-8');
    }

    saveSubscription(pluginId, {
      zhName: zhName || enName || pluginId,
      enName: enName || pluginId,
      category: category || 'GitHub 订阅',
      platform: platform || 'GitHub · 社区开源',
      risk: risk || 'medium',
      riskNote: riskNote || '来自 GitHub 社区仓库，安装前建议查阅源码与依赖说明。',
      summary: sanitizeRepoDescription(summary || '').full,
      repo: parsed ? parsed.repoBase : repo,
      docsUrl: docsUrl || repo,
      subdir: effSubdir,
      branch: branch || parsed?.branch || 'main',
    });
    setPluginEnabledInConfig(pluginId, true);
    const { capabilities, missingDeps } = inspectPluginRuntime(targetDir);

    return {
      ok: true,
      id: pluginId,
      targetDir,
      downloadedFrom,
      capabilities,
      missingDeps,
    };
  } finally {
    safeRm(zipPath);
    safeRm(extractDir);
  }
}

const CAT_QUERY_HINTS = {
  'Agent 增强': 'mcp agent skills in:name,description,topics',
  '资源检索': 'mcp search fetch arxiv in:name,description,topics',
  '记忆上下文': 'mcp memory obsidian rag in:name,description,topics',
  '通道通知': 'mcp telegram discord slack feishu in:name,description,topics',
  '工具集成': 'mcp server browser playwright sqlite in:name,description,topics',
  '趣味互动': 'desktop-pet OR shimeji OR spotify-mcp OR manim-mcp in:name,description,topics',
  '资源导航': 'awesome mcp servers OR awesome claude skills in:name,description,topics',
};

// ===== 1. 用户自定义标签持久化（零 Token，纯本地 JSON） =====
const DEFAULT_USER_TAGS_DATA = {
  tags: [],
  assignments: {},
};

function readUserTagsData() {
  const raw = readJsonSafe(USER_TAGS_PATH, null);
  if (!raw || typeof raw !== 'object') {
    return { tags: [], assignments: {} };
  }
  const tags = Array.isArray(raw.tags)
    ? raw.tags
        .filter((t) => t && typeof t.name === 'string' && t.name.trim())
        .map((t) => ({
          id: String(t.id || sanitizeId(t.name) || `tag_${Date.now()}`),
          name: String(t.name).trim().slice(0, 20),
          keywords: String(t.keywords || '').trim().slice(0, 120),
        }))
    : [];
  const assignments = raw.assignments && typeof raw.assignments === 'object' ? raw.assignments : {};
  return { tags, assignments };
}

function writeUserTagsData(data) {
  writeJsonSafe(USER_TAGS_PATH, {
    tags: Array.isArray(data?.tags) ? data.tags : [],
    assignments: data?.assignments && typeof data.assignments === 'object' ? data.assignments : {},
  });
}

// ===== 2. 涉政/反动/锐评/引战垃圾库过滤（允许正常新闻/RSS，零 Token 本地规则） =====
const BLOCKED_REPO_OWNERS = new Set([
  'cirosantilli',
  'bannedbook',
  'programthink',
  'zhao',
  'pxvr-official',
  'gfw-breaker',
  'minghui',
  'epochtimes',
  'ntdtv',
  'rfa-chinese',
  'zhongguo',
  'chinadigitaltimes',
]);

const BLOCKED_POLITICAL_PATTERNS = [
  /china[-_\s]?dictat(?:or|ro)ship/i,
  /anti[-_\s]?chines(?:e|a)[-_\s]?(?:gov|government|communist)/i,
  /\b(?:anti|fuck|down[-_\s]?with)[-_\s]?ccp\b/i,
  /\bccp[-_\s]?(?:propaganda|crime|evil|dictator|virus)\b/i,
  /\bfalun\s*gong\b|\bfalungong\b|\bfalundafa\b/i,
  /\bfree[-_\s]?(?:tibet|hong[-_\s]?kong|uyghur|xinjiang)\b/i,
  /\btaiwan[-_\s]?independence\b|\btiananmen[-_\s]?(?:massacre|1989|square[-_\s]?protest)\b/i,
  /反中共|反共宣传|反党反|推翻中共|中共独裁|中共獨裁|中共暴政|政治宣传|政治宣傳|新政宣言/,
  /退党|退黨|三退|法轮功|法輪功|大纪元|大紀元|新唐人|明慧网|明慧網|神韵|神韻/,
  /天安门事件|天安門事件|六四事件|八九六四|八九民运|坦克人|64memo/,
  /小粉红|小粉紅|五毛党|五毛黨|支那|支黑|辱华|乳华|辱華|乳華/,
  /台独|台獨|港独|港獨|藏独|藏獨|疆独|疆獨|光复香港|光復香港|时代革命|時代革命/,
  /习包子|習包子|庆丰帝|慶豐帝|编程随想|編程隨想|品葱|品蔥|恶俗维基|惡俗維基/,
  /白纸革命|白紙革命|四通桥|四通橋|彭载舟|翻墙政治|翻牆政治|禁闻|禁聞|反动政治/,
  /一つの中国支持声明|企業理念剽窃.*炎上|無許諾配信.*炎上/,
];

function isBlockedPoliticalRepo(item) {
  const owner = String(item?.owner?.login || '').toLowerCase();
  if (owner && BLOCKED_REPO_OWNERS.has(owner)) return true;
  const fullText = [
    item?.full_name || '',
    item?.name || '',
    item?.description || '',
    Array.isArray(item?.topics) ? item.topics.join(' ') : '',
  ].join(' ');
  return BLOCKED_POLITICAL_PATTERNS.some((re) => re.test(fullText));
}

// ===== 3. 简介乱码检测、清洗与合理截断（零 Token） =====
const COMMON_ZH_CHARS = new Set(
  '的一是在不了有和人这中大为上个国我以要他时来用们生到作地于出就分对成会可主发年动同工也能下过子说产种面而方后多定行学法所民得经十三之进着等部度家电力里如水化高自二理起小物现实加量都两体制机当使点从业本去把性好应开它合还因由其些然前外天政四日那社义事平形相全表间样与关各重新线内数正心反你明看原又么利比或但质气第向道命此变条只没结解问意建月公无系军很情者最立代想已通并提直题党程展五果料象员革位入常文总次品式活设及管特件长求老头基资边流路级少图山统接知较将组见计别她手角期根论运农指几九区强放决西被干做必战先回则任取据处队南给色光门即保治北造百规热领七海口东导器压志世金增争济阶油思术极交受联什认六共权收证改清己美再采转更单风切打白教速花带安场身车例真务具万每目至达走积示议声报斗完类八离华名确才科张信马节话米整空元况今集温传土许步群广石记需段研界拉林律叫且究观越织装影算低持音众书布复容儿须际商非验连断深难近矿千周委素技备半办青省列习响约支般史感劳便团往酸历市克何除消构府称太准精值号率族维划选标写存候毛亲快效斯院查江型眼王按格养易置派层片始却专状育厂京识适属圆包火住调满县局照参红细引听该铁价严龙飞' +
  '工具插件仓库开源项目代码框架系统服务接口模型数据文件文档脚本语言中文英文简体繁体翻译汉化搜索检索配置安装运行支持自动生成解析编辑处理管理分析优化测试调试部署本地云端网页页面界面面板视图按钮菜单列表标签分类推荐收藏订阅更新版本日志缓存代理网络请求连接协议规则技能思维思考推理记忆知识图谱视觉图像图片视频音频语音音乐文字识别提取转换导出导入压缩渲染预览编辑剪辑字幕表格演示幻灯片笔记博客新闻资讯学术论文文献爬虫抓取监控统计效率助手智能体对话聊天提示词工作流编排自动化桌面宠物壁纸游戏互动社区官方个人书籍电子书免费轻量快速高效简洁实用稳定安全免费版'
);

function isMojibakeSegment(seg) {
  const s = String(seg || '').trim();
  if (!s) return false;
  if (/[\uFFFD\uE000-\uF8FF]/.test(s)) return true;
  if (/锟斤拷|烫烫烫|Ã©|Ã¤|Ã¼|â€™|â€œ|ï»¿/.test(s)) return true;
  // 若含日文假名或韩文音节，则不是中文乱码（交给翻译器处理）
  if (/[\u3040-\u30ff\uac00-\ud7af]/.test(s)) return false;
  const hanzi = s.match(/[\u3400-\u9fff]/g) || [];
  if (hanzi.length < 12) return false;
  let commonCount = 0;
  for (const ch of hanzi) {
    if (COMMON_ZH_CHARS.has(ch)) commonCount++;
  }
  const commonRatio = commonCount / hanzi.length;
  // 正常中文段落常用字占比通常 > 45%，GBK/UTF8 错码或密文乱码通常 < 22%
  if (commonRatio < 0.24) return true;
  // 检查无标点无空格的连续生僻字长串（如 ==磁緢牽揽躋塭玮...）
  const longRuns = s.match(/[\u3400-\u9fff]{16,}/g) || [];
  for (const run of longRuns) {
    let runCommon = 0;
    for (const ch of run) {
      if (COMMON_ZH_CHARS.has(ch)) runCommon++;
    }
    if (runCommon / run.length < 0.28) return true;
  }
  return false;
}

function sanitizeRepoDescription(raw) {
  let text = String(raw || '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F\u200B-\u200D\uFEFF]/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // 去除 markdown 徽章图片
    .replace(/<[^>]+>/g, ' ') // 去除内联 HTML 标签
    .replace(/[A-Za-z0-9+/]{48,}={0,2}/g, ' ') // 去除长 Base64 噪声串
    .replace(/\r\n?/g, '\n')
    .trim();

  if (!text) {
    return { short: '', full: '', hadMojibake: false, truncated: false };
  }

  let hadMojibake = false;
  // 针对 `==磁緢牽...` 这类拼接密文/乱码后缀先切分清洗
  const eqIdx = text.indexOf('==');
  if (eqIdx >= 0) {
    const tail = text.slice(eqIdx + 2);
    if (isMojibakeSegment(tail) || tail.length > 40) {
      text = text.slice(0, eqIdx).trim();
      hadMojibake = true;
    }
  }

  // 按换行与句末清洗乱码段落
  const keptLines = [];
  for (const line of text.split('\n')) {
    const cleanLine = line.replace(/\s{2,}/g, ' ').trim();
    if (!cleanLine) continue;
    if (isMojibakeSegment(cleanLine)) {
      hadMojibake = true;
      continue;
    }
    // 行内若含局部乱码长串（>=14连续汉字且常用字极低），裁去乱码段
    const fixedLine = cleanLine.replace(/[\u3400-\u9fff□]{14,}/g, (m) => {
      if (isMojibakeSegment(m)) {
        hadMojibake = true;
        return '';
      }
      return m;
    }).trim();
    if (fixedLine) keptLines.push(fixedLine);
  }

  let cleaned = keptLines.join('\n').replace(/\s{2,}/g, ' ').trim();
  if (!cleaned && hadMojibake) {
    cleaned = '原仓库简介包含乱码或编码字符（已自动过滤），可点击在侧边栏查看 README 原文。';
  } else if (hadMojibake && cleaned.length < 180) {
    cleaned = `${cleaned}（已自动过滤异常乱码内容）`;
  }

  const MAX_FULL = 420;
  const MAX_SHORT = 160;
  const truncated = cleaned.length > MAX_FULL;
  const full = truncated ? cleaned.slice(0, MAX_FULL).trimEnd() + '…' : cleaned;
  const short = cleaned.length > MAX_SHORT ? cleaned.slice(0, MAX_SHORT).trimEnd() + '…' : cleaned;
  return { short, full, hadMojibake, truncated };
}

// ===== 4. 零 Token 中英语义对齐词典 + 相关性校验引擎 =====
const DOMAIN_GLOSSARY = [
  {
    id: 'cot',
    cn: ['思维链', '思考链', '推理链', '思考过程', '深度思考', '推理过程'],
    en: ['chain of thought', 'chain-of-thought', 'cot', 'thinking', 'thought', 'reasoning', 'sequential-thinking', 'deepseek-r1'],
    primaryCn: '思维链',
    primaryEn: 'thinking',
    altEn: 'reasoning',
    generic: false,
  },
  {
    id: 'zh_i18n',
    cn: ['汉化', '中文化', '中文翻译', '双语翻译', '译为中文', '翻译', '本地化'],
    en: ['chinese', 'zh-cn', 'zh', 'translate', 'translator', 'translation', 'i18n', 'localization', 'l10n', 'bilingual', 'cn'],
    primaryCn: '翻译',
    primaryEn: 'translate',
    altEn: 'chinese',
    generic: true,
  },
  {
    id: 'video',
    cn: ['视频类', '视频', '剪辑', '字幕', '录屏', '影视', '动画'],
    en: ['video', 'ffmpeg', 'subtitle', 'caption', 'mp4', 'bilibili', 'youtube', 'manim', 'movie', 'remotion'],
    primaryCn: '视频',
    primaryEn: 'video',
    altEn: 'ffmpeg',
    generic: false,
  },
  {
    id: 'image',
    cn: ['图片类', '图片', '图像', '绘图', '修图', '生图', '抠图', '壁纸', '截图', '相册'],
    en: ['image', 'photo', 'picture', 'vision', 'ocr', 'draw', 'imagemagick', 'pillow', 'wallpaper', 'screenshot', 'canvas'],
    primaryCn: '图片',
    primaryEn: 'image',
    altEn: 'ocr',
    generic: false,
  },
  {
    id: 'skill',
    cn: ['技能类', '技能', '技能库', '工作流', '提示词'],
    en: ['skill', 'skills', 'agent-skills', 'claude-skills', 'mcp', 'workflow', 'prompt', 'prompts', 'agent'],
    primaryCn: '技能',
    primaryEn: 'agent-skills',
    altEn: 'mcp',
    generic: false,
  },
  {
    id: 'audio',
    cn: ['音频类', '音频', '语音', '音乐', '播客', '配音', '朗读', '转文字'],
    en: ['audio', 'speech', 'voice', 'tts', 'asr', 'whisper', 'music', 'spotify', 'podcast'],
    primaryCn: '语音',
    primaryEn: 'audio',
    altEn: 'tts',
    generic: false,
  },
  {
    id: 'office',
    cn: ['文档办公', '文档类', '文档', '办公', '幻灯片', '演示文稿', '表格', '合同', '简历'],
    en: ['docx', 'pdf', 'pptx', 'ppt', 'slides', 'excel', 'xlsx', 'markdown', 'office', 'document'],
    primaryCn: '文档',
    primaryEn: 'pptx',
    altEn: 'docx',
    generic: false,
  },
  {
    id: 'pet',
    cn: ['桌宠', '桌面宠物', '宠物', '趣味互动', '二次元'],
    en: ['desktop-pet', 'desktop pet', 'pet', 'shimeji', 'mascot', 'live2d'],
    primaryCn: '桌宠',
    primaryEn: 'desktop-pet',
    altEn: 'shimeji',
    generic: false,
  },
  {
    id: 'news',
    cn: ['新闻类', '新闻', '资讯', '热榜', '早报', '订阅源'],
    en: ['news', 'rss', 'feed', 'headline', 'trending', 'hackernews', 'digest'],
    primaryCn: '新闻',
    primaryEn: 'news',
    altEn: 'rss',
    generic: false,
  },
  {
    id: 'academic',
    cn: ['学术科研', '学术', '论文', '科研', '文献', '引用'],
    en: ['arxiv', 'paper', 'academic', 'research', 'citation', 'scholar', 'bibtex', 'latex'],
    primaryCn: '论文',
    primaryEn: 'arxiv',
    altEn: 'paper',
    generic: false,
  },
  {
    id: 'browser',
    cn: ['浏览器', '爬虫', '抓取', '网页'],
    en: ['browser', 'playwright', 'puppeteer', 'chrome', 'devtools', 'crawler', 'scraper', 'fetch'],
    primaryCn: '浏览器',
    primaryEn: 'browser',
    altEn: 'playwright',
    generic: false,
  },
  {
    id: 'memory',
    cn: ['记忆', '知识库', '笔记', '上下文'],
    en: ['memory', 'mem0', 'obsidian', 'knowledge', 'rag', 'context', 'note', 'wiki'],
    primaryCn: '记忆',
    primaryEn: 'memory',
    altEn: 'rag',
    generic: false,
  },
  {
    id: 'plugin',
    cn: ['插件', '扩展', '助手', '桥接'],
    en: ['plugin', 'extension', 'assistant', 'bridge', 'mcp', 'addon'],
    primaryCn: '插件',
    primaryEn: 'plugin',
    altEn: 'mcp',
    generic: true,
  },
];

const EN_STOP_WORDS = new Set([
  'the', 'a', 'an', 'of', 'for', 'and', 'or', 'in', 'on', 'to', 'with', 'by', 'from', 'at', 'as', 'is', 'are', 'be', 'it', 'this', 'that', 'my', 'your', 'class', 'category', 'type', 'tool', 'tools',
]);

function extractEnTokens(str) {
  return String(str || '')
    .toLowerCase()
    .split(/[^a-z0-9+#.-]+/)
    .map((w) => w.replace(/^[.-]+|[.-]+$/g, ''))
    .filter((w) => w.length >= 2 && !EN_STOP_WORDS.has(w));
}

function extractZhTokens(str) {
  const chunks = String(str || '').match(/[\u4e00-\u9fff]+/g) || [];
  const out = [];
  for (const c of chunks) {
    const clean = c.replace(/类$/, '');
    if (clean.length >= 2) out.push(clean);
    if (clean.length >= 4) {
      // 拆 2~3 字子词，增强召回同时保留整词
      for (let i = 0; i <= clean.length - 2; i += 2) {
        out.push(clean.slice(i, i + 2));
      }
    }
  }
  return [...new Set(out)];
}

async function buildAlignedQueryPlan(rawQuery) {
  const q = String(rawQuery || '').trim();
  const hasZh = /[\u4e00-\u9fff]/.test(q);
  const matchedGroups = [];
  let residual = q;

  // 1. 优先匹配内置领域词典（0 延迟、0 Token）
  for (const g of DOMAIN_GLOSSARY) {
    const hitCn = g.cn.find((term) => residual.includes(term));
    const hitEn = !hitCn && g.en.find((term) => new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(residual));
    if (hitCn || hitEn) {
      matchedGroups.push(g);
      if (hitCn) residual = residual.replace(hitCn, ' ');
    }
  }

  const concepts = matchedGroups.map((g) => ({
    id: g.id,
    cnTerms: g.cn,
    enTerms: g.en,
    generic: Boolean(g.generic),
  }));

  // 2. 处理未命中词典的剩余词（若有中文则走免费翻译做中英语义对齐，0 LLM Token）
  const residualClean = residual.replace(/[\s,，、;；]+/g, ' ').trim();
  let translatedEn = '';
  if (hasZh && (residualClean.length >= 2 || matchedGroups.length === 0)) {
    const toTranslate = matchedGroups.length === 0 ? q.replace(/类$/, '') : residualClean.replace(/类$/, '');
    try {
      const tr = await translateSingleText(toTranslate, 'en', { timeoutMs: 3500 });
      if (tr && /[A-Za-z]{2,}/.test(tr)) translatedEn = tr;
    } catch {}
  }

  const extraZh = extractZhTokens(residualClean);
  const extraEn = [...new Set([...extractEnTokens(residualClean), ...extractEnTokens(translatedEn)])];

  if (extraZh.length > 0 || extraEn.length > 0) {
    concepts.push({
      id: 'custom_residual',
      cnTerms: extraZh,
      enTerms: extraEn,
      generic: false,
    });
  }

  // 兜底：至少保留原始关键词
  if (concepts.length === 0 && q) {
    concepts.push({
      id: 'raw',
      cnTerms: extractZhTokens(q),
      enTerms: extractEnTokens(q),
      generic: false,
    });
  }

  // 3. 构造精准的 GitHub Search 表达式（不使用易失效的括号嵌套 OR，严格用空格 AND + in:name,description,topics）
  const queries = [];
  if (hasZh) {
    const cnParts = [];
    const enParts = [];
    for (const g of matchedGroups) {
      cnParts.push(g.primaryCn);
      enParts.push(g.primaryEn);
    }
    if (extraZh.length) cnParts.push(extraZh[0]);
    if (extraEn.length) enParts.push(...extraEn.slice(0, 3));

    if (cnParts.length > 0) {
      queries.push(`${cnParts.join(' ')} in:name,description,topics`);
    }
    if (enParts.length > 0) {
      queries.push(`${enParts.join(' ')} in:name,description,topics`);
    }
    // 若双概念严格 AND 命中过少，兜底查核心非通用概念（如 思维链 / thinking chinese）
    const nonGeneric = matchedGroups.filter((g) => !g.generic);
    const fallbackQuery = nonGeneric.length > 0
      ? `${nonGeneric.map((g) => g.primaryCn).join(' ')} in:name,description,topics`
      : `${q.replace(/类$/, '')} in:name,description,topics`;

    const alignedLabel = enParts.join(' ') || translatedEn;
    return {
      raw: q,
      hasZh,
      translatedEn: alignedLabel,
      concepts,
      queries: [...new Set(queries)].slice(0, 2),
      fallbackQuery,
    };
  }

  // 纯英文 / 代码关键词查询：不再强拼 `OR skill` 破坏语法！
  return {
    raw: q,
    hasZh: false,
    translatedEn: '',
    concepts,
    queries: [`${q} in:name,description,topics`],
    fallbackQuery: q,
  };
}

function escapeRegExp(s) {
  return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function textMatchesTerm(haystack, term) {
  if (!haystack || !term) return false;
  const low = term.toLowerCase();
  if (/[\u4e00-\u9fff]/.test(low)) {
    return haystack.includes(low);
  }
  if (low.length <= 3) {
    return new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(low)}(?:$|[^a-z0-9])`, 'i').test(haystack);
  }
  return haystack.includes(low);
}

function scoreRepoRelevance(repo, plan) {
  if (!plan || !plan.concepts || plan.concepts.length === 0) {
    return { score: 80, matchedConcepts: 0, totalConcepts: 0, matchedAll: true };
  }
  const nameText = `${repo.name || ''} ${repo.full_name || ''}`.toLowerCase();
  const topicText = (Array.isArray(repo.topics) ? repo.topics.join(' ') : '').toLowerCase();
  const descText = `${repo.description || ''} ${repo.summaryZh || ''}`.toLowerCase();
  const rawLower = (plan.raw || '').toLowerCase();

  let matchedConcepts = 0;
  let matchedNonGeneric = 0;
  let totalNonGeneric = 0;
  let points = 0;

  if (rawLower.length >= 2 && (nameText.includes(rawLower) || descText.includes(rawLower))) {
    points += 35;
  }

  for (const c of plan.concepts) {
    if (!c.generic) totalNonGeneric++;
    const allTerms = [...new Set([...(c.cnTerms || []), ...(c.enTerms || [])])];
    let hitName = false;
    let hitTopic = false;
    let hitDesc = false;
    for (const term of allTerms) {
      if (!hitName && textMatchesTerm(nameText, term)) hitName = true;
      if (!hitTopic && textMatchesTerm(topicText, term)) hitTopic = true;
      if (!hitDesc && textMatchesTerm(descText, term)) hitDesc = true;
    }
    if (hitName || hitTopic || hitDesc) {
      matchedConcepts++;
      if (!c.generic) matchedNonGeneric++;
      points += (hitName ? 38 : 0) + (hitTopic ? 22 : 0) + (hitDesc ? 26 : 0);
    }
  }

  const totalConcepts = plan.concepts.length;
  // 多概念搜索时，若连一个核心（非通用）概念都没命中，直接判 0 分过滤掉！
  if (totalNonGeneric > 0 && matchedNonGeneric === 0) {
    return { score: 0, matchedConcepts: 0, totalConcepts, matchedAll: false };
  }
  if (matchedConcepts === 0) {
    return { score: 0, matchedConcepts: 0, totalConcepts, matchedAll: false };
  }

  const coverage = matchedConcepts / totalConcepts;
  const normalized = Math.min(100, Math.round(points * (0.55 + 0.45 * coverage)));
  return {
    score: normalized,
    matchedConcepts,
    totalConcepts,
    matchedAll: matchedConcepts === totalConcepts,
  };
}

function computeUsefulnessMeta(item) {
  const stars = Number(item.stars || 0);
  const forks = Number(item.forks || 0);
  const rel = Number(item.relevanceScore ?? 80);
  const updatedMs = item.pushedAt ? Date.parse(item.pushedAt) : 0;
  const daysAgo = updatedMs ? Math.max(0, (Date.now() - updatedMs) / 86400000) : 999;

  let pts = 0;
  if (stars >= 10000) pts += 38;
  else if (stars >= 1000) pts += 30;
  else if (stars >= 200) pts += 22;
  else if (stars >= 30) pts += 14;
  else pts += 6;

  if (forks >= 500) pts += 10;
  else if (forks >= 50) pts += 6;
  else if (forks >= 5) pts += 3;

  if (daysAgo <= 30) pts += 14;
  else if (daysAgo <= 180) pts += 10;
  else if (daysAgo <= 365) pts += 5;

  if (item.risk === 'low') pts += 12;
  if (rel >= 80) pts += 26;
  else if (rel >= 55) pts += 16;
  else pts += 6;

  if (pts >= 74) return { tier: 'high', label: '强烈推荐', score: pts };
  if (pts >= 48) return { tier: 'medium', label: '值得一看', score: pts };
  return { tier: 'low', label: '一般参考', score: pts };
}

// ===== 5. 批量高速翻译（零 Token：免费 Google gtx 合并分批 + MyMemory 兜底 + 内存缓存） =====
const TRANSLATE_CACHE = new Map();

function needsTranslation(text, tl = 'zh-CN') {
  const clean = String(text || '').trim();
  if (!clean || !tl || tl === 'orig') return false;
  if (tl === 'zh-CN' || tl === 'zh-TW') {
    // 日文假名、韩文音节、西里尔字母等非中文语种必须翻译！
    if (/[\u3040-\u30ff\uac00-\ud7af\u0400-\u04ff]/.test(clean)) return true;
    const zhCount = (clean.match(/[\u4e00-\u9fff]/g) || []).length;
    const latinCount = (clean.match(/[A-Za-z]/g) || []).length;
    if (latinCount >= 6 && zhCount / Math.max(1, zhCount + latinCount) < 0.28) return true;
    return false;
  }
  return true;
}

async function translateSingleText(text, tl = 'zh-CN', { timeoutMs = 4500 } = {}) {
  const clean = String(text || '').trim();
  if (!clean) return clean;
  const key = `${tl}::${clean}`;
  if (TRANSLATE_CACHE.has(key)) return TRANSLATE_CACHE.get(key);

  let result = '';
  try {
    const gUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(clean)}`;
    const resp = await smartHttpGet(gUrl, { timeoutMs, headers: { 'User-Agent': 'Mozilla/5.0' }, preferProxy: true });
    if (resp.ok) {
      const json = JSON.parse(resp.buffer.toString('utf-8'));
      if (Array.isArray(json?.[0])) {
        result = json[0].map((seg) => (Array.isArray(seg) ? seg[0] || '' : '')).join('').trim();
      }
    }
  } catch {}

  if (!result) {
    try {
      const mUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean.slice(0, 480))}&langpair=autodetect|${encodeURIComponent(tl)}`;
      const resp = await smartHttpGet(mUrl, { timeoutMs: Math.min(timeoutMs, 4000), preferProxy: false });
      if (resp.ok) {
        const json = JSON.parse(resp.buffer.toString('utf-8'));
        const txt = String(json?.responseData?.translatedText || '').trim();
        if (txt && !/MYMEMORY WARNING|PLEASE SELECT TWO DISTINCT LANGUAGES/i.test(txt)) {
          result = txt;
        }
      }
    } catch {}
  }

  const finalOut = result || clean;
  if (TRANSLATE_CACHE.size > 3000) TRANSLATE_CACHE.clear();
  if (result) TRANSLATE_CACHE.set(key, finalOut);
  return finalOut;
}

const BATCH_SEP = '\n⟦9071⟧\n';

async function translateBatchTexts(texts, tl = 'zh-CN') {
  const list = Array.isArray(texts) ? texts : [];
  if (!list.length || !tl || tl === 'orig') return list;

  const outputs = list.slice();
  const pending = [];
  for (let i = 0; i < list.length; i++) {
    const raw = String(list[i] || '').trim();
    if (!raw || !needsTranslation(raw, tl)) continue;
    const key = `${tl}::${raw}`;
    if (TRANSLATE_CACHE.has(key)) {
      outputs[i] = TRANSLATE_CACHE.get(key);
    } else {
      pending.push({ idx: i, text: raw });
    }
  }
  if (!pending.length) return outputs;

  // 每 5 条合并成 1 次 HTTP 请求，并发最多 2 路，彻底提速并避免触发限流
  const groups = [];
  let cur = [];
  let curLen = 0;
  for (const item of pending) {
    if (cur.length >= 5 || (cur.length > 0 && curLen + item.text.length > 1300)) {
      groups.push(cur);
      cur = [];
      curLen = 0;
    }
    cur.push(item);
    curLen += item.text.length + 12;
  }
  if (cur.length) groups.push(cur);

  await Promise.all(
    groups.map(async (grp) => {
      if (grp.length === 1) {
        outputs[grp[0].idx] = await translateSingleText(grp[0].text, tl, { timeoutMs: 4200 });
        return;
      }
      const joined = grp.map((x) => x.text.replace(/⟦9071⟧/g, '')).join(BATCH_SEP);
      let matched = false;
      try {
        const tr = await translateSingleText(joined, tl, { timeoutMs: 5000 });
        const parts = tr.split(/\s*⟦\s*9071\s*⟧\s*/);
        if (parts.length === grp.length) {
          matched = true;
          grp.forEach((item, j) => {
            const val = parts[j].trim() || item.text;
            outputs[item.idx] = val;
            if (val !== item.text) TRANSLATE_CACHE.set(`${tl}::${item.text}`, val);
          });
        }
      } catch {}
      if (!matched) {
        await Promise.all(
          grp.map(async (item) => {
            outputs[item.idx] = await translateSingleText(item.text, tl, { timeoutMs: 3800 });
          }),
        );
      }
    }),
  );

  return outputs;
}

async function translateMarkdownSafe(md, tl = 'zh-CN') {
  const src = String(md || '');
  const blocks = [];
  let masked = src.replace(/```[\s\S]*?```/g, (m) => {
    const idx = blocks.length;
    blocks.push(m);
    return `\n\n__CODE_BLOCK_${idx}__\n\n`;
  });

  const paras = masked.split(/\n{2,}/);
  const outParas = [];
  const chunksToProcess = paras.slice(0, 60);
  const restParas = paras.slice(60);

  for (let i = 0; i < chunksToProcess.length; i += 10) {
    const batch = chunksToProcess.slice(i, i + 10);
    const translated = await Promise.all(
      batch.map(async (p) => {
        const trimmed = p.trim();
        if (!trimmed || /^__CODE_BLOCK_\d+__$/.test(trimmed) || !needsTranslation(trimmed, tl)) {
          return p;
        }
        if (trimmed.length > 1400) {
          const half = Math.floor(trimmed.length / 2);
          const p1 = await translateSingleText(trimmed.slice(0, half), tl, { timeoutMs: 6000 });
          const p2 = await translateSingleText(trimmed.slice(half), tl, { timeoutMs: 6000 });
          return p1 + ' ' + p2;
        }
        return await translateSingleText(trimmed, tl, { timeoutMs: 6000 });
      }),
    );
    outParas.push(...translated);
  }
  if (restParas.length > 0) {
    outParas.push('', '> *(下文过长已保留原文，如需继续阅读可点击右上角「浏览器直达」)*', ...restParas);
  }

  let joined = outParas.join('\n\n');
  joined = joined.replace(/__CODE_BLOCK_(\d+)__/g, (_, i) => blocks[Number(i)] || '');
  return joined;
}

function classifyGithubRepo(item, requestedCat) {
  if (requestedCat && requestedCat !== '全部' && !requestedCat.startsWith('tag:')) return requestedCat;
  const text = `${item.name} ${item.description || ''} ${(item.topics || []).join(' ')}`.toLowerCase();
  if (/awesome|curated|list|collection/.test(text)) return '资源导航';
  if (/telegram|discord|slack|twitter|facebook|qq|wechat|lark|feishu|gmail|email|notify|whatsapp/.test(text)) return '通道通知';
  if (/memory|mem0|obsidian|knowledge|rag|context|note/.test(text)) return '记忆上下文';
  if (/wallpaper|pet|shimeji|story|meme|emoji|music|spotify|manim|game|anime/.test(text)) return '趣味互动';
  if (/arxiv|fetch|docs|search|crawl|scrape|pdf|ocr/.test(text)) return '资源检索';
  if (/skill|agent|prompt|workflow|thinking|orchestrat/.test(text)) return 'Agent 增强';
  return '工具集成';
}

function parseDirectGithubLookup(rawQuery) {
  const clean = String(rawQuery || '').trim().replace(/\/+$/, '').replace(/\.git$/i, '');
  if (!clean) return null;
  // 完整 URL：https://github.com/owner/repo 或 github.com/owner/repo
  const urlRepo = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)(?:\/(?:tree|blob)\/([^/]+)(?:\/(.+))?|\/.*)?$/i.exec(clean);
  if (urlRepo) {
    return {
      type: 'repo',
      owner: urlRepo[1],
      repo: urlRepo[2],
      branch: urlRepo[3] || '',
      subdir: urlRepo[4] || '',
    };
  }
  // 用户或组织主页 URL：https://github.com/owner
  const urlUser = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)$/i.exec(clean);
  if (urlUser && !['search', 'topics', 'trending', 'explore', 'marketplace', 'orgs'].includes(urlUser[1].toLowerCase())) {
    return { type: 'user', owner: urlUser[1] };
  }
  // 简写格式：owner/repo（不含空格）
  const shortRepo = /^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/.exec(clean);
  if (shortRepo && !clean.includes('..')) {
    return { type: 'repo', owner: shortRepo[1], repo: shortRepo[2], branch: '', subdir: '' };
  }
  return null;
}

const GITHUB_SEARCH_CACHE = new Map();
const GITHUB_CACHE_TTL_MS = 5 * 60 * 1000;

function getCachedGithubSearch(key) {
  const hit = GITHUB_SEARCH_CACHE.get(key);
  if (!hit) return null;
  if (Date.now() - hit.ts > GITHUB_CACHE_TTL_MS) {
    GITHUB_SEARCH_CACHE.delete(key);
    return null;
  }
  return hit.data;
}

function setCachedGithubSearch(key, data) {
  if (GITHUB_SEARCH_CACHE.size > 120) {
    const firstKey = GITHUB_SEARCH_CACHE.keys().next().value;
    if (firstKey) GITHUB_SEARCH_CACHE.delete(firstKey);
  }
  GITHUB_SEARCH_CACHE.set(key, { ts: Date.now(), data });
}

function shuffleArray(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const OFFICIAL_ORGS = new Set([
  'modelcontextprotocol', 'anthropics', 'microsoft', 'github', 'cloudflare',
  'google', 'chromedevtools', 'larksuite', 'upstash', 'tavily-ai', 'mem0ai', 'openai',
]);

function mapGithubRepoToCard(r, { cat, installedIds, relevance = null, customSubdir = '', customBranch = '' }) {
  const ownerLower = String(r.owner?.login || '').toLowerCase();
  const isOfficial = OFFICIAL_ORGS.has(ownerLower);
  const id = sanitizeId(r.name);
  const assignedCat = classifyGithubRepo(r, cat);
  const cleaned = sanitizeRepoDescription(r.description || '');
  const baseShort = cleaned.short || '暂无仓库简介，可点击在侧边栏查看 README 原文。';
  const baseFull = cleaned.full || baseShort;
  const item = {
    id,
    zhName: r.name,
    enName: r.full_name,
    category: assignedCat,
    platform: isOfficial ? 'GitHub · 知名/官方组织' : 'GitHub · 社区开源',
    risk: isOfficial ? 'low' : 'medium',
    riskNote: isOfficial
      ? '来源知名组织仓库，风险较低；仍建议运行前确认所需环境变量与权限。'
      : '社区开源项目（未经过人工逐行审计），订阅安装前建议在侧边栏查看 README 与源码。',
    summaryOrig: baseShort,
    summaryOrigFull: baseFull,
    summary: baseShort,
    summaryFull: baseFull,
    hadMojibake: cleaned.hadMojibake,
    repo: r.html_url,
    docsUrl: r.html_url,
    subdir: customSubdir || '',
    branch: customBranch || r.default_branch || 'main',
    stars: r.stargazers_count || 0,
    forks: r.forks_count || 0,
    openIssues: r.open_issues_count || 0,
    pushedAt: r.pushed_at || r.updated_at || '',
    language: r.language || '',
    topics: Array.isArray(r.topics) ? r.topics.slice(0, 6) : [],
    tags: ['GitHub实时', ...(r.language ? [r.language] : [])],
    installed: installedIds.has(id),
    fromGithubSearch: true,
    relevanceScore: relevance ? relevance.score : null,
    matchedAllConcepts: relevance ? relevance.matchedAll : true,
  };
  item.usefulness = computeUsefulnessMeta(item);
  return item;
}

async function fetchGithubSearchRaw(searchExpr, { sort = 'stars', perPage = 16, page = 1 } = {}) {
  const ghSort = sort === 'updated' ? 'updated' : sort === 'forks' ? 'forks' : sort === 'relevance' ? '' : 'stars';
  const sortPart = ghSort ? `&sort=${ghSort}&order=desc` : '';
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(searchExpr)}${sortPart}&per_page=${perPage}&page=${page}`;
  const resp = await smartHttpGet(url, {
    timeoutMs: 12000,
    headers: {
      'Accept': 'application/vnd.github+json',
      'User-Agent': 'antigravity-workshop/2.1',
    },
    preferProxy: true,
  });
  if (!resp.ok) {
    return { ok: false, status: resp.status, items: [], totalCount: 0 };
  }
  const data = JSON.parse(resp.buffer.toString('utf-8'));
  return {
    ok: true,
    status: 200,
    items: Array.isArray(data.items) ? data.items : [],
    totalCount: Number(data.total_count || 0),
  };
}

const app = new SidecarApp();

app.page('/', () => {
  return new Response(readFileSync(HTML_PATH, 'utf-8'), {
    contentType: 'text/html; charset=utf-8',
  });
});

app.api('/api/catalog', () => {
  const catalog = readJsonSafe(CATALOG_PATH, []);
  const installed = getInstalledPlugins();
  const installedMap = new Map(installed.map((x) => [x.id, x]));
  const userTagsData = readUserTagsData();
  const items = catalog.map((item) => {
    const inst = installedMap.get(item.id);
    return {
      ...item,
      installed: Boolean(inst),
      enabled: inst ? inst.enabled : false,
      usefulness: item.risk === 'low'
        ? { tier: 'high', label: '官方/精选推荐', score: 92 }
        : { tier: 'medium', label: '社区精选', score: 75 },
    };
  });
  return {
    pluginsDir: PLUGINS_DIR,
    items,
    installed,
    userTags: userTagsData.tags,
    tagAssignments: userTagsData.assignments,
  };
}, 'GET');

app.api('/api/tags', () => {
  const data = readUserTagsData();
  return { ok: true, tags: data.tags, assignments: data.assignments };
}, 'GET');

app.api('/api/tags/add', (body) => {
  try {
    const name = String(body?.name || '').trim().slice(0, 20);
    const keywords = String(body?.keywords || '').trim().slice(0, 120);
    if (!name) return { ok: false, error: '标签名称不能为空' };
    const data = readUserTagsData();
    const existing = data.tags.find((t) => t.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      existing.keywords = keywords || existing.keywords;
      writeUserTagsData(data);
      return { ok: true, tag: existing, tags: data.tags, assignments: data.assignments };
    }
    const id = `utag_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const tag = { id, name, keywords };
    data.tags.push(tag);
    writeUserTagsData(data);
    return { ok: true, tag, tags: data.tags, assignments: data.assignments };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}, 'POST');

app.api('/api/tags/delete', (body) => {
  try {
    const id = String(body?.id || '').trim();
    if (!id) return { ok: false, error: '缺少标签 ID' };
    const data = readUserTagsData();
    data.tags = data.tags.filter((t) => t.id !== id);
    for (const key of Object.keys(data.assignments)) {
      const next = (data.assignments[key] || []).filter((tid) => tid !== id);
      if (next.length) data.assignments[key] = next;
      else delete data.assignments[key];
    }
    writeUserTagsData(data);
    return { ok: true, tags: data.tags, assignments: data.assignments };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}, 'POST');

app.api('/api/tags/assign', (body) => {
  try {
    const itemKey = String(body?.itemKey || '').trim().slice(0, 160);
    const tagId = String(body?.tagId || '').trim();
    const active = Boolean(body?.active);
    if (!itemKey || !tagId) return { ok: false, error: '参数不完整' };
    const data = readUserTagsData();
    const cur = new Set(Array.isArray(data.assignments[itemKey]) ? data.assignments[itemKey] : []);
    if (active) cur.add(tagId);
    else cur.delete(tagId);
    if (cur.size > 0) data.assignments[itemKey] = [...cur];
    else delete data.assignments[itemKey];
    writeUserTagsData(data);
    return { ok: true, tags: data.tags, assignments: data.assignments };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}, 'POST');

app.api('/api/search-github', async (query) => {
  try {
    const q = String(query?.q || '').trim();
    const cat = String(query?.cat || '').trim();
    const sort = ['stars', 'relevance', 'updated', 'forks', 'random'].includes(query?.sort) ? query.sort : 'stars';
    const page = Math.max(1, Math.min(30, parseInt(query?.page || '1', 10) || 1));
    const perPage = Math.max(6, Math.min(20, parseInt(query?.perPage || '10', 10) || 10));
    const autoTranslate = query?.autoTranslate !== '0';
    const tl = String(query?.tl || 'zh-CN');
    const nocache = query?.nocache === '1';
    const customKeywords = String(query?.tagKeywords || '').trim();
    const installedIds = new Set(getInstalledPlugins().map((x) => x.id));

    // A. 支持直接输入 GitHub 仓库链接 / owner/repo / 用户主页链接直查！
    const direct = parseDirectGithubLookup(q);
    if (direct?.type === 'repo') {
      const apiUrl = `https://api.github.com/repos/${encodeURIComponent(direct.owner)}/${encodeURIComponent(direct.repo)}`;
      const resp = await smartHttpGet(apiUrl, {
        timeoutMs: 10000,
        headers: { 'Accept': 'application/vnd.github+json', 'User-Agent': 'antigravity-workshop/2.1' },
        preferProxy: true,
      });
      if (resp.ok) {
        const r = JSON.parse(resp.buffer.toString('utf-8'));
        if (isBlockedPoliticalRepo(r)) {
          return { ok: true, page: 1, perPage, hasMore: false, totalCount: 0, filteredPolitical: 1, items: [], note: '该仓库涉及敏感政治内容，已被自动过滤。' };
        }
        const card = mapGithubRepoToCard(r, {
          cat,
          installedIds,
          relevance: { score: 100, matchedAll: true },
          customSubdir: direct.subdir,
          customBranch: direct.branch,
        });
        if (autoTranslate && tl && tl !== 'orig' && needsTranslation(card.summaryOrig, tl)) {
          const [trShort] = await translateBatchTexts([card.summaryOrig], tl);
          card.summaryZh = trShort;
          card.summary = trShort;
          card.summaryFull = card.summaryOrigFull !== card.summaryOrig
            ? await translateSingleText(card.summaryOrigFull, tl, { timeoutMs: 4500 })
            : trShort;
        }
        return { ok: true, page: 1, perPage, hasMore: false, totalCount: 1, directMatch: true, items: [card] };
      }
      if (resp.status === 404) {
        return { ok: false, error: `未找到公开仓库 ${direct.owner}/${direct.repo}（可能是私有仓库或链接有误）` };
      }
      return { ok: false, error: `查询仓库返回 HTTP ${resp.status}（可能触发匿名限流，可稍后再试或直接粘贴下方订阅安装）` };
    }

    if (direct?.type === 'user') {
      const apiUrl = `https://api.github.com/users/${encodeURIComponent(direct.owner)}/repos?sort=updated&per_page=${perPage}&page=${page}`;
      const resp = await smartHttpGet(apiUrl, {
        timeoutMs: 10000,
        headers: { 'Accept': 'application/vnd.github+json', 'User-Agent': 'antigravity-workshop/2.1' },
        preferProxy: true,
      });
      if (!resp.ok) {
        return { ok: false, error: `查询用户 ${direct.owner} 仓库返回 HTTP ${resp.status}` };
      }
      const list = JSON.parse(resp.buffer.toString('utf-8'));
      const cleanRepos = (Array.isArray(list) ? list : []).filter((r) => !isBlockedPoliticalRepo(r));
      let sorted;
      if (sort === 'random') {
        sorted = shuffleArray(cleanRepos);
      } else if (sort === 'updated') {
        sorted = cleanRepos.slice().sort((a, b) => Date.parse(b.pushed_at || b.updated_at || 0) - Date.parse(a.pushed_at || a.updated_at || 0));
      } else if (sort === 'forks') {
        sorted = cleanRepos.slice().sort((a, b) => (b.forks_count || 0) - (a.forks_count || 0));
      } else if (sort === 'relevance') {
        sorted = cleanRepos.slice();
      } else {
        sorted = cleanRepos.slice().sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0));
      }
      const cards = sorted.slice(0, perPage).map((r) => mapGithubRepoToCard(r, { cat, installedIds, relevance: { score: 95, matchedAll: true } }));
      if (autoTranslate && tl && tl !== 'orig') {
        const translated = await translateBatchTexts(cards.map((c) => c.summaryOrig), tl);
        cards.forEach((c, idx) => {
          if (translated[idx] && translated[idx] !== c.summaryOrig) {
            c.summaryZh = translated[idx];
            c.summary = translated[idx];
          }
        });
      }
      return { ok: true, page, perPage, hasMore: cleanRepos.length === perPage, totalCount: cleanRepos.length, items: cards };
    }

    // B. 常规检索与分类/自定义标签检索（支持缓存、中英语义对齐、相关性校验、涉政过滤）
    const effectiveQuery = q || customKeywords;
    const cacheKey = (sort === 'random' || nocache) ? '' : JSON.stringify({ effectiveQuery, cat, sort, page, perPage, autoTranslate, tl });
    if (cacheKey) {
      const cached = getCachedGithubSearch(cacheKey);
      if (cached) {
        // 刷新当前已安装状态
        const itemsWithInst = cached.items.map((x) => ({ ...x, installed: installedIds.has(x.id) }));
        return { ...cached, items: itemsWithInst, fromCache: true };
      }
    }

    // 随机模式自动抽取前 1~6 页中的随机页码，让每次“看另一批/随机抽取”都能刷出新内容
    const fetchPage = sort === 'random' ? (Math.floor(Math.random() * 5) + 1) : page;
    const fetchPerPage = Math.min(25, perPage + 8); // 多取少量候选，过滤涉政和低相关后仍保证满批
    const ghSortMode = sort === 'random' ? 'stars' : sort;

    let plan = null;
    let rawPool = [];
    let totalCount = 0;
    let lastStatus = 200;
    let fallbackUsed = false;

    if (effectiveQuery) {
      plan = await buildAlignedQueryPlan(effectiveQuery);
      const responses = await Promise.all(
        plan.queries.map((expr) => fetchGithubSearchRaw(expr, { sort: ghSortMode, perPage: fetchPerPage, page: fetchPage })),
      );
      const seen = new Set();
      for (const r of responses) {
        if (!r.ok) {
          lastStatus = r.status;
          continue;
        }
        totalCount = Math.max(totalCount, r.totalCount);
        for (const repo of r.items) {
          const key = String(repo.full_name || '').toLowerCase();
          if (key && !seen.has(key)) {
            seen.add(key);
            rawPool.push(repo);
          }
        }
      }
      if (rawPool.length < 3 && plan.fallbackQuery && !plan.queries.includes(plan.fallbackQuery)) {
        fallbackUsed = true;
        const fb = await fetchGithubSearchRaw(plan.fallbackQuery, { sort: ghSortMode, perPage: fetchPerPage, page: fetchPage });
        if (fb.ok) {
          totalCount = Math.max(totalCount, fb.totalCount);
          for (const repo of fb.items) {
            const key = String(repo.full_name || '').toLowerCase();
            if (key && !seen.has(key)) {
              seen.add(key);
              rawPool.push(repo);
            }
          }
        } else if (rawPool.length === 0) {
          lastStatus = fb.status;
        }
      }
      if (rawPool.length === 0 && lastStatus !== 200) {
        return { ok: false, error: `GitHub 搜索接口返回 HTTP ${lastStatus}（可能触发匿名限流，可稍后再试或直接粘贴仓库链接）` };
      }
    } else {
      const catExpr = CAT_QUERY_HINTS[cat] || 'mcp-server OR agent-skills OR claude-skills in:name,description,topics';
      const r = await fetchGithubSearchRaw(catExpr, { sort: ghSortMode, perPage: fetchPerPage, page: fetchPage });
      if (!r.ok) {
        return { ok: false, error: `GitHub 搜索接口返回 HTTP ${r.status}（可能触发匿名限流，可稍后再试或直接粘贴仓库链接）` };
      }
      rawPool = r.items;
      totalCount = r.totalCount;
    }

    // 过滤涉政/反动/锐评垃圾库并做相关性校验
    let filteredPolitical = 0;
    let filteredIrrelevant = 0;
    const safeCandidates = [];
    const seenSafe = new Set();
    const ingestPool = (pool) => {
      for (const r of pool) {
        const k = String(r.full_name || '').toLowerCase();
        if (!k || seenSafe.has(k)) continue;
        seenSafe.add(k);
        if (isBlockedPoliticalRepo(r)) {
          filteredPolitical++;
          continue;
        }
        const rel = plan ? scoreRepoRelevance(r, plan) : { score: 85, matchedAll: true };
        if (plan && rel.score <= 0) {
          filteredIrrelevant++;
          continue;
        }
        safeCandidates.push({ repo: r, rel, origIdx: safeCandidates.length });
      }
    };
    ingestPool(rawPool);

    // 若严格多概念查询经过相关性校验后命中不足 3 条，尝试兜底查核心概念并再次严格校验（避免重复触发）
    if (!fallbackUsed && plan && safeCandidates.length < 3 && plan.fallbackQuery && !plan.queries.includes(plan.fallbackQuery)) {
      const fb = await fetchGithubSearchRaw(plan.fallbackQuery, { sort: ghSortMode, perPage: fetchPerPage, page: fetchPage });
      if (fb.ok) {
        totalCount = Math.max(totalCount, fb.totalCount);
        ingestPool(fb.items);
      }
    }

    // 排序：默认高 Star 优先（多概念查询下先保证完整匹配再按 Star 降序）
    if (sort === 'random') {
      const shuffled = shuffleArray(safeCandidates);
      safeCandidates.length = 0;
      safeCandidates.push(...shuffled);
    } else if (sort === 'updated') {
      safeCandidates.sort((a, b) => Date.parse(b.repo.pushed_at || 0) - Date.parse(a.repo.pushed_at || 0));
    } else if (sort === 'forks') {
      safeCandidates.sort((a, b) => (b.repo.forks_count || 0) - (a.repo.forks_count || 0));
    } else if (sort === 'relevance') {
      if (plan) {
        safeCandidates.sort((a, b) => (b.rel.score - a.rel.score) || (a.origIdx - b.origIdx));
      } else {
        // 分类浏览下保留 GitHub 原生 Best Match 综合相关度排序，不再退化回纯 Star 排序
        safeCandidates.sort((a, b) => a.origIdx - b.origIdx);
      }
    } else {
      // stars（默认高 Star 优先）
      safeCandidates.sort((a, b) => {
        if (plan && plan.concepts.length >= 2 && a.rel.matchedAll !== b.rel.matchedAll) {
          return a.rel.matchedAll ? -1 : 1;
        }
        return (b.repo.stargazers_count || 0) - (a.repo.stargazers_count || 0);
      });
    }

    // 仅截取当前批次 perPage 条进行批量翻译（极速！）
    const batchCards = safeCandidates
      .slice(0, perPage)
      .map(({ repo, rel }) => mapGithubRepoToCard(repo, { cat, installedIds, relevance: plan ? rel : null }));

    if (autoTranslate && tl && tl !== 'orig' && batchCards.length > 0) {
      const translated = await translateBatchTexts(batchCards.map((c) => c.summaryOrigFull || c.summaryOrig), tl);
      batchCards.forEach((c, idx) => {
        const tr = translated[idx];
        if (tr && tr !== (c.summaryOrigFull || c.summaryOrig)) {
          c.summaryFull = tr;
          c.summaryZh = tr.length > 160 ? tr.slice(0, 160).trimEnd() + '…' : tr;
          c.summary = c.summaryZh;
        }
      });
    }

    const hasMore = sort === 'random'
      ? totalCount > perPage
      : (page * perPage < Math.min(totalCount, 600) && rawPool.length >= Math.min(perPage, 8));

    const payload = {
      ok: true,
      page,
      perPage,
      sort,
      hasMore,
      totalCount: Math.max(totalCount, batchCards.length),
      filteredPolitical,
      filteredIrrelevant,
      alignedEn: plan?.translatedEn || '',
      items: batchCards,
    };

    if (cacheKey) setCachedGithubSearch(cacheKey, payload);
    return payload;
  } catch (e) {
    return { ok: false, error: '连接 GitHub 搜索失败：' + String(e?.message || e) };
  }
}, 'GET');

app.api('/api/translate', async (body) => {
  try {
    const tl = String(body?.tl || 'zh-CN');
    if (typeof body?.markdown === 'string') {
      const translated = await translateMarkdownSafe(body.markdown, tl);
      return { ok: true, markdown: translated };
    }
    if (Array.isArray(body?.texts)) {
      const out = await translateBatchTexts(body.texts, tl);
      return { ok: true, texts: out };
    }
    if (typeof body?.text === 'string') {
      const out = await translateSingleText(body.text, tl);
      return { ok: true, text: out };
    }
    return { ok: false, error: '缺少待翻译内容' };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}, 'POST');

app.api('/api/install', async (body) => {
  try {
    return await installPluginFromSpec(body || {});
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}, 'POST');

app.api('/api/toggle', (body) => {
  try {
    const pluginId = sanitizeId(body?.id);
    if (!pluginId || pluginId === 'workshop') {
      return { ok: false, error: '无法禁用创意工坊自身' };
    }
    setPluginEnabledInConfig(pluginId, Boolean(body?.enabled));
    return { ok: true, id: pluginId, enabled: Boolean(body?.enabled) };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}, 'POST');

app.api('/api/uninstall', (body) => {
  try {
    const pluginId = sanitizeId(body?.id);
    if (!pluginId || pluginId === 'workshop') {
      return { ok: false, error: '无法卸载创意工坊自身或无效插件' };
    }
    const targetDir = join(PLUGINS_DIR, pluginId);
    if (existsSync(targetDir)) {
      safeRm(targetDir);
    }
    removeSubscription(pluginId);
    return { ok: true, id: pluginId };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}, 'POST');

app.api('/api/open-dir', () => {
  try {
    mkdirSync(PLUGINS_DIR, { recursive: true });
    if (process.platform === 'win32') execFile('explorer.exe', [PLUGINS_DIR]);
    else if (process.platform === 'darwin') execFile('open', [PLUGINS_DIR]);
    else execFile('xdg-open', [PLUGINS_DIR]);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}, 'POST');

app.api('/api/reload-self', () => {
  setTimeout(() => process.exit(0), 180);
  return { ok: true };
}, 'POST');

app.api('/api/cold-restart', () => {
  try {
    if (process.platform !== 'win32') {
      return { ok: false, error: '当前系统暂不支持自动冷启动，请手动退出并重开 Google Antigravity。' };
    }
    const localApp = process.env.LOCALAPPDATA || '';
    const agyExe = join(localApp, 'Programs', 'antigravity', 'Antigravity.exe');
    if (!existsSync(agyExe)) {
      return { ok: false, error: '未找到 Antigravity.exe: ' + agyExe };
    }
    const psScript = [
      'Start-Sleep -Milliseconds 600',
      'Get-Process -Name "Antigravity" -ErrorAction SilentlyContinue | Stop-Process -Force',
      'while (Get-Process -Name "Antigravity" -ErrorAction SilentlyContinue) { Start-Sleep -Milliseconds 300 }',
      `Start-Process -FilePath '${agyExe.replace(/'/g, "''")}'`,
    ].join('; ');
    const child = spawn(
      'powershell.exe',
      ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', psScript],
      { detached: true, stdio: 'ignore', windowsHide: true },
    );
    child.unref();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}, 'POST');

function sanitizeGithubArticleHtml(rawArticleHtml, pageUrl, useMirror) {
  let html = String(rawArticleHtml || '');
  // 移除脚本、嵌入框架、复制按钮控件与标题旁隐形锚点 SVG
  html = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<(?:iframe|object|embed|form)\b[^>]*>[\s\S]*?<\/(?:iframe|object|embed|form)>/gi, '')
    .replace(/<clipboard-copy\b[^>]*>[\s\S]*?<\/clipboard-copy>/gi, '')
    .replace(/<div\b[^>]*class="[^"]*zeroclipboard-container[^"]*"[^>]*>[\s\S]*?<\/div>/gi, '')
    .replace(/<a\b[^>]*class="[^"]*\banchor\b[^"]*"[^>]*>[\s\S]*?<\/a>/gi, '')
    .replace(/<source\b[^>]*>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  const decodeAttr = (v) => v.replace(/&amp;/g, '&');

  // 重写 img src 走本地后端 /api/proxy-img（自动走代理或国内镜像，彻底解决侧边栏图片无法显示）
  html = html.replace(/<img\b([^>]*)>/gi, (full, attrs) => {
    const srcMatch = /\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrs);
    const canonMatch = /\bdata-canonical-src\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrs);
    const rawSrc = decodeAttr((srcMatch?.[1] ?? srcMatch?.[2] ?? canonMatch?.[1] ?? canonMatch?.[2] ?? '').trim());
    if (!rawSrc || /^javascript:/i.test(rawSrc)) return '';
    if (/^data:image\//i.test(rawSrc)) return `<img ${attrs}>`;
    let absUrl = rawSrc;
    try { absUrl = new URL(rawSrc, pageUrl).href; } catch {}
    const proxySrc = `/api/proxy-img?url=${encodeURIComponent(absUrl)}&mirror=${useMirror ? '1' : '0'}`;
    let cleanAttrs = attrs
      .replace(/\bsrcset\s*=\s*(?:"[^"]*"|'[^']*')/gi, '')
      .replace(/\bsrc\s*=\s*(?:"[^"]*"|'[^']*')/gi, '');
    return `<img src="${proxySrc}" loading="lazy"${cleanAttrs}>`;
  });

  // 相对链接补全为完整 GitHub 链接并在外部打开（保留 #页内锚点）
  html = html.replace(/<a\b([^>]*)>/gi, (full, attrs) => {
    const hrefMatch = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrs);
    const rawHref = decodeAttr((hrefMatch?.[1] ?? hrefMatch?.[2] ?? '').trim());
    if (!rawHref || /^javascript:/i.test(rawHref)) {
      return `<a${attrs.replace(/\bhref\s*=\s*(?:"[^"]*"|'[^']*')/gi, '')}>`;
    }
    if (rawHref.startsWith('#')) return `<a${attrs}>`;
    let absUrl = rawHref;
    try { absUrl = new URL(rawHref, pageUrl).href; } catch {}
    const cleanAttrs = attrs
      .replace(/\bhref\s*=\s*(?:"[^"]*"|'[^']*')/gi, '')
      .replace(/\btarget\s*=\s*(?:"[^"]*"|'[^']*')/gi, '')
      .replace(/\brel\s*=\s*(?:"[^"]*"|'[^']*')/gi, '');
    return `<a href="${absUrl}" target="_blank" rel="noopener noreferrer"${cleanAttrs}>`;
  });

  return html;
}

function guessImageMime(url, buffer, headerCt) {
  if (headerCt && headerCt.startsWith('image/')) return headerCt;
  const low = url.toLowerCase();
  if (low.includes('.svg')) return 'image/svg+xml; charset=utf-8';
  if (buffer && buffer.length >= 4) {
    if (buffer[0] === 0x89 && buffer[1] === 0x50) return 'image/png';
    if (buffer[0] === 0xff && buffer[1] === 0xd8) return 'image/jpeg';
    if (buffer[0] === 0x47 && buffer[1] === 0x49) return 'image/gif';
    if (buffer.slice(0, 4).toString('ascii') === 'RIFF') return 'image/webp';
    const head = buffer.slice(0, 200).toString('utf-8').trimStart();
    if (head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'))) {
      return 'image/svg+xml; charset=utf-8';
    }
  }
  return 'image/png';
}

app.api('/api/proxy-img', async (query) => {
  try {
    const rawUrl = String(query?.url || '').trim();
    const useMirror = query?.mirror !== '0';
    let parsedUrl;
    try { parsedUrl = new URL(rawUrl); } catch {
      return new Response('Invalid URL', { status: 400, contentType: 'text/plain' });
    }
    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      return new Response('Forbidden protocol', { status: 403, contentType: 'text/plain' });
    }
    const h = parsedUrl.hostname.toLowerCase();
    if (h === 'localhost' || h === '::1' || /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)) {
      return new Response('Forbidden host', { status: 403, contentType: 'text/plain' });
    }

    const candidates = [rawUrl];
    if (useMirror && /^https?:\/\/(raw\.githubusercontent\.com|github\.com)\//i.test(rawUrl)) {
      candidates.push(`https://ghfast.top/${rawUrl}`);
    }

    for (const u of candidates) {
      try {
        const isMirror = /ghfast\.top|gh-proxy\.com/i.test(u);
        const resp = await smartHttpGet(u, {
          timeoutMs: 12000,
          headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8' },
          preferProxy: !isMirror,
        });
        if (resp.ok && resp.buffer.length > 0) {
          const ct = guessImageMime(u, resp.buffer, resp.contentType);
          return new Response(resp.buffer, {
            status: 200,
            contentType: ct,
            headers: { 'Cache-Control': 'public, max-age=3600' },
          });
        }
      } catch {}
    }
    return new Response('Image unavailable', { status: 502, contentType: 'text/plain' });
  } catch (e) {
    return new Response(String(e?.message || e), { status: 500, contentType: 'text/plain' });
  }
}, 'GET');

app.api('/api/readme', async (query) => {
  try {
    const repo = String(query?.repo || '').trim();
    const parsed = parseGithubUrl(repo);
    if (!parsed) {
      return { ok: false, error: '仅支持在侧边栏预览 GitHub 仓库文档，请点击右上角直达浏览器查看。' };
    }
    const subdir = String(query?.subdir || parsed.subdir || '').trim().replace(/^\/+|\/+$/g, '');
    const branch = String(query?.branch || parsed.branch || 'main').trim();
    const useMirror = query?.useMirror !== 'false';
    const rawBase = `https://raw.githubusercontent.com/${parsed.owner}/${parsed.repoName}/${branch}/${subdir ? subdir + '/' : ''}`;

    // 1. 优先拉取 GitHub 官方渲染好的网页版 README (<article class="markdown-body">)，完整保留表格/折叠/图片与原生排版
    const pageUrl = subdir ? `${parsed.repoBase}/tree/${branch}/${subdir}` : parsed.repoBase;
    try {
      const pageResp = await smartHttpGet(pageUrl, {
        timeoutMs: 12000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml',
        },
        preferProxy: true,
      });
      if (pageResp.ok) {
        const pageHtml = pageResp.buffer.toString('utf-8');
        const artMatch = /<article\b[^>]*class="[^"]*\bmarkdown-body\b[^"]*"[^>]*>([\s\S]*?)<\/article>/i.exec(pageHtml);
        if (artMatch && artMatch[1] && artMatch[1].trim().length > 40) {
          const cleanHtml = sanitizeGithubArticleHtml(artMatch[1], pageUrl, useMirror);
          return { ok: true, mode: 'html', html: cleanHtml, sourceUrl: pageUrl, rawBase };
        }
      }
    } catch {
      // 回退到 raw README.md 链路
    }

    // 2. 兜底回退：通过国内镜像或 raw.githubusercontent.com 拉取原始 README.md
    const branches = [...new Set([branch, 'main', 'master'])];
    const readmePaths = subdir ? [`${subdir}/README.md`, `${subdir}/readme.md`, 'README.md'] : ['README.md', 'readme.md'];

    const urls = [];
    for (const b of branches) {
      for (const rp of readmePaths) {
        const rawUrl = `https://raw.githubusercontent.com/${parsed.owner}/${parsed.repoName}/${b}/${rp}`;
        if (useMirror) {
          urls.push(`https://ghfast.top/${rawUrl}`);
          urls.push(`https://gh-proxy.com/${rawUrl}`);
        }
        urls.push(rawUrl);
      }
    }

    for (const u of urls) {
      try {
        const isMirror = /ghfast\.top|gh-proxy\.com/i.test(u);
        const resp = await smartHttpGet(u, { timeoutMs: 12000, preferProxy: !isMirror });
        if (resp.ok) {
          const text = resp.buffer.toString('utf-8');
          if (text && !text.trimStart().startsWith('<!DOCTYPE html')) {
            return {
              ok: true,
              mode: 'markdown',
              content: text.slice(0, 40000),
              sourceUrl: u,
              rawBase: `https://raw.githubusercontent.com/${parsed.owner}/${parsed.repoName}/${branch}/${subdir ? subdir + '/' : ''}`,
            };
          }
        }
      } catch {
        // try next
      }
    }
    return { ok: false, error: '无法在线拉取 README（可能被限流或仓库无 README），可点击右上角在浏览器直达仓库。' };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}, 'GET');

app.run();

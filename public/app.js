/* 青云 · AI 创作工坊 —— 前端（原生 JS，无构建；所有数据来自 /api/*） */
'use strict';

/* =========================================================================
 * 1. 常量 / 小工具
 * ========================================================================= */
const PRESETS = {
  deepseek: { label: 'DeepSeek', base: 'https://api.deepseek.com/v1', model: 'deepseek-flash', models: ['deepseek-flash', 'deepseek-v4-pro'] },
  openai: { label: 'OpenAI', base: 'https://api.openai.com/v1', model: 'gpt-4o-mini', models: ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4.1'] },
  qwen: { label: '通义千问', base: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus', models: ['qwen-plus', 'qwen-turbo', 'qwen-max'] },
  kimi: { label: 'Kimi', base: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k', models: ['moonshot-v1-8k', 'moonshot-v1-32k'] },
  openrouter: { label: 'OpenRouter', base: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini', models: ['openai/gpt-4o-mini', 'anthropic/claude-3.5-sonnet'] },
  custom: { label: '自定义', base: '', model: '', models: [] }
};
const PRESET_ORDER = ['deepseek', 'openai', 'qwen', 'kimi', 'openrouter', 'custom'];
const TOOL_LABEL = { read_anchor: '读确认单', write_plan: '排计划', write_file: '写文件', edit_file: '改文件', static_check: '自己点一遍检查', finalize: '整理交付', read_file: '读当前文件', summarize_diff: '写变更说明' };

const S = {
  ready: false, bootError: null,
  view: 'home',            // home | templates | workspace
  tplCat: 'all',
  prompt: '', selectedTpl: null,
  templates: {}, tplOrder: [], kinds: {}, kindOrder: [],
  projects: [], creds: [], defaultCredId: null, builtin: null,
  project: null, conv: null,
  picked: {},              // 澄清题当前选中的选项下标
  busy: false, live: null, // 生成中：{ acts: [], step, total, mode }
  devView: false,
  rightTab: 'preview', rightOpen: false, device: 'desktop', diffOpen: false,
  composer: '',
  modal: null, adding: false, editingId: null, pendingStart: null,
  cfg: { preset: 'deepseek', key: '', base: PRESETS.deepseek.base, model: PRESETS.deepseek.model, models: [], tested: false, testing: false, msg: '', msgType: '', revealed: false },
  renaming: null, renameVal: '',
  dialog: null,
  artState: null, artStateFor: null, // 生成物保存的数据（localStorage 内容）以及它属于哪条对话
  codeView: 'jsx',                    // 「代码」页签：React 项目看 App.jsx 源码还是打包后的文件
  versions: [], versionsFor: null,     // 「版本」页签：这条对话的版本快照列表（以及它属于哪条对话）
  viewVer: null,                       // 正在只读查看的旧版本：{ id, n, label, html }
  codeFile: 'App.jsx',                 // 「代码」页签：多文件工程里当前正在看的文件
  abort: null, canceled: false,        // 正在跑的那一轮的取消开关（AbortController）
  pvErrors: [], pvErrorsFor: null      // 预览页在浏览器里真正跑出来的运行时报错（红条提醒）
};

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => Number(n).toLocaleString('en-US');

function toast(msg) {
  const root = $('toastRoot');
  while (root.children.length >= 2) root.removeChild(root.firstChild);
  const el = document.createElement('div');
  el.className = 'toast'; el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => { el.style.transition = 'opacity .25s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 260); }, 2800);
}

/* =========================================================================
 * 2. 数据访问
 * ========================================================================= */
async function api(path, opts = {}) {
  const init = { method: opts.method || 'GET', credentials: 'same-origin', headers: {} };
  if (opts.body !== undefined) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(opts.body); }
  let res;
  try { res = await fetch('/api' + path, init); } catch { throw new Error('连接不上服务了：可能是本地开发服务（或网络）断了，刷新页面后再试'); }
  let json = null;
  try { json = await res.json(); } catch {}
  if (!res.ok || !json || !json.ok) {
    const err = new Error((json && json.error && json.error.message) || '出了点小状况，请再试一次');
    err.code = json && json.error && json.error.code;
    err.status = res.status;
    throw err;
  }
  return json.data;
}

const credsOf = () => S.creds;
const defaultCred = () => S.creds.find((c) => c.id === S.defaultCredId) || S.creds[0] || null;
// 平台临时默认模型（临时配置）：用户自己没连模型时才会生效；连上自己的后优先用用户自己的
const usingBuiltin = () => !S.creds.length && !!S.builtin;
const hasModel = () => !!defaultCred() || usingBuiltin();
const tplOf = (c) => (c && S.templates[c.tplId]) || null;
const kindOf = (c) => (c && c.kind) || 'web';
const kindInfo = (c) => S.kinds[kindOf(c)] || { label: '产物', deliver: '一个能直接打开的文件', glyph: '云', accent: '#2F7A4F', tint: '#E6EFE2' };
const tplsOfKind = (k) => S.tplOrder.filter((id) => S.templates[id].kind === k);
const hasArt = (c) => !!(c && c.html && ['done', 'iterating', 'error'].includes(c.phase));
const canShare = (c) => !!(c && c.html && c.phase === 'done');
const autoRight = (phase) => ['running', 'iterating', 'done'].includes(phase);

function stateInfo(c) {
  switch (c.phase) {
    case 'draft': return { t: '新对话', c: 'line' };
    case 'clarify': return { t: '等你回答', c: 'warn' };
    case 'confirm': return { t: '等你确认', c: 'warn' };
    case 'plan': return { t: '等你确认计划', c: 'warn' };
    case 'running': return { t: '正在生成', c: 'ok' };
    case 'iterating': return { t: '正在修改', c: 'ok' };
    case 'done': return { t: '已完成', c: 'ok' };
    case 'error': return { t: '需要重试', c: 'bad' };
    default: return { t: '', c: '' };
  }
}

async function refreshProjects() {
  const d = await api('/projects');
  S.projects = d.projects;
  if (S.conv) S.project = S.projects.find((p) => p.id === S.conv.projectId) || S.project;
}

async function boot() {
  try {
    const [t, me] = await Promise.all([api('/templates'), api('/me')]);
    S.templates = t.templates; S.tplOrder = t.tplOrder; S.kinds = t.kinds; S.kindOrder = t.kindOrder;
    S.projects = me.projects; S.creds = me.credentials; S.defaultCredId = me.defaultCredId; S.builtin = me.builtin || null;
    S.ready = true; S.bootError = null;
    render();
    // 刷新后回到刚才那条对话：前面的原话、选择、确认单、计划和交付记录都还在
    try {
      const last = localStorage.getItem('qd_last_conv');
      const exists = last && S.projects.some((p) => (p.conversations || []).some((c) => c.id === last));
      if (exists) openConv(last);
    } catch {}
  } catch (e) {
    S.bootError = e.message || '加载失败';
    render();
  }
}

/* =========================================================================
 * 3. 顶栏 / 左栏
 * ========================================================================= */
function modelBtnHTML() {
  const d = defaultCred();
  let label, off, tip;
  if (d) { label = '模型 · ' + (S.creds.length > 1 ? d.model + ' 等 ' + S.creds.length + ' 个' : d.model); off = ''; tip = '用的是你连接自己的模型；点这里可以管理、换钥匙或再连一个'; }
  else if (usingBuiltin()) { label = '模型 · 临时默认 · ' + S.builtin.model; off = ''; tip = '现在用的是平台临时默认模型，可以直接开工；点这里可以换成你自己的访问钥匙'; }
  else { label = '连接模型'; off = 'off'; tip = '青云自己不提供模型：用你在模型平台申请的访问钥匙，可以连多个模型'; }
  return `<button class="model-btn ${off}" data-action="open-model" title="${esc(tip)}"><span class="dot"></span><span>${esc(label)}</span></button>`;
}

function renderChrome() {
  const el = $('chrome');
  const brand = `<button class="brand" data-action="go-home"><span class="logo-mark">云</span><span class="brand-name">青云</span><span class="brand-sub">AI 创作工坊</span></button>`;
  if (!S.ready) { el.innerHTML = `<div class="topbar">${brand}</div>`; return; }
  if (S.view === 'workspace' && S.conv) {
    const c = S.conv, st = stateInfo(c), prj = S.project;
    const crumb = (prj && c.title && c.title !== prj.title && c.title !== '主对话' && c.title !== '新对话') ? ' · ' + c.title : '';
    el.innerHTML = `<div class="topbar ws"><div class="ws-left">${brand}<span class="vline"></span><span class="proj-title">${esc(prj ? prj.title : c.title)}${esc(crumb)}</span><span class="pill ${st.c}">${st.t}</span></div><div class="topbar-right">${S.devView ? '<span class="dev-flag" title="开发者视图：每一步会多显示底层工具名、问了几次模型、大约多少字">DEV</span>' : ''}<div class="seg" title="简洁模式只说你听得懂的话，开发者模式多显示技术细节"><button class="${!S.devView ? 'on' : ''}" data-action="set-view" data-dev="0">简洁</button><button class="${S.devView ? 'on' : ''}" data-action="set-view" data-dev="1">开发者</button></div>${(!S.rightOpen && hasArt(c) && !S.busy) ? '<button class="btn ghost sm ws-expand" data-action="toggle-right" title="展开预览与代码">展开预览 ▸</button>' : ''}${modelBtnHTML()}<button class="btn ghost sm" data-action="open-share" ${canShare(c) && !S.busy ? '' : 'disabled'}>分享</button><span class="avatar">H</span></div></div>`;
    return;
  }
  const onHome = S.view === 'home', onTpl = S.view === 'templates';
  el.innerHTML = `<div class="topbar">${brand}<nav class="topnav"><button class="${onHome ? 'on' : ''}" data-action="go-home">首页</button><button class="${onTpl ? 'on' : ''}" data-action="open-templates" data-cat="all">模板</button></nav><div class="topbar-right">${modelBtnHTML()}</div></div>`;
}

const isRenaming = (kind, id) => !!(S.renaming && S.renaming.kind === kind && S.renaming.id === id);
function renameInputHTML(kind, id) {
  return `<input class="rename-input" data-rename="${kind}" data-id="${id}" value="${esc(S.renameVal)}" maxlength="40" spellcheck="false" autocomplete="off">`;
}

function renderRail() {
  const el = $('rail');
  if (!S.ready) { el.innerHTML = '<div class="rail-loading">正在加载…</div>'; return; }
  const curId = S.conv && S.view === 'workspace' ? S.conv.id : null;
  const items = S.projects.map((pr) => {
    const open = pr.expanded !== false;
    const c0 = pr.conversations[0];
    const st = c0 ? stateInfo(c0) : { t: '', c: '' };
    const rt = S.templates[pr.tplId] || S.templates.market || { accent: '#2F7A4F', glyph: '云' };
    const prRen = isRenaming('project', pr.id);
    let h = `<div class="pnode ${open ? 'open' : ''}"><div class="prow">
      <button class="chev-btn" data-action="toggle-project" data-id="${pr.id}" title="${open ? '收起' : '展开'}" aria-label="${open ? '收起' : '展开'}">${open ? '▾' : '▸'}</button>
      ${prRen ? renameInputHTML('project', pr.id) : `<button class="phit" data-action="open-project" data-id="${pr.id}" data-dbl="rename-project" title="点击打开，双击改名"><span class="ri-glyph" style="background:${rt.accent}">${rt.glyph}</span><span class="proj-name">${esc(pr.title)}</span>${st.t ? `<span class="pill mini ${st.c}">${esc(st.t)}</span>` : ''}</button><button class="rail-edit" data-action="start-rename" data-kind="project" data-id="${pr.id}" title="重命名项目" aria-label="重命名项目">✎</button>`}
    </div>`;
    if (open) {
      h += '<div class="clist">';
      pr.conversations.forEach((c) => {
        const on = c.id === curId, cRen = isRenaming('conv', c.id);
        h += `<div class="cnode ${on ? 'on' : ''}"><div class="crow">`;
        if (cRen) h += renameInputHTML('conv', c.id);
        else h += `<button class="chit" data-action="switch-conv" data-id="${c.id}" data-dbl="rename-conv" title="点击进入对话，双击改名"><span class="conv-ico">💬</span><span class="conv-name">${esc(c.title || '新对话')}</span>${on ? '<span class="conv-cur" title="当前对话"></span>' : ''}</button><button class="rail-edit" data-action="start-rename" data-kind="conv" data-id="${c.id}" title="重命名对话" aria-label="重命名对话">✎</button><button class="rail-edit del" data-action="delete-conv" data-id="${c.id}" title="删除这条对话" aria-label="删除这条对话">删</button>`;
        h += '</div></div>';
      });
      h += `<button class="cnew" data-action="new-conv" data-pid="${pr.id}" title="在「${esc(pr.title)}」里再开一条对话">＋ 新对话</button></div>`;
    }
    return h + '</div>';
  }).join('');
  el.innerHTML = `<button class="btn primary sm rail-new" data-action="new-project">＋ 新建项目</button>
    <div class="rail-label">项目<span>${S.projects.length} 个</span></div>
    <div class="rail-tree">${items || '<div class="rail-empty">还没有项目。点上面「＋ 新建项目」，或者在右边用一句话起手。</div>'}</div>
    <div class="rail-bottom"><button data-action="go-home">← 回首页</button></div>`;
}

/* =========================================================================
 * 4. 首页 / 模板页
 * ========================================================================= */
function noticeHTML() {
  const d = defaultCred();
  if (!d) {
    if (usingBuiltin()) {
      const q = S.builtin.quota;
      const qText = q ? (q.remaining > 0 ? `今天还可以用 ${q.remaining} 次` : '今天的体验额度已经用完了') : '';
      return `<div class="notice-card ok"><span class="n-ico">✓</span><div class="n-text"><b>可以直接开工 · 现在用的是平台临时默认模型（${esc(S.builtin.model)}）</b>${qText ? '，' + qText : ''}。想换成你自己的模型，点右边就能换。</div><button class="btn ghost sm" data-action="open-model">换成我的模型</button></div>`;
    }
    return `<div class="notice-card"><span class="n-ico">⚿</span><div class="n-text"><b>还没连接模型。</b>青云自己不提供模型——填上你在模型平台申请的访问钥匙，就能开工。</div><button class="btn primary sm" data-action="open-model">去连接</button></div>`;
  }
  const more = S.creds.length > 1 ? `（共 ${S.creds.length} 个，默认用 ${esc(d.model)}）` : '';
  return `<div class="notice-card ok"><span class="n-ico">✓</span><div class="n-text"><b>已连接 · ${esc(PRESETS[d.preset] ? PRESETS[d.preset].label : '自定义')} · ${esc(d.model)}${more}</b>，用的是你自己申请的模型；访问钥匙加密保存，别人看不到。</div><button class="btn ghost sm" data-action="open-model">管理</button></div>`;
}

function homeHTML() {
  const dc = defaultCred();
  const kinds = S.kindOrder.map((k) => {
    const K = S.kinds[k], list = tplsOfKind(k);
    const sample = list.slice(0, 4).map((id) => S.templates[id].name).join('、');
    return `<button class="kind-card" data-action="open-templates" data-cat="${k}">
      <span class="glyph" style="background:${K.accent}">${K.glyph}</span>
      <span class="kind-main"><b>${K.label}</b><span class="kind-sub">${esc(K.short)}</span><span class="kind-ex">例如：${esc(sample)}</span></span>
      <span class="kind-n">${list.length} 个模板 →</span>
    </button>`;
  }).join('');
  return `<section class="hero" id="top">
    <div class="hero-inner">
      <div class="kicker">浏览器里的 AI 创作工坊</div>
      <h1>把一句话，做成能用的东西。</h1>
      <p class="sub">网页应用、PPT、文档、表格都行：先问清 3 个关键选择，给一份你能改的计划，再动手做。做完直接点着试——不满意就接着说，它会直接帮你改好。</p>
      <div class="prompt-card">
        <textarea id="homePrompt" rows="2" placeholder="比如：帮我做一个周末市集报名页 / 一份新品发布会 PPT / 一张活动预算表…">${esc(S.prompt)}</textarea>
        <div class="prompt-foot"><span class="prompt-hint ${dc || usingBuiltin() ? '' : 'off'}"><span class="dot"></span>${dc ? '用你的模型 · 默认 ' + esc(dc.model) + (S.creds.length > 1 ? '（共 ' + S.creds.length + ' 个）' : '') : (usingBuiltin() ? '临时默认模型 · ' + esc(S.builtin.model) + '（可直接开始）' : '还没连接模型（先连上就能开工，左边的示例项目可以直接看）')}</span><span class="grow"></span><button class="btn primary" data-action="start">开始创造 →</button></div>
      </div>
      <div class="hero-foot"><span>不用装软件</span><span>做出来的东西放心点开</span><span>你填的访问钥匙别人看不到</span></div>
    </div>
  </section>
  <div class="home-body">
    ${noticeHTML()}
    <div class="sec-head"><h2>能做什么</h2><span class="sec-note">四种都能做 · <button class="link" data-action="open-templates" data-cat="all">浏览全部 ${S.tplOrder.length} 个模板 →</button></span></div>
    <div class="kind-grid">${kinds}</div>
    <p class="home-foot">青云 · 用你自己的模型做网页应用、PPT、文档、表格</p>
  </div>`;
}

function templatesHTML() {
  const cat = S.tplCat || 'all';
  const cats = [['all', '全部', S.tplOrder.length]].concat(S.kindOrder.map((k) => [k, S.kinds[k].label, tplsOfKind(k).length]));
  const tabs = cats.map(([k, l, n]) => `<button class="cat-tab ${cat === k ? 'on' : ''}" data-action="set-tpl-cat" data-cat="${k}">${l}<span>${n}</span></button>`).join('');
  const list = cat === 'all' ? S.tplOrder : tplsOfKind(cat);
  const cards = list.map((id) => {
    const t = S.templates[id], K = S.kinds[t.kind];
    const subCat = t.cat.indexOf(K.label + ' · ') === 0 ? t.cat.slice(K.label.length + 3) : t.cat;
    return `<button class="tpl-card" data-action="pick-tpl" data-tpl="${id}"><div class="tpl-top"><span class="glyph" style="background:${t.accent}">${t.glyph}</span><div><span class="t-name">${esc(t.name)}</span><span class="t-cat">${K.label} · ${esc(subCat)}</span></div></div><div class="tpl-desc">${esc(t.desc)}</div><div class="tpl-foot"><span>${esc(t.audience)} · 3 个问题</span><span class="go">用它起步 →</span></div></button>`;
  }).join('');
  return `<div class="page">
    <div class="page-head"><div><h1>模板</h1><p>挑一个最接近的：起手句、默认三个问题和验收点都替你备好了；点一下就能开始，之后还能改。</p></div><span class="sec-note">共 ${S.tplOrder.length} 个实例模板 · 4 种产物</span></div>
    <div class="cat-tabs">${tabs}</div>
    <div class="tpl-grid">${cards}</div>
    <p class="home-foot">没找到合适的？<button class="link" data-action="go-home-focus">回首页用自己的话起手 →</button></p>
  </div>`;
}

/* =========================================================================
 * 5. 工作台：左列（会话流）
 * ========================================================================= */
function bubbleU(text) { return `<div class="msg-user"><div class="bubble">${esc(text)}</div></div>`; }
function aiBlock(inner, name) {
  return `<div class="ai-row"><div class="ai-avatar">云</div><div class="ai-body"><div class="ai-name"><b>青云</b>${name ? ' · ' + esc(name) : ''}</div>${inner}</div></div>`;
}
function thinking() { return '<div class="thinking"><i></i><i></i><i></i> 正在处理下一步…</div>'; }

function actHTML(a, opts) {
  opts = opts || {};
  const tokens = a.tokens ? `大约 ${fmt(a.tokens)} 字` : '大约 0 字';
  const retry = a.retryNote && !opts.pending ? `<div class="sub retry-ok">↻ ${esc(a.retryNote)}</div>` : '';
  const detail = opts.noDetail || !a.detail ? '' : `<details><summary>看它做了什么</summary><div class="d-body">${esc(a.detail)}</div></details>`;
  return `<div class="act ${opts.pending ? 'pending' : ''}">
    <div class="dot" style="background:${a.color || '#2F7A4F'}">${esc(a.ch || '青')}</div>
    <div class="body">
      <div class="line"><div class="txt">${esc(a.text)}</div>${opts.pending ? '<span class="spinner"></span>' : `<span class="dur">${fmtDur(a.ms)}</span>`}</div>
      ${retry}
      <div class="meta"><span>${esc(a.actor)}</span><span>用了：${esc(TOOL_LABEL[a.tool] || a.tool)}</span><span>问模型 ${a.calls || 0} 次</span><span>${tokens}</span><span class="m-raw">${esc(a.tool)}</span></div>
      ${detail}
    </div>
  </div>`;
}
function fmtDur(ms) {
  ms = Number(ms || 0);
  if (ms >= 60000) return Math.floor(ms / 60000) + ' 分 ' + Math.round((ms % 60000) / 1000) + ' 秒';
  if (ms >= 1000) return (ms / 1000).toFixed(1) + ' 秒';
  return Math.round(ms) + ' 毫秒';
}
function actsHTML(acts) {
  if (!acts || !acts.length) return '';
  return '<div class="acts">' + acts.map((a) => actHTML(a)).join('') + '</div>';
}

/** 一道题最后选了什么：选项文字，或者用户自己写的那段 */
function answerText(q, v) {
  if (typeof v === 'string' && v.trim()) return v.trim();
  const opts = (q && q.opts) || [];
  return opts[v != null && opts[v] != null ? v : (q ? q.rec : 0)] || '';
}

function clarifyCardHTML(c) {
  const qs = c.questions || [];
  const picked = S.picked || {};
  const body = qs.map((q, qi) => {
    const cur = picked[qi];
    const custom = typeof cur === 'string' ? cur : '';
    const opts = q.opts.map((o, oi) => `<button class="opt ${cur === oi ? 'sel' : ''}" data-action="pick-opt" data-q="${qi}" data-o="${oi}">${esc(o)}${oi === q.rec ? ' <span class="star">★ 推荐</span>' : ''}</button>`).join('');
    return `<div class="q"><div class="q-title"><span class="q-no">${qi + 1}</span>${esc(q.q)}</div><div class="opts">${opts}</div>
      <div class="opt-custom ${custom ? 'has' : ''}"><span class="oc-label">其他</span><input class="opt-input" type="text" data-opt-input="${qi}" maxlength="40" placeholder="都不合适？自己写一个…" value="${esc(custom)}" autocomplete="off" ${S.busy ? 'disabled' : ''}></div></div>`;
  }).join('');
  const answered = qs.filter((q, i) => picked[i] != null).length;
  const dis = S.busy ? 'disabled' : '';
  return `<div class="card">
    <div class="card-head"><span class="ico">?</span><h4>需要你拍板的 ${qs.length} 个小问题</h4><span class="pill ok sp">约 20 秒</span></div>
    <div class="card-sub">点一下选项就行；觉得选项都不合适，可以在「其他」里自己写。拿不准的，点「你来定」会按推荐项来。</div>
    ${body}
    <div class="card-foot"><span class="foot-note">已选 ${answered} / ${qs.length} 题</span><button class="btn ghost sm" data-action="auto-answers" ${dis}>你来定，直接开始</button><button class="btn primary sm" data-action="submit-answers" ${dis}>就按这个来 →</button></div>
  </div>`;
}

const shortQ = (q) => String(q || '').replace(/[？?]$/, '');
function confirmCardHTML(c, locked) {
  const tpl = tplOf(c);
  const qs = c.questions || [], ans = c.answers || [];
  const rows = qs.map((q, i) => `<div class="kv"><span class="k">${esc(shortQ(q.q))}</span><span class="v">${esc(answerText(q, ans[i]))}${typeof ans[i] === 'string' ? ' <span class="pill line">自己写的</span>' : ''}</span></div>`).join('');
  const title = (tpl && tpl.title) || shortQ(c.title);
  const fromChat = !!(c.meta && Array.isArray(c.meta.chat) && c.meta.chat.length);
  return `<div class="card confirm-wrap">
    ${locked ? '<div class="stamp">已确认</div>' : ''}
    <div class="card-head"><span class="ico">▤</span><h4>一页确认单</h4><span class="pill ${locked ? 'ok' : 'warn'} sp">${locked ? '已锁定 · 作为后续依据' : '确认后才会动手'}</span></div>
    <h3 style="font-family:var(--serif);font-size:20px;margin:2px 0 8px;letter-spacing:.5px">${esc(title)}</h3>
    <div class="anchor"><div class="a-label">⚿ ${fromChat ? '你要做的（从对话里整理出来的）' : '你的原话'} · 后续每次修改都会带上它</div><div class="a-text">${esc(c.idea)}</div></div>
    <div class="kv"><span class="k">要做成什么</span><span class="v">${esc(tpl ? tpl.desc : kindInfo(c).short)}</span></div>
    ${rows}
    ${tpl ? `<div class="kv"><span class="k">这次先不做</span><span class="v">${esc(tpl.notDo)}</span></div>` : ''}
    <div class="kv"><span class="k">交付形式</span><span class="v">${esc(kindInfo(c).deliver)} · 不用登录 · 可以下载</span></div>
    ${locked ? '' : `<div class="card-foot"><span class="foot-note">确认后，这几项会作为每一次修改的依据</span><button class="btn ghost sm" data-action="back-clarify" ${S.busy ? 'disabled' : ''}>有要改的</button><button class="btn primary sm" data-action="confirm-sheet" ${S.busy ? 'disabled' : ''}>确认，就这样 ✓</button></div>`}
  </div>`;
}

function planCardHTML(c, readonly) {
  const feats = (c.meta && Array.isArray(c.meta.features)) ? c.meta.features : [];
  if (readonly) {
    const roSteps = (c.plan || []).map((s) => `<div class="plan-step done"><span class="num">✓</span><span class="p-text">${esc(s)}</span></div>`).join('');
    const picked = feats.length ? ((Array.isArray(c.meta && c.meta.featuresPicked) ? c.meta.featuresPicked : feats.map((f) => f.t))) : [];
    const roFeats = feats.length ? `<div class="feat-block ro"><div class="feat-title">这次要做到的功能</div><div class="feat-ro">${picked.length ? picked.map((t) => esc(t)).join(' · ') : '（这次没有勾选额外功能）'}</div></div>` : '';
    return `<div class="card plan-card"><div class="card-head"><span class="ico">▦</span><h4 class="plan-title">执行计划</h4><span class="pill ok sp">当时确认的</span></div>${roSteps}${roFeats}</div>`;
  }
  const plan = c.plan || [];
  const canEdit = !S.busy;
  const picked = Array.isArray(c.meta && c.meta.featuresPicked) ? c.meta.featuresPicked : feats.map((f) => f.t);
  const pickedSet = new Set(picked.map(String));
  const featHTML = feats.length ? `<div class="feat-block"><div class="feat-title">这次要做到的功能 <span class="foot-note">勾上的都会写进要求里、必须做到；不想要的取消勾选就行</span></div><div class="feat-list">${feats.map((f, i) => { const on = pickedSet.has(String(f.t)); return `<button class="feat ${on ? 'on' : ''}" data-action="toggle-feature" data-i="${i}" ${canEdit ? '' : 'disabled'} type="button"><span class="fbox">${on ? '✓' : ''}</span>${esc(f.t)}</button>`; }).join('')}</div><div class="foot-note feat-count">已选 ${feats.filter((f) => pickedSet.has(String(f.t))).length} / ${feats.length} 条</div></div>` : '';
  const steps = plan.map((s, i) => `<div class="plan-step"><span class="num">${i + 1}</span><span class="p-text" contenteditable="${canEdit ? 'true' : 'false'}" data-plan-step="${i}" data-placeholder="写你想加的一步…" spellcheck="false">${esc(s)}</span><span class="p-pen">✎</span>${canEdit && plan.length > 1 ? `<button class="p-del" data-action="del-plan-step" data-i="${i}" title="去掉这一步">✕</button>` : ''}</div>`).join('');
  return `<div class="card plan-card">
    <div class="card-head"><span class="ico">▦</span><h4 class="plan-title">执行计划</h4><span class="pill warn sp">可改</span></div>
    <div class="card-sub">点任意一步的文字就能改措辞；不够的话点下面「加一步」补上你自己的步骤（最多 ${PLAN_MAX} 步）；开始后我会按这份计划走。</div>
    ${steps}
    <div class="plan-add-row"><button class="btn ghost sm plan-add" data-action="add-plan-step" ${S.busy || plan.length >= PLAN_MAX ? 'disabled' : ''}>＋ 加一步</button><span class="foot-note">${plan.length} 步${plan.length >= PLAN_MAX ? ' · 最多 ' + PLAN_MAX + ' 步' : ''}</span></div>
    ${featHTML}
    <div class="card-foot"><span class="foot-note">预计 1–2 分钟 · 大约问几次模型取决于你的模型快慢</span><button class="btn ghost sm" data-action="reset-plan" ${S.busy ? 'disabled' : ''}>恢复默认</button><button class="btn primary sm" data-action="start-run" ${S.busy ? 'disabled' : ''}>开始执行 →</button></div>
  </div>`;
}
const PLAN_MAX = 8;

function progressCard(step) {
  const names = ['理清要做什么', '定结构', '写内容', '试一遍', '完成'];
  const total = 5;
  let html = `<div class="card progress-card"><div class="progress-top"><span><b>正在做第一版</b> · 你不用盯着，去忙别的也可以</span><span>已完成 ${Math.min(step, total)} / ${total} 步</span></div><div class="p-nodes">`;
  names.forEach((nm, i) => {
    const d = step >= i + 1, cur = !d && step >= i;
    if (i > 0) html += `<span class="p-link ${d ? 'done' : ''}"></span>`;
    html += `<div class="p-node ${d ? 'done' : (cur ? 'cur' : '')}"><i></i><span>${nm}</span></div>`;
  });
  return html + '</div></div>';
}

function deliverCardHTML(c) {
  const meta = c.meta || {};
  const K = kindInfo(c);
  return `<div class="deliver">
    <div class="deliver-top"><span class="glyph" style="background:${K.accent}">${K.glyph}</span><div><div class="d-kicker">交付卡</div><h4>${esc(c.title || '我的作品')}</h4></div><span class="pill ok">${(meta.changeSummary && meta.changeSummary.length) ? '已更新' : '已保存'}</span></div>
    <p>${esc((tplOf(c) && tplOf(c).desc) || K.label)}</p>
    <div class="chips"><span>${esc(meta.deliverLabel || K.deliver)}</span><span>${meta.stack === 'react' && meta.fileCount ? meta.fileCount + ' 个源码文件' : '1 个文件'}${meta.lines ? ' · ' + meta.lines + ' 行' : ''}</span><span>自己验了 ${(meta.acceptance || []).length} 项</span>${meta.stack === 'react' ? '<span>React 组件' + (meta.fileCount > 1 ? ' · 多文件' : '') + '</span>' : ''}${meta.security ? `<span>${meta.security.ok ? '安全检查通过' : '已加安全策略'}</span>` : ''}<span>可下载</span></div>
    <div class="deliver-actions"><button class="btn primary sm" data-action="open-tab" data-tab="preview">打开预览</button><button class="btn ghost sm" data-action="open-tab" data-tab="accept">看验收清单</button><button class="btn ghost sm" data-action="download">下载文件</button><button class="btn ghost sm" data-action="download-zip">下载工程包 (.zip)</button></div>
  </div>`;
}

function changeCardHTML(c) {
  const meta = c.meta || {};
  const items = meta.changeSummary || [];
  const d = meta.diff || {};
  return `<div class="card" style="margin-top:12px">
    <div class="card-head"><span class="ico">✎</span><h4>这次改了什么</h4><span class="pill ok sp">已更新</span></div>
    <ul class="change-list">${items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <div class="chips"><span>${d.addedCount || 0} 行新增 · ${d.removedCount || 0} 行去掉</span><span>1 个文件</span><span>其余内容未动</span></div>
    <div class="deliver-actions"><button class="btn primary sm" data-action="open-diff">查看代码改动</button><button class="btn ghost sm" data-action="open-tab" data-tab="preview">看更新后的页面</button></div>
  </div>`;
}

function errorCardHTML(c) {
  const e = c.error || {};
  return `<div class="card err-card">
    <div class="card-head"><span class="ico">!</span><h4>这次没能做完</h4><span class="pill bad sp">${c.html ? '已经做好的页面没受影响' : '还没有可用的页面'}</span></div>
    <p>${esc(e.message || '做的时候出了点小状况，再试一次看看')}</p>
    <p class="muted">你的访问钥匙没有受影响${c.html ? '，已经做好的内容还在，右边预览依然可以点' : ''}。</p>
    <div class="deliver-actions"><button class="btn primary sm" data-action="retry-run" ${S.busy ? 'disabled' : ''}>再试一次</button><button class="btn ghost sm" data-action="open-tab" data-tab="obs">看运行记录</button></div>
  </div>`;
}

function suggHTML(c) {
  if (c.phase !== 'done' || S.busy) return '';
  if (c.kind === 'web' && c.tplId === 'market') {
    return `<div class="sugg"><button data-action="demo-iterate">把主色换成暖橙，再加一个往期回顾区块</button><button data-action="demo-iterate-2">还能怎么改？举个例子</button></div>`;
  }
  const hints = { slides: '每页再精简一点，多加一页图表', doc: '语气再口语一点，把结论放最前面', sheet: '再加一列合计，并且能按金额排序', web: '把主色换一下，再精简一点文案' };
  return `<div class="sugg"><button data-action="demo-iterate" data-text="${esc(hints[c.kind] || hints.web)}">${esc(hints[c.kind] || hints.web)}</button><button data-action="demo-iterate-2">还能怎么改？举个例子</button></div>`;
}

function timelineHTML() {
  const c = S.conv;
  if (!c) return '';
  const chat = (c.meta && Array.isArray(c.meta.chat)) ? c.meta.chat : [];
  if (c.phase === 'draft') {
    if (chat.length) {
      let h = '';
      chat.forEach((m) => { if (m.r === 'u') h += bubbleU(m.c); else h += aiBlock(`<div class="ai-text">${esc(m.c)}</div>`); });
      return `<div class="tl-inner">${h}</div>`;
    }
    const reply = c.meta && c.meta.reply;
    if (!reply) return '<div class="tl-inner"></div>';
    return `<div class="tl-inner">${bubbleU(c.idea || '')}${aiBlock(`<div class="ai-text">${esc(reply)}</div>`)}</div>`;
  }

  // 一整条对话从头到尾都留在上面：原话（或之前的聊天）→ 三问与选择 → 确认单 → 计划 → 每一步 → 交付
  let h = '';
  if (chat.length) chat.forEach((m) => { h += m.r === 'u' ? bubbleU(m.c) : aiBlock(`<div class="ai-text">${esc(m.c)}</div>`); });
  else h += bubbleU(c.idea || '');

  const started = ['plan', 'running', 'iterating', 'done', 'error'].includes(c.phase);
  const running = ['running', 'iterating', 'done', 'error'].includes(c.phase);
  const qs = c.questions || [];

  // 1) 澄清：还没答 → 可选题卡；答过了 → 收在确认单里回看
  if (c.phase === 'clarify') {
    h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">好主意，动工之前我想先和你确认 ${qs.length || 3} 件小事——都是点一下就能选的问题；觉得选项不合适，可以在「其他」里自己写。拿不准的，直接点「你来定」。</div>` + clarifyCardHTML(c), '先问三件事');
  }

  // 2) 一页确认单：确认中可改；确认后锁定，一直留在记录里
  if (c.phase === 'confirm') {
    h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">收到，我把你的想法和刚才的选择整理成了一页确认单。你确认之后我才开始动手。</div>` + confirmCardHTML(c, false), '整理成确认单');
  } else if (started) {
    h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">动工前先整理了一页确认单，你确认后锁定了下面这些：</div>` + confirmCardHTML(c, true), '一页确认单');
  }

  // 3) 执行计划：计划阶段可改；开始后只读保留
  if (c.phase === 'plan') {
    h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">确认单已锁定，它会跟着这条对话一直保留。下面是我准备怎么干——点任意一步的文字就能改，改完再开始。</div>` + planCardHTML(c, false), '排了一个计划');
  } else if (running && (c.plan || []).length) {
    h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">${started ? '这是当时确认的执行计划：' : ''}</div>` + planCardHTML(c, true), '执行计划');
  }

  // 4) 执行过程与交付
  const runs = c.runs || [];
  const firstRun = runs.find((r) => r.kind === 'initial');
  const firstActs = firstRun ? actsHTML(firstRun.acts) : '';
  const firstDoneText = '第一版做好了，右边可以直接点着试；想改哪里，在下面接着说就行。';

  if (c.phase === 'running') {
    const live = S.live || { acts: [], step: 0 };
    h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">开始执行。这一步你什么都不用做，去忙别的也可以；每做完一件事都会记在下面。</div>` + progressCard(live.step) + actsHTML(live.acts) + thinking(), '开始动手');
  } else if (c.phase === 'done') {
    h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">${firstDoneText}</div>` + firstActs + (c.html ? deliverCardHTML(c) : ''), '第一版交付');
    const lastIter = runs.filter((r) => r.kind === 'iterate').slice(-1)[0];
    if (lastIter && (c.meta && (c.meta.changeSummary || []).length)) {
      h += bubbleU(c.iterRequest || '');
      h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">改好了，页面已经直接更新成新版（旧的已被替换）。代码改动默认收着，先给你一段人话版。</div>` + actsHTML(lastIter.acts) + changeCardHTML(c), '改好了');
    }
    h += suggHTML(c);
  } else if (c.phase === 'iterating') {
    const live = S.live || { acts: [] };
    h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">${firstDoneText}</div>` + firstActs + (c.html ? deliverCardHTML(c) : ''), '第一版交付');
    h += bubbleU(c.iterRequest || '');
    h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">收到，只改你说的那两处，其余保持不动。</div>` + actsHTML(live.acts) + thinking(), '继续修改');
  } else if (c.phase === 'error') {
    if (c.html) {
      h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">${firstDoneText}</div>` + firstActs + deliverCardHTML(c), '第一版交付');
      if (c.iterRequest) h += bubbleU(c.iterRequest);
      h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">收到，我来改。</div>` + errorCardHTML(c), '这次没能做完');
    } else {
      h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">开始执行。</div>` + errorCardHTML(c), '这次没能做完');
    }
  }
  return `<div class="tl-inner">${h}</div>`;
}

function composerPlaceholder(c) {
  if (S.busy) return c.phase === 'iterating' ? '正在修改，稍等一会儿…' : '正在生成第一版，稍等一会儿…';
  switch (c.phase) {
    case 'draft': return '说说你想做什么…';
    case 'clarify': return '先选一下上面的问题，或者点「你来定」';
    case 'confirm': return '看一遍确认单，点「确认，就这样」继续';
    case 'plan': return '计划确认后点「开始执行」';
    case 'done': return '接着说你想改的地方，比如：把主色换成暖橙…';
    case 'error': return '可以点「再试一次」，或者在这里补充要求';
    default: return '';
  }
}
function composerEnabled(c) {
  if (S.busy) return false;
  return ['draft', 'done', 'error'].includes(c.phase);
}

function centerHTML() {
  const c = S.conv;
  const enabled = composerEnabled(c);
  const tip = c.phase === 'draft' ? '' : (S.busy ? '不用盯着 · 做完会出现在右边 · 点右边 ■ 可以随时停下' : 'Enter 发送 · Shift+Enter 换行');
  const sendBtn = S.busy
    ? '<button class="send stop" data-action="cancel-run" title="停下来，不做了" aria-label="停止生成"><svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor"><rect x="1" y="1" width="10" height="10" rx="2"/></svg></button>'
    : `<button class="send" data-action="send" ${enabled ? '' : 'disabled'} title="发送" aria-label="发送"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg></button>`;
  return `<section class="center">
    <div class="tl-scroll" id="tlScroll">${timelineHTML()}</div>
    <div class="composer"><div class="composer-box"><textarea id="composer" rows="1" placeholder="${esc(composerPlaceholder(c))}" ${S.busy ? '' : (enabled ? '' : 'disabled')}>${esc(S.composer)}</textarea>${sendBtn}</div><div class="composer-tip">${tip}</div></div>
  </section>`;
}

/* =========================================================================
 * 6. 工作台：右列（预览 / 文件 / 变更 / 验收 / 运行记录）
 * ========================================================================= */
function pvToolbarHTML(c) {
  return `<div class="seg"><button class="${S.device === 'desktop' ? 'on' : ''}" data-action="device" data-device="desktop">桌面</button><button class="${S.device === 'mobile' ? 'on' : ''}" data-action="device" data-device="mobile">手机</button></div><button class="tool-btn" data-action="reload-preview">↻ 刷新</button><button class="tool-btn" data-action="new-window" ${c.html ? '' : 'disabled'}>↗ 新窗口</button><span class="sp"></span><button class="tool-btn" data-action="open-share" ${canShare(c) && !S.busy ? '' : 'disabled'}>只读分享链接</button>`;
}

/* ---------- 预览页的数据持久化：给生成物注入一层「能用的 localStorage」 ----------
   预览 iframe 是 sandbox="allow-scripts"（不透明源），原生 localStorage 不可用、也不能联网。
   所以我们注入一段很小的脚本，把 localStorage / sessionStorage 换成「内存 + 发消息给宿主」：
   页面里调用 localStorage.setItem 后，宿主（本页面）通过 postMessage 收到并 PUT 到服务端（按对话存）；
   下次打开/刷新时把服务端保存的数据用 window.__QD_INIT__ 先塞回给页面 —— 刷新不丢、换设备也在。 */
const PREVIEW_SHIM = `(function(){
  try {
    var data = (window.__QD_INIT__ && typeof window.__QD_INIT__ === 'object') ? window.__QD_INIT__ : {};
    var timer = null;
    function persist(){ if (timer) return; timer = setTimeout(function(){ timer = null; try { parent.postMessage({ __qd: 'state', v: JSON.stringify(data) }, '*'); } catch(e){} }, 250); }
    function mk(){
      var api = {
        getItem: function(k){ k = String(k); return Object.prototype.hasOwnProperty.call(data, k) ? String(data[k]) : null; },
        setItem: function(k, v){ data[String(k)] = String(v); persist(); },
        removeItem: function(k){ delete data[String(k)]; persist(); },
        clear: function(){ data = {}; persist(); },
        key: function(i){ var ks = Object.keys(data); i = Number(i) || 0; return i >= 0 && i < ks.length ? ks[i] : null; }
      };
      try { Object.defineProperty(api, 'length', { get: function(){ return Object.keys(data).length; } }); } catch(e){}
      return api;
    }
    var ls = mk();
    try { Object.defineProperty(window, 'localStorage', { value: ls, configurable: true }); } catch(e){ try { window.localStorage = ls; } catch(e2){} }
    try { Object.defineProperty(window, 'sessionStorage', { value: mk(), configurable: true }); } catch(e){}
    // 浏览器里真跑时报错（脚本异常 / 没接住的 Promise 报错）：告诉宿主，在预览上方弹红条
    try {
      window.addEventListener('error', function(ev){
        try { var mm = (ev && (ev.message || (ev.error && ev.error.message))) || '页面脚本出错了'; parent.postMessage({ __qd: 'err', m: String(mm).slice(0, 200) }, '*'); } catch(e){}
      });
      window.addEventListener('unhandledrejection', function(ev){
        try { var r = ev && ev.reason; var mm = (r && (r.message || r)) || '有一个异步操作出错了'; parent.postMessage({ __qd: 'err', m: String(mm).slice(0, 200) }, '*'); } catch(e){}
      });
    } catch(e){}
  } catch(e){}
})();`;

function buildPreviewDoc(html, stateStr) {
  if (!html) return '';
  let init = {};
  try { if (stateStr) { const o = JSON.parse(stateStr); if (o && typeof o === 'object' && !Array.isArray(o)) init = o; } } catch {}
  const inject = `<script>window.__QD_INIT__=${JSON.stringify(init).replace(/</g, '\\u003c')};<\/script><script>${PREVIEW_SHIM}<\/script>`;
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => m + '\n' + inject);
  if (/<html[^>]*>/i.test(html)) return html.replace(/<html[^>]*>/i, (m) => m + '\n<head>' + inject + '</head>');
  return inject + html;
}

let stateSaveTimer = null;
function pushPvError(cid, msg) {
  const m = String(msg || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  if (!m) return;
  if (S.pvErrorsFor !== cid) { S.pvErrorsFor = cid; S.pvErrors = []; }
  if (!S.pvErrors.includes(m)) S.pvErrors.push(m);
  if (S.pvErrors.length > 3) S.pvErrors = S.pvErrors.slice(-3);
  renderPvErrors();
}
function renderPvErrors() {
  const el = $('pvErr'); if (!el) return;
  const c = S.conv;
  const errs = (c && S.pvErrorsFor === c.id && !S.viewVer) ? S.pvErrors : [];
  if (!errs.length) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  el.innerHTML = `<span class="pe-ico">!</span><div class="pe-main"><b>页面运行时出了点问题</b><span>${errs.map((m) => esc(m)).join('；')}</span></div><button class="tool-btn" data-action="dismiss-pv-err" type="button">知道了</button>`;
}
function bindPreviewState() {
  window.addEventListener('message', (ev) => {
    const d = ev.data;
    if (!d) return;
    // 预览页在浏览器里真跑时报错（window.onerror / 未处理的 Promise 报错）：预览上方弹红条提醒
    if (d.__qd === 'err' && typeof d.m === 'string') {
      const fr = $('previewFrame');
      if (!fr || ev.source !== fr.contentWindow) return;
      const cc = S.conv; if (!cc || !cc.html || S.viewVer) return;
      pushPvError(cc.id, d.m);
      return;
    }
    if (d.__qd !== 'state' || typeof d.v !== 'string') return;
    const f = $('previewFrame');
    if (!f || ev.source !== f.contentWindow) return; // 只认预览窗口发来的
    const c = S.conv;
    if (!c || !c.html) return;
    if (d.v.length > 200000) return;
    try { localStorage.setItem('qd_state_' + c.id, d.v); } catch {}
    S.artState = d.v; S.artStateFor = c.id;
    const cid = c.id;
    clearTimeout(stateSaveTimer);
    stateSaveTimer = setTimeout(() => { saveArtState(cid, d.v); }, 350);
  });
}
async function saveArtState(cid, stateStr) {
  try { await fetch(`/api/conversations/${cid}/state`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ state: stateStr }) }); }
  catch (e) { /* 网络不好时先用本地那份顶着，下次再存 */ }
}
async function loadArtState(cid) {
  if (S.artStateFor === cid) return;
  S.artStateFor = cid; S.artState = null;
  try {
    const r = await fetch(`/api/conversations/${cid}/state`, { credentials: 'same-origin' });
    if (r.ok) { const j = await r.json(); if (j && j.ok && j.data && j.data.state) S.artState = j.data.state; }
  } catch {}
  if (!S.artState) { try { S.artState = localStorage.getItem('qd_state_' + cid); } catch {} }
  if (S.conv && S.conv.id === cid) { lastFrameKey = ''; syncPreviewFrame(); }
}
bindPreviewState();

let lastFrameKey = '';
let lastHtmlKey = '';
function syncPreviewFrame() {
  const f = $('previewFrame'); const c = S.conv;
  if (!f || !c) return;
  // 正在只读查看旧版本：显示那一版的内容（不带数据、不改任何东西）
  if (S.viewVer) {
    const vkey = 'ver|' + S.viewVer.id + '|' + (S.viewVer.html || '').length;
    if (vkey === lastFrameKey) return;
    lastFrameKey = vkey;
    f.srcdoc = buildPreviewDoc(S.viewVer.html, null);
    return;
  }
  // 有产物时先把这份产物保存的数据（localStorage 内容）取回来，再拼预览文档
  if (c.html && S.artStateFor !== c.id) loadArtState(c.id);
  const stateReady = S.artStateFor === c.id;
  const key = c.id + '|' + (c.html ? c.html.length + '|' + c.html.slice(-60) : 'none') + '|' + (stateReady ? 's' + (S.artState || '').length : 'n');
  const htmlKey = c.id + '|' + (c.html ? c.html.length + '|' + c.html.slice(-60) : 'none');
  if (htmlKey !== lastHtmlKey) {
    // 换了一份产物（新生成 / 改了 / 恢复 / 换对话）：上一份的运行时报错就不算数了
    lastHtmlKey = htmlKey;
    S.pvErrors = []; S.pvErrorsFor = c.id;
    renderPvErrors();
  }
  if (key === lastFrameKey) return;
  lastFrameKey = key;
  f.srcdoc = c.html ? buildPreviewDoc(c.html, stateReady ? S.artState : null) : '<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px;color:#999">（还没有可预览的内容）</body></html>';
}

function previewCoverHTML(c) {
  if (c.html) return '';
  if (c.phase === 'running' || c.phase === 'iterating') {
    const live = S.live || { acts: [] };
    const last = live.acts[live.acts.length - 1];
    return `<div class="skel"><i></i><i></i><i></i><i></i></div><b>正在做第一版…</b><span>${esc(last ? last.text : '刚刚开始…')}</span>`;
  }
  return `<span class="cover-badge">◌</span><b>预览会出现在这里</b><span>开始执行之后，做好的东西会出现在这里，可以直接点着试。</span>`;
}

function paneCodeHTML(c) {
  if (!c.html) return `<div class="empty-card"><b>还没有可看的文件</b>第一版做好后，这里会出现做好的文件，可以一行行看。右边预览看到的就是它。</div>`;
  const meta = c.meta || {};
  const isReact = meta.stack === 'react' && meta.jsx;
  const files = isReact
    ? ((meta.jsxFiles && typeof meta.jsxFiles === 'object' && Object.keys(meta.jsxFiles).length) ? meta.jsxFiles : { 'App.jsx': meta.jsx })
    : null;
  const names = files ? Object.keys(files).sort((a, b) => (a === 'App.jsx' ? -1 : b === 'App.jsx' ? 1 : a.localeCompare(b))) : [];
  // 看哪个：React 工程可以选某个源码文件，或者看打包后的单文件（index.html）
  const view = isReact ? (S.codeView === 'bundle' ? 'bundle' : 'jsx') : 'html';
  const cur = isReact ? (names.includes(S.codeFile) ? S.codeFile : 'App.jsx') : 'index.html';
  const src = view === 'bundle' ? c.html : (files ? (files[cur] || files['App.jsx'] || '') : c.html);
  const lines = src.split('\n');
  const kb = (src.length / 1024).toFixed(1);
  const body = lines.map((l, i) => `<div class="code-line"><span class="ln">${i + 1}</span><span class="lc">${esc(l) || ' '}</span></div>`).join('');
  const fileLabel = view === 'bundle' ? 'index.html' : cur;
  const metaTxt = view === 'bundle'
    ? `打包后的单文件 · ${lines.length} 行 · ${kb} KB（含 React 19 运行时）`
    : (isReact ? `React 19 组件 · ${lines.length} 行 · ${kb} KB` : `1 个文件 · ${lines.length} 行 · ${kb} KB`);
  const note = view === 'bundle'
    ? '这是打包后的单文件（React 源码 + React 19 运行时内联在里面，压缩过）。它不依赖网络，可以下载、可以分享；左边点某个 .jsx 文件能看可读的组件源码。'
    : (isReact
      ? (names.length > 1
        ? `这个页面拆成了 ${names.length} 个文件（左边是工程文件树，点一下就能看每个文件）。改的时候模型会一起改这些文件；交付时它们会连同 React 运行时打成一个单文件，右边预览看到的就是打包后的效果。<b>「下载工程包」</b>会把全部源码 + 打包好的 index.html + 说明打成一个 .zip。`
        : '这是模型写的 React 组件源码（App.jsx）。交付时它会被连同 React 运行时一起打包成一个单文件 HTML，右边预览看到的就是打包后的效果；后续每次修改都是在这个源码上改。<b>下载的文件</b>是打包后的单文件，不依赖网络。')
      : '右边预览看到的就是这个文件，不用安装任何东西。');
  const tree = files ? `<div class="file-tree"><div class="ft-root">工程文件 · ${names.length + 1}</div>${names.map((n) => `<button class="ft-item ${view === 'jsx' && cur === n ? 'on' : ''}" data-action="code-file" data-file="${esc(n)}" type="button"><span class="ft-ico">▤</span><span class="ft-name">${esc(n)}</span><span class="ft-size">${Math.max(1, Math.round(((files[n] || '').length || 0) / 102.4) / 10)} KB</span></button>`).join('')}<button class="ft-item ${view === 'bundle' ? 'on' : ''}" data-action="code-file" data-file="__bundle__" type="button"><span class="ft-ico">◈</span><span class="ft-name">index.html</span><span class="ft-size">打包后</span></button></div>` : '';
  return `<div class="pane-title-row"><b>${files ? '工程文件' : '文件'}</b><span class="code-meta"><span class="file-chip">${esc(fileLabel)}</span><span>${metaTxt}</span><button class="btn ghost sm" data-action="download-zip" type="button">下载工程包 (.zip)</button></span></div><div class="code-wrap ${files ? 'has-tree' : ''}">${tree}<div class="code-main"><div class="code-box"><pre>${body}</pre></div></div></div><p class="pane-note">${note}</p>`;
}

function paneChangesHTML(c) {
  const meta = c.meta || {};
  if (!c.html) {
    if (c.phase === 'running' || c.phase === 'iterating') return `<div class="empty-card"><b>${c.phase === 'running' ? '第一版正在生成' : '正在修改…'}</b>做完之后这里会给出这次的变更说明。</div>`;
    return `<div class="empty-card"><b>还没有变更</b>第一版做好后，继续提修改要求才会产生「改了什么」。</div>`;
  }
  if (!(meta.changeSummary && meta.changeSummary.length)) {
    return `<div class="empty-card"><b>还没有改过</b>继续在下面说要改哪里，这里会出现两样东西：一段看得懂的说明，和默认收起来的逐行代码对比。${c.phase === 'done' && !S.busy ? '<button class="btn ghost sm" data-action="demo-iterate">试试让它改一改 →</button>' : ''}</div>`;
  }
  if (c.phase === 'error' && !(meta.changeSummary || []).length) {
    return `<div class="empty-card"><b>这次修改没有跑完</b>已做好的页面没有受影响，变更记录也不会写入。</div>`;
  }
  const d = meta.diff || {};
  const diffHTML = S.diffOpen ? `<div class="code-box diff-box" style="margin-top:10px">${(d.removed || []).map((l) => `<div class="code-line del"><span class="lc">− ${esc(l) || ' '}</span></div>`).join('')}${(d.added || []).map((l) => `<div class="code-line add"><span class="lc">+ ${esc(l) || ' '}</span></div>`).join('')}</div>` : '';
  return `<div class="pane-title-row"><b>最近一次修改</b><span class="pill line">代码默认收着</span></div>
    <div class="card" style="margin-bottom:10px"><div class="card-head"><span class="ico">✎</span><h4>这次改了什么</h4><span class="pill ok sp">已更新</span></div>
      <ul class="change-list">${meta.changeSummary.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <div class="chips"><span>${d.addedCount || 0} 行新增 · ${d.removedCount || 0} 行去掉</span><span>1 个文件</span><span>其余内容未动</span></div>
      <div class="deliver-actions"><button class="btn ghost sm" data-action="toggle-diff">${S.diffOpen ? '收起代码改动' : '查看代码改动（' + ((d.addedCount || 0) + (d.removedCount || 0)) + ' 行）'}</button></div>
    </div>${diffHTML}<p class="pane-note">只有点开「查看代码改动」才会显示一行行的代码对比——平时只看上面两句话就够了。</p>`;
}

const describeStep = (st) => {
  const v = String(st && st.value != null ? st.value : '').replace(/\s+/g, ' ').trim();
  switch (st && st.action) {
    case 'fill': return '在输入框填「' + v.slice(0, 12) + '」';
    case 'click': return '点一下' + (st.label ? '「' + st.label + '」' : '按钮');
    case 'expect': return '看到「' + v.slice(0, 14) + '」';
    case 'count': return '数到 ' + v + ' 个';
    case 'key': return '按 ' + v + ' 键';
    default: return st ? String(st.action) : '';
  }
};

const fmtVerTime = (t) => { const d = new Date(t || Date.now()); const p = (n) => String(n).padStart(2, '0'); return p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); };

function paneAcceptHTML(c) {
  const acc = ((c.meta || {}).acceptance) || [];
  if (!acc.length) return `<div class="empty-card"><b>验收清单会在交付时自动生成</b>每一条都用「你可以这样点一遍」写成，不看代码也能自己确认做得对不对。</div>`;
  const items = acc.map((a) => {
    const pass = a.pass;
    const pill = pass === false ? '<span class="pill warn">未通过</span>' : ((pass === null || pass === undefined) ? '<span class="pill line">不适用</span>' : '<span class="pill ok">通过</span>');
    const mark = pass === false ? '✕' : ((pass === null || pass === undefined) ? '–' : '✓');
    const cls = pass === false ? 'bad' : ((pass === null || pass === undefined) ? 'na' : '');
    return `<div class="acc-item"><span class="acc-check ${cls}">${mark}</span><div class="a-main"><div class="a-t">${esc(a.t)}</div><div class="a-h">${esc(a.h)}</div>${a.d ? `<div class="a-d">${esc(a.d)}</div>` : ''}</div>${pill}</div>`;
  }).join('');
  // 自动验收步骤：每一步真的做没做、成没成
  const ver = (c.meta || {}).verification;
  let verHTML = '';
  if (ver && ver.total) {
    const rows = ver.steps.map((st, i) => {
      const r = (ver.results || [])[i] || {};
      return `<li class="${r.ok ? '' : 'warn'}">${r.ok ? '✓' : '✕'} 第 ${i + 1} 步：${esc(describeStep(st))}${r.ok ? '' : ' — ' + esc(r.reason || '没通过')}</li>`;
    }).join('');
    const p = ver.persist;
    const pRow = p && p.applicable ? `<li class="${p.ok ? '' : 'warn'}">${p.ok ? '✓' : '✕'} 刷新后数据还在：${esc(p.note || '')}</li>` : '';
    verHTML = `<div class="safe-card"><div class="safe-head"><span class="safe-ico">▷</span><b>自动验收步骤（服务端沙箱里真的点了一遍）</b><span class="pill ${ver.passed === ver.total ? 'ok' : 'warn'}" style="margin-left:auto">${ver.passed}/${ver.total} 通过</span></div><ul class="safe-list">${rows}${pRow}</ul></div>`;
  }
  const sbx = (c.meta || {}).sandbox;
  let sbHTML = '';
  if (sbx && sbx.ran) {
    sbHTML = sbx.ok
      ? `<div class="safe-card"><div class="safe-head"><span class="safe-ico">▣</span><b>服务端沙箱实跑</b><span class="pill ok" style="margin-left:auto">通过</span></div><ul class="safe-list"><li><b>怎么验的</b>：交付前在服务器上用无头浏览器环境（jsdom）把页面脚本真的执行了一遍，不是只读代码。</li><li><b>结果</b>：渲染出 ${esc(String(sbx.rendered))} 个字、${esc(String(sbx.nodes))} 个节点、${esc(String(sbx.controls))} 个可点控件${sbx.clicked ? '，自动点了一下第一个按钮也没有报错' : ''}（耗时 ${esc(String(sbx.ms))} 毫秒）。</li></ul></div>`
      : `<div class="safe-card"><div class="safe-head"><span class="safe-ico">▣</span><b>服务端沙箱实跑</b><span class="pill warn" style="margin-left:auto">有报错</span></div><ul class="safe-list"><li class="warn">在服务器上跑的时候出了问题：${esc((sbx.errors || []).join('；'))}</li></ul></div>`;
  }
  const sec = (c.meta || {}).security;
  let secHTML = '';
  if (sec) {
    const rows = (sec.items || []).map((it) => `<li class="${it.ok ? '' : 'warn'}"><b>${esc(it.t)}</b>：${esc(it.h)}</li>`).join('');
    const mids = (sec.risks || []).filter((r) => r.level === 'mid');
    secHTML = `<div class="safe-card"><div class="safe-head"><span class="safe-ico">⛨</span><b>安全检查</b><span class="pill ${sec.ok ? 'ok' : 'warn'}" style="margin-left:auto">${sec.ok ? '通过' : '已拦截风险'}</span></div><ul class="safe-list">${rows}</ul>${mids.length ? `<div class="safe-mid">额外留意：${mids.map((r) => esc(r.text)).join('；')}。</div>` : ''}</div>`;
  }
  return `<div class="acc-head"><b>验收清单 · 点一遍就知道好不好</b><button class="btn ghost sm" data-action="retest">↻ 再验一遍</button></div><div class="acc-sub">每条都写清楚「看什么 / 试什么」。</div>${items}<div class="acc-foot">${(() => { const okN = acc.filter((a) => a.pass === true).length; const badN = acc.filter((a) => a.pass === false).length; const naN = acc.filter((a) => a.pass === null || a.pass === undefined).length; if (badN) return `自动验收里有 ${badN} 项<b>没通过</b>（红字写了原因）——可以接着说让它改，或者自己点一遍确认。`; if (okN) return `交付时已经自动验过一遍 · ${okN} 项通过${naN ? ` · ${naN} 项不适用` : ''}。点「再验一遍」会用存下来的步骤在服务端沙箱里重新跑一次（不花模型额度）。`; return '这次没有跑自动验收步骤（本地 mock 模式不生成步骤；真实模型会先给步骤再逐步执行）。'; })()}</div>${verHTML}${sbHTML}${secHTML}`;
}

function sumActs(acts) {
  let ms = 0, calls = 0, tokens = 0, est = false;
  acts.forEach((a) => { ms += a.ms || 0; calls += a.calls || 0; tokens += a.tokens || 0; if (a.tokensEstimated) est = true; });
  return { ms, calls, tools: acts.length, tokens, est };
}

function paneObsHTML(c) {
  const runs = c.runs || [];
  if (!runs.length) {
    if (c.phase === 'running' || c.phase === 'iterating') {
      const live = S.live || { acts: [] };
      if (!live.acts.length) return `<div class="empty-card"><b>每一步都会记在这里</b>哪一步、谁在做、做了什么、花了多久、问了几次模型——做完一步记一步。</div>`;
      return renderObs([{ title: '这一轮 · 进行中', pill: '<span class="pill warn">进行中</span>', acts: live.acts }], live.acts);
    }
    return `<div class="empty-card"><b>还没有运行记录</b>开始之后，这里会记下每一步：谁在做、做了什么、花了多久、问了几次模型、大概用了多少字。</div>`;
  }
  const rows = runs.map((r) => ({
    title: r.kind === 'initial' ? '第 1 轮 · 初次生成' : '继续修改',
    pill: r.status === 'failed' ? '<span class="pill bad">失败</span>' : r.status === 'aborted' ? '<span class="pill warn">中途取消</span>' : '<span class="pill ok">完成' + ((r.acts || []).some((a) => a.retryNote) ? ' · 中间自动重试过' : '') + '</span>',
    acts: r.acts || []
  }));
  const all = runs.flatMap((r) => r.acts || []);
  return renderObs(rows, all, c);
}

function renderObs(rows, all, c) {
  const t = sumActs(all);
  const tiles = `<div class="obs-tiles"><div class="obs-tile"><b>${fmtDur(t.ms)}</b><span>总共花了</span></div><div class="obs-tile"><b>${t.calls} 次</b><span>问了模型几次</span></div><div class="obs-tile"><b>${t.tools} 步</b><span>做了几步</span></div><div class="obs-tile"><b>约 ${fmt(t.tokens)} 字</b><span>估计的字数${t.est ? '（估算）' : ''}</span></div></div>`;
  const table = (acts) => {
    const body = acts.map((a, i) => `<tr><td class="num">${i + 1}</td><td class="t-what">${esc(a.text)}</td><td>${esc(a.actor)}<br><span class="t-tool">${esc(TOOL_LABEL[a.tool] || a.tool)}</span>${S.devView ? ' <span class="t-tool raw">' + esc(a.tool) + '</span>' : ''}</td><td class="num">${a.calls || 0}</td><td class="num">${fmtDur(a.ms)}</td><td class="num">${a.tokens ? '约 ' + fmt(a.tokens) : '0'}</td><td><span class="pill ok">完成</span></td></tr>`).join('');
    return `<div class="obs-scroll"><table class="obs-table"><thead><tr><th>#</th><th>做的事</th><th>谁在做 · 做了什么</th><th>问了模型</th><th>花了</th><th>大约字数</th><th>结果</th></tr></thead><tbody>${body}</tbody></table></div>`;
  };
  const blocks = rows.map((r) => `<div class="obs-run"><div class="obs-run-head"><b>${r.title}</b>${r.pill}</div>${r.acts.length ? table(r.acts) : '<div class="empty-card" style="text-align:left;padding:10px 12px"><span class="spinner"></span> 正在处理…</div>'}</div>`).join('');
  let raw = '';
  if (S.devView) {
    const lines = [];
    rows.forEach((r, ri) => {
      lines.push(`event: run      { "round": ${ri + 1}, "acts": ${r.acts.length} }`);
      r.acts.forEach((a) => lines.push(`event: activity { "actor": "${a.actor || ''}", "tool": "${a.tool}", "ms": ${a.ms || 0}, "calls": ${a.calls || 0}, "tokens": ${a.tokens || 0}${a.retryNote ? ', "retried": true' : ''} }`));
    });
    raw = `<details class="raw-box"><summary>原始记录（给开发者看的，${lines.length} 条）</summary><pre>${esc(lines.join('\n'))}</pre></details>`;
  }
  return `<div class="pane-title-row"><b>运行记录</b><span class="pill line">青云自己记的 · 不靠外部后台</span></div>${tiles}${blocks}<p class="obs-foot">字数：模型那边报了真实数字就用真实的，没报就按字数估算并标「估算」。花多久、多少次都是青云自己记下来的；切到顶栏「开发者」还能看到最原始的记录。</p>${raw}`;
}

async function loadVersions(cid) {
  if (S.versionsFor === cid) return;
  S.versionsFor = cid; S.versions = [];
  try {
    const d = await api(`/conversations/${cid}/versions`);
    if (S.conv && S.conv.id === cid) { S.versions = d.versions || []; render('keep'); }
  } catch { /* 版本读不到不影响其它功能 */ }
}

function paneVersionsHTML(c) {
  if (!c.html) return '<div class="empty-card"><b>还没有版本</b>第一版做好后，每次成功的生成和修改都会留一份快照（最近 10 个），可以回看旧版本、也能一键恢复。</div>';
  if (S.versionsFor !== c.id) return '<div class="empty-card"><b>正在读取版本…</b>每次成功的生成与修改都会自动存一份快照。</div>';
  const vs = S.versions || [];
  if (!vs.length) return '<div class="empty-card"><b>还没有版本记录</b>下一次生成或修改成功后就会出现在这里（旧对话也会从现在开始记录）。</div>';
  const rows = vs.map((v, i) => {
    const isCur = i === 0;
    const kb = Math.max(1, Math.round((v.bytes || 0) / 1024));
    const viewing = S.viewVer && S.viewVer.id === v.id;
    return `<div class="ver-item ${isCur ? 'cur' : ''}">
      <div class="ver-main">
        <div class="ver-top"><b>版本 ${v.n}</b>${isCur ? '<span class="pill ok">当前</span>' : ''}${viewing ? '<span class="pill line">正在看</span>' : ''}${v.stack === 'react' ? '<span class="pill line">React</span>' : ''}<span class="ver-time">${esc(fmtVerTime(v.createdAt))} · ${kb} KB</span></div>
        <div class="ver-label">${esc(v.label || '（没有说明）')}</div>
      </div>
      <div class="ver-actions">
        <button class="tool-btn" data-action="view-ver" data-id="${esc(v.id)}" type="button">${viewing ? '正在看' : '只读查看'}</button>
        ${isCur ? '' : `<button class="tool-btn" data-action="restore-ver" data-id="${esc(v.id)}" type="button" ${S.busy ? 'disabled' : ''}>恢复到这一版</button>`}
      </div>
    </div>`;
  }).join('');
  return `<div class="pane-title-row"><b>版本历史</b><span class="pill line">最近 ${vs.length} 个 · 自动保存</span></div><div class="ver-list">${rows}</div><p class="pane-note">每次生成或修改成功后自动存一份快照（最多留 10 个）。「只读查看」不会改任何东西；「恢复到这一版」会把当前产物换回这一版（恢复本身也会记一条新版本，旧版本不删）。</p>`;
}

function renderRightPanel() {
  const c = S.conv;
  if (S.view !== 'workspace' || !c || !S.rightOpen) return;
  const tabs = [['preview', '预览'], ['code', '代码'], ['changes', '变更'], ['accept', '验收'], ['versions', '版本'], ['obs', '运行记录']];
  const obsDot = S.busy ? '<span class="t-dot"></span>' : '';
  const chgCnt = (c.meta && (c.meta.changeSummary || []).length) ? '<span class="t-cnt">改</span>' : '';
  $('rpTabs').innerHTML = tabs.map(([k, l]) => `<button class="rp-tab ${S.rightTab === k ? 'on' : ''}" data-action="rtab" data-tab="${k}">${l}${k === 'obs' ? obsDot : ''}${k === 'changes' ? chgCnt : ''}</button>`).join('') + `<button class="rp-collapse" data-action="toggle-right" title="收起预览与代码">»</button>`;
  document.querySelectorAll('.rp-pane').forEach((pane) => pane.classList.toggle('active', pane.dataset.pane === S.rightTab));
  $('pvToolbar').innerHTML = pvToolbarHTML(c);
  if (S.viewVer) {
    $('pvNote').innerHTML = `正在只读查看 <b>版本 ${esc(String(S.viewVer.n))}</b>${S.viewVer.label ? ' · ' + esc(S.viewVer.label) : ''}（不是当前版本） <button class="tool-btn" data-action="exit-view-ver" type="button">回到当前版本</button> <button class="tool-btn" data-action="restore-ver" data-id="${esc(S.viewVer.id)}" type="button" ${S.busy ? 'disabled' : ''}>恢复到这一版</button>`;
  } else {
    $('pvNote').textContent = (c.phase === 'iterating') ? '正在按你的要求修改… 这里先显示修改前的页面，改完会自动更新。' : (c.phase === 'running' ? '' : '');
  }
  renderPvErrors();
  $('pvStage').classList.toggle('mobile', S.device === 'mobile');
  const cover = $('pvCover');
  const cv = previewCoverHTML(c);
  if (cv) { cover.classList.remove('hide'); cover.innerHTML = cv; } else { cover.classList.add('hide'); cover.innerHTML = ''; }
  $('paneCode').innerHTML = paneCodeHTML(c);
  $('paneChanges').innerHTML = paneChangesHTML(c);
  $('paneAccept').innerHTML = paneAcceptHTML(c);
  if (c.html && S.versionsFor !== c.id) loadVersions(c.id);
  $('paneVersions').innerHTML = paneVersionsHTML(c);
  $('paneObs').innerHTML = paneObsHTML(c);
  syncPreviewFrame();
}

/* =========================================================================
 * 7. 弹层：模型管理 / 确认弹窗
 * ========================================================================= */
const maskTail = (t) => 'sk-••••••••' + (t || '');
let connFormErr = (m, type) => { S.cfg.msg = m; S.cfg.msgType = type || 'bad'; };

function renderModal() {
  const root = $('modalRoot');
  if (!S.modal) { root.innerHTML = ''; return; }
  const cfg = S.cfg;
  const editing = S.editingId ? S.creds.find((x) => x.id === S.editingId) : null;

  const cards = S.creds.map((c) => {
    const isDef = c.id === S.defaultCredId;
    return `<div class="conn-item ${isDef ? 'is-def' : ''}">
      <div class="ci-main">
        <div class="ci-top"><b>${esc(c.model)}</b>${isDef ? '<span class="pill ok">默认</span>' : ''}<span class="pill line">${esc(PRESETS[c.preset] ? PRESETS[c.preset].label : '自定义')}</span></div>
        <div class="ci-sub">地址 ${esc(c.baseUrl)}</div>
        <div class="ci-sub">访问钥匙 ${esc(maskTail(c.keyTail))} · ${esc(c.lastTest || '连得上')}</div>
      </div>
      <div class="ci-actions">
        ${isDef ? '' : `<button class="tool-btn" data-action="set-default" data-id="${c.id}" type="button">设为默认</button>`}
        <button class="tool-btn" data-action="replace-key" data-id="${c.id}" type="button">换一把钥匙</button>
        <button class="tool-btn danger" data-action="delete-conn" data-id="${c.id}" type="button">移除</button>
      </div>
    </div>`;
  }).join('');

  let form = '';
  if (S.adding) {
    const presets = PRESET_ORDER.map((k) => `<button class="preset ${cfg.preset === k ? 'on' : ''}" data-action="pick-preset" data-preset="${k}" type="button">${PRESETS[k].label}</button>`).join('');
    const chips = (cfg.models && cfg.models.length) ? `<div class="model-chips">${cfg.models.map((m) => `<button data-action="pick-model" data-model="${esc(m)}" type="button">${esc(m)}</button>`).join('')}</div>` : '';
    const tline = cfg.testing ? `<div class="test-line"><span class="spinner"></span> 正在试着连接…</div>` : (cfg.msg ? `<div class="test-line ${cfg.msgType}">${cfg.msgType === 'ok' ? '✓' : '!'} ${esc(cfg.msg)}</div>` : `<div class="test-line">还没试过能不能连上</div>`);
    const title = editing ? '给「' + esc(editing.model) + '」换一把访问钥匙' : (S.creds.length ? '再连一个模型' : (usingBuiltin() ? '换成你自己的模型' : '连接你的模型'));
    const saveLabel = S.creds.length ? '保存' : (usingBuiltin() ? '保存并换成我的模型' : '保存并开始');
    form = `<div class="add-form ${S.creds.length ? '' : 'first'}">
      <div class="add-title">${title}</div>
      <label class="form-label">用哪家的模型</label><div class="preset-row">${presets}</div>
      <label class="form-label" for="cfgKey">访问钥匙</label><div class="input-row"><input class="form-input mono" id="cfgKey" type="${cfg.revealed ? 'text' : 'password'}" placeholder="sk- 开头的那串，在模型平台后台可以申请" value="${esc(cfg.key)}" autocomplete="off" spellcheck="false"><button class="tool-btn" data-action="toggle-reveal" type="button">${cfg.revealed ? '隐藏' : '显示'}</button></div>
      <label class="form-label" for="cfgBase">服务地址</label><input class="form-input mono" id="cfgBase" type="text" placeholder="一般选了上面的服务商会自动填好" value="${esc(cfg.base)}" autocomplete="off" spellcheck="false">
      <label class="form-label" for="cfgModel">具体用哪个模型</label><div class="input-row"><input class="form-input mono" id="cfgModel" type="text" placeholder="例如 deepseek-chat" value="${esc(cfg.model)}" autocomplete="off" spellcheck="false"><button class="tool-btn" data-action="fetch-models" type="button">查可用模型</button></div>
      ${chips}${tline}
      <div class="modal-actions">${S.creds.length ? '<button class="btn ghost sm" data-action="cancel-add" type="button">取消</button>' : ''}<span class="sp"></span><button class="btn ghost sm" data-action="test-model" ${cfg.testing ? 'disabled' : ''}>${cfg.testing ? '正在试…' : '试一下能不能连上'}</button><button class="btn primary sm" data-action="save-model" ${cfg.testing ? 'disabled' : ''}>${saveLabel}</button></div>
    </div>`;
  }

  root.innerHTML = `<div class="overlay"><div class="modal" role="dialog" aria-modal="true">
    <div class="modal-head"><span class="m-ico">⚿</span><div><h3>模型</h3><p>${usingBuiltin() ? '现在用的是平台临时默认模型 ' + esc(S.builtin.model) + '，可以直接开工；连上你自己的访问钥匙并保存后，就优先用你的（可以连多个，并指定默认）。' : '青云自己不提供模型。填上你自己的访问钥匙，就能用你自己的模型账号；可以连多个，并指定一个默认。'}</p></div><button class="modal-x" data-action="close-modal" aria-label="关闭">×</button></div>
    <div class="modal-body">
      ${S.pendingStart ? '<div class="modal-tip">开工前，先连上你自己的模型：青云自己不提供模型，用的是你自己的模型账号。</div>' : ''}
      ${S.creds.length ? `<div class="conn-list">${cards}</div>` : ''}
      ${(!S.adding && S.creds.length) ? `<div class="conn-add-row"><button class="btn ghost sm" data-action="add-conn" type="button">＋ 添加模型</button><span class="conn-add-hint">可以再接一家或者另一个模型；干活时用标了「默认」的那个</span></div>` : ''}
      ${form}
      <ul class="sec-notes"><li>访问钥匙加密保存，页面上只显示最后几位</li><li>钥匙只在青云自己的服务器上使用：不会发给别人的浏览器，不会写进你的作品，也不会留在记录里</li><li>分享出去的作品是只读的，别人打开不会消耗你的模型</li></ul>
    </div></div></div>`;
}

function renderDialog() {
  const root = $('dialogRoot');
  if (!S.dialog) { root.innerHTML = ''; return; }
  const d = S.dialog;
  root.innerHTML = `<div class="overlay dlg"><div class="dialog" role="alertdialog" aria-modal="true"><h3>${esc(d.title)}</h3><p>${esc(d.text)}</p>${d.extra || ''}<div class="d-actions"><button class="btn ghost sm" data-action="dlg-cancel">${esc(d.cancel || '再想想')}</button><button class="btn primary sm" data-action="dlg-ok">${esc(d.ok || '确定')}</button></div></div></div>`;
}
function askConfirm(d) { S.dialog = d; renderDialog(); }

/* =========================================================================
 * 8. 渲染主入口
 * ========================================================================= */
function render(scrollMode = 'keep') {
  const app = $('app');
  if (!S.ready) {
    app.className = 'booting';
    renderChrome();
    $('rail').innerHTML = '';
    $('stage').innerHTML = S.bootError
      ? `<div class="boot-screen"><b>没能打开青云</b><span>${esc(S.bootError)}</span><button class="btn primary sm" onclick="location.reload()">再试一次</button></div>`
      : `<div class="boot-screen"><b>青云</b><span>正在准备…</span></div>`;
    return;
  }
  app.className = (S.view === 'workspace' ? 'workspace' : '') + (S.rightOpen ? '' : ' right-hidden');
  document.body.classList.toggle('dev', S.devView);
  // 记住正在看的那条对话（新建项目也会记住），刷新后能回来
  if (S.view === 'workspace' && S.conv) { try { localStorage.setItem('qd_last_conv', S.conv.id); } catch {} }
  const prevTl = $('tlScroll'); const tlTop = prevTl ? prevTl.scrollTop : 0;
  const prevRail = $('rail'); const railTop = prevRail ? prevRail.scrollTop : 0;

  renderChrome();
  renderRail();
  const stage = $('stage');
  if (S.view === 'home') stage.innerHTML = homeHTML();
  else if (S.view === 'templates') stage.innerHTML = templatesHTML();
  else if (S.view === 'workspace' && S.conv) stage.innerHTML = centerHTML();
  renderRightPanel();
  renderModal();
  renderDialog();

  const tl = $('tlScroll');
  if (tl) tl.scrollTop = scrollMode === 'bottom' ? tl.scrollHeight : tlTop;
  $('rail').scrollTop = railTop;
}

/* =========================================================================
 * 9. 流程动作
 * ========================================================================= */
function resetPickedFromConv() { S.picked = {}; }

async function openConv(id) {
  try {
    const d = await api(`/conversations/${id}`);
    S.conv = d.conv;
    S.artState = null; S.artStateFor = null;
    S.versions = []; S.versionsFor = null; S.viewVer = null;
    try { localStorage.setItem('qd_last_conv', id); } catch {}
    S.project = d.project || S.projects.find((p) => p.id === d.conv.projectId) || null;
    S.view = 'workspace';
    S.live = null; S.busy = false;
    resetPickedFromConv();
    S.rightTab = 'preview'; S.diffOpen = false; S.composer = '';
    S.codeView = 'jsx'; S.codeFile = 'App.jsx';
    S.pvErrors = []; S.pvErrorsFor = null; lastHtmlKey = '';
    S.rightOpen = autoRight(d.conv.phase) || (d.conv.phase === 'error' && !!d.conv.html);
    lastFrameKey = '';
    render('bottom');
    if (d.conv.phase === 'draft') { const ta = $('composer'); if (ta) ta.focus(); }
    // 项目展开状态记住
    const pr = S.projects.find((p) => p.id === d.conv.projectId);
    if (pr && pr.expanded === false) { pr.expanded = true; }
  } catch (e) { toast(e.message); }
}

async function openProject(pid) {
  const pr = S.projects.find((p) => p.id === pid);
  if (!pr) return;
  if (pr.expanded === false) { pr.expanded = true; api(`/projects/${pid}`, { method: 'PATCH', body: { expanded: true } }).catch(() => {}); }
  if (pr.conversations[0]) openConv(pr.conversations[0].id);
}

async function createFromStart(text, tplId) {
  const d = await api('/projects', { method: 'POST', body: { mode: 'start', text, tplId } });
  await refreshProjects();
  S.view = 'workspace'; S.conv = d.conv; S.project = d.project;
  S.project = S.projects.find((p) => p.id === d.project.id) || S.project;
  S.live = null; S.rightOpen = false; S.rightTab = 'preview'; S.composer = ''; S.prompt = ''; S.selectedTpl = null;
  resetPickedFromConv(); lastFrameKey = '';
  render('bottom');
  if (S.conv.phase === 'clarify') toast('已进入澄清 · ' + (tplId && S.templates[tplId] ? S.templates[tplId].name : '先确认 3 个小问题'));
}

async function createNewProject() {
  if (S.busy) return;
  try {
    const d = await api('/projects', { method: 'POST', body: { mode: 'blank' } });
    await refreshProjects();
    S.view = 'workspace'; S.conv = d.conv; S.project = d.project;
    S.live = null; S.rightOpen = false; S.rightTab = 'preview'; S.composer = '';
    resetPickedFromConv(); lastFrameKey = '';
    render('bottom');
    const ta = $('composer'); if (ta) ta.focus();
  } catch (e) { toast(e.message); }
}

async function createNewConv(pid) {
  if (S.busy) return;
  try {
    const d = await api(`/projects/${pid}/conversations`, { method: 'POST' });
    await refreshProjects();
    await openConv(d.conv.id);
  } catch (e) { toast(e.message); }
}

async function doStart() {
  const text = (S.prompt || '').trim();
  if (!text) { toast('先用一句话说说你想做什么'); const ta = $('homePrompt'); if (ta) ta.focus(); return; }
  let tplId = S.selectedTpl && S.templates[S.selectedTpl] && text === S.templates[S.selectedTpl].prompt ? S.selectedTpl : null;
  if (!hasModel()) { S.pendingStart = { kind: 'home', text, tplId }; openModelModal(true); return; }
  try {
    S.view = 'workspace'; // 短暂切换，避免用户在等待时重复点击
    await createFromStart(text, tplId);
  } catch (e) { toast(e.message); }
}

async function pickTemplate(tplId) {
  const tpl = S.templates[tplId];
  if (!tpl) return;
  if (!hasModel()) { S.pendingStart = { kind: 'template', tplId }; openModelModal(true); return; }
  try { await createFromStart(tpl.prompt, tplId); } catch (e) { toast(e.message); }
}

async function submitAnswers(auto) {
  const c = S.conv; if (!c) return;
  const qs = c.questions || [];
  const answers = qs.map((q, i) => (auto || S.picked[i] == null ? q.rec : S.picked[i]));
  try {
    const d = await api(`/conversations/${c.id}/answers`, { method: 'POST', body: { answers } });
    S.conv = d.conv; S.picked = {};
    render('bottom');
    toast(auto ? '已按推荐项选好，看一下确认单' : '看一下确认单，没问题就点「确认，就这样」');
  } catch (e) { toast(e.message); }
}

async function backToClarify() {
  try { const d = await api(`/conversations/${S.conv.id}/answers`, { method: 'POST', body: { reopen: true } }); S.conv = d.conv; const a = S.conv.answers || []; S.picked = {}; a.forEach((v, i) => { S.picked[i] = v; }); render('bottom'); } catch (e) { toast(e.message); }
}

async function confirmSheet() {
  try { const d = await api(`/conversations/${S.conv.id}/confirm`, { method: 'POST' }); S.conv = d.conv; render('bottom'); toast('需求已锁定，看一下执行计划'); } catch (e) { toast(e.message); }
}

function resetPlan() {
  const tpl = tplOf(S.conv);
  if (!tpl || !tpl.plan) return;
  S.conv.plan = tpl.plan.slice();
  render('keep'); toast('已恢复默认计划');
}

/** 在计划末尾加一步（最多 8 步），并把光标放进去方便直接写 */
function addPlanStep() {
  const c = S.conv; if (!c || c.phase !== 'plan' || S.busy) return;
  const plan = c.plan || (c.plan = []);
  if (plan.length >= PLAN_MAX) { toast('最多 ' + PLAN_MAX + ' 步，够用了；想怎么改直接改文字就行'); return; }
  plan.push('');
  render('keep');
  const el = document.querySelector(`.p-text[data-plan-step="${plan.length - 1}"]`);
  if (el) { el.focus(); }
}

/** 去掉某一步（至少保留一步） */
function delPlanStep(i) {
  const c = S.conv; if (!c || c.phase !== 'plan' || S.busy) return;
  const plan = c.plan || [];
  if (plan.length <= 1) { toast('至少要留一步'); return; }
  plan.splice(i, 1);
  render('keep');
}

async function savePlanIfNeeded() {
  const c = S.conv;
  const plan = (c.plan || []).map((s) => String(s || '').trim()).filter(Boolean);
  if (!plan.length) return;
  const body = { plan };
  if (c.meta && Array.isArray(c.meta.featuresPicked)) body.features = c.meta.featuresPicked;
  await api(`/conversations/${c.id}/plan`, { method: 'PATCH', body });
}

async function startRun() {
  if (S.busy || !S.conv) return;
  if (!hasModel()) { toast('还没连上你自己的模型，先连一个再开工'); openModelModal(true); return; }
  try { await savePlanIfNeeded(); } catch (e) { /* 保存失败不挡着开跑 */ }
  await runStream('initial', '');
}

let cancelFallbackTimer = null;
async function runStream(mode, request) {
  if (S.busy) return;
  clearTimeout(cancelFallbackTimer); cancelFallbackTimer = null;
  const c = S.conv;
  const prev = { phase: c.phase, iterRequest: c.iterRequest };
  const ac = new AbortController();
  S.abort = ac; S.canceled = false;
  // requestId：这一轮的幂等键（网络抖动重发同一个 id，服务端不会重复生成 / 重复扣额度）
  const requestId = 'r_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
  S.busy = true; S.live = { acts: [], step: 0, total: 5, mode };
  S.rightOpen = true; S.rightTab = 'preview'; S.composer = ''; S.viewVer = null;
  if (mode === 'iterate') { c.phase = 'iterating'; c.iterRequest = request; }
  else if (c.phase === 'plan') { c.phase = 'running'; }
  else if (c.phase === 'error') { c.phase = mode === 'iterate' ? 'iterating' : 'running'; }
  render('bottom');
  let ended = false;
  try {
    const res = await fetch(`/api/conversations/${c.id}/run`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode, request, requestId }), signal: ac.signal });
    if (!res.ok || !res.body) {
      const j = await res.json().catch(() => null);
      throw new Error((j && j.error && j.error.message) || '开跑失败了，再试一次');
    }
    const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const chunk = buf.slice(0, i); buf = buf.slice(i + 2);
        const line = chunk.split('\n').find((l) => l.startsWith('data: '));
        if (!line) continue;
        let ev; try { ev = JSON.parse(line.slice(6)); } catch { continue; }
        ended = handleRunEvent(ev) || ended;
      }
    }
    if (!ended) { toast('连接断开了，点「再试一次」继续'); try { const d = await api(`/conversations/${c.id}`); S.conv = d.conv; } catch {} }
  } catch (e) {
    const aborted = S.canceled || (e && (e.name === 'AbortError' || /abort/i.test(String(e.message || ''))));
    if (aborted) {
      // 用户主动停下：等服务器把状态改回来（首轮回到计划、修改回到已完成），已做好的内容不受影响
      try {
        let d = null;
        for (let k = 0; k < 24; k++) {
          d = await api(`/conversations/${c.id}`);
          if (d.conv.phase !== 'running' && d.conv.phase !== 'iterating') break;
          await new Promise((r) => setTimeout(r, 300));
        }
        if (d) {
          S.conv = d.conv;
          if (S.conv.phase === 'running' || S.conv.phase === 'iterating') { S.conv.phase = prev.phase; S.conv.iterRequest = prev.iterRequest; }
        }
      } catch { c.phase = prev.phase; c.iterRequest = prev.iterRequest; }
      if (mode === 'iterate' && request) S.composer = request;
      toast('已停下 · 这一轮没做完的不算数，已经做好的内容不受影响');
    } else {
      const raw = String((e && e.message) || '');
      const offline = /failed to fetch|networkerror|load failed|network request failed/i.test(raw);
      toast(offline ? '连接不上服务了：可能是本地开发服务（或网络）断了，重新打开/重启后再点一次「开始执行」' : (raw || '出了点小状况，再试一次看看'));
      // 请求被拦下或没发出去：把界面恢复到开跑前的样子，把刚才写的要求退回输入框方便改
      try { const d = await api(`/conversations/${c.id}`); S.conv = d.conv; } catch {
        c.phase = prev.phase; c.iterRequest = prev.iterRequest;
      }
      if (mode === 'iterate' && request) S.composer = request;
    }
  } finally {
    clearTimeout(cancelFallbackTimer); cancelFallbackTimer = null;
    S.busy = false; S.live = null; S.abort = null; S.canceled = false;
    if (S.conv) S.rightOpen = autoRight(S.conv.phase) || (S.conv.phase === 'error' && !!S.conv.html);
    render('keep');
  }
}

function handleRunEvent(ev) {
  const { type, data } = ev;
  if (type === 'phase') {
    if (S.conv) S.conv.phase = data.phase;
    if (data.phase === 'running' || data.phase === 'iterating') { S.rightOpen = true; S.rightTab = 'preview'; }
    render('bottom');
  } else if (type === 'activity') {
    if (S.live) S.live.acts.push(data.act);
    render('bottom');
  } else if (type === 'progress') {
    if (S.live) S.live.step = data.step;
  } else if (type === 'error') {
    toast(data.message || '这次没做成');
  } else if (type === 'done') {
    if (data && data.conv) S.conv = data.conv;
    if (data && data.aborted) { toast('已停下，已经做好的内容还在'); }
    render('bottom');
    // 左栅的状态胶囊跟着刷新
    refreshProjects().then(() => render('keep')).catch(() => {});
    const cid = S.conv && S.conv.id;
    S.versionsFor = null;
    if (cid) loadVersions(cid);
    api('/me').then((me) => { S.builtin = me.builtin || null; render('keep'); }).catch(() => {});
    const ph = S.conv.phase;
    if (ph === 'done') toast(S.live && S.live.mode === 'iterate' ? '改好了，页面已经更新' : '做好了，去右边看看');
    if (ph === 'error') toast('这次没做成，已做好的内容没受影响');
    return true;
  }
  return false;
}

async function doSend() {
  const c = S.conv; if (!c || S.busy) return;
  const text = (S.composer || '').trim();
  if (c.phase === 'draft') {
    if (!text) { toast('说说你想做什么吧'); const ta = $('composer'); if (ta) ta.focus(); return; }
    if (!hasModel()) { S.pendingStart = { kind: 'draft', text }; openModelModal(true); return; }
    try {
      const d = await api(`/conversations/${c.id}/message`, { method: 'POST', body: { text } });
      S.conv = d.conv; S.projects = d.projects; S.composer = '';
      S.project = S.projects.find((p) => p.id === S.conv.projectId) || S.project;
      render('bottom');
      if (S.conv.phase === 'clarify') toast('先确认 3 个小问题');
    } catch (e) { toast(e.message); }
    return;
  }
  if (c.phase === 'done') {
    if (!text) { toast('先说说想改哪里，比如：把主色换成橙一点'); const ta = $('composer'); if (ta) ta.focus(); return; }
    if (!hasModel()) { toast('还没连上你自己的模型，先连一个'); openModelModal(true); return; }
    await runStream('iterate', text);
    return;
  }
  if (c.phase === 'error') {
    if (!hasModel()) { toast('还没连上你自己的模型，先连一个'); openModelModal(true); return; }
    await runStream('retry', text);
  }
}

function openModelModal(adding) {
  S.modal = 'manage';
  S.adding = !!adding || S.creds.length === 0;
  S.editingId = null;
  if (S.adding) resetCfgForm('deepseek');
  renderModal();
}
function resetCfgForm(presetKey) {
  const pr = PRESETS[presetKey || 'deepseek'];
  Object.assign(S.cfg, { preset: presetKey || 'deepseek', key: '', base: pr.base, model: pr.model, models: [], tested: false, testing: false, msg: '', msgType: '', revealed: false });
}
function closeModal() { S.modal = null; S.pendingStart = null; S.cfg.testing = false; S.adding = false; S.editingId = null; renderModal(); }

/* 模型连接成功后，把之前搁置的动作接着做完 */
async function continuePendingStart() {
  const p = S.pendingStart; S.pendingStart = null;
  if (!p) return;
  if (p.kind === 'home') { await createFromStart(p.text, p.tplId); }
  else if (p.kind === 'template') { await createFromStart(S.templates[p.tplId].prompt, p.tplId); }
  else if (p.kind === 'draft' && S.conv) {
    try {
      const d = await api(`/conversations/${S.conv.id}/message`, { method: 'POST', body: { text: p.text } });
      S.conv = d.conv; S.projects = d.projects; S.composer = '';
      S.project = S.projects.find((x) => x.id === S.conv.projectId) || S.project;
      render('bottom'); if (S.conv.phase === 'clarify') toast('先确认 3 个小问题');
    } catch (e) { toast(e.message); }
  }
}

/* 分享 */
async function openShare() {
  const c = S.conv; if (!c || !canShare(c)) return;
  try {
    const d = await api(`/conversations/${c.id}/share`, { method: 'POST' });
    const url = location.origin + d.path;
    try { await navigator.clipboard.writeText(url); } catch {}
    S.dialog = {
      title: '只读分享链接已生成',
      text: '拿到链接的人不用登录就能看，只能看、不能改，也不会消耗你的模型。7 天内有效（已尝试复制到剪贴板）。',
      extra: `<div class="share-box"><input id="shareUrl" readonly value="${esc(url)}"></div>`,
      ok: '打开分享页', cancel: '关闭',
      onOk() { window.open(d.path, '_blank'); }
    };
    renderDialog();
  } catch (e) { toast(e.message); }
}

/* 重命名 */
function startRename(kind, id) {
  let cur = '';
  if (kind === 'project') { const pr = S.projects.find((p) => p.id === id); cur = pr ? pr.title : ''; }
  else { for (const p of S.projects) { const cv = p.conversations.find((x) => x.id === id); if (cv) cur = cv.title; } }
  S.renaming = { kind, id }; S.renameVal = cur || '';
  render('keep');
  const inp = document.querySelector('.rename-input'); if (inp) { inp.focus(); inp.select(); }
}
async function commitRename(save) {
  const r = S.renaming; if (!r) return;
  S.renaming = null;
  const v = (S.renameVal || '').trim();
  if (save === false || !v) { if (save !== false && !v) toast('名字不能为空，已保留原来的名字'); render('keep'); return; }
  try {
    if (r.kind === 'project') {
      await api(`/projects/${r.id}`, { method: 'PATCH', body: { title: v } });
      const pr = S.projects.find((p) => p.id === r.id); if (pr) pr.title = v;
      if (S.project && S.project.id === r.id) S.project = pr;
      toast('项目已改名为「' + v + '」');
    } else {
      await api(`/conversations/${r.id}`, { method: 'PATCH', body: { title: v } });
      for (const p of S.projects) { const cv = p.conversations.find((x) => x.id === r.id); if (cv) cv.title = v; }
      if (S.conv && S.conv.id === r.id) S.conv.title = v;
      toast('对话已改名为「' + v + '」');
    }
  } catch (e) { toast(e.message); }
  render('keep');
}

/* 下载 / 新窗口 */
function downloadArtifact() {
  const c = S.conv; if (!c || !c.html) { toast('还没有可以下载的东西'); return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([c.html], { type: 'text/html;charset=utf-8' }));
  a.download = (c.title || '我的作品').replace(/[\\/:*?"<>|]/g, '_') + '.html';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  toast('开始下载了，断网也能打开');
}
function openInNewWindow() {
  const c = S.conv; if (!c || !c.html) { toast('还没有可以打开的东西'); return; }
  const url = URL.createObjectURL(new Blob([c.html], { type: 'text/html;charset=utf-8' }));
  window.open(url, '_blank');
}

/* =========================================================================
 * 10. 事件分发
 * ========================================================================= */
async function action(act, el) {
  const c = S.conv;
  switch (act) {
    case 'go-home': S.view = 'home'; render(); break;
    case 'go-home-focus': S.view = 'home'; S.prompt = ''; S.selectedTpl = null; render(); setTimeout(() => { const ta = $('homePrompt'); if (ta) ta.focus(); }, 60); break;
    case 'open-templates': S.view = 'templates'; S.tplCat = el.dataset.cat || 'all'; render(); $('stage').scrollTop = 0; break;
    case 'set-tpl-cat': S.tplCat = el.dataset.cat || 'all'; render(); $('stage').scrollTop = 0; break;
    case 'pick-tpl': pickTemplate(el.dataset.tpl); break;
    case 'new-project': createNewProject(); break;
    case 'new-conv': createNewConv(el.dataset.pid); break;
    case 'open-project': openProject(el.dataset.id); break;
    case 'switch-conv': if (!(c && c.id === el.dataset.id && S.view === 'workspace')) openConv(el.dataset.id); break;
    case 'toggle-project': {
      const pid = el.dataset.id; const pr = S.projects.find((p) => p.id === pid); if (!pr) break;
      pr.expanded = pr.expanded === false;
      render('keep');
      api(`/projects/${pid}`, { method: 'PATCH', body: { expanded: pr.expanded } }).catch(() => {});
      break;
    }
    case 'start-rename': startRename(el.dataset.kind, el.dataset.id); break;
    case 'delete-conv': {
      const cid = el.dataset.id;
      let title = ''; for (const pr of S.projects) { const cv = pr.conversations.find((x) => x.id === cid); if (cv) title = cv.title; }
      if (S.busy && S.conv && S.conv.id === cid) { toast('这条对话正在生成，等它跑完再删'); break; }
      askConfirm({ title: '删除「' + (title || '这条对话') + '」？', text: '删除后这条对话和它的作品都找不回来（已经分享出去的链接也会失效）。', ok: '删除', onOk: async () => {
        try {
          const d = await api('/conversations/' + cid, { method: 'DELETE' });
          if (d && d.projects) S.projects = d.projects; else await refreshProjects();
          if (S.conv && S.conv.id === cid) { S.conv = null; S.view = 'home'; }
          render(); toast('已删除');
        } catch (e) { toast(e.message); }
      } });
      break;
    }
    case 'start': doStart(); break;
    case 'pick-opt': if (c && c.phase === 'clarify' && !S.busy) { S.picked[el.dataset.q] = Number(el.dataset.o); render('keep'); } break;
    case 'auto-answers': if (c && c.phase === 'clarify' && !S.busy) submitAnswers(true); break;
    case 'submit-answers': if (c && c.phase === 'clarify' && !S.busy) submitAnswers(false); break;
    case 'back-clarify': if (c && c.phase === 'confirm' && !S.busy) backToClarify(); break;
    case 'confirm-sheet': if (c && c.phase === 'confirm' && !S.busy) confirmSheet(); break;
    case 'reset-plan': if (c && c.phase === 'plan' && !S.busy) resetPlan(); break;
    case 'add-plan-step': if (c && c.phase === 'plan' && !S.busy) addPlanStep(); break;
    case 'del-plan-step': if (c && c.phase === 'plan' && !S.busy) delPlanStep(Number(el.dataset.i)); break;
    case 'start-run': if (c && c.phase === 'plan') startRun(); break;
    case 'retry-run': if (c && c.phase === 'error' && !S.busy) runStream('retry', (S.composer || '').trim()); break;
    case 'demo-iterate':
      if (c && c.phase === 'done' && !S.busy) {
        const text = el.dataset.text || '把主色换成暖橙，再加一个往期回顾区块';
        if (!hasModel()) { toast('还没连上你自己的模型，先连一个'); openModelModal(true); break; }
        runStream('iterate', text);
      }
      break;
    case 'demo-iterate-2': toast('就直接在下面输入框里说，比如：标题再大一点 / 换成暖色调 / 加一个联系区块'); break;
    case 'send': if (S.busy) break; doSend(); break;
    case 'rtab': S.rightTab = el.dataset.tab; render('keep'); break;
    case 'open-tab': S.rightTab = el.dataset.tab; render('keep'); break;
    case 'open-diff': S.rightTab = 'changes'; S.diffOpen = true; render('keep'); toast('代码改动已展开——平时默认是收着的'); break;
    case 'toggle-diff': S.diffOpen = !S.diffOpen; render('keep'); break;
    case 'toggle-right':
      if (S.busy) break;
      if (!S.rightOpen && !hasArt(c)) { toast('还没有可看的内容，做好之后会出现在这里'); break; }
      S.rightOpen = !S.rightOpen; render('keep');
      toast(S.rightOpen ? '已展开预览区' : '已收起预览区，对话区更宽了');
      break;
    case 'device': S.device = el.dataset.device; render('keep'); break;
    case 'code-view': S.codeView = el.dataset.view === 'bundle' ? 'bundle' : 'jsx'; render('keep'); break;
    case 'view-ver': {
      if (!c || !c.html) break;
      try {
        const d = await api(`/conversations/${c.id}/versions/${el.dataset.id}`);
        const v = d.version;
        S.viewVer = { id: v.id, n: v.n, label: v.label || '', html: v.html || '' };
        S.rightTab = 'preview'; lastFrameKey = '';
        render('keep'); toast('正在只读查看版本 ' + v.n + '，不会改动当前版本');
      } catch (e) { toast(e.message); }
      break;
    }
    case 'exit-view-ver': S.viewVer = null; lastFrameKey = ''; render('keep'); break;
    case 'restore-ver': {
      if (!c || S.busy) break;
      const id = el.dataset.id;
      const v = (S.versions || []).find((x) => x.id === id) || (S.viewVer && S.viewVer.id === id ? S.viewVer : null);
      if (!v) break;
      askConfirm({
        title: '恢复到版本 ' + v.n + '？',
        text: '当前显示的内容会换回这一版；版本历史不会删任何东西，恢复之后还可以再切到别的版本。',
        ok: '恢复到这一版',
        onOk: async () => {
          try {
            const d = await api(`/conversations/${c.id}/versions/${id}`, { method: 'POST', body: { action: 'restore' } });
            S.conv = d.conv; S.viewVer = null; S.versionsFor = null; lastFrameKey = '';
            render('keep'); toast('已恢复到版本 ' + v.n + '（恢复本身也记了一条新版本）');
            loadVersions(c.id);
          } catch (e) { toast(e.message); }
        }
      });
      break;
    }
    case 'cancel-run': {
      if (!S.busy || !S.abort || !c) break;
      if (S.canceled) break;
      S.canceled = true;
      toast('正在停下…');
      // 告诉服务端「这一轮停下」（标记写进数据库，正在跑的那一轮每 0.8 秒看一眼就会中断模型请求）
      fetch(`/api/conversations/${c.id}/cancel`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).catch(() => {});
      // 兜底：15 秒后还在跑，就直接断开连接（本地 / 服务端真收不到标记时也能停）
      clearTimeout(cancelFallbackTimer);
      cancelFallbackTimer = setTimeout(() => { try { if (S.abort) S.abort.abort(); } catch { /* ignore */ } }, 15000);
      break;
    }
    case 'dismiss-pv-err': S.pvErrors = []; renderPvErrors(); break;
    case 'toggle-feature': {
      if (!c || c.phase !== 'plan' || S.busy || !c.meta || !Array.isArray(c.meta.features)) break;
      const f = c.meta.features[Number(el.dataset.i)]; if (!f) break;
      const arr = Array.isArray(c.meta.featuresPicked) ? c.meta.featuresPicked.slice() : c.meta.features.map((x) => x.t);
      const at = arr.indexOf(f.t);
      if (at >= 0) arr.splice(at, 1); else arr.push(f.t);
      c.meta.featuresPicked = arr; // 新的数组引用，界面才会重画
      render('keep');
      savePlanIfNeeded().catch(() => {});
      break;
    }
    case 'code-file': {
      if (el.dataset.file === '__bundle__') S.codeView = 'bundle';
      else { S.codeView = 'jsx'; S.codeFile = el.dataset.file || 'App.jsx'; }
      render('keep');
      break;
    }
    case 'download-zip': {
      if (!c || !c.html) { toast('还没有可以下载的工程'); break; }
      const a = document.createElement('a');
      a.href = '/api/conversations/' + c.id + '/zip';
      a.download = '';
      document.body.appendChild(a); a.click(); a.remove();
      toast('工程包开始下载了（解压后 index.html 双击就能打开）');
      break;
    }
    case 'reload-preview': lastFrameKey = ''; S.pvErrors = []; render('keep'); toast('预览已刷新'); break;
    case 'new-window': openInNewWindow(); break;
    case 'download': downloadArtifact(); break;
    case 'open-share': openShare(); break;
    case 'retest': {
      if (!c || !c.html || S.busy) break;
      try {
        const d = await api(`/conversations/${c.id}/verify`, { method: 'POST', body: {} });
        S.conv = d.conv; render('keep');
        const v = (d.conv.meta || {}).verification || {};
        toast(v.total ? `又验了一遍：自动验收 ${v.passed}/${v.total} 步通过${v.persist && v.persist.applicable ? (v.persist.ok ? '，刷新后数据还在' : '，刷新后数据丢了') : ''}` : '又验了一遍');
      } catch (e) { toast(e.message); }
      break;
    }
    case 'set-view': S.devView = el.dataset.dev === '1'; render('keep'); toast(S.devView ? '已切到开发者视图：每一步会多显示底层工具名、问了几次模型、大约多少字，运行记录里还能看到原始记录' : '已切回简洁视图：技术细节已收起'); break;

    /* 模型弹层 */
    case 'open-model': S.pendingStart = null; openModelModal(false); break;
    case 'close-modal': closeModal(); break;
    case 'add-conn': resetCfgForm('deepseek'); S.editingId = null; S.adding = true; renderModal(); break;
    case 'cancel-add': S.adding = false; S.editingId = null; S.cfg.testing = false; renderModal(); break;
    case 'pick-preset': { const k = el.dataset.preset, pr = PRESETS[k]; Object.assign(S.cfg, { preset: k, key: S.cfg.key, base: pr.base, model: pr.model, models: [], tested: false, msg: '', msgType: '' }); renderModal(); break; }
    case 'toggle-reveal': S.cfg.revealed = !S.cfg.revealed; renderModal(); break;
    case 'pick-model': S.cfg.model = el.dataset.model; S.cfg.tested = false; S.cfg.msg = ''; S.cfg.msgType = ''; renderModal(); break;
    case 'fetch-models': {
      const k = $('cfgKey').value.trim(); const b = $('cfgBase').value.trim(); const m = $('cfgModel').value.trim();
      S.cfg.key = k; S.cfg.base = b; S.cfg.model = m;
      if (k.length < 8) { S.cfg.msg = '先把访问钥匙填好，才能查有哪些模型能用'; S.cfg.msgType = 'bad'; renderModal(); break; }
      S.cfg.testing = true; S.cfg.msg = ''; renderModal();
      try {
        const d = await api('/credentials/test', { method: 'POST', body: { baseUrl: b, apiKey: k, model: '' } });
        S.cfg.testing = false; S.cfg.models = d.models || [];
        if (S.cfg.models.length && !S.cfg.models.includes(S.cfg.model) && d.model) S.cfg.model = d.model;
        S.cfg.msg = '找到了 ' + S.cfg.models.length + ' 个能用的模型，点下面的名字选一个'; S.cfg.msgType = 'ok'; S.cfg.tested = false;
        renderModal();
      } catch (e) { S.cfg.testing = false; S.cfg.msg = e.message; S.cfg.msgType = 'bad'; renderModal(); }
      break;
    }
    case 'test-model': {
      const k = $('cfgKey').value.trim(); const b = $('cfgBase').value.trim(); const m = $('cfgModel').value.trim();
      Object.assign(S.cfg, { key: k, base: b, model: m });
      if (k.length < 8) { S.cfg.msg = '访问钥匙好像没填对，检查一下（一般是 sk- 开头的一长串）'; S.cfg.msgType = 'bad'; renderModal(); break; }
      if (!/^https?:\/\//i.test(b)) { S.cfg.msg = '服务地址要以 https:// 开头'; S.cfg.msgType = 'bad'; renderModal(); break; }
      if (!m) { S.cfg.msg = '还没填要用的模型名字，可以先点「查可用模型」'; S.cfg.msgType = 'bad'; renderModal(); break; }
      S.cfg.testing = true; S.cfg.msg = ''; renderModal();
      try {
        const d = await api('/credentials/test', { method: 'POST', body: { baseUrl: b, apiKey: k, model: m } });
        S.cfg.testing = false; S.cfg.tested = true;
        S.cfg.models = d.models && d.models.length ? d.models : S.cfg.models;
        S.cfg.msg = '连上了 · ' + m + ' 可以用 · 用时 ' + (Math.max(0.1, (d.latencyMs || 0) / 1000)).toFixed(1) + ' 秒'; S.cfg.msgType = 'ok';
        renderModal();
      } catch (e) { S.cfg.testing = false; S.cfg.tested = false; S.cfg.msg = e.message; S.cfg.msgType = 'bad'; renderModal(); }
      break;
    }
    case 'save-model': {
      const cfg = S.cfg;
      if (cfg.testing) break;
      if (!cfg.tested) { cfg.msg = '先点一下「试一下能不能连上」，确认能用了再保存'; cfg.msgType = 'bad'; renderModal(); break; }
      const editingId = S.editingId;
      try {
        let d;
        if (editingId) d = await api(`/credentials/${editingId}/key`, { method: 'POST', body: { apiKey: cfg.key, baseUrl: cfg.base, model: cfg.model, preset: cfg.preset } });
        else d = await api('/credentials', { method: 'POST', body: { apiKey: cfg.key, baseUrl: cfg.base, model: cfg.model, preset: cfg.preset } });
        S.creds = d.credentials; S.defaultCredId = d.defaultCredId;
        S.editingId = null; S.adding = false; S.modal = null;
        const pend = S.pendingStart;
        toast('已保存 · ' + cfg.model + (S.creds.length > 1 ? '（现在一共 ' + S.creds.length + ' 个模型，默认用的是 ' + (defaultCred() ? defaultCred().model : cfg.model) + '）' : '，现在可以开工了'));
        render('keep');
        if (pend) await continuePendingStart();
      } catch (e) { cfg.msg = e.message; cfg.msgType = 'bad'; renderModal(); }
      break;
    }
    case 'set-default': {
      try { const d = await api(`/credentials/${el.dataset.id}`, { method: 'PATCH', body: { default: true } }); S.defaultCredId = d.defaultCredId; render('keep'); toast('默认模型已切换为 ' + (defaultCred() ? defaultCred().model : '')); } catch (e) { toast(e.message); }
      break;
    }
    case 'replace-key': {
      const cr = S.creds.find((x) => x.id === el.dataset.id); if (!cr) break;
      S.editingId = cr.id; S.adding = true;
      Object.assign(S.cfg, { preset: cr.preset, key: '', base: cr.baseUrl, model: cr.model, models: [], tested: false, testing: false, msg: '换了一把新钥匙，要再试一次能不能连上，然后再保存', msgType: '', revealed: false });
      renderModal();
      break;
    }
    case 'delete-conn': {
      const cr = S.creds.find((x) => x.id === el.dataset.id); if (!cr) break;
      askConfirm({
        title: '移除「' + cr.model + '」？', text: '会断开这个模型，并删掉它保存的访问钥匙；已经做好的项目不受影响。', ok: '移除',
        onOk: async () => {
          try { const d = await api(`/credentials/${cr.id}`, { method: 'DELETE' }); S.creds = d.credentials; S.defaultCredId = d.defaultCredId; if (!S.creds.length) { S.adding = true; resetCfgForm('deepseek'); } render('keep'); toast('已移除 · ' + cr.model); } catch (e) { toast(e.message); }
        }
      });
      break;
    }
    case 'dlg-ok': { const d = S.dialog; S.dialog = null; renderDialog(); if (d && d.onOk) d.onOk(); break; }
    case 'dlg-cancel': S.dialog = null; renderDialog(); break;
  }
}

/* ---------- 事件绑定 ---------- */
document.addEventListener('click', (e) => {
  if (e.target.classList && e.target.classList.contains('overlay')) {
    if (e.target.classList.contains('dlg')) { S.dialog = null; renderDialog(); }
    else closeModal();
    return;
  }
  if (S.renaming && !(e.target.closest && e.target.closest('.rename-input')) && !(e.target.closest && e.target.closest('[data-action="start-rename"]'))) {
    commitRename(true);
  }
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const p = action(el.dataset.action, el);
  if (p && p.catch) p.catch((err) => toast(err.message || '出了点小状况'));
});

document.addEventListener('dblclick', (e) => {
  const el = e.target.closest('[data-dbl]');
  if (!el) return;
  if (el.dataset.dbl === 'rename-project') startRename('project', el.dataset.id);
  else if (el.dataset.dbl === 'rename-conv') startRename('conv', el.dataset.id);
});

document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'homePrompt') { S.prompt = t.value; return; }
  if (t.id === 'composer') { S.composer = t.value; return; }
  // 澄清题里的「其他」输入：填了字就算选了这项（自己写的内容），选项的选中态跟着取消
  if (t.classList && t.classList.contains('opt-input')) {
    const qi = Number(t.dataset.optInput);
    const v = t.value.replace(/\s+/g, ' ').trim();
    if (v) S.picked[qi] = v; else delete S.picked[qi];
    const q = t.closest('.q');
    if (q) {
      q.querySelectorAll('.opt.sel').forEach((b) => b.classList.remove('sel'));
      const wrap = t.closest('.opt-custom'); if (wrap) wrap.classList.toggle('has', !!v);
    }
    const card = t.closest('.card');
    const foot = card && card.querySelector('.foot-note');
    if (foot) foot.textContent = '已选 ' + Object.keys(S.picked).length + ' / ' + (((S.conv && S.conv.questions) || []).length) + ' 题';
    return;
  }
  if (t.classList && t.classList.contains('rename-input')) { S.renameVal = t.value; return; }
  if (t.dataset && t.dataset.planStep != null && S.conv) { S.conv.plan[Number(t.dataset.planStep)] = t.textContent.trim(); return; }
  if (t.id === 'cfgKey') { S.cfg.key = t.value.trim(); S.cfg.tested = false; return; }
  if (t.id === 'cfgBase') { S.cfg.base = t.value.trim(); S.cfg.tested = false; return; }
  if (t.id === 'cfgModel') { S.cfg.model = t.value.trim(); S.cfg.tested = false; return; }
});

document.addEventListener('focusout', (e) => {
  if (e.target && e.target.classList && e.target.classList.contains('rename-input') && S.renaming) commitRename(true);
  // 计划里点完一步（离开输入）就静悄悄地存一下，刷新不会丢
  if (e.target && e.target.classList && e.target.classList.contains('p-text') && S.conv && S.conv.phase === 'plan' && !S.busy) {
    const i = Number(e.target.dataset.planStep);
    if (!Number.isNaN(i) && S.conv.plan) S.conv.plan[i] = e.target.textContent.trim();
    savePlanIfNeeded().catch(() => {});
  }
});

document.addEventListener('keydown', (e) => {
  if (e.target && e.target.classList && e.target.classList.contains('rename-input')) {
    if (e.key === 'Enter') { e.preventDefault(); commitRename(true); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); commitRename(false); return; }
  }
  if (e.key === 'Escape') {
    if (S.dialog) { S.dialog = null; renderDialog(); return; }
    if (S.modal) { closeModal(); return; }
  }
  if (e.target.id === 'homePrompt' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doStart(); return; }
  if (e.target.id === 'composer' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doSend(); return; }
});

/* 启动 */
render();
boot();

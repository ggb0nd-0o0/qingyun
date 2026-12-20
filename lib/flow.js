// 服务端共用的小逻辑：模板匹配、短标题、示例项目、模型凭据查询
import * as store from './store.js';
import { newId } from './crypto.js';
import { TEMPLATES, KINDS } from './templates.js';
import { chat } from './llm.js';
import { SAMPLE_V1, SAMPLE_V2, SAMPLE_V2_SUMMARY, SAMPLE_ACTS_V1, SAMPLE_ACTS_V2 } from './sample.js';
import { diffOps } from './runtime.js';

/** 一句话里没选模板时，按关键词挑最接近的模板（与原型一致） */
export function detectTpl(text) {
  const t = text || '';
  if (/待办|todo/i.test(t)) return 'todo';
  if (/报名/.test(t)) return 'market';
  if (/简历/.test(t)) return 'doc-resume';
  if (/作品集|portfolio/i.test(t)) return 'portfolio';
  if (/PPT|ppt|幻灯片|演示|路演|答辩|课件|培训/.test(t)) {
    if (/路演|融资/.test(t)) return 'ppt-pitch';
    if (/复盘/.test(t)) return 'ppt-review';
    if (/周报/.test(t)) return 'ppt-weekly';
    if (/答辩|开题/.test(t)) return 'ppt-defense';
    if (/课件|培训|课程|分享/.test(t)) return 'ppt-class';
    return 'ppt-launch';
  }
  if (/预算/.test(t)) return 'sheet-budget';
  if (/排期/.test(t)) return 'sheet-schedule';
  if (/OKR|okr|目标跟踪/.test(t)) return 'sheet-okr';
  if (/盘点|库存/.test(t)) return 'sheet-inventory';
  if (/统计表|报名统计/.test(t)) return 'sheet-signup';
  if (/周报|纪要|策划|方案书|方案|文档/.test(t)) {
    if (/纪要/.test(t)) return 'doc-minutes';
    if (/策划/.test(t)) return 'doc-plan';
    if (/方案/.test(t)) return 'doc-proposal';
    return 'doc-weekly';
  }
  if (/表格|excel|Excel/.test(t)) return 'sheet-budget';
  if (/看板|数据|报表|dashboard/i.test(t)) return 'dashboard';
  if (/落地页|官网|新品|发布页|landing/i.test(t)) return 'launch';
  if (/小店|下单|商城|咖啡|商品|购物车|菜单/.test(t)) return 'shop';
  return null; // 没有命中关键词：交给模型来判断是闲聊还是真的要做什么
}

/** 从第一句话里取一个短标题（去掉「帮我做一个」之类的开头） */
export function autoTitle(text) {
  let t = String(text || '').trim();
  t = t.replace(/^(请|麻烦|帮我|帮忙|给我|我想|我要|想|能不能|可以)+/, '');
  const m = t.match(/^给([^，,。；;]{1,8}?)(做|写|开发|生成|搭|建|弄)(一个|一份|个|套)?\s*(.*)$/);
  if (m) t = m[1] + '的' + m[4];
  else t = t.replace(/^(做|写|开发|生成|搭|建|弄)(一个|一份|个|套)?\s*/, '');
  t = t.split(/[，,。.;；!！?？\n]/)[0].trim();
  return (t || String(text || '') || '未命名项目').slice(0, 14);
}

export function cleanTitle(raw) {
  const t = String(raw || '').replace(/\s+/g, ' ').trim();
  return t.slice(0, 40);
}

export function tplOf(conv) {
  return TEMPLATES[conv.tplId] || null;
}

export function kindOf(conv) {
  return conv.kind || (tplOf(conv)?.kind) || 'web';
}


/** 新建项目 + 一张空对话（draft）：左栏「＋ 新建项目」 */
export async function createBlankProject(sid) {
  const now = Date.now();
  const conv = {
    id: newId('c'), projectId: '', sid, title: '新对话', tplId: 'market', kind: 'web', phase: 'draft', idea: '',
    questions: [], answers: null, plan: [], confirmed: false, html: null, meta: null, runs: [], iterRequest: null, error: null,
    timeLabel: '刚刚', createdAt: now, updatedAt: now
  };
  const project = { id: newId('p'), sid, title: '未命名项目', tplId: 'market', kind: 'web', expanded: true, createdAt: now, updatedAt: now };
  conv.projectId = project.id;
  await store.createProject(project);
  await store.createConversation(conv);
  return { project, conv };
}

/** 同一项目下再开一条空对话 */
export async function createBlankConversation(sid, project) {
  const now = Date.now();
  const conv = {
    id: newId('c'), projectId: project.id, sid, title: '新对话', tplId: project.tplId || 'market', kind: project.kind || 'web',
    phase: 'draft', idea: '', questions: [], answers: null, plan: [], confirmed: false, html: null, meta: null, runs: [],
    iterRequest: null, error: null, timeLabel: '刚刚', createdAt: now, updatedAt: now
  };
  await store.createConversation(conv);
  return conv;
}

/** draft → clarify：命中模板（或显式指定模板）时，用模板自带的三问 */
export function clarifyFromIdea(conv, text, tplIdOverride) {
  const tplId = tplIdOverride && TEMPLATES[tplIdOverride] ? tplIdOverride : detectTpl(text);
  if (!tplId) return null;
  const tpl = TEMPLATES[tplId];
  const idea = String(text || '').trim() || tpl.prompt;
  return {
    tplId, kind: tpl.kind, idea, phase: 'clarify',
    questions: tpl.questions.map((q) => ({ q: q.q, opts: q.opts.slice(), rec: q.rec })),
    answers: null, plan: [], confirmed: false, html: null, meta: null, runs: [], iterRequest: null, error: null
  };
}

/** 没有命中模板：让模型判断——是打招呼/闲聊（给出回应，留在草稿）还是要做什么（给出针对这件事的 3 个问题） */
export async function smartFirstTurn(sid, conv, text) {
  const cred = await getDefaultCredential(sid);
  if (!cred) return null;
  let raw;
  try {
    raw = await chat({ baseUrl: cred.baseUrl, apiKey: cred.apiKey, model: cred.model, messages: assistMessages(text), maxTokens: 700, temperature: 0.3, timeoutMs: 45000, task: 'questions' });
  } catch (e) {
    return null; // 模型没连上：交由调用方回退到最接近的模板
  }
  const j = parseJsonLoose(raw.text);
  if (!j) return null;
  if (typeof j.reply === 'string' && j.reply.trim() && !Array.isArray(j.questions)) {
    return { reply: j.reply.trim().slice(0, 600) };
  }
  if (Array.isArray(j.questions) && j.questions.length >= 1) {
    const qs = j.questions.slice(0, 3).map((q) => {
      const opts = (Array.isArray(q.opts) ? q.opts : []).map((o) => String(o || '').trim().slice(0, 24)).filter(Boolean).slice(0, 4);
      return opts.length >= 2 ? { q: String(q.q || '').trim().slice(0, 60) || '你想怎么选？', opts, rec: Number.isInteger(q.rec) && q.rec >= 0 && q.rec < opts.length ? q.rec : 0 } : null;
    }).filter(Boolean);
    while (qs.length && qs.length < 3) {
      const pad = { web: '整体想要什么风格？', slides: '整体想要什么风格？', doc: '整体想要什么风格？', sheet: '主要给谁用？' }[KINDS[j.kind] ? j.kind : 'web'];
      qs.push({ q: pad, opts: ['简洁专业', '温暖手作感', '活泼大胆'], rec: 0 });
    }
    if (qs.length) {
      return { questions: qs, kind: KINDS[j.kind] ? j.kind : 'web', title: typeof j.title === 'string' ? j.title.trim().slice(0, 20) : '' };
    }
  }
  return null;
}

function parseJsonLoose(text) {
  let t = String(text || '').trim().replace(/^```[a-zA-Z]*\s*\n?/, '').replace(/\n?```\s*$/, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(t.slice(a, b + 1)); } catch { return null; }
}

export function assistMessages(idea) {
  return [
    {
      role: 'system',
      content: `你是「青云」创作工坊的助手，用户可以用一句话让你帮他做网页应用、PPT 演示、文档或表格。现在用户在首页输入了一句话，请你判断他到底想干什么，并只输出一个 JSON（不要解释、不要 markdown 代码块）：

情况 A：这句话只是打招呼、问你是谁、问你能做什么、闲聊，或者根本没说要做什么——输出：
{"reply":"一两句友好、自然的中文回应（40 字以内），说明你是青云、能帮他做网页应用 / PPT / 文档 / 表格，并请他用一句话说说想做什么"}

情况 B：这句话是在提出一个真实的创作需求（不管用没用我们模板里的说法）——输出：
{"kind":"web|slides|doc|sheet 里最合适的一种","title":"给他的作品起个 6–14 字的短标题","questions":[{"q":"问题","opts":["选项一","选项二","选项三"],"rec":0}, …共 3 题]}
这三个问题必须是为了把这件事做好而真正需要他拍板的选择：口语化、每个选项 2–10 个字、每题 3 个选项、标出你推荐的 rec（下标）。`
    },
    { role: 'user', content: idea }
  ];
}

const ms = (dur) => Math.round(parseFloat(dur || '0') * 1000);
const toAct = (a) => ({ actor: a.actor, ch: a.ch, color: a.color, tool: a.tool, text: a.text, detail: a.detail, ms: ms(a.dur), calls: a.calls, tokens: a.tokens, retryNote: a.retryNote || null });

/** 给新会话放一份「已经做好的示例项目」：评审不配模型也能完整体验 */
export async function seedSample(sid) {
  const now = Date.now();
  const tpl = TEMPLATES.market;
  const acts1 = SAMPLE_ACTS_V1.map(toAct);
  const acts2 = SAMPLE_ACTS_V2.map(toAct);
  const runs = [
    { id: 'run_sample_1', kind: 'initial', status: 'done', startedAt: now - 3600000, endedAt: now - 3560000, acts: acts1, totals: totals(acts1, 1) },
    { id: 'run_sample_2', kind: 'iterate', status: 'done', startedAt: now - 1800000, endedAt: now - 1760000, acts: acts2, totals: totals(acts2, 2) }
  ];
  const diff = diffOps(SAMPLE_V1, SAMPLE_V2);
  const conv = {
    id: 'c_sample_' + sid.slice(-6), projectId: 'p_sample_' + sid.slice(-6), sid,
    title: '主对话', tplId: 'market', kind: 'web', phase: 'done', idea: tpl.prompt,
    questions: tpl.questions.map((q) => ({ q: q.q, opts: q.opts.slice(), rec: q.rec })),
    answers: tpl.questions.map((q) => q.rec), plan: tpl.plan.slice(), confirmed: true,
    html: SAMPLE_V2,
    meta: {
      deliverLabel: KINDS.web.deliver, changeSummary: SAMPLE_V2_SUMMARY, diff,
      acceptance: tpl.checks.map((c) => ({ t: c.t, h: c.h, pass: true })), checkIssues: [], lines: SAMPLE_V2.split('\n').length, isSample: true
    },
    runs, iterRequest: '把主色换成暖橙，再加一个往期回顾区块', error: null, timeLabel: '示例 · 已做好',
    createdAt: now - 3600000, updatedAt: now - 1800000
  };
  const project = { id: conv.projectId, sid, title: '周末市集报名页', tplId: 'market', kind: 'web', expanded: true, createdAt: now - 3600000, updatedAt: now - 1800000 };
  await store.createProject(project);
  await store.createConversation(conv);
  return { project, conv };
}

function totals(acts, round) {
  return {
    durMs: acts.reduce((s, a) => s + (a.ms || 0), 0), calls: acts.reduce((s, a) => s + (a.calls || 0), 0) + (round === 2 ? 1 : 0),
    tools: acts.length, tokens: acts.reduce((s, a) => s + (a.tokens || 0), 0), tokensEstimated: true
  };
}

/** 取默认模型（含解密后的钥匙，仅服务端内部使用） */
export async function getDefaultCredential(sid) {
  const id = await store.getDefaultCredId(sid);
  let row = id ? await store.getCredentialRow(sid, id) : null;
  if (!row) {
    const list = await store.listCredentials(sid);
    if (!list.length) return null;
    row = await store.getCredentialRow(sid, list[0].id);
  }
  if (!row) return null;
  const { decryptSecret } = await import('./crypto.js');
  return { id: row.id, preset: row.preset, baseUrl: row.baseUrl || row.base_url, model: row.model, apiKey: decryptSecret(row.encKey || row.enc_key) };
}

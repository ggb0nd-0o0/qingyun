// 服务端共用的小逻辑：模板匹配、短标题、示例项目、模型凭据查询
import * as store from './store.js';
import { newId } from './crypto.js';
import { TEMPLATES, KINDS } from './templates.js';
import { SAMPLE_V1, SAMPLE_V2, SAMPLE_V2_SUMMARY, SAMPLE_ACTS_V1, SAMPLE_ACTS_V2 } from './sample.js';
import { diffOps } from './runtime.js';

/** 一句话里没选模板时，按关键词挑最接近的模板（与原型一致） */
export function detectTpl(text) {
  const t = text || '';
  if (/待办|todo/i.test(t)) return 'todo';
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
  return 'market';
}

/** 从第一句话里取一个短标题 */
export function autoTitle(text) {
  let t = String(text || '').replace(/^(请|帮我|帮忙|我想|我要|想|给我)*\s*(做|写|开发|生成|搭|建|弄)(一个|一份|个|套)?\s*/, '');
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

/** draft → clarify：用一句话起手（模板的三问自带，或按关键词匹配） */
export function clarifyFromIdea(conv, text, tplIdOverride) {
  const tplId = tplIdOverride && TEMPLATES[tplIdOverride] ? tplIdOverride : detectTpl(text);
  const tpl = TEMPLATES[tplId];
  const idea = String(text || '').trim() || tpl.prompt;
  return {
    tplId, kind: tpl.kind, idea, phase: 'clarify',
    questions: tpl.questions.map((q) => ({ q: q.q, opts: q.opts.slice(), rec: q.rec })),
    answers: null, plan: [], confirmed: false, html: null, meta: null, runs: [], iterRequest: null, error: null
  };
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

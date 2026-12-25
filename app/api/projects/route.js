import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, readJson, ApiError } from '@/lib/http.js';
import { newId } from '@/lib/crypto.js';
import { createBlankProject, clarifyFromIdea, smartFirstTurn, autoTitle } from '@/lib/flow.js';
import { checkUserInput } from '@/lib/guard.js';
import { rateLimit } from '@/lib/ratelimit.js';
import { TEMPLATES } from '@/lib/templates.js';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => {
  const sid = await requireSid();
  return ok({ projects: await store.listProjects(sid) });
});

// 两种新建方式：
//  { mode: 'blank' }                     → 左栏「＋ 新建项目」：未命名项目 + 一条空对话，不跳首页
//  { mode: 'start', text, tplId? }       → 首页/模板页起手：直接进入澄清（或模型先回一句）
export const POST = handle(async (req) => {
  const sid = await requireSid();
  const body = await readJson(req);
  // 容量护栏：一个匿名会话最多 60 个项目（防止脚本无限新建把库撑爆）
  const existing = await store.listProjects(sid);
  if (existing.length >= 60) throw new ApiError(429, 'TOO_MANY', '项目太多了（最多 60 个）：不用的项目可以在左栏删掉一些，再建新的');
  if (body.mode === 'blank') {
    const rlBlank = rateLimit('blank:' + sid, 20, 60 * 1000);
    if (!rlBlank.ok) throw new ApiError(429, 'TOO_MANY', rlBlank.message);
    const { project, conv } = await createBlankProject(sid);
    return ok({ project, conv });
  }
  const text = String(body.text || '').trim().slice(0, 1200);
  if (!text) throw new ApiError(400, 'EMPTY', '先用一句话说说你想做什么');
  const guard = checkUserInput(text);
  if (!guard.ok) throw new ApiError(400, 'UNSAFE', guard.message);
  const rl = rateLimit('msg:' + sid, 60, 60 * 1000);
  if (!rl.ok) throw new ApiError(429, 'TOO_MANY', rl.message);
  const tplOverride = body.tplId && TEMPLATES[body.tplId] ? body.tplId : null;
  const now = Date.now();
  const project = { id: newId('p'), sid, title: '未命名项目', tplId: 'market', kind: 'web', expanded: true, createdAt: now, updatedAt: now };
  const conv = {
    id: newId('c'), projectId: project.id, sid, title: '新对话', tplId: 'market', kind: 'web', phase: 'draft', idea: text,
    questions: [], answers: null, plan: [], confirmed: false, html: null, meta: null, runs: [], iterRequest: null, error: null,
    timeLabel: '刚刚', createdAt: now, updatedAt: now
  };
  await store.createProject(project);
  await store.createConversation(conv);

  // 1) 显式模板 / 关键词命中 → 用模板自带的三问
  let patch = clarifyFromIdea(conv, text, tplOverride);
  let smart = null;
  // 2) 没命中 → 让模型判断：先回一句话（打招呼/闲聊），还是为这个想法量身出 3 个问题
  if (!patch) {
    smart = await smartFirstTurn(sid, conv, text, { req });
    if (smart && smart.quotaBlocked) { await store.deleteProject(sid, project.id); throw new ApiError(429, 'QUOTA', smart.message); }
    if (smart && smart.questions) {
      patch = { tplId: null, kind: smart.kind, idea: smart.need || text, phase: 'clarify', questions: smart.questions, answers: null, plan: [], confirmed: false, html: null, meta: { chat: smart.chat || [] }, runs: [], iterRequest: null, error: null };
    }
  }
  // 3) 模型没给出可用结果（没连上 / 返回看不懂）→ 回退到最接近的通用模板
  if (!patch && !(smart && smart.reply)) patch = clarifyFromIdea(conv, text, 'market');

  if (smart && smart.reply && !patch) {
    await store.updateConversation(sid, conv.id, { idea: text, meta: { reply: smart.reply, chat: smart.chat || [] } });
    return ok({ project, conv: await store.getConversation(sid, conv.id) });
  }

  const title = (smart && smart.title) || autoTitle(patch.idea || text);
  patch.title = title;
  await store.updateConversation(sid, conv.id, patch);
  const projPatch = { title, kind: patch.kind };
  if (patch.tplId) projPatch.tplId = patch.tplId;
  await store.updateProject(sid, project.id, projPatch);
  return ok({ project: await store.getProject(sid, project.id), conv: await store.getConversation(sid, conv.id) });
});

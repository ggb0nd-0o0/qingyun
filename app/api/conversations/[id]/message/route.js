import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, readJson, ApiError } from '@/lib/http.js';
import { clarifyFromIdea, smartFirstTurn, autoTitle } from '@/lib/flow.js';

export const dynamic = 'force-dynamic';

// 空对话里发出第一句话：draft → clarify（模板自带三问 / 模型按想法定制三问；闲聊则先回一句、留在草稿）
export const POST = handle(async (req, ctx) => {
  const sid = await requireSid();
  const { id } = await ctx.params;
  const conv = await store.getConversation(sid, id);
  if (!conv) throw new ApiError(404, 'NOT_FOUND', '这条对话已经找不到了');
  if (conv.phase !== 'draft') throw new ApiError(409, 'BAD_PHASE', '这条对话已经开始了');
  const body = await readJson(req);
  const text = String(body.text || '').trim();
  if (!text) throw new ApiError(400, 'EMPTY', '说说你想做什么吧');

  let patch = clarifyFromIdea(conv, text, body.tplId);
  let smart = null;
  if (!patch) {
    smart = await smartFirstTurn(sid, conv, text);
    if (smart && smart.questions) {
      patch = { tplId: null, kind: smart.kind, idea: text, phase: 'clarify', questions: smart.questions, answers: null, plan: [], confirmed: false, html: null, meta: null, runs: [], iterRequest: null, error: null };
    }
  }
  if (!patch && !(smart && smart.reply)) patch = clarifyFromIdea(conv, text, 'market');

  if (smart && smart.reply && !patch) {
    await store.updateConversation(sid, id, { idea: text, meta: { reply: smart.reply, chat: smart.chat || [] } });
    return ok({ conv: await store.getConversation(sid, id), projects: await store.listProjects(sid) });
  }

  const title = (smart && smart.title) || autoTitle(text);
  if (conv.title === '新对话' || !conv.title) patch.title = title;
  await store.updateConversation(sid, id, patch);
  const project = await store.getProject(sid, conv.projectId);
  if (project && (project.title === '未命名项目' || !project.title)) {
    const projPatch = { title, kind: patch.kind };
    if (patch.tplId) projPatch.tplId = patch.tplId;
    await store.updateProject(sid, project.id, projPatch);
  }
  return ok({ conv: await store.getConversation(sid, id), projects: await store.listProjects(sid) });
});

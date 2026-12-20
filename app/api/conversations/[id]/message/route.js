import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, readJson, ApiError } from '@/lib/http.js';
import { clarifyFromIdea, autoTitle } from '@/lib/flow.js';

export const dynamic = 'force-dynamic';

// 空对话里发出第一句话：draft → clarify（模板自带三问，按关键词匹配最接近的模板）
export const POST = handle(async (req, ctx) => {
  const sid = await requireSid();
  const { id } = await ctx.params;
  const conv = await store.getConversation(sid, id);
  if (!conv) throw new ApiError(404, 'NOT_FOUND', '这条对话已经找不到了');
  if (conv.phase !== 'draft') throw new ApiError(409, 'BAD_PHASE', '这条对话已经开始了');
  const body = await readJson(req);
  const text = String(body.text || '').trim();
  if (!text) throw new ApiError(400, 'EMPTY', '说说你想做什么吧');
  const patch = clarifyFromIdea(conv, text, body.tplId);
  if (conv.title === '新对话' || !conv.title) patch.title = autoTitle(text);
  await store.updateConversation(sid, id, patch);
  const project = await store.getProject(sid, conv.projectId);
  if (project && (project.title === '未命名项目' || !project.title)) {
    await store.updateProject(sid, project.id, { title: autoTitle(text), tplId: patch.tplId, kind: patch.kind });
  }
  const fresh = await store.getConversation(sid, id);
  return ok({ conv: fresh, projects: await store.listProjects(sid) });
});

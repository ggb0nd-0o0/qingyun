import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, readJson, ApiError } from '@/lib/http.js';
import { cleanTitle } from '@/lib/flow.js';

export const dynamic = 'force-dynamic';

export const GET = handle(async (_req, ctx) => {
  const sid = await requireSid();
  const { id } = await ctx.params;
  const conv = await store.getConversation(sid, id);
  if (!conv) throw new ApiError(404, 'NOT_FOUND', '这条对话已经找不到了');
  return ok({ conv, project: await store.getProject(sid, conv.projectId) });
});

// 就地重命名对话
export const PATCH = handle(async (req, ctx) => {
  const sid = await requireSid();
  const { id } = await ctx.params;
  const conv = await store.getConversation(sid, id);
  if (!conv) throw new ApiError(404, 'NOT_FOUND', '这条对话已经找不到了');
  const body = await readJson(req);
  const title = cleanTitle(body.title);
  if (!title) throw new ApiError(400, 'EMPTY_TITLE', '名字不能为空');
  await store.updateConversation(sid, id, { title });
  return ok({ id, title });
});

export const DELETE = handle(async (_req, ctx) => {
  const sid = await requireSid();
  const { id } = await ctx.params;
  const conv = await store.getConversation(sid, id);
  if (!conv) throw new ApiError(404, 'NOT_FOUND', '这条对话已经找不到了');
  await store.deleteConversation(sid, id);
  // 项目下已经没有任何对话了：把这个空项目也一并清掉
  const projects = await store.listProjects(sid);
  const pr = projects.find((p) => p.id === conv.projectId);
  if (pr && !pr.conversations.length) await store.deleteProject(sid, pr.id);
  return ok({ deleted: id, projectId: conv.projectId, projects: await store.listProjects(sid) });
});

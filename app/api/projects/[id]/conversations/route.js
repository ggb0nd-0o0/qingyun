import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, ApiError } from '@/lib/http.js';
import { createBlankConversation } from '@/lib/flow.js';

export const dynamic = 'force-dynamic';

// 同一项目下再开一条空对话
export const POST = handle(async (_req, ctx) => {
  const sid = await requireSid();
  const { id } = await ctx.params;
  const project = await store.getProject(sid, id);
  if (!project) throw new ApiError(404, 'NOT_FOUND', '这个项目已经找不到了');
  const projects = await store.listProjects(sid);
  const cur = projects.find((p) => p.id === id);
  if (cur && (cur.conversations || []).length >= 30) throw new ApiError(429, 'TOO_MANY', '这个项目下的对话太多了（最多 30 条）：可以先删掉不用的对话');
  const conv = await createBlankConversation(sid, project);
  return ok({ conv });
});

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
  const conv = await createBlankConversation(sid, project);
  return ok({ conv });
});

import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, readJson, ApiError } from '@/lib/http.js';
import { cleanTitle } from '@/lib/flow.js';

export const dynamic = 'force-dynamic';

// 重命名
export const PATCH = handle(async (req, ctx) => {
  const sid = await requireSid();
  const { id } = await ctx.params;
  const proj = await store.getProject(sid, id);
  if (!proj) throw new ApiError(404, 'NOT_FOUND', '这个项目已经找不到了');
  const body = await readJson(req);
  if (body.title !== undefined) {
    const title = cleanTitle(body.title);
    if (!title) throw new ApiError(400, 'EMPTY_TITLE', '名字不能为空');
    await store.updateProject(sid, id, { title });
    return ok({ id, title });
  }
  if (typeof body.expanded === 'boolean') {
    await store.updateProject(sid, id, { expanded: body.expanded });
    return ok({ id, expanded: body.expanded });
  }
  throw new ApiError(400, 'BAD_REQUEST', '没有要修改的内容');
});

// 删除项目（连同对话与分享）
export const DELETE = handle(async (_req, ctx) => {
  const sid = await requireSid();
  const { id } = await ctx.params;
  await store.deleteProject(sid, id);
  return ok({ projects: await store.listProjects(sid) });
});

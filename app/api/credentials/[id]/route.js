import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, readJson, ApiError } from '@/lib/http.js';

export const dynamic = 'force-dynamic';

// 设为默认
export const PATCH = handle(async (req, ctx) => {
  const sid = await requireSid();
  const { id } = await ctx.params;
  const body = await readJson(req);
  const row = await store.getCredentialRow(sid, id);
  if (!row) throw new ApiError(404, 'NOT_FOUND', '这个模型已经不在列表里了');
  if (body.default) {
    await store.setDefaultCredId(sid, id);
    return ok({ defaultCredId: id });
  }
  throw new ApiError(400, 'BAD_REQUEST', '没有要修改的内容');
});

// 移除（连带清掉默认指针；已做好的项目不受影响）
export const DELETE = handle(async (_req, ctx) => {
  const sid = await requireSid();
  const { id } = await ctx.params;
  await store.deleteCredential(sid, id);
  let defaultCredId = await store.getDefaultCredId(sid);
  const credentials = await store.listCredentials(sid);
  if (!defaultCredId && credentials.length) {
    defaultCredId = credentials[0].id;
    await store.setDefaultCredId(sid, defaultCredId);
  }
  return ok({ credentials, defaultCredId });
});

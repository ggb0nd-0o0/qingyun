import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, ApiError } from '@/lib/http.js';

export const dynamic = 'force-dynamic';

// 版本列表：每次成功的生成 / 修改存一份快照（最近 10 个），列表里不返回巨大的 HTML 正文
export const GET = handle(async (req, ctx) => {
  const sid = await requireSid();
  const { id } = await ctx.params;
  const conv = await store.getConversation(sid, id);
  if (!conv) throw new ApiError(404, 'NOT_FOUND', '这条对话已经找不到了');
  const versions = await store.listVersions(sid, id);
  return ok({ versions });
});

import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, ApiError } from '@/lib/http.js';
import { newToken } from '@/lib/crypto.js';
import { rateLimit } from '@/lib/ratelimit.js';

export const dynamic = 'force-dynamic';

// 生成（或续用）只读分享链接，默认 7 天有效
export const POST = handle(async (_req, ctx) => {
  const sid = await requireSid();
  const { id } = await ctx.params;
  const conv = await store.getConversation(sid, id);
  if (!conv) throw new ApiError(404, 'NOT_FOUND', '这条对话已经找不到了');
  if (!conv.html) throw new ApiError(409, 'NO_ARTIFACT', '还没有做好的东西可以分享');
  const rl = rateLimit('share:' + sid, 20, 60 * 1000);
  if (!rl.ok) throw new ApiError(429, 'TOO_MANY', rl.message);
  const now = Date.now();
  const s = await store.createShare({ token: newToken(), convId: id, sid, createdAt: now, expiresAt: now + 7 * 24 * 3600 * 1000 });
  return ok({ token: s.token, path: '/s/' + s.token, expiresAt: s.expiresAt });
});

import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, ApiError } from '@/lib/http.js';
import { rateLimit } from '@/lib/ratelimit.js';

export const dynamic = 'force-dynamic';

// 「停下」：给正在跑的那一轮写一个带时间戳的「取消标记」。
// 为什么不只靠断开连接：线上 Serverless 里浏览器断开不一定能传进正在执行的函数，
// 所以这里把标记落到数据库，/run 那边每 0.8 秒看一眼，看到就中断模型请求、把状态退回开跑前。
export const POST = handle(async (req, ctx) => {
  const sid = await requireSid();
  const { id } = await ctx.params;
  const conv = await store.getConversation(sid, id);
  if (!conv) throw new ApiError(404, 'NOT_FOUND', '这条对话已经找不到了');
  const rl = rateLimit('cancel:' + sid, 30, 60 * 1000);
  if (!rl.ok) throw new ApiError(429, 'TOO_MANY', rl.message);
  if (conv.phase !== 'running' && conv.phase !== 'iterating') {
    // 已经不在跑了：幂等返回，告诉前端不用等
    return ok({ requested: false, phase: conv.phase });
  }
  await store.setFlag(sid, 'cancel:' + id, String(Date.now()));
  return ok({ requested: true, phase: conv.phase });
});

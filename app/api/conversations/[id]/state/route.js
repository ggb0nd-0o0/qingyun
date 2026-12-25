import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, readJson, ApiError } from '@/lib/http.js';
import { rateLimit } from '@/lib/ratelimit.js';

export const dynamic = 'force-dynamic';

// 生成物自己的数据（预览里页面写进 localStorage 的内容）：按对话存一份，刷新/换设备回来都还在。
// 前端预览 iframe（sandbox 不允许同源存储）通过 postMessage → 这里落库；GET 时原样带回给页面。
const MAX_STATE = 200000; // 约 200KB，够存待办、积分、记录这类数据

export const GET = handle(async (req, ctx) => {
  const sid = await requireSid();
  const { id } = await ctx.params;
  const conv = await store.getConversation(sid, id);
  if (!conv) throw new ApiError(404, 'NOT_FOUND', '这条对话已经找不到了');
  const state = await store.getArtState(sid, id);
  return ok({ state: state || null });
});

export const PUT = handle(async (req, ctx) => {
  const sid = await requireSid();
  const { id } = await ctx.params;
  const conv = await store.getConversation(sid, id);
  if (!conv) throw new ApiError(404, 'NOT_FOUND', '这条对话已经找不到了');
  const rl = rateLimit('state:' + sid, 240, 60 * 1000);
  if (!rl.ok) throw new ApiError(429, 'TOO_MANY', rl.message);
  const body = await readJson(req);
  const state = typeof body.state === 'string' ? body.state : JSON.stringify(body.state || {});
  if (state.length > MAX_STATE) throw new ApiError(413, 'TOO_BIG', '页面里的数据太多了，存不下了');
  // 只接受合法的 JSON 对象
  try {
    const o = JSON.parse(state);
    if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('not object');
  } catch {
    throw new ApiError(400, 'BAD_STATE', '数据格式不对');
  }
  const savedAt = await store.saveArtState(sid, id, state);
  return ok({ savedAt });
});

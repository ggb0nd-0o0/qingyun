import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, readJson, ApiError } from '@/lib/http.js';

export const dynamic = 'force-dynamic';

// 保存用户改过的计划文字（每步不超过 160 字）
export const PATCH = handle(async (req, ctx) => {
  const sid = await requireSid();
  const { id } = await ctx.params;
  const conv = await store.getConversation(sid, id);
  if (!conv) throw new ApiError(404, 'NOT_FOUND', '这条对话已经找不到了');
  if (conv.phase !== 'plan') throw new ApiError(409, 'BAD_PHASE', '计划现在不能改');
  const body = await readJson(req);
  if (!Array.isArray(body.plan)) throw new ApiError(400, 'BAD_PLAN', '计划格式不对');
  const plan = body.plan.slice(0, 8).map((s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 160)).filter(Boolean);
  if (!plan.length) throw new ApiError(400, 'BAD_PLAN', '计划不能是空的');
  await store.updateConversation(sid, id, { plan });
  return ok({ plan });
});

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
  const patch = { plan };
  // 功能清单勾选：只接受清单里本来就有的条目（不让随便塞文字进提示词）
  if (Array.isArray(body.features)) {
    const all = (conv.meta && Array.isArray(conv.meta.features)) ? conv.meta.features : [];
    const okSet = new Set(all.map((f) => String(f.t)));
    const picked = [...new Set(body.features.map((x) => String(x || '').trim().slice(0, 30)).filter((x) => okSet.has(x)))].slice(0, 8);
    patch.meta = { ...(conv.meta || {}), featuresPicked: picked };
  }
  await store.updateConversation(sid, id, patch);
  return ok({ plan, featuresPicked: patch.meta ? patch.meta.featuresPicked : undefined });
});

import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, ApiError } from '@/lib/http.js';
import { TEMPLATES, KIND_PLAN, KINDS } from '@/lib/templates.js';
import { suggestFeatures, getDefaultCredential } from '@/lib/flow.js';
import { consumeBuiltinQuota } from '@/lib/quota.js';

export const dynamic = 'force-dynamic';

// 确认单一键锁定 → 给出可改的执行计划
export const POST = handle(async (req, ctx) => {
  const sid = await requireSid();
  const { id } = await ctx.params;
  const conv = await store.getConversation(sid, id);
  if (!conv) throw new ApiError(404, 'NOT_FOUND', '这条对话已经找不到了');
  if (conv.phase !== 'confirm') throw new ApiError(409, 'BAD_PHASE', '确认单现在不能确认');
  const tpl = TEMPLATES[conv.tplId];
  const kind = conv.kind || tpl?.kind || 'web';
  const plan = (conv.plan && conv.plan.length ? conv.plan : null)
    || (tpl && tpl.plan && tpl.plan.length ? tpl.plan : null)
    || KIND_PLAN[kind]({ name: (tpl && tpl.name) || KINDS[kind].label });
  await store.updateConversation(sid, id, { confirmed: true, phase: 'plan', plan: plan.slice(0, 8) });
  // 生成前的「功能清单」：3–8 条具体功能，页面上让用户勾选（勾了的写进提示词）。模型慢 / 没连上就用兜底清单，不挡着确认。
  try {
    if (!conv.meta || !Array.isArray(conv.meta.features) || !conv.meta.features.length) {
      const cred = await getDefaultCredential(sid);
      let canUse = !!cred;
      // 用平台临时默认模型时同样占一次额度；额度不够就不调模型，直接用兜底清单
      if (cred && cred.builtin) { const q = await consumeBuiltinQuota(req); canUse = !!q.ok; }
      const features = await suggestFeatures({ conv: { ...conv, plan: plan.slice(0, 8) }, cred: canUse ? cred : null });
      const meta = { ...(conv.meta || {}), features, featuresPicked: features.map((f) => f.t) };
      await store.updateConversation(sid, id, { meta });
    }
  } catch { /* 功能清单生成失败不影响确认 */ }
  return ok({ conv: await store.getConversation(sid, id) });
});

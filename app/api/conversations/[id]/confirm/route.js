import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, ApiError } from '@/lib/http.js';
import { TEMPLATES, KIND_PLAN, KINDS } from '@/lib/templates.js';

export const dynamic = 'force-dynamic';

// 确认单一键锁定 → 给出可改的执行计划
export const POST = handle(async (_req, ctx) => {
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
  return ok({ conv: await store.getConversation(sid, id) });
});

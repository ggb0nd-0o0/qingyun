import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, readJson, ApiError } from '@/lib/http.js';

export const dynamic = 'force-dynamic';

// 三个选择（没选的用推荐项）→ 进入「一页确认单」；{ reopen: true } 表示从确认单返回去改选择
export const POST = handle(async (req, ctx) => {
  const sid = await requireSid();
  const { id } = await ctx.params;
  const conv = await store.getConversation(sid, id);
  if (!conv) throw new ApiError(404, 'NOT_FOUND', '这条对话已经找不到了');
  const body = await readJson(req);
  if (conv.phase === 'confirm' && body.reopen) {
    await store.updateConversation(sid, id, { phase: 'clarify', confirmed: false });
    return ok({ conv: await store.getConversation(sid, id) });
  }
  if (conv.phase !== 'clarify') throw new ApiError(409, 'BAD_PHASE', '现在不需要回答问题了');
  const qs = conv.questions || [];
  const incoming = Array.isArray(body.answers) ? body.answers : [];
  const answers = qs.map((q, i) => {
    const v = incoming[i];
    return Number.isInteger(v) && v >= 0 && v < q.opts.length ? v : q.rec;
  });
  await store.updateConversation(sid, id, { answers, phase: 'confirm' });
  return ok({ conv: await store.getConversation(sid, id) });
});

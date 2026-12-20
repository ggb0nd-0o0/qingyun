import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, readJson, ApiError } from '@/lib/http.js';
import { checkUserInput } from '@/lib/guard.js';

export const dynamic = 'force-dynamic';

// 三道题的选择（可以选选项，也可以自己写一段）→ 进入「一页确认单」；{ reopen: true } 表示从确认单返回去改选择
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
  // 每题的答案：选项下标（数字）｜自己写的一段话（文字，最多 60 字）｜没答就用推荐项
  const answers = qs.map((q, i) => {
    const v = incoming[i];
    if (Number.isInteger(v) && v >= 0 && v < q.opts.length) return v;
    if (typeof v === 'string') {
      const s = v.replace(/\s+/g, ' ').trim().slice(0, 60);
      if (s) {
        const g = checkUserInput(s);
        if (!g.ok) throw new ApiError(400, 'UNSAFE', g.message);
        return s;
      }
    }
    return q.rec;
  });
  await store.updateConversation(sid, id, { answers, phase: 'confirm' });
  return ok({ conv: await store.getConversation(sid, id) });
});

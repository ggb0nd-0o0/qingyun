import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { readJson } from '@/lib/http.js';
import { getDefaultCredential } from '@/lib/flow.js';
import { executeRun } from '@/lib/runtime.js';
import { checkUserInput } from '@/lib/guard.js';
import { rateLimit } from '@/lib/ratelimit.js';
import { consumeBuiltinQuota } from '@/lib/quota.js';
import { newId } from '@/lib/crypto.js';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

// 跑一轮生成（首轮 initial / 继续修改 iterate / 失败后重试 retry），用 SSE 把过程推给前端
export async function POST(req, ctx) {
  const { id } = await ctx.params;
  let sid;
  try { sid = await requireSid(); } catch (e) { return Response.json({ ok: false, error: { code: 'NO_SESSION', message: '请刷新一下页面再试' } }, { status: 401 }); }
  const conv = await store.getConversation(sid, id);
  if (!conv) return Response.json({ ok: false, error: { code: 'NOT_FOUND', message: '这条对话已经找不到了' } }, { status: 404 });

  const body = await readJson(req);
  let want = body.mode === 'iterate' || body.mode === 'retry' ? body.mode : 'initial';
  let request = String(body.request || '').trim().slice(0, 1200);

  let mode;
  if (want === 'initial') {
    if (conv.phase !== 'plan') return bad(409, 'BAD_PHASE', '还没到可以开始的时候');
    mode = 'initial';
  } else if (want === 'iterate') {
    if (conv.phase !== 'done') return bad(409, 'BAD_PHASE', '做好的东西才能继续改');
    if (!conv.html) return bad(409, 'NO_ARTIFACT', '还没有可以改的东西');
    if (!request) return bad(400, 'EMPTY', '先说说你想改哪里');
    mode = 'iterate';
  } else {
    if (conv.phase !== 'error') return bad(409, 'BAD_PHASE', '现在不需要重试');
    const last = (conv.runs || [])[(conv.runs || []).length - 1];
    if (last && last.kind === 'iterate') {
      if (!conv.html) return bad(409, 'NO_ARTIFACT', '还没有可以改的东西');
      mode = 'iterate'; request = request || conv.iterRequest || '';
    } else {
      mode = 'initial';
    }
  }
  if (mode === 'iterate' && !request) return bad(400, 'EMPTY', '先说说你想改哪里');

  // 安全把关：修改要求也要过一遍内容检查
  if (request) {
    const g = checkUserInput(request);
    if (!g.ok) return bad(400, 'UNSAFE', g.message);
  }
  // 防刷：一个会话 10 分钟内最多启动 40 轮
  const rl = rateLimit('run:' + sid, 40, 10 * 60 * 1000);
  if (!rl.ok) return bad(429, 'TOO_MANY', rl.message);

  const cred = await getDefaultCredential(sid);
  if (!cred) return bad(400, 'NO_CRED', '还没连上你自己的模型，先连一个再开工');
  // 临时默认模型（平台那把钥匙）有额度护栏：只有用它的时候才计数，用户自己的模型不占
  if (cred.builtin) {
    const q = await consumeBuiltinQuota(req);
    if (!q.ok) return bad(429, 'QUOTA', q.message);
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const send = (type, data) => {
        if (closed) return;
        try { controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type, data })}\n\n`)); } catch { closed = true; }
      };
      const runningPhase = mode === 'iterate' ? 'iterating' : 'running';
      try {
        const patch0 = { phase: runningPhase, error: null };
        if (mode === 'iterate') patch0.iterRequest = request;
        await store.updateConversation(sid, conv.id, patch0);
        send('phase', { phase: runningPhase });

        const result = await executeRun({ conv, cred, mode, request, signal: req.signal, emit: send });
        const runs = [...(conv.runs || []), result.run];

        if (result.aborted) {
          await store.updateConversation(sid, conv.id, { phase: mode === 'iterate' ? 'done' : 'plan', runs });
          send('done', { conv: await store.getConversation(sid, conv.id) });
          return;
        }
        if (result.ok) {
          const patch = { phase: 'done', html: result.html, meta: result.meta, runs, error: null };
          if (mode === 'iterate') patch.iterRequest = request;
          await store.updateConversation(sid, conv.id, patch);
          // 版本快照：每次成功的生成 / 修改都存一份（最近 10 个），「版本」页签可以回看与恢复
          try {
            const label = mode === 'iterate' ? String((result.meta.changeSummary && result.meta.changeSummary[0]) || request || '继续修改').slice(0, 48) : '第一版';
            await store.addVersion({ id: newId('v'), convId: conv.id, sid, label, html: result.html, meta: result.meta, createdAt: Date.now() });
          } catch (e) { console.error('[qingyun] 保存版本快照失败:', e && e.message ? e.message : e); }
          send('done', { conv: await store.getConversation(sid, conv.id) });
        } else {
          await store.updateConversation(sid, conv.id, { phase: 'error', error: result.error, runs, ...(mode === 'iterate' ? { iterRequest: request } : {}) });
          send('error', result.error);
          send('done', { conv: await store.getConversation(sid, conv.id) });
        }
      } catch (e) {
        console.error('[qingyun] run 出错:', e && e.stack ? e.stack : e);
        try {
          await store.updateConversation(sid, conv.id, {
            phase: 'error', error: { code: 'INTERNAL', message: '做的时候出了点小状况，已经做好的内容没受影响，再试一次看看', retryable: true }
          });
          send('error', { code: 'INTERNAL', message: '做的时候出了点小状况，已经做好的内容没受影响，再试一次看看', retryable: true });
          send('done', { conv: await store.getConversation(sid, conv.id) });
        } catch {}
      } finally {
        closed = true;
        try { controller.close(); } catch {}
      }
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no'
    }
  });

  function bad(status, code, message) {
    return Response.json({ ok: false, error: { code, message } }, { status });
  }
}

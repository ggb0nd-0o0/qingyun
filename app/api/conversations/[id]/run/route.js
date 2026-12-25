import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { readJson } from '@/lib/http.js';
import { getDefaultCredential } from '@/lib/flow.js';
import { executeRun } from '@/lib/runtime.js';
import { checkUserInput } from '@/lib/guard.js';
import { rateLimit } from '@/lib/ratelimit.js';
import { consumeBuiltinQuota } from '@/lib/quota.js';
import { newId } from '@/lib/crypto.js';
import { logEvent, sidTag } from '@/lib/log.js';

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
  // 幂等键：前端每发起一轮就带一个 requestId。同一个 requestId 已经成功跑完 → 直接回放当前结果
  // （不调模型、不扣额度、不存新版本）。网络抖动重发 / 手快点两下都不会重复生成。
  const rid = String(body.requestId || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64) || null;
  if (rid && conv.phase === 'done' && conv.meta && conv.meta.lastRequestId === rid) {
    logEvent('run.dup', { sid: sidTag(sid), conv: conv.id, rid });
    return sseDone(conv);
  }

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
    if (!q.ok) {
      logEvent('quota.blocked', { sid: sidTag(sid), conv: conv.id, mode, rid, reason: q.reason || 'quota' }, 'warn');
      return bad(429, 'QUOTA', q.message);
    }
  }

  const t0 = Date.now();
  // 「停下」标记（数据库里，按对话存）：浏览器断开连接在 Vercel Serverless 上不一定传得进来，
  // 所以前端点「停下」时另发 POST /cancel 写一个带时间戳的标记；这里轮询到就中断正在等的模型请求。
  const cancelKey = 'cancel:' + conv.id;
  const ac = new AbortController();
  try { if (req.signal) { if (req.signal.aborted) ac.abort(); else req.signal.addEventListener('abort', () => ac.abort(), { once: true }); } } catch { /* ignore */ }
  let closed = false;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (type, data) => {
        if (closed) return;
        try { controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type, data })}\n\n`)); } catch { closed = true; }
      };
      const runningPhase = mode === 'iterate' ? 'iterating' : 'running';
      let cancelPolling = false;
      let cancelMarked = false;
      let cancelTimer = null;
      try { await store.setFlag(sid, cancelKey, ''); } catch { /* 标记清不掉不影响开跑 */ }
      // 每 0.8 秒看一眼有没有人点「停下」；看到就中断这一轮的模型请求
      cancelTimer = setInterval(async () => {
        if (cancelPolling || closed) return;
        cancelPolling = true;
        try {
          const v = await store.getFlag(sid, cancelKey);
          if (v && Number(v) >= t0 && !ac.signal.aborted) { cancelMarked = true; ac.abort(); }
        } catch { /* 读不到就下一轮再试 */ } finally { cancelPolling = false; }
      }, 800);
      const wasCanceled = async () => { try { const v = await store.getFlag(sid, cancelKey); return !!v && Number(v) >= t0; } catch { return false; } };
      try {
        const patch0 = { phase: runningPhase, error: null };
        if (mode === 'iterate') patch0.iterRequest = request;
        await store.updateConversation(sid, conv.id, patch0);
        send('phase', { phase: runningPhase });
        logEvent('run.start', { sid: sidTag(sid), conv: conv.id, mode, rid, builtin: !!cred.builtin, model: cred.model });

        const result = await executeRun({ conv, cred, mode, request, signal: ac.signal, emit: send, requestId: rid, isCanceled: wasCanceled });
        const runs = [...(conv.runs || []), result.run];
        const wallMs = Date.now() - t0;
        const totals = (result.run && result.run.totals) || {};

        if (result.aborted) {
          // 用户中途取消：回到开跑前的状态（首轮回到计划、修改回到已完成），已做好的内容不动
          await store.updateConversation(sid, conv.id, { phase: mode === 'iterate' ? 'done' : 'plan', runs, error: null });
          logEvent('run.aborted', { sid: sidTag(sid), conv: conv.id, mode, rid, ms: wallMs, calls: totals.calls || 0, by: (await wasCanceled().catch(() => false)) || cancelMarked ? 'cancel' : 'disconnect' });
          send('done', { conv: await store.getConversation(sid, conv.id), aborted: true });
          return;
        }
        if (result.ok) {
          const meta = { ...result.meta, lastRequestId: rid || (result.meta && result.meta.lastRequestId) || null };
          const patch = { phase: 'done', html: result.html, meta, runs, error: null };
          if (mode === 'iterate') patch.iterRequest = request;
          await store.updateConversation(sid, conv.id, patch);
          // 版本快照：每次成功的生成 / 修改都存一份（最近 10 个），「版本」页签可以回看与恢复
          try {
            const label = mode === 'iterate' ? String((result.meta.changeSummary && result.meta.changeSummary[0]) || request || '继续修改').slice(0, 48) : '第一版';
            await store.addVersion({ id: newId('v'), convId: conv.id, sid, label, html: result.html, meta: result.meta, createdAt: Date.now() });
          } catch (e) { logEvent('version.save_fail', { sid: sidTag(sid), conv: conv.id, msg: e && e.message ? e.message : String(e) }, 'error'); }
          const ver = result.meta && result.meta.verification;
          logEvent('run.done', {
            sid: sidTag(sid), conv: conv.id, mode, rid, ms: wallMs, calls: totals.calls || 0, tokens: totals.tokens || 0,
            htmlBytes: result.html.length, files: (result.meta && result.meta.fileCount) || 1,
            ver: ver && ver.total ? `${ver.passed}/${ver.total}` : null
          });
          send('done', { conv: await store.getConversation(sid, conv.id) });
        } else {
          await store.updateConversation(sid, conv.id, { phase: 'error', error: result.error, runs, ...(mode === 'iterate' ? { iterRequest: request } : {}) });
          logEvent('run.fail', { sid: sidTag(sid), conv: conv.id, mode, rid, ms: wallMs, code: (result.error && result.error.code) || 'UNKNOWN' }, 'warn');
          send('error', result.error);
          send('done', { conv: await store.getConversation(sid, conv.id) });
        }
      } catch (e) {
        logEvent('run.error', { sid: sidTag(sid), conv: conv.id, mode, rid, msg: e && e.message ? e.message : String(e) }, 'error');
        try {
          await store.updateConversation(sid, conv.id, {
            phase: 'error', error: { code: 'INTERNAL', message: '做的时候出了点小状况，已经做好的内容没受影响，再试一次看看', retryable: true }
          });
          send('error', { code: 'INTERNAL', message: '做的时候出了点小状况，已经做好的内容没受影响，再试一次看看', retryable: true });
          send('done', { conv: await store.getConversation(sid, conv.id) });
        } catch {}
      } finally {
        closed = true;
        clearInterval(cancelTimer);
        try { await store.setFlag(sid, cancelKey, ''); } catch { /* 清标记失败不影响结果 */ }
        try { controller.close(); } catch {}
      }
    },
    cancel() { closed = true; ac.abort(); }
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

/** 幂等回放：直接回一个只有 done 的 SSE（和正常跑完的事件格式一样） */
function sseDone(conv) {
  return new Response(`data: ${JSON.stringify({ type: 'done', data: { conv, dup: true } })}\n\n`, {
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', 'X-QD-Dup': '1' }
  });
}

import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, ApiError } from '@/lib/http.js';
import { rateLimit } from '@/lib/ratelimit.js';
import { runSteps, persistCheck } from '@/lib/verify.js';
import { accItems, verIssues } from '@/lib/runtime.js';

export const dynamic = 'force-dynamic';

// 「再验一遍」：用已经存下来的验收步骤，在服务端沙箱里对当前产物重新跑一次（不调模型、不花额度）
export const POST = handle(async (req, ctx) => {
  const sid = await requireSid();
  const { id } = await ctx.params;
  const conv = await store.getConversation(sid, id);
  if (!conv) throw new ApiError(404, 'NOT_FOUND', '这条对话已经找不到了');
  if (!conv.html) throw new ApiError(400, 'NO_ARTIFACT', '还没有可以验收的产物');
  if (conv.phase === 'running' || conv.phase === 'iterating') throw new ApiError(409, 'BUSY', '现在正在做，稍等一下再验');
  const rl = rateLimit('verify:' + sid, 30, 60 * 1000);
  if (!rl.ok) throw new ApiError(429, 'TOO_MANY', rl.message);

  const v0 = (conv.meta && conv.meta.verification) || {};
  const steps = Array.isArray(v0.steps) ? v0.steps : [];
  if (!steps.length) {
    throw new ApiError(400, 'NO_STEPS', '这条对话还没有自动验收步骤（HTML 类、或早期的产物没有）；下一次生成或修改时会自动带上，到时候就能再验');
  }
  const run = await runSteps(conv.html, steps);
  const marker = (steps.find((s) => s.action === 'fill' && s.value) || {}).value || '';
  const persist = await persistCheck(conv.html, run.storage || {}, marker);
  const ver = { ...v0, steps, results: run.results, passed: run.passed, total: run.total, persist, ms: run.ms };
  const meta = {
    ...(conv.meta || {}),
    verification: ver,
    acceptance: accItems({ kind: conv.kind || 'web', checks: (conv.meta && conv.meta.checks) || [], ver, wantReact: conv.meta && conv.meta.stack === 'react' }),
    checkIssues: ((conv.meta && conv.meta.checkIssues) || []).filter((x) => !/^自动验收第 /.test(x) && !/^刷新后数据还在/.test(x)).concat(verIssues(ver))
  };
  await store.updateConversation(sid, id, { meta });
  return ok({ conv: await store.getConversation(sid, id) });
});

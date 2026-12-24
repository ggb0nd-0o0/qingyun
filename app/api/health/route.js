import { ok, handle } from '@/lib/http.js';
import { getBuiltinCredential } from '@/lib/flow.js';
import { builtinQuotaLeft } from '@/lib/quota.js';

export const dynamic = 'force-dynamic';

// 健康检查（/api/health）：给运维 / 上线验收用。只回状态与计数，绝不含任何钥匙或用户内容。
export const GET = handle(async () => {
  const b = getBuiltinCredential();
  let quota = null;
  try { if (b) quota = await builtinQuotaLeft(); } catch { quota = null; }
  return ok({
    app: 'qingyun',
    status: 'ok',
    time: new Date().toISOString(),
    version: process.env.VERCEL_GIT_COMMIT_SHA ? String(process.env.VERCEL_GIT_COMMIT_SHA).slice(0, 7) : 'dev',
    db: process.env.DATABASE_URL ? 'neon' : 'file',
    mock: process.env.QD_TEST_LLM === 'mock',
    builtin: b ? { configured: true, model: b.model, quota } : { configured: false },
    quotaOff: process.env.QD_QUOTA_OFF === '1'
  }, { headers: { 'Cache-Control': 'no-store' } });
});

import * as store from '@/lib/store.js';
import { ensureSid } from '@/lib/session.js';
import { seedSample, backfillSecurity, getBuiltinCredential } from '@/lib/flow.js';
import { builtinQuotaLeft } from '@/lib/quota.js';
import { ok, handle } from '@/lib/http.js';

export const dynamic = 'force-dynamic';

// 进入应用的第一个请求：下发匿名会话 Cookie，首次来访时放一份已经做好的示例项目
export const GET = handle(async () => {
  const sid = await ensureSid();
  if (!(await store.getFlag(sid, 'seeded'))) {
    await seedSample(sid);
    await store.setFlag(sid, 'seeded', '1');
  }
  await backfillSecurity(sid);
  const [projects, credentials, defaultCredId] = await Promise.all([
    store.listProjects(sid), store.listCredentials(sid), store.getDefaultCredId(sid)
  ]);
  // 平台临时默认模型：只告诉前端「有没有、用的哪个模型」——钥匙绝不下发（只在服务端解密使用）
  const b = getBuiltinCredential();
  const quota = b ? await builtinQuotaLeft() : null;
  return ok({ projects, credentials, defaultCredId, builtin: b ? { model: b.model, baseUrl: b.baseUrl, quota } : null });
});

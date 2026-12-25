import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, readJson, ApiError } from '@/lib/http.js';
import { encryptSecret } from '@/lib/crypto.js';
import { assertSafeBaseUrl } from '@/lib/llm.js';

export const dynamic = 'force-dynamic';

// 给已有的模型换一把访问钥匙（前端重新测试通过后才会调这里）
export const POST = handle(async (req, ctx) => {
  const sid = await requireSid();
  const { id } = await ctx.params;
  const row = await store.getCredentialRow(sid, id);
  if (!row) throw new ApiError(404, 'NOT_FOUND', '这个模型已经不在列表里了');
  const body = await readJson(req);
  const apiKey = String(body.apiKey || '').trim();
  const model = String(body.model || row.model || '').trim();
  const preset = String(body.preset || row.preset || 'custom').trim().slice(0, 20);
  if (apiKey.length < 8) throw new ApiError(400, 'BAD_KEY', '访问钥匙好像没填对');
  if (!model) throw new ApiError(400, 'BAD_REQUEST', '服务地址或模型名字没填');
  let baseUrl;
  try { baseUrl = await assertSafeBaseUrl(body.baseUrl || row.baseUrl || row.base_url); }
  catch (e) { throw new ApiError(400, (e && e.code) || 'BAD_URL', (e && e.human) || '服务地址不对，要填模型服务商的公网 https 地址'); }
  await store.updateCredential(sid, id, { encKey: encryptSecret(apiKey), keyTail: apiKey.slice(-4), baseUrl, model, preset, lastTest: '连得上' });
  const [credentials, defaultCredId] = await Promise.all([store.listCredentials(sid), store.getDefaultCredId(sid)]);
  return ok({ credentials, defaultCredId });
});

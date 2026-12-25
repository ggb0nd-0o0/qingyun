import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, readJson, ApiError } from '@/lib/http.js';
import { encryptSecret, newId } from '@/lib/crypto.js';
import { assertSafeBaseUrl } from '@/lib/llm.js';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => {
  const sid = await requireSid();
  const [credentials, defaultCredId] = await Promise.all([store.listCredentials(sid), store.getDefaultCredId(sid)]);
  return ok({ credentials, defaultCredId });
});

// 新增一个模型（前端在「试一下能不能连上」通过后才会调这里，服务端仍做一次基本校验）
export const POST = handle(async (req) => {
  const sid = await requireSid();
  const body = await readJson(req);
  const apiKey = String(body.apiKey || '').trim();
  const model = String(body.model || '').trim();
  const preset = String(body.preset || 'custom').trim().slice(0, 20);
  if (apiKey.length < 8) throw new ApiError(400, 'BAD_KEY', '访问钥匙好像没填对');
  if (!model) throw new ApiError(400, 'BAD_MODEL', '还没填要用的模型名字');
  let baseUrl;
  try { baseUrl = await assertSafeBaseUrl(body.baseUrl); }
  catch (e) { throw new ApiError(400, (e && e.code) || 'BAD_URL', (e && e.human) || '服务地址不对，要填模型服务商的公网 https 地址'); }
  const existing = await store.listCredentials(sid);
  if (existing.length >= 10) throw new ApiError(429, 'TOO_MANY', '一个浏览器最多连 10 个模型，够用了；不用的可以先移除');
  if (existing.some((c) => c.baseUrl === baseUrl && c.model === model)) {
    throw new ApiError(409, 'DUP', '这个模型已经连过了：把它设为默认就行，或者换一个模型');
  }
  const row = {
    id: newId('k'), sid, preset, baseUrl, model, encKey: encryptSecret(apiKey), keyTail: apiKey.slice(-4),
    lastTest: '连得上', createdAt: Date.now()
  };
  await store.addCredential(row);
  let defaultCredId = await store.getDefaultCredId(sid);
  if (!defaultCredId || !existing.length) { defaultCredId = row.id; await store.setDefaultCredId(sid, row.id); }
  const credentials = await store.listCredentials(sid);
  return ok({ credentials, defaultCredId });
});

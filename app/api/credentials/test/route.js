import { ok, handle, readJson, ApiError } from '@/lib/http.js';
import { listModels, chat, LlmError, assertSafeBaseUrl } from '@/lib/llm.js';
import { requireSid } from '@/lib/session.js';
import { rateLimit } from '@/lib/ratelimit.js';

export const dynamic = 'force-dynamic';

// 用表单里的地址 + 钥匙去问一下模型服务：先拉模型清单，不行再试一次最小对话
// 安全：这个接口会让服务器去请求用户填的地址——必须登录态（匿名会话 Cookie）+ 限流 + 只允许公网 https（防被当成代理打内网）
export const POST = handle(async (req) => {
  const sid = await requireSid();
  const rl = rateLimit('credtest:' + sid, 30, 60 * 1000);
  if (!rl.ok) throw new ApiError(429, 'TOO_MANY', rl.message);
  const body = await readJson(req);
  const apiKey = String(body.apiKey || '').trim();
  const model = String(body.model || '').trim();
  if (apiKey.length < 8) throw new ApiError(400, 'BAD_KEY', '访问钥匙好像没填对（一般是 sk- 开头的一长串）');
  let baseUrl;
  try { baseUrl = await assertSafeBaseUrl(body.baseUrl); }
  catch (e) { throw new ApiError(400, (e && e.code) || 'BAD_URL', (e && e.human) || '服务地址不对，要填模型服务商的公网 https 地址'); }
  if (process.env.QD_TEST_LLM === 'mock') {
    // 仅本地验证用：不联网，直接返回可用模型
    return ok({ models: ['deepseek-flash', 'deepseek-v4-pro'], latencyMs: 600, model: model || 'deepseek-flash', checked: 'models' });
  }
  try {
    const { models, latencyMs } = await listModels({ baseUrl, apiKey, timeoutMs: 15000 });
    let usedModel = model;
    if (!usedModel && models.length) usedModel = models[0];
    return ok({ models: models.slice(0, 60), latencyMs, model: usedModel, checked: 'models' });
  } catch (e) {
    if (e instanceof LlmError && ['AUTH', 'BALANCE'].includes(e.code)) throw new ApiError(400, e.code, e.human);
    if (!model) throw new ApiError(400, 'NO_LIST', e instanceof LlmError ? e.human : '这家查不到模型清单，手动填模型名字后再试');
    // 有些网关没有 /models：用一次极小的对话来验证
    try {
      const r = await chat({ baseUrl, apiKey, model, messages: [{ role: 'user', content: '在吗？只回复：在' }], maxTokens: 5, timeoutMs: 20000 });
      return ok({ models: [model], latencyMs: r.latencyMs, model, checked: 'chat' });
    } catch (e2) {
      throw new ApiError(400, e2.code || 'FAIL', e2 instanceof LlmError ? e2.human : '连不上这个模型服务');
    }
  }
});

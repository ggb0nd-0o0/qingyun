// 调用用户自己的模型（OpenAI 兼容 /chat/completions、/models）。只在服务端运行。
import { mockChat } from './mock.js';

export class LlmError extends Error {
  constructor(code, human, detail) {
    super(human);
    this.code = code;      // TIMEOUT | RATE | AUTH | NOT_FOUND | SERVER | NETWORK | BAD_RESPONSE | BALANCE
    this.human = human;    // 直接给用户看的人话
    this.detail = detail || '';
  }
}

/** 把用户填的地址整理成 .../v1 的形式 */
export function normalizeBase(raw) {
  let b = String(raw || '').trim();
  if (!b) return '';
  if (!/^https?:\/\//i.test(b)) b = 'https://' + b;
  b = b.replace(/\/+$/, '');
  try {
    const u = new URL(b);
    if (u.pathname === '/' || u.pathname === '') b += '/v1';
  } catch {
    return '';
  }
  return b;
}

function mapStatus(status) {
  if (status === 401 || status === 403) return new LlmError('AUTH', '访问钥匙不对，或者没有使用这个模型的权限');
  if (status === 402) return new LlmError('BALANCE', '模型账号余额不够了，去模型平台充值后再试');
  if (status === 429) return new LlmError('RATE', '模型那边说你请求太频繁，或者额度用完了');
  if (status === 404) return new LlmError('NOT_FOUND', '模型名字或服务地址不对，检查一下');
  if (status >= 500) return new LlmError('SERVER', '模型那边暂时出了点问题（' + status + '），稍后再试');
  return new LlmError('BAD_RESPONSE', '模型服务返回了意外的结果（' + status + '）');
}

async function rawFetch(url, options, timeoutMs, outerSignal) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(new Error('timeout')), timeoutMs);
  if (outerSignal) {
    if (outerSignal.aborted) ctrl.abort(new Error('client'));
    else outerSignal.addEventListener('abort', () => ctrl.abort(new Error('client')), { once: true });
  }
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } catch (e) {
    if (e && (e.name === 'AbortError' || String(e.message || '').includes('aborted'))) {
      if (outerSignal && outerSignal.aborted) throw new LlmError('ABORT', '已取消');
      throw new LlmError('TIMEOUT', `模型服务 ${Math.round(timeoutMs / 1000)} 秒没回应`);
    }
    throw new LlmError('NETWORK', '连不上模型服务，检查一下网络或服务地址');
  } finally {
    clearTimeout(timer);
  }
}

/** 查可用模型列表（也用来验证钥匙能不能用） */
export async function listModels({ baseUrl, apiKey, timeoutMs = 15000 }) {
  const base = normalizeBase(baseUrl);
  if (!base) throw new LlmError('BAD_URL', '服务地址不对，要以 https:// 开头');
  const t0 = Date.now();
  const res = await rawFetch(base + '/models', { method: 'GET', headers: { Authorization: 'Bearer ' + apiKey } }, timeoutMs);
  if (!res.ok) throw mapStatus(res.status);
  let data;
  try { data = await res.json(); } catch { throw new LlmError('BAD_RESPONSE', '模型服务返回的不是预期格式'); }
  const list = Array.isArray(data?.data) ? data.data.map((m) => m.id).filter(Boolean) : [];
  return { models: list, latencyMs: Date.now() - t0 };
}

/**
 * 对话补全（非流式）。task 仅用于本地 mock 模式区分任务。
 */
export async function chat({ baseUrl, apiKey, model, messages, maxTokens = 4096, temperature = 0.6, timeoutMs = 90000, signal, task, mockKind }) {
  if (process.env.QD_TEST_LLM === 'mock') {
    return mockChat({ task, mockKind, messages });
  }
  const base = normalizeBase(baseUrl);
  if (!base) throw new LlmError('BAD_URL', '服务地址不对，要以 https:// 开头');
  if (!model) throw new LlmError('BAD_MODEL', '还没选要用的模型');
  const t0 = Date.now();
  const res = await rawFetch(base + '/chat/completions', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, temperature, max_tokens: maxTokens, stream: false })
  }, timeoutMs, signal);
  if (!res.ok) {
    let detail = '';
    try { detail = (await res.text()).slice(0, 300); } catch {}
    throw mapStatus(res.status, detail);
  }
  let data;
  try { data = await res.json(); } catch { throw new LlmError('BAD_RESPONSE', '模型服务返回的不是预期格式'); }
  const text = data?.choices?.[0]?.message?.content;
  if (typeof text !== 'string' || !text.trim()) throw new LlmError('EMPTY', '模型这次没给出内容，再试一次看看');
  const u = data.usage || {};
  return {
    text,
    usage: { prompt: u.prompt_tokens || 0, completion: u.completion_tokens || 0, total: u.total_tokens || (u.prompt_tokens || 0) + (u.completion_tokens || 0), estimated: false },
    latencyMs: Date.now() - t0
  };
}

export function isRetryable(e) {
  return e instanceof LlmError && ['TIMEOUT', 'RATE', 'SERVER', 'NETWORK', 'EMPTY'].includes(e.code);
}

/**
 * 自动重试一次：超时 / 429 / 5xx / 断网 才重试；钥匙错、余额不足、地址错 不重试。
 * 返回 { result, retries: [{ms, human}] }
 */
export async function withRetry(fn, { retries = 1, onRetry, signal } = {}) {
  const retriesLog = [];
  let attempt = 0;
  for (;;) {
    try {
      const result = await fn(attempt);
      return { result, retries: retriesLog };
    } catch (e) {
      if (signal && signal.aborted) throw e;
      if (attempt >= retries || !isRetryable(e)) throw e;
      attempt++;
      retriesLog.push({ ms: 0, human: e.human });
      if (onRetry) onRetry(e, attempt);
      await new Promise((r) => setTimeout(r, 600));
    }
  }
}

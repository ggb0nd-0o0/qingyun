// 调用用户自己的模型（OpenAI 兼容 /chat/completions、/models）。只在服务端运行。
import dns from 'node:dns';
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

/* ---------- 安全：服务地址只允许公网 https（防 SSRF：不能被当成代理去打内网 / 云元数据） ---------- */
// 本地调试想连 http://localhost:11434 这类本机模型时，设环境变量 QD_ALLOW_INSECURE_BASE=1（仅本地；线上不要设）
const insecureAllowed = () => process.env.QD_ALLOW_INSECURE_BASE === '1';

function ipv4Private(ip) {
  const p = ip.split('.').map((x) => Number(x));
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = p;
  if (a === 0 || a === 10 || a === 127) return true;                    // 0.0.0.0/8、10/8、回环
  if (a === 169 && b === 254) return true;                              // 链路本地（云元数据 169.254.169.254）
  if (a === 192 && b === 168) return true;                              // 内网
  if (a === 172 && b >= 16 && b <= 31) return true;                     // 内网
  if (a === 100 && b >= 64 && b <= 127) return true;                    // CGNAT
  if (a >= 224) return true;                                            // 组播 / 保留
  return false;
}

function ipv6Private(ip) {
  const x = String(ip || '').toLowerCase();
  if (x === '::' || x === '::1') return true;
  if (/^fe[89ab]/.test(x)) return true;                                 // 链路本地 fe80::/10
  if (/^f[cd]/.test(x)) return true;                                    // 唯一本地 fc00::/7
  if (x.startsWith('::ffff:')) { const v4 = x.slice(7); if (v4.includes('.')) return ipv4Private(v4); }
  if (/^ff/.test(x)) return true;                                       // 组播
  return false;
}

/** 主机名是不是「本机 / 内网 / 云元数据」这类不让碰的地址（只是粗筛；真正的 IP 还会再查一次） */
function blockedHost(host) {
  const h = String(host || '').toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!h) return true;
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal') || h.endsWith('.home.arpa')) return true;
  if (h === 'metadata.google.internal' || h === 'metadata' || h === 'instance-data') return true;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) return ipv4Private(h);
  if (h.includes(':')) return ipv6Private(h);
  return false;
}

/**
 * 校验「模型服务地址」是不是一个允许访问的公网地址；返回整理好的 baseUrl，不合规直接抛 LlmError('BAD_URL')。
 * 规则：必须 https://（本机调试可用 QD_ALLOW_INSECURE_BASE=1 放开）；不能是本机 / 内网 / 链路本地 / 云元数据的主机名或 IP；
 * 域名再解析一次 DNS，解析出来的地址只要有一个是内网就拒绝（防「公网域名指向内网 IP」）。
 */
export async function assertSafeBaseUrl(raw) {
  const base = normalizeBase(raw);
  if (!base) throw new LlmError('BAD_URL', '服务地址不对，要以 https:// 开头');
  if (insecureAllowed()) return base;
  let u;
  try { u = new URL(base); } catch { throw new LlmError('BAD_URL', '服务地址不对，要以 https:// 开头'); }
  if (u.protocol !== 'https:') throw new LlmError('BAD_URL', '服务地址只支持 https:// 开头的公网地址');
  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (blockedHost(host)) throw new LlmError('BAD_URL', '服务地址不能是本机、内网或云元数据这类地址，请填模型服务商的公网地址');
  const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':');
  if (!isIp) {
    try {
      const addrs = await dns.promises.lookup(host, { all: true });
      if (!addrs.length || addrs.some((a) => (a.family === 6 ? ipv6Private(a.address) : ipv4Private(a.address)))) {
        throw new LlmError('BAD_URL', '这个服务地址指向的是内网，不能用；请填模型服务商的公网地址');
      }
    } catch (e) {
      if (e instanceof LlmError) throw e; // DNS 查不到：交给后面的请求报「连不上」，不在这里下结论
    }
  }
  return base;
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
  // 为什么不用 ctrl.abort(new Error('…')) 带原因：Node/undici 的 fetch 在带原因 abort 时，抛出来的是那个原因（name='Error'），
  // 不会走 AbortError 分支，会被误判成「连不上模型服务」——那样「用户点了停下」就会变成一条 NETWORK 报错。
  // 所以这里只做无参 abort（抛 AbortError），再按 outerSignal.aborted / 看门狗标志来区分是「用户取消」还是「超时」。
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; ctrl.abort(); }, timeoutMs);
  const onAbort = () => ctrl.abort();
  if (outerSignal) {
    if (outerSignal.aborted) ctrl.abort();
    else outerSignal.addEventListener('abort', onAbort, { once: true });
  }
  try {
    return await fetch(url, { ...options, redirect: 'error', signal: ctrl.signal });
  } catch (e) {
    if (outerSignal && outerSignal.aborted) throw new LlmError('ABORT', '已取消');
    if (timedOut) throw new LlmError('TIMEOUT', `模型服务 ${Math.round(timeoutMs / 1000)} 秒没回应`);
    if (e && (e.name === 'AbortError' || String(e.message || '').includes('aborted'))) throw new LlmError('TIMEOUT', `模型服务 ${Math.round(timeoutMs / 1000)} 秒没回应`);
    throw new LlmError('NETWORK', '连不上模型服务，检查一下网络或服务地址');
  } finally {
    clearTimeout(timer);
    if (outerSignal) { try { outerSignal.removeEventListener('abort', onAbort); } catch { /* ignore */ } }
  }
}

/** 查可用模型列表（也用来验证钥匙能不能用） */
export async function listModels({ baseUrl, apiKey, timeoutMs = 15000 }) {
  const base = await assertSafeBaseUrl(baseUrl);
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
// DeepSeek 官方接口的「思考型」模型（如 deepseek-flash）默认先思考再写正文：max_tokens 设小的时候
// 额度会全花在思考上、正文为空（finish_reason=length）。我们这里一律显式关掉思考，直接要正文；
// 旧模型/别的服务不认这个开关时自动退回普通请求。
function isDeepSeek(base) {
  try {
    const h = new URL(base).hostname;
    return /(^|\.)api\.deepseek\.com$/i.test(h) || (process.env.QD_DS_BASE && base.startsWith(process.env.QD_DS_BASE));
  } catch { return false; }
}

const MAX_OUTPUT = 32768; // 放大额度时的上限（思考型模型的输出上限远高于此）

// Kimi（月之暗面）的模型只接受 temperature=1（填别的会报 400 invalid temperature），这里直接按它的要求来
function isMoonshot(base) {
  try {
    const h = new URL(base).hostname;
    return /(^|\.)moonshot\.cn$/i.test(h);
  } catch { return false; }
}

export async function chat({ baseUrl, apiKey, model, messages, maxTokens = 4096, temperature = 0.6, timeoutMs = 90000, signal, task, mockKind }) {
  if (process.env.QD_TEST_LLM === 'mock') {
    return mockChat({ task, mockKind, messages });
  }
  const base = await assertSafeBaseUrl(baseUrl);
  if (!model) throw new LlmError('BAD_MODEL', '还没选要用的模型');
  const t0 = Date.now();
  const ds = isDeepSeek(base);
  let temp = isMoonshot(base) ? 1 : temperature;
  const mkBody = (mt, thinkOff) => {
    const b = { model, messages, temperature: temp, max_tokens: mt, stream: false };
    if (thinkOff) b.thinking = { type: 'disabled' }; // 仅 DeepSeek 官方：关闭思考模式，直接写正文
    return b;
  };
  const post = (mt, thinkOff) => rawFetch(base + '/chat/completions', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(mkBody(mt, thinkOff))
  }, timeoutMs, signal);
  const read = async (res) => {
    if (!res.ok) {
      let detail = '';
      try { detail = (await res.text()).slice(0, 300); } catch {}
      const err = mapStatus(res.status);
      err.detail = detail;
      err.status = res.status;
      throw err;
    }
    try { return await res.json(); } catch { throw new LlmError('BAD_RESPONSE', '模型服务返回的不是预期格式'); }
  };

  let mt = Math.min(MAX_OUTPUT, Math.max(1, Number(maxTokens) || 4096));
  let thinkOff = ds;
  let res = await post(mt, thinkOff);
  if (res.status === 400) {
    // 400 常见两种可自愈的情况：① 模型不认「关闭思考」这个参数；② 只接受 temperature=1 的模型（Kimi 等）
    let d0 = '';
    try { d0 = (await res.text()).slice(0, 300); } catch {}
    let retry = false;
    if (thinkOff) { thinkOff = false; retry = true; }
    if (/temperature/i.test(d0) && temp !== 1) { temp = 1; retry = true; }
    if (retry) res = await post(mt, thinkOff);
  }
  let data = await read(res);
  let choice = data?.choices?.[0] || {};
  let text = choice.message?.content;

  // 兜底：别的服务上的思考型模型，或者没关掉思考时把额度花完 → 空正文 + finish_reason=length；
  // 把额度放大（最多 4 倍）再要一次，仍不行就给明确的人话提示
  if ((typeof text !== 'string' || !text.trim()) && choice.finish_reason === 'length' && mt < MAX_OUTPUT) {
    mt = Math.min(MAX_OUTPUT, mt * 4);
    try {
      const d2 = await read(await post(mt, thinkOff));
      const c2 = d2?.choices?.[0] || {};
      if (typeof c2.message?.content === 'string' && c2.message.content.trim()) { data = d2; choice = c2; text = c2.message.content; }
    } catch (e) { if (e && e.code === 'ABORT') throw e; /* 放大后仍失败：走下面的统一报错 */ }
  }

  if (typeof text !== 'string' || !text.trim()) {
    const thought = !!(choice.message && choice.message.reasoning_content);
    const em = (thought || choice.finish_reason === 'length')
      ? new LlmError('EMPTY', '这个模型把这一次的额度都花在「思考」上了，没写出正文。可以把模型换成不开启思考的（比如 deepseek-chat）再试，或者直接再点一次。', `finish=${choice.finish_reason || '-'} mt=${mt} thinkOff=${thinkOff}`)
      : new LlmError('EMPTY', '模型这次没给出内容，再试一次看看', `finish=${choice.finish_reason || '-'}`);
    throw em;
  }
  const u = data.usage || {};
  return {
    text,
    usage: { prompt: u.prompt_tokens || 0, completion: u.completion_tokens || 0, total: u.total_tokens || (u.prompt_tokens || 0) + (u.completion_tokens || 0), estimated: false },
    latencyMs: Date.now() - t0
  };
}

export function isRetryable(e) {
  // EMPTY 不重试：chat() 里已经对「思考把额度花光」做过放大额度的处理，原样重发只会再失败一次
  return e instanceof LlmError && ['TIMEOUT', 'RATE', 'SERVER', 'NETWORK'].includes(e.code);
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

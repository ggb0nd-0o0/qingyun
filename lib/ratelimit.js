// 很轻的限流（防误触和刷接口；按匿名会话计数，放内存里，够 Demo 用）
const buckets = new Map();

/**
 * @returns {{ok:true} | {ok:false, message:string}}
 */
export function rateLimit(key, limit, windowMs) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || now > b.resetAt) { b = { count: 0, resetAt: now + windowMs }; buckets.set(key, b); }
  b.count++;
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) { if (now > v.resetAt) buckets.delete(k); }
  }
  if (b.count > limit) {
    const mins = Math.max(1, Math.ceil((b.resetAt - now) / 60000));
    return { ok: false, message: `操作有点太频繁了，约 ${mins} 分钟后再试` };
  }
  return { ok: true };
}

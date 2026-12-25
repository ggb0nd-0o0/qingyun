// 临时默认模型的用量护栏（临时配置，后续会删）：
// 只有「用平台临时默认钥匙」的调用才计数——用户连了自己的模型不占额度。
// 两道闸：全局每日（QD_BUILTIN_DAILY，默认 80 次）+ 单 IP 每小时（QD_BUILTIN_IP_HOURLY，默认 8 次）。
// 计数存在数据库里（qd_quota 表，原子自增：超限就不加），所以多实例 / Serverless 也拦得住。
import crypto from 'node:crypto';
import * as store from './store.js';

export const BUILTIN_DAILY = () => Math.max(1, Number(process.env.QD_BUILTIN_DAILY || 80));
export const BUILTIN_IP_HOURLY = () => Math.max(1, Number(process.env.QD_BUILTIN_IP_HOURLY || 8));

/** 从请求里拿访问者 IP（Vercel 会把真实 IP 放在 x-real-ip / x-forwarded-for 的第一个） */
export function clientIp(req) {
  try {
    const h = req && req.headers;
    const get = (k) => (h && typeof h.get === 'function' ? h.get(k) : (h ? h[k] : '')) || '';
    const real = String(get('x-real-ip') || '').trim();
    const fwd = String(get('x-forwarded-for') || '').split(',')[0].trim();
    return (real || fwd || 'unknown').slice(0, 80);
  } catch { return 'unknown'; }
}

function ipKey(req) {
  const ip = clientIp(req);
  const salt = process.env.APP_SECRET || 'qingyun-quota-salt';
  const h = crypto.createHash('sha256').update(ip + '|' + salt).digest('hex').slice(0, 24);
  const hour = Math.floor(Date.now() / 3600000);
  return 'bip:' + h + ':' + hour;
}

const dayKey = () => 'bday:' + new Date().toISOString().slice(0, 10);

/**
 * 占一次临时默认模型的调用名额。返回 { ok:true, remaining } 或 { ok:false, reason:'ip'|'global', message }
 * 注意：名额在「准备调用模型」时先占（失败了也不退）——宁可少给几次，也不让额度被刷。
 */
export async function consumeBuiltinQuota(req) {
  const daily = BUILTIN_DAILY();
  const hourly = BUILTIN_IP_HOURLY();
  if (process.env.QD_QUOTA_OFF === '1') return { ok: true, remaining: daily, unlimited: true };
  try {
    const ip = await store.bumpQuota(ipKey(req), hourly, 2 * 3600 * 1000);
    if (!ip.ok) return { ok: false, reason: 'ip', message: `这个网络一小时内已经用了 ${hourly} 次临时默认模型，稍后再试；或者连上你自己的访问钥匙，马上就能继续。` };
    const g = await store.bumpQuota(dayKey(), daily, 48 * 3600 * 1000);
    if (!g.ok) return { ok: false, reason: 'global', message: '今天的体验额度用完了，换成你自己的访问钥匙就能继续（点右上角「模型」填一把即可）。' };
    return { ok: true, remaining: Math.max(0, daily - g.n) };
  } catch (e) {
    // 计数表读不了：保守拒绝（宁可临时不可用，也别让额度失控）
    console.error('[qingyun] 配额计数出错:', e && e.message ? e.message : e);
    return { ok: false, reason: 'unavailable', message: '体验额度暂时核对不了，稍后再试一次，或者换成你自己的访问钥匙。' };
  }
}

/**
 * 新访客放「示例项目」也要写库：同一个 IP 一天最多放 30 份（防匿名刷接口把库撑爆）。
 * 计数表读不了时放行（不能因为护栏坏了让新访客看不到示例）。
 */
export async function seedAllowed(req) {
  try {
    const ip = clientIp(req);
    const salt = process.env.APP_SECRET || 'qingyun-seed-salt';
    const h = crypto.createHash('sha256').update(ip + '|' + salt).digest('hex').slice(0, 24);
    const day = new Date().toISOString().slice(0, 10);
    const r = await store.bumpQuota('seedip:' + h + ':' + day, 30, 24 * 3600 * 1000);
    return !!r.ok;
  } catch { return true; }
}

/** 只读：今天还能用几次（给界面显示） */
export async function builtinQuotaLeft() {
  try {
    const used = await store.peekQuota(dayKey());
    return { daily: BUILTIN_DAILY(), used, remaining: Math.max(0, BUILTIN_DAILY() - used), hourlyPerIp: BUILTIN_IP_HOURLY() };
  } catch {
    return { daily: BUILTIN_DAILY(), used: 0, remaining: BUILTIN_DAILY(), hourlyPerIp: BUILTIN_IP_HOURLY() };
  }
}

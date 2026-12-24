// 服务端结构化日志：每条一行 JSON（Vercel / 本地终端都能直接按字段筛选）。
// 约定：只记「发生了什么、花了多久、成没成」这类运维字段；绝不记访问钥匙、提示词正文、用户输入原文或生成物正文。
import crypto from 'node:crypto';

/** 会话 ID 只记不可逆的短指纹，日志泄露也拼不出是谁 */
export function sidTag(sid) {
  try {
    return crypto.createHash('sha256').update('sid|' + String(sid || '')).digest('hex').slice(0, 8);
  } catch { return '-' };
}

/**
 * 记一条结构化日志。
 * @param {string} evt  事件名，例如 run.start / run.done / quota.blocked
 * @param {object} data 事件字段（数值、状态、短 ID；不要放敏感内容）
 * @param {'info'|'warn'|'error'} level
 */
export function logEvent(evt, data = {}, level = 'info') {
  try {
    const line = JSON.stringify({ ts: new Date().toISOString(), lvl: level, evt, ...data });
    if (level === 'error') console.error(line); else if (level === 'warn') console.warn(line); else console.log(line);
  } catch { /* 记日志失败不影响主流程 */ }
}

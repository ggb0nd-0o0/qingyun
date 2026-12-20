// 访问钥匙的加解密与随机 ID。只在服务端使用。
import crypto from 'node:crypto';

const SALT = 'qingyun.cred.v1';

function appKey() {
  const secret = process.env.APP_SECRET || 'qingyun-local-dev-secret-please-set-APP_SECRET';
  if (!process.env.APP_SECRET && process.env.NODE_ENV === 'production' && !globalThis.__qdWarned) {
    globalThis.__qdWarned = true;
    console.warn('[qingyun] APP_SECRET 未设置，正在使用本地默认密钥；线上请务必在环境变量里设置 APP_SECRET');
  }
  return crypto.scryptSync(secret, SALT, 32);
}

/** 加密访问钥匙：AES-256-GCM，输出 base64(iv|tag|密文) */
export function encryptSecret(plain) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', appKey(), iv);
  const ct = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, ct]).toString('base64');
}

export function decryptSecret(enc) {
  const buf = Buffer.from(String(enc), 'base64');
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const ct = buf.subarray(28);
  const d = crypto.createDecipheriv('aes-256-gcm', appKey(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(ct), d.final()]).toString('utf8');
}

/** 页面只显示掩码：sk-••••••••abcd */
export function maskKey(key) {
  const k = String(key || '');
  if (!k) return 'sk-••••••••';
  return 'sk-••••••••' + k.slice(-4);
}

export function newId(prefix) {
  return prefix + '_' + crypto.randomBytes(9).toString('base64url');
}

export function newToken() {
  return crypto.randomBytes(18).toString('base64url');
}

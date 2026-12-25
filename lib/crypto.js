// 访问钥匙的加解密与随机 ID。只在服务端使用。
import crypto from 'node:crypto';

const SALT = 'qingyun.cred.v1';

const DEV_FALLBACK = 'qingyun-local-dev-secret-please-set-APP_SECRET';

function appKey() {
  const secret = process.env.APP_SECRET;
  // 线上（NODE_ENV=production）没配 APP_SECRET 时直接拒绝：绝不能悄悄用仓库里公开的默认值去加密访问钥匙
  if (!secret && process.env.NODE_ENV === 'production') {
    throw new Error('APP_SECRET 未设置：线上必须在环境变量里配好 APP_SECRET，否则无法安全保存访问钥匙');
  }
  return crypto.scryptSync(secret || DEV_FALLBACK, SALT, 32);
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

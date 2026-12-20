// 匿名会话：一个 httpOnly Cookie 就是「你这个人」。免注册。
import { cookies } from 'next/headers';
import { ApiError } from './http.js';
import { newId } from './crypto.js';

const COOKIE = 'qd_sid';
const MAX_AGE = 60 * 60 * 24 * 180; // 半年

function isHttps() {
  return process.env.NODE_ENV === 'production' && process.env.QD_INSECURE_COOKIE !== '1';
}

/** 取当前会话；没有就新建一个（响应里会种下 Cookie） */
export async function ensureSid() {
  const jar = await cookies();
  let sid = jar.get(COOKIE)?.value;
  if (!sid || sid.length < 10) {
    sid = newId('s');
    jar.set(COOKIE, sid, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: MAX_AGE, secure: isHttps() });
  }
  return sid;
}

/** 必须已有会话，否则 401（前端收到后会先调 /api/me） */
export async function requireSid() {
  const jar = await cookies();
  const sid = jar.get(COOKIE)?.value;
  if (!sid) throw new ApiError(401, 'NO_SESSION', '请刷新一下页面再试');
  return sid;
}

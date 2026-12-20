// 接口层的小工具：统一响应格式 + 可直接给用户看的人话错误
import { NextResponse } from 'next/server';

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function ok(data, init) {
  return NextResponse.json({ ok: true, data }, init);
}

export function fail(err) {
  if (err instanceof ApiError) {
    return NextResponse.json({ ok: false, error: { code: err.code, message: err.message } }, { status: err.status });
  }
  console.error('[qingyun] 未预期的错误:', err && err.stack ? err.stack : err);
  return NextResponse.json(
    { ok: false, error: { code: 'INTERNAL', message: '服务这边出了点小状况，请稍后再试一次' } },
    { status: 500 }
  );
}

/** 包一层 try/catch，所有 route handler 共用 */
export function handle(fn) {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (err) {
      return fail(err);
    }
  };
}

export async function readJson(req) {
  try {
    const body = await req.json();
    return body && typeof body === 'object' ? body : {};
  } catch {
    return {};
  }
}

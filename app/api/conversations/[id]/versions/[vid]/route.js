import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, readJson, ApiError } from '@/lib/http.js';
import { newId } from '@/lib/crypto.js';

export const dynamic = 'force-dynamic';

// GET：拿某一版的完整内容（用来只读预览旧版本）
export const GET = handle(async (req, ctx) => {
  const sid = await requireSid();
  const { id, vid } = await ctx.params;
  const conv = await store.getConversation(sid, id);
  if (!conv) throw new ApiError(404, 'NOT_FOUND', '这条对话已经找不到了');
  const version = await store.getVersion(sid, id, vid);
  if (!version) throw new ApiError(404, 'NOT_FOUND', '这个版本已经找不到了');
  return ok({ version });
});

// POST { action: 'restore' }：把当前产物恢复成这一版（恢复不删除任何版本；会多出一条「恢复到版本 N」的快照）
export const POST = handle(async (req, ctx) => {
  const sid = await requireSid();
  const { id, vid } = await ctx.params;
  const conv = await store.getConversation(sid, id);
  if (!conv) throw new ApiError(404, 'NOT_FOUND', '这条对话已经找不到了');
  const body = await readJson(req);
  if (body.action !== 'restore') throw new ApiError(400, 'BAD_ACTION', '不支持的操作');
  if (conv.phase === 'running' || conv.phase === 'iterating') throw new ApiError(409, 'BUSY', '现在正在做，稍等一下再恢复');
  const version = await store.getVersion(sid, id, vid);
  if (!version || !version.html) throw new ApiError(404, 'NOT_FOUND', '这个版本已经找不到了');
  const meta = { ...(version.meta || {}) };
  // 记一笔「这是从哪一版恢复过来的」，其余验收清单 / 安全检查 / 版本自己的信息都保留
  meta.changeSummary = [`恢复到了版本 ${version.n}（${version.label || '历史版本'}）`];
  meta.diff = null;
  meta.restoredFrom = version.n;
  await store.updateConversation(sid, id, { phase: 'done', html: version.html, meta, error: null, iterRequest: null });
  try {
    await store.addVersion({ id: newId('v'), convId: id, sid, label: `恢复自版本 ${version.n}`, html: version.html, meta, createdAt: Date.now() });
  } catch (e) { console.error('[qingyun] 恢复时记版本失败:', e && e.message ? e.message : e); }
  return ok({ conv: await store.getConversation(sid, id), restoredFrom: version.n });
});

import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { makeZip } from '@/lib/zip.js';

export const dynamic = 'force-dynamic';

function readme(conv) {
  const meta = conv.meta || {};
  const files = (meta.jsxFiles && typeof meta.jsxFiles === 'object') ? Object.keys(meta.jsxFiles) : [];
  const lines = [
    '青云 · AI 创作工坊 —— 工程包',
    '==============================',
    '',
    '这个压缩包里有：',
    '  1) index.html   做好的成品：单个文件，双击就能在浏览器里打开（断网也能用，可以把这一个文件单独发给别人）。',
  ];
  if (files.length) {
    lines.push('  2) React 源码（可读、可改）：');
    files.forEach((f) => lines.push('       - ' + f));
  }
  lines.push('', '给想继续改的人：');
  if (files.length) {
    lines.push('  · 源码是标准的 React 19 组件（函数组件 + Hooks）。改完想重新打成单文件，可以在任意 React 脚手架 / Vite 项目里把 App.jsx 当根组件挂到 #root；');
    lines.push('  · index.html 是它已经打包好的版本（React 运行时已经内联在里面），不依赖网络。');
  } else {
    lines.push('  · 成品就是 index.html 一个文件：样式在 <style> 里、脚本在 <script> 里，直接用文本编辑器打开就能改；');
    lines.push('  · 用户数据都存在浏览器本地（localStorage），不上传任何服务器。');
  }
  lines.push('', '作品：' + (conv.title || '未命名作品'), '导出时间：' + new Date().toISOString().slice(0, 10));
  return lines.join('\r\n');
}

// 下载工程包（.zip）：index.html + React 源码文件（如果有）+ README.txt
export async function GET(_req, ctx) {
  let sid;
  try { sid = await requireSid(); } catch { return Response.json({ ok: false, error: { code: 'NO_SESSION', message: '请刷新一下页面再试' } }, { status: 401 }); }
  const { id } = await ctx.params;
  const conv = await store.getConversation(sid, id);
  if (!conv || !conv.html) return Response.json({ ok: false, error: { code: 'NO_ARTIFACT', message: '还没有可以下载的工程' } }, { status: 404 });
  const meta = conv.meta || {};
  const entries = [];
  const files = (meta.jsxFiles && typeof meta.jsxFiles === 'object') ? meta.jsxFiles : null;
  if (files && Object.keys(files).length) {
    for (const k of Object.keys(files)) entries.push({ name: k, data: String(files[k] || '') });
  }
  entries.push({ name: 'index.html', data: conv.html });
  entries.push({ name: 'README.txt', data: readme(conv) });
  const buf = makeZip(entries);
  const ascii = 'qingyun-project.zip';
  return new Response(buf, {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent('青云工程包.zip')}`,
      'Content-Length': String(buf.length),
      'Cache-Control': 'no-store'
    }
  });
}

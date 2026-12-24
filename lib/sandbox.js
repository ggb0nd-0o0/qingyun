// 服务端沙箱自检：交付前在服务端用无头 DOM（jsdom）真的把生成物跑一遍——
// 执行页面脚本、看有没有运行时报错、页面有没有渲染出内容、主要控件在不在、点一下按钮会不会崩。
// 这不是容器级沙箱（Vercel 上没有），但比「只读代码的静态检查」更进一步：脚本是真的被执行了一遍。
export async function smokeRun(html, kind) {
  const out = { ran: false, ok: false, errors: [], rendered: 0, nodes: 0, controls: 0, clicked: 0, ms: 0 };
  if (!html) return out;
  const t0 = Date.now();
  let dom = null;
  try {
    const { JSDOM, VirtualConsole } = await import('jsdom');
    const vc = new VirtualConsole();
    vc.on('jsdomError', (e) => { const m = String((e && e.message) || e || '').split('\n')[0].slice(0, 160); if (m && out.errors.length < 4) out.errors.push(m); });
    dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://sandbox.qingyun.local/', virtualConsole: vc });
    // 页面脚本 + React 首次渲染给一点时间（最多等 ~400ms，有输出就提前结束）
    const doc = dom.window.document;
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 20));
      const root = doc.getElementById('root');
      const body = doc.body;
      if (!body) continue;
      const text = (body.textContent || '').replace(/\s+/g, ' ').trim();
      if (text.length > 30 && (!root || root.children.length > 0 || root.textContent.trim().length > 0)) break;
    }
    const body = doc.body;
    if (body) {
      out.rendered = (body.textContent || '').replace(/\s+/g, ' ').trim().length;
      out.nodes = body.querySelectorAll('*').length;
      out.controls = body.querySelectorAll('button, [role="button"], a, input, select, textarea').length;
      // 真点一下第一个按钮 / 可点控件，看事件处理有没有崩（不会触发跳转：沙箱里没有导航实现）
      const first = body.querySelector('button, [role="button"]');
      if (first) {
        try { first.click(); out.clicked = 1; await new Promise((r) => setTimeout(r, 30)); } catch (e) { out.errors.push('点击控件时报错：' + String((e && e.message) || e).slice(0, 120)); }
      }
    }
    out.ran = true;
    out.ok = out.errors.length === 0 && out.rendered > 0;
    if (!out.ok && !out.errors.length) out.errors.push(kind === 'doc' ? '页面没有渲染出内容' : '页面跑完后没有可见内容');
  } catch (e) {
    out.errors.push('沙箱启动失败：' + String((e && e.message) || e).slice(0, 140));
  } finally {
    try { if (dom) dom.window.close(); } catch {}
  }
  out.ms = Date.now() - t0;
  return out;
}

// 服务端沙箱自检：交付前在服务端用无头 DOM（jsdom）真的把生成物跑一遍——
// 执行页面脚本、看有没有运行时报错、页面有没有渲染出内容、主要控件在不在、点一下按钮会不会崩。
// 这不是容器级沙箱（Vercel 上没有），但比「只读代码的静态检查」更进一步：脚本是真的被执行了一遍。
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 页面「看得见的字」：去掉 script / style 里的代码文本，避免把整段脚本当成渲染结果 */
function visibleText(doc) {
  const body = doc && doc.body;
  if (!body) return '';
  let out = '';
  const kids = body.children || [];
  for (let i = 0; i < kids.length; i++) {
    const el = kids[i];
    const tag = (el.tagName || '').toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'template') continue;
    out += ' ' + (el.textContent || '');
  }
  return out.replace(/\s+/g, ' ').trim();
}

export async function smokeRun(html, kind) {
  const out = { ran: false, ok: false, errors: [], rendered: 0, nodes: 0, controls: 0, clicked: 0, rootKids: 0, ms: 0 };
  if (!html) return out;
  const t0 = Date.now();
  let dom = null;
  try {
    const { JSDOM, VirtualConsole } = await import('jsdom');
    const vc = new VirtualConsole();
    vc.on('jsdomError', (e) => { const m = String((e && e.message) || e || '').split('\n')[0].slice(0, 160); if (m && out.errors.length < 4) out.errors.push(m); });
    dom = new JSDOM(html, {
      runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://sandbox.qingyun.local/', virtualConsole: vc,
      // 页面里没接住的错误 / console.error 都记下来（React 渲染失败时这里会有线索）
      beforeParse(win) {
        win.addEventListener('error', (e) => { const m = String((e && (e.message || (e.error && e.error.message))) || 'error').slice(0, 160); if (out.errors.length < 4) out.errors.push('页面报错：' + m); });
        win.addEventListener('unhandledrejection', (e) => { const m = String((e && e.reason && (e.reason.message || e.reason)) || 'rejection').slice(0, 160); if (out.errors.length < 4) out.errors.push('未处理的异步错误：' + m); });
        try { const ce = win.console && win.console.error; if (ce) win.console.error = (...a) => { const m = a.map((x) => (x && x.message) || String(x)).join(' ').slice(0, 160); if (out.errors.length < 4) out.errors.push('console.error：' + m); }; } catch {}
      }
    });
    const doc = dom.window.document;
    const root = doc.getElementById('root');
    // 等渲染：React 的 createRoot 是异步调度的，普通页面也会挂 DOMContentLoaded 之后再画；最多等 ~4.5 秒（Vercel 函数冷启动时 React 首次渲染会慢一些），有内容就提前结束
    for (let i = 0; i < 90; i++) {
      await sleep(50);
      const txt = visibleText(doc).length;
      const rootReady = !root || root.children.length > 0 || (root.textContent || '').trim().length > 0;
      if (txt > 20 && rootReady) break;
      if (txt > 20 && !root && i >= 4) break;
    }
    const body = doc.body;
    if (body) {
      out.rootKids = root ? root.children.length : 0;
      out.rendered = visibleText(doc).length;
      out.nodes = body.querySelectorAll('*').length;
      out.controls = body.querySelectorAll('button, [role="button"], a, input, select, textarea').length;
      // 真点一下第一个按钮 / 可点控件，看事件处理有没有崩（不会触发跳转：沙箱里没有导航实现）
      const first = body.querySelector('button, [role="button"]');
      if (first) {
        try { first.click(); out.clicked = 1; await sleep(40); } catch (e) { out.errors.push('点击控件时报错：' + String((e && e.message) || e).slice(0, 120)); }
      }
    }
    out.ran = true;
    out.ok = out.errors.length === 0 && out.rendered > 0;
    if (!out.ok && !out.errors.length) out.errors.push(kind === 'doc' ? '页面没有渲染出内容' : '页面跑完后没有可见内容（脚本可能没跑起来）');
  } catch (e) {
    out.errors.push('沙箱启动失败：' + String((e && e.message) || e).slice(0, 140));
  } finally {
    try { if (dom) dom.window.close(); } catch {}
  }
  out.ms = Date.now() - t0;
  return out;
}

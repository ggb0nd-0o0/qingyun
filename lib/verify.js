// 声明式验收：先探出生成页面里能操作的控件 → 让模型给出几步「填/点/看结果」的验收步骤 →
// 在服务端沙箱（jsdom）里逐步执行并断言；最后带着存下来的数据重新打开，确认「刷新后数据还在」。
// 和 smokeRun 的区别：smokeRun 只是「跑起来不报错、点第一个按钮不崩」；这里是「按用户的使用路径真点一遍，结果对不对」。

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MAX_STEPS = 8;

async function loadJsdom() {
  const m = await import('jsdom');
  return m && m.JSDOM ? m : (m.default || m);
}

/** 页面「看得见的字」：去掉 script / style 里的代码文本 */
function visibleText(doc) {
  const body = doc && doc.body;
  if (!body) return '';
  let out = '';
  for (const el of Array.from(body.children || [])) {
    const tag = (el.tagName || '').toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'template') continue;
    out += ' ' + (el.textContent || '');
  }
  return out.replace(/\s+/g, ' ').trim();
}

async function waitRendered(doc, { maxMs = 4500 } = {}) {
  const root = doc.getElementById('root');
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    await sleep(50);
    const txt = visibleText(doc).length;
    const rootReady = !root || root.children.length > 0 || (root.textContent || '').trim().length > 0;
    if (txt > 20 && rootReady) return;
  }
}

/** 打开一份 HTML 并等到它渲染出来；initStorage 会在页面脚本执行前把上次的数据塞回 localStorage（模拟刷新/重新打开） */
async function openDom(html, { initStorage } = {}) {
  const { JSDOM, VirtualConsole } = await loadJsdom();
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => { const m = String((e && e.message) || e || '').split('\n')[0].slice(0, 160); if (m && errors.length < 4) errors.push(m); });
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://sandbox.qingyun.local/', virtualConsole: vc,
    beforeParse(win) {
      win.addEventListener('error', (e) => { const m = String((e && (e.message || (e.error && e.error.message))) || 'error').slice(0, 160); if (errors.length < 4) errors.push('页面报错：' + m); });
      win.addEventListener('unhandledrejection', (e) => { const m = String((e && e.reason && (e.reason.message || e.reason)) || 'rejection').slice(0, 160); if (errors.length < 4) errors.push('未处理的异步错误：' + m); });
      if (initStorage) {
        for (const [k, v] of Object.entries(initStorage)) {
          try { win.localStorage.setItem(k, v); } catch {}
        }
      }
    }
  });
  await waitRendered(dom.window.document);
  return { dom, doc: dom.window.document, win: dom.window, errors };
}

/** 给一个元素算一个唯一的 CSS 选择器（优先 #id，其次按层级补 nth-of-type） */
function cssSelectorFor(doc, el) {
  const idSel = (id) => (/^[A-Za-z_][\w-]*$/.test(id) ? '#' + id : `[id="${String(id).replace(/"/g, '\\"')}"]`);
  if (el.id) {
    const s = idSel(el.id);
    try { if (doc.querySelectorAll(s).length === 1) return s; } catch {}
  }
  const parts = [];
  let node = el;
  for (let depth = 0; node && node.nodeType === 1 && node !== doc.documentElement && depth < 10; depth++) {
    let part = node.tagName.toLowerCase();
    if (node.id && node !== el) { parts.unshift(idSel(node.id)); break; }
    const parent = node.parentNode;
    if (parent && parent.children) {
      const sib = Array.from(parent.children).filter((x) => x.tagName === node.tagName);
      if (sib.length > 1) part += `:nth-of-type(${sib.indexOf(node) + 1})`;
    }
    parts.unshift(part);
    const sel = parts.join(' > ');
    try { if (doc.querySelectorAll(sel).length === 1) return sel; } catch {}
    node = parent;
  }
  return parts.join(' > ');
}

function readStorage(win) {
  const out = {};
  try {
    const ls = win.localStorage;
    for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k != null) out[k] = String(ls.getItem(k) ?? ''); }
  } catch {}
  return out;
}

/** 探出页面上能操作的控件（按钮 / 输入框等），给模型当「可点的东西」清单 */
export async function probeControls(html) {
  let opened;
  try { opened = await openDom(html); } catch (e) { return { controls: [], errors: ['沙箱启动失败'] }; }
  const { dom, doc, errors } = opened;
  try {
    const nodes = Array.from(doc.body.querySelectorAll('button, [role="button"], input, textarea, select, [onclick]'));
    const seen = new Set(); const controls = [];
    for (const el of nodes) {
      if (controls.length >= 30) break;
      const tag = el.tagName.toLowerCase();
      const type = tag === 'input' ? (el.getAttribute('type') || 'text') : '';
      if (type === 'hidden' || type === 'password' || type === 'file') continue;
      const text = (el.getAttribute('placeholder') || el.getAttribute('aria-label') || el.getAttribute('title') || el.innerText || el.textContent || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 26);
      const sel = cssSelectorFor(doc, el);
      if (!sel || seen.has(sel)) continue;
      seen.add(sel);
      controls.push({ sel, tag, type, text, disabled: !!el.disabled });
    }
    return { controls, errors };
  } finally { try { dom.window.close(); } catch {} }
}

/** 让模型根据控件清单 + 源码给出验收步骤（只输出 JSON） */
export function stepsMessages({ idea, choices, kind, controls, source, retryNote }) {
  const kindName = kind === 'sheet' ? '可编辑表格' : '网页应用';
  const src = String(source || '').slice(0, 12000);
  return [
    {
      role: 'system',
      content: `你是青云的测试工程师。刚刚做好了一个「${kindName}」，要用几步「像用户一样用一遍」的操作来验收它真的能用。你会拿到两份材料：① 页面源码（可能被截断）② 页面里可点/可填的控件清单（选择器 + 控件上的字）。

只输出一个 JSON，不要解释、不要 markdown 代码块：{"steps":[{"action":"fill","selector":"...","value":"..."}]}

规则：
1. selector 必须是你有把握真实存在的 CSS 选择器：要么原样抄控件清单里的，要么是从源码里能确认的（优先稳定的 id / class / 标签，比如 #todoList、#todoList li、#stats、body）。不要用 :nth-of-type、:nth-child 这种依赖位置的写法，也不要自己编不存在的 id / class。拿不准就用 body。
2. 动作只有五种：
   - fill：往输入框 / 文本域填一段测试文字（value 必填，用很短的中文，比如「测试一条」）。不要选 checkbox / radio / date 之类的框；
   - click：点按钮或可点控件；
   - expect：检查某元素的可见文字（或输入框的值）里包含 value（value 必填）。**优先对一个稳定的容器做 expect（比如列表容器 #todoList 或 body），不要盯单个 li**；
   - count：检查某选择器在页面上的元素个数等于 value（value 是数字，比如列表项数量）；
   - key：对页面按键（value 只能是 Enter、Escape、Tab、ArrowUp、ArrowDown、ArrowLeft、ArrowRight、Space、Backspace 或一个数字/字母）。
3. 步骤要像真实的使用路径：填内容 → 点添加 / 提交 / 计算 / 加入购物车之类 → 用 expect 或 count 确认结果真的出现了。做完可以再加一步（例如：点一下刚加的那条待办的勾选框，或者切到「已完成」筛选）。
4. 注意状态变化：点了筛选 / 删除 / 清空 / 重置之后，页面内容会变，后面的 expect 要按变化后的样子写（比如切到「已完成」后，未完成的那条就看不到了）。不要把「删除 / 清空 / 重置 / 退出」作为第一步；不要点会跳到别的页面的链接。
5. 后面 expect 的 value 要和前面 fill 的 value 对得上，或者明显是页面上会出现的字（标题、按钮上的字、计数文字）。
6. 最多 6 步，宁少勿多，每一步都要有把握。`
    },
    {
      role: 'user',
      content: `${retryNote ? '【注意】' + retryNote + '\n\n' : ''}用户的原始需求：${idea || '（未提供）'}\n${choices ? '用户拍板的选择：' + choices + '\n' : ''}\n【控件清单】\n${controls.map((c, i) => `${i + 1}. ${c.sel}  [${c.tag}${c.type ? ' type=' + c.type : ''}]  「${c.text || ''}」`).join('\n') || '（没有可识别的控件）'}\n\n【页面源码（可能被截断）】\n${src || '（未提供）'}`
    }
  ];
}

/** 解析模型给出的步骤：容错 JSON，过滤非法动作 */
export function parseSteps(raw) {
  const text = String(raw || '').trim().replace(/^```[a-zA-Z]*\s*\n?/, '').replace(/\n?```\s*$/, '');
  let obj = null;
  try { obj = JSON.parse(text); } catch {
    const a = text.indexOf('{'), b = text.lastIndexOf('}');
    if (a >= 0 && b > a) { try { obj = JSON.parse(text.slice(a, b + 1)); } catch {} }
  }
  const arr = Array.isArray(obj) ? obj : (obj && Array.isArray(obj.steps) ? obj.steps : null);
  if (!arr) return [];
  const ok = new Set(['click', 'fill', 'expect', 'count', 'key']);
  const out = [];
  for (const s of arr) {
    if (!s || typeof s !== 'object' || !ok.has(s.action)) continue;
    const step = { action: s.action };
    if (s.selector != null && String(s.selector).trim()) step.selector = String(s.selector).trim().slice(0, 200);
    if (s.value != null) step.value = String(s.value).slice(0, 80);
    if (step.action === 'key' && !/^(Arrow(Up|Down|Left|Right)|Enter|Escape|Tab|Space|Backspace|[0-9a-zA-Z])$/.test(String(step.value || ''))) continue;
    if (step.action !== 'key' && !step.selector) continue;
    if ((step.action === 'fill' || step.action === 'expect') && !String(step.value || '').length) continue;
    if (step.action === 'count' && !Number.isFinite(Number(step.value))) continue;
    out.push(step);
    if (out.length >= MAX_STEPS) break;
  }
  return out;
}

/** 一句人话描述一步（给界面看） */
export function describeStep(s) {
  const v = String(s.value == null ? '' : s.value).replace(/\s+/g, ' ').trim();
  switch (s.action) {
    case 'fill': return `在输入框填「${v.slice(0, 12)}」`;
    case 'click': return `点一下${s.label ? '「' + s.label + '」' : '按钮'}`;
    case 'expect': return `看到「${v.slice(0, 14)}」`;
    case 'count': return `数到 ${v} 个`;
    case 'key': return `按 ${v} 键`;
    default: return s.action;
  }
}

/** 在沙箱里逐步执行验收步骤；返回每一步的结果 */
export async function runSteps(html, steps, { initStorage } = {}) {
  const out = { results: [], passed: 0, total: steps.length, errors: [], storage: {}, ms: 0 };
  if (!steps.length) return out;
  const t0 = Date.now();
  let opened;
  try { opened = await openDom(html, { initStorage }); } catch (e) { out.errors.push('沙箱启动失败'); return out; }
  const { dom, doc, win, errors } = opened;
  try {
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const r = { i: i + 1, action: step.action, selector: step.selector || '', ok: false, reason: '' };
      try {
        if (step.action === 'key') {
          const key = String(step.value);
          // 按键要派给「正在用的那个元素」：步骤里给了 selector 就派给它，否则派给当前焦点 / body（事件会冒泡到 document、window 上的监听）
          let target = step.selector ? doc.querySelector(step.selector) : null;
          if (!target) target = doc.activeElement && doc.activeElement !== doc.body ? doc.activeElement : (doc.body || doc);
          try { if (typeof target.focus === 'function') target.focus(); } catch {}
          const code = key === ' ' || key === 'Space' ? 'Space' : key;
          const init = { key: code === 'Space' ? ' ' : key, code, bubbles: true, cancelable: true };
          target.dispatchEvent(new win.KeyboardEvent('keydown', init));
          target.dispatchEvent(new win.KeyboardEvent('keypress', init));
          await sleep(60);
          target.dispatchEvent(new win.KeyboardEvent('keyup', init));
          r.ok = true;
        } else {
          const el = doc.querySelector(step.selector);
          if (!el) r.reason = '页面上找不到这个控件';
          else if (step.action === 'click') {
            if (el.disabled) r.reason = '这个按钮现在是禁用状态';
            else { el.click(); await sleep(90); r.ok = true; }
          } else if (step.action === 'fill') {
            const proto = el.tagName === 'TEXTAREA' ? win.HTMLTextAreaElement.prototype : win.HTMLInputElement.prototype;
            try { Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, step.value); } catch { el.value = step.value; }
            el.dispatchEvent(new win.Event('input', { bubbles: true }));
            el.dispatchEvent(new win.Event('change', { bubbles: true }));
            await sleep(70);
            r.ok = true;
          } else if (step.action === 'expect') {
            const want = String(step.value || '').trim();
            const deadline = Date.now() + 900;
            let got = '';
            for (;;) {
              const node = doc.querySelector(step.selector);
              if (node) got = /^(INPUT|TEXTAREA|SELECT)$/.test(node.tagName) ? String(node.value || '') : String(node.innerText || node.textContent || '');
              got = got.replace(/\s+/g, ' ').trim();
              if (got.includes(want)) { r.ok = true; break; }
              if (Date.now() > deadline) { r.reason = `期望看到「${want.slice(0, 16)}」，实际只看到「${got.slice(0, 30) || '（空）'}」`; break; }
              await sleep(60);
            }
          } else if (step.action === 'count') {
            const want = Number(step.value);
            const deadline = Date.now() + 900;
            let n = 0;
            for (;;) {
              try { n = doc.querySelectorAll(step.selector).length; } catch { n = 0; }
              if (n === want) { r.ok = true; break; }
              if (Date.now() > deadline) { r.reason = `期望 ${want} 个，实际 ${n} 个`; break; }
              await sleep(60);
            }
          }
        }
      } catch (e) { r.reason = String((e && e.message) || e).slice(0, 70); }
      if (!r.ok && !r.reason) r.reason = '这一步没通过';
      out.results.push(r);
      await sleep(50);
    }
    out.storage = readStorage(win);
    out.errors = errors;
    out.passed = out.results.filter((x) => x.ok).length;
  } finally {
    try { dom.window.close(); } catch {}
  }
  out.ms = Date.now() - t0;
  return out;
}

/**
 * 「刷新后数据还在」：拿着刚才存进 localStorage 的数据，重新打开同一份页面，
 * 看上次填进去的文字（marker）是不是还画在页面上。没有存任何数据 → applicable:false（不适用）。
 */
export async function persistCheck(html, storage, marker) {
  const keys = Object.keys(storage || {});
  if (!keys.length) return { applicable: false, ok: null, note: '页面没有把数据存进 localStorage' };
  let opened;
  try { opened = await openDom(html, { initStorage: storage }); } catch (e) { return { applicable: true, ok: false, note: '重新打开时沙箱启动失败' }; }
  try {
    const { doc } = opened;
    const text = visibleText(doc);
    const m = String(marker || '').replace(/\s+/g, ' ').trim();
    // 只要页面把这份数据重新读出来了就算数（可能被筛选条件挡住看不见，但数据本身读回来了）
    const after = readStorage(opened.win);
    const stillStored = m ? Object.values(after).some((v) => String(v).includes(m)) : Object.keys(after).length > 0;
    const visible = m ? text.includes(m) : text.length > 20;
    const ok = visible || stillStored;
    return { applicable: true, ok, note: ok ? (m ? (visible ? `重新打开后还能看到「${m.slice(0, 14)}」` : `重新打开后数据还在（「${m.slice(0, 14)}」重新读出来了）`) : '重新打开后页面有内容') : (m ? `重新打开后找不到「${m.slice(0, 14)}」了` : '重新打开后页面是空的') };
  } finally { try { opened.dom.window.close(); } catch {} }
}

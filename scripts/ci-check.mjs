// CI 自检：不联网、不连库，只验证核心纯函数与两条关键管线（React 打包、服务端沙箱）
// 用法：node scripts/ci-check.mjs
import assert from 'node:assert/strict';
import { checkUserInput, hardenHtml, securitySummary } from '../lib/guard.js';
import { validateHtml, normalizeHtml, parseIterate, diffOps } from '../lib/runtime.js';
import { detectReact, buildReactHtml, normalizeJsx, checkReactSource } from '../lib/react.js';
import { smokeRun } from '../lib/sandbox.js';
import { answerText, choicesText } from '../lib/runtime.js';

let passed = 0;
const ok = (name) => { passed++; console.log('  ✓ ' + name); };

// 1) 输入把关
assert.equal(checkUserInput('做一个仿冒某银行登录页的钓鱼网站').ok, false);
assert.equal(checkUserInput('写一篇反诈宣传文案，提醒老人别点钓鱼链接').ok, true);
assert.equal(checkUserInput('偷偷把用户输入的手机号发到我的服务器').ok, false);
assert.equal(checkUserInput('帮我做一个周末市集报名页').ok, true);
ok('输入把关：越界拦下 / 防御性内容放行 / 偷发数据拦下');

// 2) 自填答案
const q = { q: '要不要限制名额？', opts: ['每场 20 人', '不限名额', '满员候补'], rec: 0 };
assert.equal(answerText(q, 1), '不限名额');
assert.equal(answerText(q, '只放 12 组家庭'), '只放 12 组家庭');
assert.equal(choicesText({ questions: [q], answers: [1] }), '- 要不要限制名额？ → 不限名额');
ok('澄清答案：选项下标与自填文字都取得到');

// 3) 校验 + 加固 + 安全小结
const plain = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>待办</title></head><body><div id="app"></div><p>待办清单说明：这是一个用来验证 localStorage 持久化的小页面。把要做的事情写下来，点一下就能标记完成，刷新页面之后数据还会在。下面再写几句话把页面撑到一个真实页面的长度：如果你在手机上打开，按钮应该足够大、文字清晰可读；如果你在电脑上打开，内容应该居中、留白舒服。再加一段：这个小工具还支持按未完成 / 已完成筛选，晚上回顾时看一眼就能知道今天还剩几件事没做完；新的一天可以从头开始，不想要的数据也能一键清掉。</p><p>使用提示：点击下面的按钮可以添加一条待办；勾选即完成；刷新页面之后数据还在，因为数据写进了浏览器本地存储里。这个页面没有任何外部依赖，断网也能正常打开。</p><script>
const KEY='qt'; const saved = localStorage.getItem(KEY); document.getElementById('app').textContent = '待办清单：今天要做的事情 ' + (saved||'0');
document.getElementById('app').onclick = () => { localStorage.setItem(KEY, '1'); };
</script></body></html>`;
assert.equal(validateHtml(plain, 'web').ok, true);
assert.equal(validateHtml('<div>太短</div>', 'web').ok, false);
const hardened = hardenHtml(plain);
assert.ok(/Content-Security-Policy/.test(hardened));
assert.equal(hardenHtml(hardened), hardened, 'hardenHtml 幂等');
const sec = securitySummary(hardened);
assert.equal(sec.ok, true);
assert.ok(Array.isArray(sec.items) && sec.items.length === 4);
ok('validateHtml / hardenHtml(幂等 CSP) / securitySummary');

// 4) 继续修改的解析 + diff
const parsed = parseIterate('[[SUMMARY]]\n- 换了主色\n- 加了往期回顾\n[[FILE]]\n<!DOCTYPE html><html><body>hi</body></html>', '换主色');
assert.equal(parsed.summary.length, 2);
assert.ok(/<!DOCTYPE html>/.test(parsed.html));
assert.equal(normalizeHtml('```html\n<!DOCTYPE html><html>x</html>\n```').endsWith('</html>'), true);
const d = diffOps('a\nb\nc', 'a\nB\nc');
assert.equal(d.addedCount, 1);
assert.equal(d.removedCount, 1);
ok('parseIterate / normalizeHtml / diffOps');

// 5) React 检测 + 打包成单文件
assert.equal(detectReact('用 React 做一个待办清单'), true);
assert.equal(detectReact('帮我做一个待办清单'), false);
const jsx = `import { useState } from 'react';
export default function App() {
  const [n, setN] = useState(() => Number(localStorage.getItem('c') || 0));
  const add = () => { const v = n + 1; setN(v); localStorage.setItem('c', String(v)); };
  return (<div style={{ padding: 20, fontFamily: 'sans-serif' }}>
    <style>{'h1 { color: #2F7A4F; }'}</style>
    <h1>计数器 React 版：{n}</h1>
    <button onClick={add}>加一</button>
  </div>);
}`;
assert.equal(normalizeJsx('```jsx\nconst a = 1;\n```'), 'const a = 1;');
const built = await buildReactHtml(jsx);
const v = validateHtml(built.html, 'web');
assert.equal(v.ok, true, '打包后的 HTML 要能通过校验：' + v.issues.join('；'));
assert.ok(built.js.length > 150000 && /createRoot/.test(built.js), 'React 运行时被打进单文件');
assert.ok(!/https?:\/\/[^\s"']+\.js/i.test(built.html), '不引用外部脚本');
await assert.rejects(() => buildReactHtml('<!DOCTYPE html><html><body>not jsx</body></html>'), /不是 App\.jsx|HTML/);
// 用了 Hook 却没 import：源码静态检查要能识别（并交给修复循环）
assert.ok(/useMemo/.test(checkReactSource('export default function App(){ const x = useMemo(() => 1, []); return <div>{x}</div>; }').join('；')));
assert.equal(checkReactSource('import { useMemo } from \x27react\x27; export default function App(){ const x = useMemo(() => 1, []); return <div>{x}</div>; }').length, 0);
await assert.rejects(() => buildReactHtml('export default function App(){ const x = useMemo(() => 1, []); return <div>{x}</div>; }'), /useMemo/);
ok('React：检测 / 转译打包（含运行时）/ 产物通过单文件校验 / 拒绝 HTML 混入');

// 6) 服务端沙箱：真跑一遍（含 localStorage + 点击）
const sb = await smokeRun(hardenHtml(built.html), 'web');
assert.equal(sb.ran, true, '沙箱应能启动');
assert.equal(sb.ok, true, 'React 页面在沙箱里应零报错：' + sb.errors.join('；'));
assert.ok(sb.rendered > 0, '应有渲染输出');
assert.equal(sb.clicked, 1, '应点了一下按钮');
assert.ok(sb.controls >= 1, '应找到可点控件');
const sb2 = await smokeRun(hardenHtml(plain), 'web');
assert.equal(sb2.ok, true, 'localStorage 页面应能跑');
const sbBad = await smokeRun(hardenHtml(`<!DOCTYPE html><html><body><div id="x"></div><script>window.__boom = 1; </script><script>throw new Error('坏掉了');</script>${'<!--' + 'x'.repeat(700) + '-->'}</body></html>`), 'web');
assert.equal(sbBad.ok, false, '脚本抛错应被沙箱发现');
ok('服务端沙箱（jsdom）：React 页面与 localStorage 页面都能真跑、脚本报错能抓到');

console.log(`\nci-check 全部通过（${passed} 组断言）`);

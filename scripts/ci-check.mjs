// CI 自检：不联网、不连库，只验证核心纯函数与两条关键管线（React 打包、服务端沙箱）
// 用法：node scripts/ci-check.mjs
import assert from 'node:assert/strict';
import { checkUserInput, hardenHtml, securitySummary } from '../lib/guard.js';
import { validateHtml, normalizeHtml, parseIterate, diffOps } from '../lib/runtime.js';
import { detectReact, buildReactHtml, normalizeJsx, checkReactSource, parseJsxFiles, mergeJsxFiles, filesPrompt } from '../lib/react.js';
import { makeZip, zipEntries, crc32 } from '../lib/zip.js';
import { smokeRun } from '../lib/sandbox.js';
import { probeControls, stepsMessages, parseSteps, runSteps, persistCheck } from '../lib/verify.js';
import { answerText, choicesText, featuresPicked, featuresText } from '../lib/runtime.js';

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

// 7) 声明式验收：探控件 → 解析步骤 → 在沙箱里逐步执行 → 模拟刷新验证 localStorage 数据还在
const todoPage = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>待办清单</title></head><body>
<h1>待办清单</h1><p>把要做的事写下来，点一下就能标记完成；刷新页面之后数据还会在。下面再写几句把页面撑到真实页面的长度：手机和电脑都能看，按钮够大，文字清晰可读，留白舒服。</p>
<input id="new" type="text" placeholder="要做什么"><button id="add">添加</button>
<ul id="list"></ul><p id="count"></p>
<script>
const KEY = 'ci_todos'; let items = []; try { items = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) {}
function render() { document.getElementById('list').innerHTML = items.map((t) => '<li>' + t + '</li>').join(''); document.getElementById('count').textContent = '共 ' + items.length + ' 条'; }
document.getElementById('add').onclick = () => { const v = document.getElementById('new').value.trim(); if (!v) return; items.push(v); localStorage.setItem(KEY, JSON.stringify(items)); render(); };
render();
</script></body></html>`;
const probe = await probeControls(todoPage);
assert.ok(probe.controls.some((c) => c.sel === '#new' && c.tag === 'input'), '应探到输入框');
assert.ok(probe.controls.some((c) => c.sel === '#add' && /添加/.test(c.text)), '应探到添加按钮');
const msgsSteps = stepsMessages({ idea: '待办', kind: 'web', controls: probe.controls });
assert.ok(msgsSteps[1].content.includes('#add'), '步骤提示里带控件清单');
assert.ok(msgsSteps[0].content.includes('"steps"'));
const parsedSteps = parseSteps('```json\n{"steps":[{"action":"fill","selector":"#new","value":"测试一条"},{"action":"click","selector":"#add"},{"action":"expect","selector":"#list","value":"测试一条"},{"action":"count","selector":"#list li","value":1},{"action":"bogus","selector":"#x"},{"action":"click"}]}\n```');
assert.equal(parsedSteps.length, 4, '非法步骤应被过滤（bogus 与缺 selector 的）');
const runOk = await runSteps(todoPage, parsedSteps);
assert.equal(runOk.total, 4);
assert.equal(runOk.passed, 4, '四步都应通过：' + JSON.stringify(runOk.results.filter((r) => !r.ok)));
assert.ok(runOk.storage.ci_todos && /测试一条/.test(runOk.storage.ci_todos), '数据应进了 localStorage');
const pc = await persistCheck(todoPage, runOk.storage, '测试一条');
assert.equal(pc.applicable, true);
assert.equal(pc.ok, true, '带着数据重新打开，内容应该还在');
const badSteps = parseSteps(JSON.stringify({ steps: [{ action: 'click', selector: '#nope' }, { action: 'expect', selector: '#list', value: '不会出现' }] }));
const runBad = await runSteps(todoPage, badSteps);
assert.equal(runBad.passed, 0, '找不到元素 / 断言失败都应判不过');
assert.ok(runBad.results[0].reason.includes('找不到'));
const plainPage = hardenHtml('<!DOCTYPE html><html><body><p>计数器页面：点下面的按钮数字会加一，这个页面不需要保存数据，也不写 localStorage。多写几句话让页面看起来像一个真实页面。</p><button id="b">点我</button><p id="o">0</p><script>let n=0;document.getElementById("b").onclick=()=>{n++;document.getElementById("o").textContent=String(n);};<\/script></body></html>');
const noStore = await runSteps(plainPage, [{ action: 'click', selector: '#b' }, { action: 'expect', selector: '#o', value: '1' }]);
assert.equal(noStore.passed, 2, '点击 + 断言也应通过：' + JSON.stringify(noStore.results));
const pc2 = await persistCheck(plainPage, noStore.storage, '1');
assert.equal(pc2.applicable, false, '没存数据的页面应判「不适用」');
ok('声明式验收：探控件 / 过滤非法步骤 / 四步真跑通过 / 刷新后数据还在 / 失败步骤如实判不过');
// 键盘动作：key 步骤要派给步骤里指定的元素（输入框自己监听 keydown 的 Enter 也要能触发）
const kbPage = `<!DOCTYPE html><html><body><p>回车添加小页面：在输入框里按回车，下面会多出一条记录。多写几句让页面像一个真实页面，文字足够长，手机和电脑都能看。</p><input id="f" type="text" placeholder="输入后按回车"><ul id="ul"></ul><script>
document.getElementById('f').addEventListener('keydown', function (e) { if (e.key === 'Enter' && this.value.trim()) { var li = document.createElement('li'); li.textContent = this.value.trim(); document.getElementById('ul').appendChild(li); this.value = ''; } });
<\/script></body></html>`;
const kbRun = await runSteps(kbPage, [{ action: 'fill', selector: '#f', value: '测试回车' }, { action: 'key', selector: '#f', value: 'Enter' }, { action: 'expect', selector: '#ul', value: '测试回车' }]);
assert.equal(kbRun.passed, 3, '回车添加应通过：' + JSON.stringify(kbRun.results));
ok('键盘动作：key 步骤派给指定输入框（Enter 触发它自己的监听）');


// 8) 多文件 React 工程：解析 [[FILE:路径]] → 跨文件 import 打包 → 静态检查（缺文件 / 乱 import）
const multiRaw = `[[FILE:App.jsx]]
import { useMemo, useState } from 'react';
import Row from './components/Row';
export default function App() { const [n, setN] = useState(1); const d = useMemo(() => n * 2, [n]); return (<div><button onClick={() => setN(n + 1)}>加一</button><Row v={d} /></div>); }
[[FILE:components/Row.jsx]]
import React from 'react';
export default function Row({ v }) { return <p>翻倍后：{v}</p>; }
`;
const pf = parseJsxFiles(multiRaw);
assert.equal(pf.multi, true);
assert.deepEqual(Object.keys(pf.files).sort(), ['App.jsx', 'components/Row.jsx']);
const one = parseJsxFiles('```jsx\nimport { useState } from \'react\';\nexport default function App(){ return <div>hi</div>; }\n```');
assert.equal(one.multi, false);
assert.deepEqual(Object.keys(one.files), ['App.jsx']);
const multiBuilt = await buildReactHtml(pf.files);
assert.equal(validateHtml(multiBuilt.html, 'web').ok, true);
assert.ok(multiBuilt.js.includes('翻倍后'), '子组件被打进同一个包');
const sbMulti = await smokeRun(hardenHtml(multiBuilt.html), 'web');
assert.equal(sbMulti.ok, true, '多文件 React 能在沙箱里跑：' + sbMulti.errors.join('；'));
assert.ok(sbMulti.rendered > 0);
// 合并：模型只回了 App.jsx（没带标记）→ 视为整体重写；带了标记 → 覆盖同名文件、保留其它
const merged1 = mergeJsxFiles(pf.files, parseJsxFiles('export default function App(){ return <div>whole</div>; }'));
assert.deepEqual(Object.keys(merged1), ['App.jsx']);
const merged2 = mergeJsxFiles(pf.files, parseJsxFiles('[[FILE:components/Row.jsx]]\nimport React from \'react\';\nexport default function Row(){ return <b>新行</b>; }\n'));
assert.deepEqual(Object.keys(merged2).sort(), ['App.jsx', 'components/Row.jsx']);
assert.ok(merged2['components/Row.jsx'].includes('新行') && merged2['App.jsx'].includes('Row'));
// 静态检查：相对 import 找不到文件 / import 了别的包 / App.jsx 没 export default
assert.ok(checkReactSource({ 'App.jsx': pf.files['App.jsx'] }).some((x) => /找不到对应文件/.test(x)));
assert.ok(checkReactSource({ 'App.jsx': "import axios from 'axios'; export default function App(){ return <div/>; }" }).some((x) => /不允许的模块/.test(x)));
assert.ok(checkReactSource({ 'App.jsx': "import React from 'react'; export default function App(){ return <div/>; }", 'components/X.jsx': "export default function X(){ return <i/>; }" }).length === 0);
assert.ok(filesPrompt(pf.files).includes('[[FILE:components/Row.jsx]]'));
ok('多文件 React：解析标记 / 跨文件 import 打包并沙箱实跑 / 合并规则 / 缺文件与乱 import 能查出来');

// 9) ZIP 工程包：标准 zip（能读回目录、crc 对得上、内容不丢）
const zip = makeZip([{ name: 'App.jsx', data: 'export default function App(){ return <div/>; }' }, { name: 'components/Row.jsx', data: 'hello 你好' }, { name: 'index.html', data: '<!DOCTYPE html><html></html>' }]);
assert.equal(zip.readUInt32LE(0), 0x04034b50);
const zent = zipEntries(zip);
assert.deepEqual(zent.map((z) => z.name), ['App.jsx', 'components/Row.jsx', 'index.html']);
assert.equal(zent[1].size, Buffer.byteLength('hello 你好'));
assert.equal(zent[1].crc, crc32(Buffer.from('hello 你好')));
assert.equal(crc32(Buffer.from('123456789')), 0xCBF43926, '标准 CRC32 校验值');
const nlen = zip.readUInt16LE(26);
const first = zip.slice(30 + nlen, 30 + nlen + zip.readUInt32LE(18)).toString('utf8');
assert.ok(first.includes('export default function App'));
ok('ZIP 工程包：目录 / UTF-8 文件名 / CRC32 / 内容读得回来');

// 10) 生成前的功能清单：勾了的写进提示词，没勾的不算数
const convF = { meta: { features: [{ t: '数据保存在本机，刷新不丢' }, { t: '手机上也要好用' }, { t: '可以按状态筛选' }], featuresPicked: ['数据保存在本机，刷新不丢', '可以按状态筛选'] } };
assert.deepEqual(featuresPicked(convF), ['数据保存在本机，刷新不丢', '可以按状态筛选']);
assert.ok(featuresText(convF).includes('1. 数据保存在本机，刷新不丢') && !featuresText(convF).includes('手机上也要好用'));
assert.deepEqual(featuresPicked({ meta: { features: convF.meta.features, featuresPicked: [] } }), [], '全部取消勾选时一条都不给');
assert.deepEqual(featuresPicked({ meta: { features: convF.meta.features } }), ['数据保存在本机，刷新不丢', '手机上也要好用', '可以按状态筛选'], '没有 featuresPicked 时默认全选');
ok('功能清单：勾选结果决定写进提示词的内容');

// 11) 模型调用：用户点「停下」→ 应当报「已取消」（ABORT），不能误判成「连不上模型服务」（NETWORK）；
//     超时 → TIMEOUT。用本机一个「接了请求但永远不回」的小服务模拟，不联网。
const { chat: chatApi, LlmError, assertSafeBaseUrl } = await import('../lib/llm.js');
// 本地小服务是 http://127.0.0.1，正常会被「只允许公网 https」拦下；这里显式放开（仅测试用）
process.env.QD_ALLOW_INSECURE_BASE = '1';
const http = await import('node:http');
const mute = http.createServer(() => { /* 故意不回应 */ });
await new Promise((r) => mute.listen(0, '127.0.0.1', r));
const murl = `http://127.0.0.1:${mute.address().port}/v1`;
const mk = () => ({ baseUrl: murl, apiKey: 'k', model: 'm', messages: [{ role: 'user', content: 'hi' }] });
const ac1 = new AbortController();
setTimeout(() => ac1.abort(), 150);
let e1 = null; try { await chatApi({ ...mk(), maxTokens: 10, timeoutMs: 5000, signal: ac1.signal }); } catch (e) { e1 = e; }
assert.ok(e1 instanceof LlmError, '应当抛 LlmError');
assert.equal(e1.code, 'ABORT', '用户取消应归类为 ABORT（实际：' + e1.code + ' ' + e1.human + '）');
let e2 = null; try { await chatApi({ ...mk(), maxTokens: 10, timeoutMs: 250 }); } catch (e) { e2 = e; }
assert.equal(e2 && e2.code, 'TIMEOUT', '超过时限应归类为 TIMEOUT（实际：' + (e2 && e2.code) + '）');
assert.ok(/秒没回应/.test(e2.human || ''), '超时的人话提示应保留');
mute.close();
delete process.env.QD_ALLOW_INSECURE_BASE;
ok('模型调用：用户点停下 → ABORT（不会误判成断网）；超时 → TIMEOUT');
// 安全：模型服务地址白名单（防 SSRF）——内网 / 本机 / 云元数据 / 非 https 一律拒绝，公网 https 放行
const blocked = async (u) => { try { await assertSafeBaseUrl(u); return false; } catch (e) { return e.code === 'BAD_URL'; } };
for (const bad of ['http://api.deepseek.com/v1', 'http://127.0.0.1:11434/v1', 'https://127.0.0.1/v1', 'https://localhost/v1', 'https://169.254.169.254/latest/meta-data', 'https://10.0.0.5/v1', 'https://192.168.1.1/v1', 'https://172.20.1.1/v1', 'https://[::1]/v1', 'https://metadata.google.internal/computeMetadata/v1', 'https://foo.internal/v1', 'https://100.100.100.200/v1']) {
  assert.equal(await blocked(bad), true, '应拦下：' + bad);
}
assert.equal(await assertSafeBaseUrl('https://1.1.1.1/v1'), 'https://1.1.1.1/v1', '公网 https 放行');
assert.equal(await assertSafeBaseUrl('api.deepseek.com'), 'https://api.deepseek.com/v1', '没写协议的自动补 https 再判断');
ok('模型服务地址白名单：内网 / 本机 / 云元数据 / http 都拦下，公网 https 放行');


// 12) 预览部署不启用平台临时默认钥匙（预览环境没有持久配额库，不能让预览绕过每日额度）
{
  const { getBuiltinCredential } = await import('../lib/flow.js');
  const prevMock = process.env.QD_TEST_LLM;
  process.env.QD_TEST_LLM = 'mock';
  assert.ok(getBuiltinCredential(), '正常情况（mock）应能拿到临时默认模型');
  process.env.VERCEL_ENV = 'preview';
  assert.equal(getBuiltinCredential(), null, '预览部署应不启用平台临时默认钥匙');
  delete process.env.VERCEL_ENV;
  if (prevMock === undefined) delete process.env.QD_TEST_LLM; else process.env.QD_TEST_LLM = prevMock;
  ok('预览部署（VERCEL_ENV=preview）不启用平台临时默认钥匙');
}

console.log(`\nci-check 全部通过（${passed} 组断言）`);

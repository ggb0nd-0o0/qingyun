// 仅用于本地验证流水线的假模型（环境变量 QD_TEST_LLM=mock 时生效），不随界面出现。
import { SAMPLE_V2 } from './sample.js';

const FILES = {
  web: `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>我的小工具</title>
<style>body{margin:0;font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;background:#F7F4EC;color:#22251F;line-height:1.6}
.wrap{max-width:640px;margin:0 auto;padding:32px 18px}h1{font-family:Georgia,"Songti SC",serif;font-size:30px;margin:0 0 6px}p.sub{color:#6E7268;margin:0 0 18px}
.row{display:flex;gap:8px}input{flex:1;border:1px solid #DCE3D6;border-radius:10px;padding:10px 12px;font:inherit}
button{background:#2F7A4F;color:#fff;border:0;border-radius:10px;padding:10px 16px;font:inherit;font-weight:600;cursor:pointer}
ul{list-style:none;padding:0;margin:18px 0 0}li{display:flex;gap:10px;align-items:center;background:#FFFDF8;border:1px solid #DCE3D6;border-radius:10px;padding:10px 12px;margin-bottom:8px}
li.done span{text-decoration:line-through;color:#8A8577}.empty{color:#8A8577;font-size:14px;margin-top:16px}small{color:#8A8577}</style></head>
<body><div class="wrap"><h1>我的小工具</h1><p class="sub">（mock 模式生成的演示页面）</p>
<div class="row"><input id="t" placeholder="输入点什么…" autocomplete="off"><button id="add" type="button">添加</button></div>
<ul id="list"></ul><p class="empty" id="empty">还没有内容，先添加一条吧。</p><small id="count"></small></div>
<script>
var items=[{t:'第一条示例',d:false},{t:'点一下勾选完成',d:true}];
function render(){var ul=document.getElementById('list');ul.innerHTML='';items.forEach(function(it,i){var li=document.createElement('li');if(it.d)li.className='done';var cb=document.createElement('input');cb.type='checkbox';cb.checked=it.d;cb.onchange=function(){it.d=!it.d;render()};var s=document.createElement('span');s.textContent=it.t;li.appendChild(cb);li.appendChild(s);ul.appendChild(li)});document.getElementById('empty').style.display=items.length?'none':'block';document.getElementById('count').textContent='共 '+items.length+' 条，已完成 '+items.filter(function(x){return x.d}).length+' 条'}
document.getElementById('add').onclick=function(){var v=document.getElementById('t').value.trim();if(!v)return;items.push({t:v,d:false});document.getElementById('t').value='';render()};
document.getElementById('t').addEventListener('keydown',function(e){if(e.key==='Enter')document.getElementById('add').click()});
render();
<\/script></body></html>`,

  slides: `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>演示文稿</title>
<style>*{box-sizing:border-box}html,body{height:100%;margin:0;font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;background:#1F2A24;color:#262622;overflow:hidden}
.slide{position:absolute;inset:0;display:none;align-items:center;justify-content:center;padding:5vh 6vw;background:#F7F4EC}
.slide.on{display:flex}.card{max-width:980px;width:100%}h1{font-family:Georgia,"Songti SC",serif;font-size:clamp(30px,5vw,58px);line-height:1.2;margin:0 0 14px;color:#1F5A3A}
h2{font-family:Georgia,"Songti SC",serif;font-size:clamp(24px,3.4vw,38px);margin:0 0 18px;color:#1F5A3A}p{font-size:clamp(15px,1.7vw,21px);color:#57534A;line-height:1.75;margin:0 0 10px}
.k{display:inline-block;font-size:13px;letter-spacing:2px;color:#2F7A4F;border:1px solid #2F7A4F;border-radius:999px;padding:2px 12px;margin-bottom:14px}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:10px}.box{background:#FFFDF8;border:1px solid #DFE6DA;border-radius:14px;padding:16px}
.box b{display:block;font-family:Georgia,"Songti SC",serif;font-size:30px;color:#2F7A4F}.box span{font-size:14px;color:#6E7268}
.nav{position:fixed;left:0;right:0;bottom:18px;display:flex;justify-content:center;align-items:center;gap:14px;font-size:13px;color:#E9E4D4}
.nav button{background:rgba(255,255,255,.16);color:#fff;border:0;border-radius:999px;padding:7px 16px;font:inherit;cursor:pointer}
.nav button:hover{background:rgba(255,255,255,.3)}.num{min-width:76px;text-align:center}
@page{size:A4 landscape;margin:0}@media print{.slide{display:block;position:relative;page-break-after:always;height:100vh}.nav{display:none}}
@media(max-width:680px){.grid{grid-template-columns:1fr}}</style></head>
<body>
<section class="slide on"><div class="card"><span class="k">演示 · 第 1 页</span><h1>把想法讲清楚</h1><p>这是封面页：一句主标题 + 一句副标题（mock 生成的演示幻灯片）。</p></div></section>
<section class="slide"><div class="card"><span class="k">目录</span><h2>今天讲三件事</h2><p>01 我们看到了什么问题</p><p>02 打算怎么做</p><p>03 接下来怎么推进</p></div></section>
<section class="slide"><div class="card"><span class="k">问题</span><h2>现在的做法，慢在哪里</h2><p>每一步都要等，重复劳动多，信息散在各处。</p><div class="grid"><div class="box"><b>3 天</b><span>现在的平均周期</span></div><div class="box"><b>60%</b><span>时间花在重复的事上</span></div><div class="box"><b>1 个人</b><span>往往要身兼数职</span></div></div></div></section>
<section class="slide"><div class="card"><span class="k">方案</span><h2>把流程交给一套班子</h2><p>先问清关键选择，给一份你能改的计划，再动手做，做完自己点一遍。</p></div></section>
<section class="slide"><div class="card"><span class="k">计划</span><h2>三步走</h2><p>第一步：先把最常用的一件事做顺。</p><p>第二步：让团队其他人都能用上。</p><p>第三步：把结果沉淀成可复用的模板。</p></div></section>
<section class="slide"><div class="card"><span class="k">结尾</span><h1>谢谢，欢迎提问</h1><p>联系方式与二维码（示例）。</p></div></section>
<div class="nav"><button type="button" onclick="go(-1)">← 上一页</button><span class="num" id="num"></span><button type="button" onclick="go(1)">下一页 →</button></div>
<script>
var slides=document.querySelectorAll('.slide'),cur=0;
function show(){for(var i=0;i<slides.length;i++)slides[i].className='slide'+(i===cur?' on':'');document.getElementById('num').textContent='第 '+(cur+1)+' / '+slides.length+' 页'}
function go(d){cur=Math.max(0,Math.min(slides.length-1,cur+d));show()}
document.addEventListener('keydown',function(e){if(e.key==='ArrowRight'||e.key===' '||e.key==='PageDown'){e.preventDefault();go(1)}if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();go(-1)}});
show();
<\/script></body></html>`,

  doc: `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>文档</title>
<style>body{margin:0;background:#F7F4EC;color:#262622;font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;line-height:1.85;font-size:16px}
main{max-width:820px;margin:0 auto;padding:48px 22px 70px}h1{font-family:Georgia,"Songti SC",serif;font-size:34px;margin:0 0 6px;color:#1F5A3A;line-height:1.3}
.meta{color:#8A8577;font-size:13px;border-bottom:1px solid #E3DCCD;padding-bottom:14px;margin-bottom:18px}
.lead{font-size:17px;color:#3D3A33;background:#FFFDF8;border-left:3px solid #2F7A4F;padding:12px 16px;border-radius:0 10px 10px 0}
h2{font-family:Georgia,"Songti SC",serif;font-size:21px;margin:28px 0 8px;color:#262622}p{margin:0 0 12px}ul{padding-left:20px}li{margin-bottom:6px}
@media print{body{background:#fff}main{padding:0}h2{page-break-after:avoid}}</style></head>
<body><main>
<h1>把这件事写清楚</h1><div class="meta">2026 年 12 月 · 示例文档</div>
<p class="lead">这是一段摘要：先说结论，再分点展开。（mock 模式生成的演示文档）</p>
<h2>一、现在的情况</h2><p>事情并不复杂，但每个人都按自己的方式在做，信息对不齐，返工就多了。</p>
<h2>二、要解决什么</h2><ul><li>先有一份大家都能看的统一文档；</li><li>每个小节只讲一件事，标题写清楚；</li><li>结尾明确下一步谁来做。</li></ul>
<h2>三、接下来怎么做</h2><p>本周先把文档初稿发出来收意见，下周定稿，之后每月更新一次。</p>
<h2>四、需要谁配合</h2><p>负责人：小豆 · 协作者：阿禾、阿青 · 完成时间：下周五。</p>
</main></body></html>`,

  sheet: `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>表格</title>
<style>body{margin:0;background:#F7F4EC;color:#262622;font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}
.wrap{max-width:860px;margin:0 auto;padding:26px 16px}h1{font-family:Georgia,"Songti SC",serif;font-size:24px;margin:0 0 4px;color:#1F5A3A}
.sub{color:#8A8577;font-size:13px;margin:0 0 14px}table{width:100%;border-collapse:collapse;background:#FFFDF8;border:1px solid #E3DCCD;border-radius:12px;overflow:hidden;font-size:14px}
th{text-align:left;background:#F1ECE0;font-weight:600;padding:9px 10px;border-bottom:1px solid #E3DCCD;white-space:nowrap}
td{padding:8px 10px;border-bottom:1px solid #EFE9DB}td[contenteditable]{outline:none}td[contenteditable]:focus{background:#EAF3EA}
td.num{text-align:right;font-variant-numeric:tabular-nums}tr.total td{background:#F3F8F2;font-weight:700;color:#1F5A3A}
.tools{margin:12px 0;display:flex;gap:8px;flex-wrap:wrap}button{background:#2F7A4F;color:#fff;border:0;border-radius:9px;padding:8px 14px;font:inherit;font-weight:600;cursor:pointer}
button.ghost{background:#FFFDF8;color:#57534A;border:1px solid #D6CEBB}.scroll{overflow-x:auto}@media(max-width:600px){table{min-width:560px}}</style></head>
<body><div class="wrap"><h1>活动预算表</h1><p class="sub">直接改数字，小计和合计会自动重算（mock 生成的演示表格）。</p>
<div class="tools"><button type="button" id="addRow">＋ 加一行</button><button type="button" class="ghost" id="onlyBig">只看 1000 以上的</button></div>
<div class="scroll"><table><thead><tr><th>科目</th><th>单价（元）</th><th>数量</th><th>小计（元）</th></tr></thead><tbody id="tb"></tbody>
<tfoot><tr class="total"><td colspan="3">合计</td><td class="num" id="sum">0</td></tr></tfoot></table></div></div>
<script>
var rows=[{n:'场地布置',p:1200,q:1},{n:'物料印刷',p:3.5,q:200},{n:'茶歇',p:18,q:40},{n:'摄影',p:600,q:1}];
function fmt(x){return Number(x||0).toLocaleString('zh-CN',{maximumFractionDigits:2})}
function render(){var tb=document.getElementById('tb');tb.innerHTML='';rows.forEach(function(r,i){var tr=document.createElement('tr');
tr.innerHTML='<td contenteditable="true">'+r.n+'</td><td contenteditable="true" class="num">'+r.p+'</td><td contenteditable="true" class="num">'+r.q+'</td><td class="num">'+fmt((Number(r.p)||0)*(Number(r.q)||0))+'</td>';
tb.appendChild(tr);tr.children[0].oninput=function(){r.n=this.textContent};tr.children[1].oninput=function(){r.p=parseFloat(this.textContent.replace(/[^0-9.]/g,''))||0;update()};tr.children[2].oninput=function(){r.q=parseFloat(this.textContent.replace(/[^0-9.]/g,''))||0;update()}});update()}
function update(){var tb=document.getElementById('tb'),sum=0;rows.forEach(function(r,i){var sub=(Number(r.p)||0)*(Number(r.q)||0);sum+=sub;var cell=tb.children[i]&&tb.children[i].children[3];if(cell)cell.textContent=fmt(sub)});document.getElementById('sum').textContent=fmt(sum)+' 元'}
document.getElementById('addRow').onclick=function(){rows.push({n:'新科目',p:0,q:1});render()};
var only=false;document.getElementById('onlyBig').onclick=function(){only=!only;this.textContent=only?'显示全部':'只看 1000 以上的';var tb=document.getElementById('tb');Array.prototype.forEach.call(tb.children,function(tr,i){tr.style.display=(!only||(rows[i].p*rows[i].q>=1000))?'':'none'})};
render();
<\/script></body></html>`
};

// mock 用的 React 多文件工程（App.jsx + components/TodoRow.jsx），验证多文件解析 / 打包 / 文件树 / ZIP
const MOCK_REACT_APP = `import { useMemo, useState } from 'react';
import TodoRow from './components/TodoRow';

const KEY = 'mock_react_todos_v1';
const SAMPLE = [{ id: 1, text: '第一条示例', done: false }, { id: 2, text: '点一下勾选完成', done: true }];

export default function App() {
  const [items, setItems] = useState(() => {
    try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return Array.isArray(s) ? s : SAMPLE; } catch (e) { return SAMPLE; }
  });
  const [text, setText] = useState('');
  const [filter, setFilter] = useState('all');
  const save = (next) => { setItems(next); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (e) {} };
  const add = () => { const v = text.trim(); if (!v) return; save(items.concat([{ id: Date.now(), text: v, done: false }])); setText(''); };
  const toggle = (id) => save(items.map((it) => (it.id === id ? Object.assign({}, it, { done: !it.done }) : it)));
  const shown = useMemo(() => items.filter((it) => (filter === 'all' ? true : filter === 'done' ? it.done : !it.done)), [items, filter]);
  return (
    <div style={{ maxWidth: 640, margin: '0 auto', padding: 24, fontFamily: 'sans-serif', color: '#22251F' }}>
      <style>{'body { background: #F7F4EC; margin: 0; } h1 { margin: 0 0 6px; font-size: 26px; } .row { display: flex; gap: 8px; margin: 14px 0; } input[type=text] { flex: 1; padding: 9px 12px; border: 1px solid #DCE3D6; border-radius: 10px; font: inherit; } button { background: #2F7A4F; color: #fff; border: 0; border-radius: 10px; padding: 9px 14px; font: inherit; cursor: pointer; } .filters button { background: #FFFDF8; color: #57534A; border: 1px solid #D6CEBB; margin-right: 6px; } ul { list-style: none; padding: 0; margin: 12px 0; } li { display: flex; gap: 10px; align-items: center; background: #FFFDF8; border: 1px solid #DCE3D6; border-radius: 10px; padding: 10px 12px; margin-bottom: 8px; } li.done span { text-decoration: line-through; color: #8A8577; }'}</style>
      <h1>我的待办（React 多文件）</h1>
      <div className="row"><input id="new-todo" type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="要做什么" /><button id="add-todo" onClick={add}>添加</button></div>
      <div className="filters"><button onClick={() => setFilter('all')}>全部</button><button onClick={() => setFilter('undone')}>未完成</button><button onClick={() => setFilter('done')}>已完成</button></div>
      <ul id="todo-list">{shown.map((it) => <TodoRow key={it.id} item={it} onToggle={toggle} />)}</ul>
      <p id="count">共 {items.length} 条，已完成 {items.filter((i) => i.done).length} 条</p>
    </div>
  );
}`;

const MOCK_REACT_ROW = `import React from 'react';

export default function TodoRow({ item, onToggle }) {
  return (
    <li className={item.done ? 'done' : ''}>
      <input type="checkbox" checked={item.done} onChange={() => onToggle(item.id)} />
      <span>{item.text}</span>
    </li>
  );
}`;

const mockReactText = (title) => '[[FILE:App.jsx]]\n' + MOCK_REACT_APP.replace('我的待办（React 多文件）', title) + '\n\n[[FILE:components/TodoRow.jsx]]\n' + MOCK_REACT_ROW + '\n';

export async function mockChat({ task, mockKind, messages }) {
  await new Promise((r) => setTimeout(r, 350));
  const latencyMs = 350;
  const usage = { prompt: 800, completion: 1600, total: 2400, estimated: false };
  const sys0 = String((messages && messages[0] && messages[0].content) || '');
  const isReactAsk = /本次技术栈：React 19|资深 React/.test(sys0) || /【当前的 App\.jsx】/.test(sys0);
  if (task === 'features') {
    return { text: JSON.stringify({ features: ['数据保存在本机，刷新不丢', '手机上也要好用', '可以按状态筛选', '支持一键清空'] }), usage, latencyMs };
  }
  if (task === 'file' && isReactAsk) {
    return { text: mockReactText('我的待办（React 多文件）'), usage, latencyMs };
  }
  if (task === 'iterate' && isReactAsk) {
    return { text: mockReactText('我的待办（React 多文件 · 已改）'), usage, latencyMs };
  }
  if (task === 'questions') {
    // 闲聊：按内容回一句（不进入澄清）；问日期就报日期，其它问候按第几句换着说
    const last = Array.isArray(messages) ? String((messages[messages.length - 1] || {}).content || '') : '';
    const userTurns = Array.isArray(messages) ? messages.filter((m) => m.role === 'user').length : 1;
    const d = new Date(); const wk = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
    if (/星期|周几|几号|今天|日期/.test(last)) {
      return { text: JSON.stringify({ reply: `今天是 ${d.getMonth() + 1} 月 ${d.getDate()} 日，星期${wk}。想让我帮你做点什么？网页、PPT、文档、表格都行。` }), usage, latencyMs };
    }
    if (/^\s*(你好|您好|hi|hello|hey|在吗|你是谁|你是谁呀|早上好|下午好|晚上好)[\s\S]{0,24}$/i.test(last)) {
      const lines = ['你好，我是青云。一句话告诉我你想做什么，我就能帮你做网页应用、PPT、文档或表格。', '在的～ 想做网页、PPT、文档还是表格？说一句就行。', '嗯，我在听。把想法说出来，我来帮你做成能用的东西。'];
      return { text: JSON.stringify({ reply: lines[Math.min(userTurns - 1, lines.length - 1)] || lines[0] }), usage, latencyMs };
    }
    return {
      text: JSON.stringify({ questions: [
        { q: '给谁用？', opts: ['我自己', '同事 / 团队', '老板 / 客户'], rec: 1 },
        { q: '先做到什么程度？', opts: ['能跑起来就行', '够日常用', '越完整越好'], rec: 1 },
        { q: '想要什么感觉？', opts: ['简洁专业', '温暖手作感', '活泼大胆'], rec: 0 }
      ] }),
      usage, latencyMs
    };
  }
  if (task === 'steps') {
    // 本地 mock：不真的给步骤（验收步骤为空），验证流程里会跳过自动验收
    return { text: JSON.stringify({ steps: [] }), usage, latencyMs };
  }
  if (task === 'outline') {
    return { text: '一、开头：一句话说清楚这是什么\n二、主体：三块核心内容\n三、结尾：下一步与行动项', usage, latencyMs };
  }
  if (task === 'iterate') {
    const html = (mockKind === 'web' ? SAMPLE_V2 : FILES[mockKind] || FILES.web);
    return { text: '[[SUMMARY]]\n- 按你的要求改了主色与文案\n- 新增了一个区块，其余保持不动\n[[FILE]]\n' + html, usage, latencyMs };
  }
  return { text: FILES[mockKind] || FILES.web, usage, latencyMs };
}

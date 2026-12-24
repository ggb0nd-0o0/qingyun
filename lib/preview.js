// 预览文档的组装（服务端用：分享页；工作台预览用的是 public/app.js 里同名的 buildPreviewDoc，两份逻辑保持一致）
// 作用：把生成物放进 sandbox="allow-scripts" 的 iframe（不透明源）时，给页面补一层「能用的 localStorage」。
// 工作台的预览会同时带 stateStr（上次保存的数据，来自 /api/conversations/<id>/state）并接收 postMessage 回存；
// 分享页是只读的：只注入兼容层（页面不会因为 localStorage 抛错而白屏），不保存访客数据。
export const PREVIEW_SHIM = `(function(){
  try {
    var data = (window.__QD_INIT__ && typeof window.__QD_INIT__ === 'object') ? window.__QD_INIT__ : {};
    var timer = null;
    function persist(){ if (timer) return; timer = setTimeout(function(){ timer = null; try { parent.postMessage({ __qd: 'state', v: JSON.stringify(data) }, '*'); } catch(e){} }, 250); }
    function mk(){
      var api = {
        getItem: function(k){ k = String(k); return Object.prototype.hasOwnProperty.call(data, k) ? String(data[k]) : null; },
        setItem: function(k, v){ data[String(k)] = String(v); persist(); },
        removeItem: function(k){ delete data[String(k)]; persist(); },
        clear: function(){ data = {}; persist(); },
        key: function(i){ var ks = Object.keys(data); i = Number(i) || 0; return i >= 0 && i < ks.length ? ks[i] : null; }
      };
      try { Object.defineProperty(api, 'length', { get: function(){ return Object.keys(data).length; } }); } catch(e){}
      return api;
    }
    var ls = mk();
    try { Object.defineProperty(window, 'localStorage', { value: ls, configurable: true }); } catch(e){ try { window.localStorage = ls; } catch(e2){} }
    try { Object.defineProperty(window, 'sessionStorage', { value: mk(), configurable: true }); } catch(e){}
  } catch(e){}
})();`;

export function buildPreviewDoc(html, stateStr) {
  if (!html) return '';
  let init = {};
  try { if (stateStr) { const o = JSON.parse(stateStr); if (o && typeof o === 'object' && !Array.isArray(o)) init = o; } } catch {}
  const inject = `<script>window.__QD_INIT__=${JSON.stringify(init).replace(/</g, '\\u003c')};<\/script><script>${PREVIEW_SHIM}<\/script>`;
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => m + '\n' + inject);
  if (/<html[^>]*>/i.test(html)) return html.replace(/<html[^>]*>/i, (m) => m + '\n<head>' + inject + '</head>');
  return inject + html;
}

import { notFound } from 'next/navigation';
import * as store from '@/lib/store.js';
import { KINDS } from '@/lib/templates.js';
import { buildPreviewDoc } from '@/lib/preview.js';

export const dynamic = 'force-dynamic';

const css = `
*{box-sizing:border-box}body{margin:0;background:#F5F1E8;color:#262622;font-family:-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;line-height:1.65}
a{color:inherit;text-decoration:none}
.top{height:56px;display:flex;align-items:center;gap:12px;padding:0 24px;border-bottom:1px solid #E3DCCD;background:rgba(245,241,232,.95)}
.logo{width:26px;height:26px;border-radius:8px 8px 8px 2px;background:#2F7A4F;color:#F7F3E3;display:grid;place-items:center;font-family:Georgia,"Songti SC",serif;font-weight:700;font-size:15px}
.brand{font-family:Georgia,"Songti SC",serif;font-weight:700;font-size:19px;letter-spacing:2px}
.sub{font-size:12px;color:#8A8577;border-left:1px solid #D6CEBB;padding-left:10px}
.pill{margin-left:6px;font-size:12px;font-weight:600;border-radius:999px;padding:2px 10px;background:#E7F0E7;color:#1F5A3A}
.cta{margin-left:auto;border:1px solid #D6CEBB;border-radius:9px;padding:6px 14px;font-size:13px;background:#FFFDF9}
.wrap{max-width:920px;margin:0 auto;padding:28px 20px 60px}
.head{text-align:center;margin-bottom:18px}
.kicker{font-size:12px;color:#2F7A4F;letter-spacing:1.5px;font-weight:600}
h1{font-family:Georgia,"Songti SC",serif;font-size:32px;margin:6px 0 8px;letter-spacing:1px}
.meta{font-size:12.5px;color:#8A8577;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;align-items:center}
.tag{font-size:11.5px;border:1px solid #D6CEBB;border-radius:999px;padding:1px 9px;color:#57534A}
.frame{background:#FFFDF9;border:1px solid #E3DCCD;border-radius:18px;padding:10px;box-shadow:0 8px 24px rgba(60,50,20,.08)}
.bar{height:34px;display:flex;align-items:center;gap:8px;padding:0 10px;background:#F4EFE5;border:1px solid #E3DCCD;border-bottom:0;border-radius:12px 12px 0 0}
.dots{display:inline-flex;gap:4px}.dots i{width:7px;height:7px;border-radius:50%;background:#D9D1C0;display:block}
.addr{flex:1;font-size:11px;color:#8A8577;background:#FFFDF9;border-radius:6px;padding:2px 9px;font-family:ui-monospace,Consolas,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
iframe{display:block;width:100%;height:min(78vh,760px);border:1px solid #E3DCCD;border-radius:0 0 12px 12px;background:#fff}
.cards{display:grid;grid-template-columns:1.2fr 1fr;gap:14px;margin-top:16px}
.card{background:#FFFDF9;border:1px solid #E3DCCD;border-radius:14px;padding:14px 16px}
.card h4{margin:0 0 8px;font-size:14px}
.card ul{margin:0;padding-left:18px;font-size:13px;color:#57534A;line-height:1.85}
.end{text-align:center;margin-top:24px;color:#8A8577;font-size:13px}
.end a{display:inline-block;margin-top:8px;background:#2F7A4F;color:#fff;border-radius:10px;padding:9px 20px;font-weight:600;font-size:14px}
@media(max-width:720px){.cards{grid-template-columns:1fr}.sub{display:none}}
`;

export async function generateMetadata({ params }) {
  const { token } = await params;
  const robots = { index: false, follow: false }; // 分享链接只给拿到链接的人看，不让搜索引擎收录
  const share = await store.getShare(token);
  if (!share || share.expiresAt < Date.now()) return { title: '分享已失效 · 青云', robots };
  const conv = await store.getConversation(share.sid, share.convId);
  return { title: (conv?.title || '只读分享') + ' · 青云', robots };
}

export default async function SharePage({ params }) {
  const { token } = await params;
  const share = await store.getShare(token);
  if (!share || share.expiresAt < Date.now()) notFound();
  const conv = await store.getConversation(share.sid, share.convId);
  if (!conv || !conv.html) notFound();
  const kind = KINDS[conv.kind || 'web'] || KINDS.web;
  const meta = conv.meta || {};
  const summary = meta.changeSummary || [];
  const acceptance = meta.acceptance || [];
  const date = new Date(conv.updatedAt || Date.now()).toISOString().slice(0, 10);
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="top">
        <span className="logo">云</span><span className="brand">青云</span><span className="sub">AI 创作工坊</span>
        <span className="pill">只读分享 · 无需登录</span>
        <a className="cta" href="/app.html">我也做一个 →</a>
      </div>
      <div className="wrap">
        <div className="head">
          <div className="kicker">只读分享 · {kind.label}</div>
          <h1>{conv.title || '未命名作品'}</h1>
          <div className="meta">
            <span>用青云生成</span><span>·</span><span>{date}</span>
            <span className="tag">只读</span><span className="tag">7 天内有效</span>
          </div>
        </div>
        <div className="frame">
          <div className="bar"><span className="dots"><i /><i /><i /></span><span className="addr">qingyun / s / {token.slice(0, 8)} · 只读 · 不会消耗作者的模型</span></div>
          <iframe title="只读分享的作品" sandbox="allow-scripts" srcDoc={buildPreviewDoc(conv.html, null)} />
        </div>
        <div className="cards">
          <div className="card">
            <h4>这个作品能做什么</h4>
            <ul>
              {(summary.length ? summary : acceptance.slice(0, 4).map((a) => a.t)).map((s, i) => <li key={i}>{s}</li>)}
            </ul>
          </div>
          <div className="card">
            <h4>关于这个分享</h4>
            <ul>
              <li>只读：没有编辑、删除或重新生成的入口</li>
              <li>不用登录，也看不到作者填的访问钥匙</li>
              <li>别人打开这个分享，不会消耗作者的模型</li>
            </ul>
          </div>
        </div>
        <div className="end">也想把一句话做成能用的东西？<br /><a href="/app.html">去青云做一个 →</a></div>
      </div>
    </>
  );
}

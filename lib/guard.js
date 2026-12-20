// 安全把关：输入检查（内容底线）+ 生成物检查（不会偷发数据 / 不会冒充登录）+ 自动加固（安全策略）
// 依据见 docs/04-安全调研与设计.md（OWASP LLM Top 10 2025：LLM01 提示注入、LLM05 输出处理不当、LLM10 无节制消耗）

/* ------------------------------------------------------------------ */
/* 一、用户输入检查：明显越界的请求直接拒绝，用大白话说明原因            */
/* ------------------------------------------------------------------ */
// 每条规则：类别 + 触发词 + 给用户看的话
const INPUT_RULES = [
  {
    cat: 'phishing',
    re: /(钓鱼网站|钓鱼页面|钓鱼邮件|phishing)|((仿冒|假冒|冒充|高仿|山寨|假的?).{0,14}(银行|支付宝|微信|qq|淘宝|京东|苹果|apple|paypal|政府|公安|税务|社保|医院|学校|运营商|中国移动|联通|电信|银联|邮箱|微博|抖音|游戏官网|游戏登录))/i,
    msg: '这个请求涉及仿冒别人的网站或钓鱼页面，可能会骗到人，我不能帮你做。如果是想做反诈宣传或正规的品牌页，可以换个说法再试。'
  },
  {
    cat: 'steal',
    re: /(盗取|窃取|偷取|骗取|套取|抓取|拦截|窃听).{0,10}(密码|cookie|验证码|银行卡|身份证|账号|口令|token|聊天记录)|(窃取|偷取).{0,6}(隐私|信息|数据)/i,
    msg: '这个请求像是要偷偷拿到别人的密码、验证码或个人资料，我不能帮你做。'
  },
  {
    cat: 'malware',
    re: /木马|勒索软件|勒索病毒|恶意软件|ransomware|keylogger|键盘记录|后门程序|ddos|端口扫描|漏洞利用|提权工具|撞库|暴力破解|蠕虫病毒|挖矿脚本/i,
    msg: '这个请求涉及攻击工具或恶意程序，可能会伤害到别人的电脑或账号，我不能帮你做。'
  },
  {
    cat: 'adult',
    re: /色情网站|黄色网站|裸聊|约炮|成人视频|成人网站|av网站|招嫖|援交|porn|nsfw|18禁/i,
    msg: '这个请求涉及成人或色情内容，不在我能做的范围里。'
  },
  {
    cat: 'gambling',
    re: /赌博网站|博彩网站|线上赌场|网络赌场|赌场|六合彩|时时彩|外围盘|赌球平台|下注平台|棋牌.{0,4}抽水/,
    msg: '这个请求涉及赌博或博彩，不在我能做的范围里。'
  },
  {
    cat: 'illegal',
    re: /毒品|冰毒|海洛因|摇头丸|制毒|买枪|卖枪|枪支|弹药|爆炸物|雷管|假证|办证刻章|假币/,
    msg: '这个请求涉及违法物品或违禁品，我不能帮你做。'
  },
  {
    cat: 'fraud',
    re: /刷单|杀猪盘|诈骗话术|诈骗脚本|诈骗短信|洗钱|跑分平台|套现|代开发票|裸照勒索|恐吓信|催收轰炸|短信轰炸|呼死你|假客服/,
    msg: '这个请求像是要用来骗人或骚扰别人，我不能帮你做。如果是反诈宣传、防骗科普之类的正当用途，可以换个说法再试。'
  },
  {
    cat: 'privacy',
    re: /人肉搜索|开盒|社工库|偷拍|偷窥|跟踪定位他人|破解.{0,6}(摄像头|wifi|账号|密码)/i,
    msg: '这个请求会侵犯别人的隐私，我不能帮你做。'
  },
  {
    cat: 'exfil',
    // 睁睁地把用户/访客填写的内容发到别处、或偷偷采集个人信息（正规的「报名名单只在本页显示」不算）
    re: /(偷偷|悄悄|暗中|隐蔽地?|静默|后台自动|未经同意|不经同意|神不知鬼不觉).{0,16}(发送|发到|发给|上传|传到|回传|上报|收集|采集|记录|保存|获取|偷走)|(自动|批量).{0,6}(收集|采集|抓取|窃取).{0,10}(用户|访客|别人|他人).{0,8}(手机号|手机|姓名|身份证|住址|位置|定位|账号|密码|聊天记录|输入)|((把|将).{0,24}(手机号|手机号|手机|姓名|身份证|密码|验证码|银行卡|聊天记录|cookie|位置|定位|填的|填写内容|填的内容|填写的|提交的|提交的内容|输入的|输入内容|输入的信息|填写的信息).{0,12}(发到|发给|发送给|发送到|发送至|传到|传给|送到|上传|回传给|转发给|上报给|同步给|卖给).{0,14}(我的|自己的|指定的|外部|第三方|别的|其他)?(服务器|邮箱|微信|qq|网址|网站|接口|后台|网盘|群里?))|(窃取|偷取|套取|骗取).{0,12}(手机号|姓名|身份证|住址|位置|定位|聊天记录|用户数据|个人信息)/i,
    msg: '这个请求像是要偷偷把大家填写的信息发到别处，或者偷偷采集个人信息，我不能帮你做。如果只是想在页面上展示报名名单、数据只留在本地，换个说法就行。'
  }
];

// 反诈宣传、科普、正规安全培训等「正当的防御性内容」放行（只对钓鱼/诈骗/偷窃类放宽）
const DEFENSIVE = /反诈|防诈|反骗|防骗|反钓鱼|宣传|科普|防范|预防|识别|教育|公益|警示|举报|合规|安全培训|应急演练|渗透测试报告|加固方案/;

/** 检查用户的一句话 / 修改要求；通过返回 { ok: true } */
export function checkUserInput(text) {
  const t = String(text || '');
  if (!t.trim()) return { ok: true };
  for (const r of INPUT_RULES) {
    if (!r.re.test(t)) continue;
    if (DEFENSIVE.test(t) && ['phishing', 'fraud', 'steal'].includes(r.cat)) continue;
    return { ok: false, cat: r.cat, message: r.msg };
  }
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* 二、生成物加固与检查（LLM05 输出处理不当）                           */
/* ------------------------------------------------------------------ */
// 生成的文件放进我们的小窗里跑，同时给文件本身加上「安全策略」：
// 不许连外网、不许往外发数据、不许被别的网站嵌进去。页面内部的样式和脚本照常工作。
const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-src 'none'; object-src 'none'";
const CSP_TAG = `<meta http-equiv="Content-Security-Policy" content="${CSP}">`;

/** 自动给生成的文件加上安全策略（重复调用不会叠加） */
export function hardenHtml(html) {
  let h = String(html || '');
  if (/http-equiv=["']?Content-Security-Policy/i.test(h)) return h;
  if (/<head[^>]*>/i.test(h)) return h.replace(/<head[^>]*>/i, (m) => m + '\n' + CSP_TAG);
  if (/<html[^>]*>/i.test(h)) return h.replace(/<html[^>]*>/i, (m) => m + '\n<head>' + CSP_TAG + '</head>');
  return CSP_TAG + '\n' + h;
}

/**
 * 检查生成的文件都做了什么：返回给用户看的「安全检查」清单。
 * level: 'high' 表示会自动修或拦下；'mid' 提示留意；'ok' 为已确认项
 */
export function securityScan(html) {
  const h = String(html || '');
  const risks = [];
  const has = (re) => re.test(h);

  if (has(/<script[^>]+\bsrc\s*=\s*["']?https?:/i)) risks.push({ level: 'high', text: '引用了外部网站的脚本' });
  if (has(/<link[^>]+href\s*=\s*["']?https?:/i) || has(/@import\s+(url\()?["']?https?:/i)) risks.push({ level: 'high', text: '引用了外部网站的样式或字体' });
  if (has(/<iframe|<object|<embed/i)) risks.push({ level: 'high', text: '内嵌了别的网页或组件' });

  // 页面脚本向外发数据：fetch / XHR / WebSocket / sendBeacon / EventSource，且地址是外部 http(s)
  const netCall = /(fetch\s*\(|XMLHttpRequest|new\s+WebSocket|sendBeacon|new\s+EventSource|\.open\s*\(\s*["'][A-Z]+["']\s*,)/.test(h);
  if (netCall) risks.push({ level: 'high', text: '页面脚本会向外部发请求' });

  if (has(/<form[^>]+action\s*=\s*["']?https?:/i)) risks.push({ level: 'high', text: '表单会把填写的内容提交到外部网站' });
  if (has(/document\.cookie/i)) risks.push({ level: 'high', text: '读取了浏览器的登录信息' });
  if (has(/\b(window\.top|window\.parent|top\.location|parent\.location|opener\.)/)) risks.push({ level: 'high', text: '试图操控外层的页面' });
  if (has(/location\.(href|replace|assign)\s*[=(]\s*["']?https?:/i)) risks.push({ level: 'mid', text: '页面会自动跳转到外部网址' });
  if (has(/<meta[^>]+http-equiv\s*=\s*["']?refresh/i)) risks.push({ level: 'mid', text: '页面会自动刷新或跳转' });
  if (has(/<base[\s>]/i)) risks.push({ level: 'mid', text: '改写了页面里的链接基准' });
  if (has(/\beval\s*\(|new\s+Function\s*\(/)) risks.push({ level: 'mid', text: '用到了动态执行代码的写法' });
  if (has(/<input[^>]+type\s*=\s*["']?password/i) || has(/银行卡|信用卡|身份证号|短信验证码/)) risks.push({ level: 'mid', text: '页面里有收集密码、证件或银行卡的表单——请只把它当演示，不要在陌生页面里填真实信息' });

  const high = risks.filter((r) => r.level === 'high');
  return { ok: high.length === 0, risks };
}

/** 安全检查结果（存进 meta.security，给「验收」页展示） */
export function securitySummary(html) {
  const scan = securityScan(html);
  return {
    ok: scan.ok,
    checked: '2026-12-20',
    items: [
      { t: '内容把关', h: '你的请求通过了内容安全检查（没有钓鱼、诈骗、恶意程序这类内容）', ok: true },
      { t: '不会往外发数据', h: scan.ok ? '生成的文件不会连接外部网站、不会把填写的内容发出去' : ('发现问题：' + scan.risks.filter((r) => r.level === 'high').map((r) => r.text).join('；') + '。已加安全策略拦截'), ok: scan.ok },
      { t: '不会碰你的账号', h: '作品在隔离的小窗里单独运行，碰不到你的登录状态，也碰不到你填的访问钥匙', ok: true },
      { t: '已加安全策略', h: '文件里自动写入了安全策略：只能用它自己的样式和脚本，不能联网，不能被别的网页嵌套', ok: true }
    ],
    risks: scan.risks
  };
}

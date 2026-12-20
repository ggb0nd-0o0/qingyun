/* 青云 · 高保真原型脚本（纯前端演示，无真实模型调用） */
'use strict';

/* =========================================================================
 * 1. 数据：模板 / 模型预设 / 生成物示例 / 运行记录
 * ========================================================================= */

const TEMPLATES = {
  market: {
    id: 'market', glyph: '集', accent: '#C2571A', cat: '活动 · 生意', name: '活动报名页',
    title: '周末市集报名页', desc: '能看活动介绍、选场次、填表报名、看已报名名单。', audience: '活动主理人、运营',
    prompt: '帮我做一个周末市集报名页，能看活动介绍、选场次、填表报名。',
    ta: '#2F7A4F', tb: '#E6EFE2',
    questions: [
      { q: '报名时要收集哪些信息？', opts: ['姓名 + 手机', '姓名 + 手机 + 微信号', '只留姓名'], rec: 0 },
      { q: '要不要限制名额？', opts: ['每场 20 人，显示余量', '不限名额', '满员后进候补'], rec: 0 },
      { q: '视觉上想要什么感觉？', opts: ['清爽青绿', '暖橙手作感', '复古报纸感'], rec: 0 }
    ],
    plan: ['理清页面要有的内容：活动介绍、场次、报名表、名单', '搭出页面结构，建好 index.html', '写文案与样式：清爽青绿的手作风', '接上报名逻辑：手机号校验、每场余位、报名名单', '自己点一遍 4 条路径，整理验收清单并交付'],
    notDo: '在线支付、短信通知、后台管理',
    checks: [
      { t: '打开页面能看到活动介绍与三场时间', h: '看：顶部有「把周末交给手作与风。」大标题和三张事实卡。' },
      { t: '选场次、填姓名手机后能报名', h: '试：点「周六 下午场」，填名字和任意 11 位手机号，点「确认报名」。' },
      { t: '手机号写错会被提醒', h: '试：手机号只填 5 位再提交，应出现红字提示，而不是报名成功。' },
      { t: '报名成功后余位减 1、名字进入名单', h: '看：场次上的余位数字减少，页面底部「已报名的小伙伴」多一行。' }
    ]
  },
  shop: {
    id: 'shop', glyph: '店', accent: '#8A5A2B', cat: '生意 · 小店', name: '小店下单页',
    title: '手冲咖啡豆小店', desc: '3 款豆子的加购、数量增减与合计，线上下单线下成交。', audience: '店主、咖啡师',
    prompt: '做一个卖手冲咖啡豆的小店页面，能加购、改数量、看合计。',
    ta: '#8A5A2B', tb: '#F3E9DB',
    questions: [
      { q: '先上几款豆子？', opts: ['3 款', '5 款', '6 款'], rec: 0 },
      { q: '怎么结算？', opts: ['生成订单清单，线下成交', '一键复制订单发给店主', '只展示商品，不结算'], rec: 0 },
      { q: '页面风格？', opts: ['温暖咖啡色', '清爽留白', '深夜酒馆感'], rec: 0 }
    ],
    plan: ['理清商品、规格与价格', '搭出页面结构，建好 index.html', '写样式与商品文案', '接上购物车、数量增减与合计计算', '自己点一遍 4 条路径，整理验收清单并交付'],
    notDo: '在线支付、真实库存、物流查询',
    checks: [
      { t: '能看到 3 款咖啡豆和价格', h: '看：页面里应有 3 张商品卡，每张带产地与价格。' },
      { t: '加购后合计正确', h: '试：把第一款加入购物车，再加一份，合计应为单价 × 2。' },
      { t: '数量可以增减，减到 0 会移除', h: '试：把数量减到 0，商品应从清单里消失。' },
      { t: '空购物车有友好提示', h: '看：没有商品时，结算区显示「还没选豆子」。' }
    ]
  },
  dashboard: {
    id: 'dashboard', glyph: '数', accent: '#2F6F8F', cat: '数据 · 周报', name: '数据看板',
    title: '每周运营周报', desc: '本周新增、活跃、转化三张指标卡，可按周切换并看明细。', audience: 'PM、运营',
    prompt: '做一个每周运营周报看板，能看到本周新增、活跃和转化，支持按周切换。',
    ta: '#2F6F8F', tb: '#E3EEF4',
    questions: [
      { q: '最想先看哪几个指标？', opts: ['新增用户 / 活跃 / 转化', '再加上营收', '只看新增和活跃'], rec: 0 },
      { q: '数据从哪来？', opts: ['先用一组示例数据跑起来', '先留出导入的位置', '等我上传表格'], rec: 0 },
      { q: '怎么展示？', opts: ['指标卡 + 趋势图 + 明细表', '以表格为主', '一屏大字报'], rec: 0 }
    ],
    plan: ['理清指标口径与时间范围', '搭出看板结构，建好 index.html', '写样式与示例数据', '接上周切换与指标卡联动', '自己点一遍 4 条路径，整理验收清单并交付'],
    notDo: '真实数据源接入、定时发送、权限控制',
    checks: [
      { t: '三张指标卡一眼可见', h: '看：页面顶部应有新增、活跃、转化三张卡。' },
      { t: '切换周次数据会变', h: '试：点「上周」，三个数字和图表都应变化。' },
      { t: '明细表与指标卡一致', h: '看：明细表里这一周的新增与顶部卡片数字一致。' },
      { t: '窄屏下仍可读', h: '试：把预览切到手机宽度，卡片应变成单列。' }
    ]
  },
  launch: {
    id: 'launch', glyph: '页', accent: '#B0463A', cat: '营销 · 新品', name: '新品落地页',
    title: '新品发布落地页', desc: '主视觉、三个卖点、留下邮箱的预约表单。', audience: '店主、市场运营',
    prompt: '做一个新品发布落地页，有主视觉、三个卖点和留下邮箱的预约表单。',
    ta: '#B0463A', tb: '#F6E5DF',
    questions: [
      { q: '卖点放几块？', opts: ['3 块', '4 块', '只放 2 块，简洁一点'], rec: 0 },
      { q: '要不要预约表单？', opts: ['要，留下邮箱', '要，留下微信号', '不要，只展示'], rec: 0 },
      { q: '整体气质？', opts: ['简洁专业', '温暖手作感', '大胆撞色'], rec: 0 }
    ],
    plan: ['理清新品与三个卖点', '搭出落地页结构，建好 index.html', '写主视觉与卖点文案', '接上预约表单与邮箱校验', '自己点一遍 4 条路径，整理验收清单并交付'],
    notDo: '在线支付、邮件群发、广告投放',
    checks: [
      { t: '主视觉和卖点都出来了', h: '看：顶部应有大标题，下面是 3 块卖点。' },
      { t: '导航能跳到对应区块', h: '试：点顶部「预约」，页面应滚到表单处。' },
      { t: '邮箱写错会被提醒', h: '试：邮箱只填「abc」再提交，应出现提示。' },
      { t: '提交成功有明确反馈', h: '试：填一个正确邮箱提交，应看到成功提示。' }
    ]
  },
  portfolio: {
    id: 'portfolio', glyph: '人', accent: '#5B5F97', cat: '个人 · 作品集', name: '个人作品集',
    title: '我的作品集主页', desc: '自我介绍 + 4 个项目，按标签筛选。', audience: '设计师、开发者、内容创作者',
    prompt: '做一个我的作品集主页，展示自我介绍和 4 个项目，可以按标签筛选。',
    ta: '#5B5F97', tb: '#E8E9F4',
    questions: [
      { q: '你的身份更接近？', opts: ['设计师', '开发者', '内容创作者'], rec: 0 },
      { q: '放几个作品？', opts: ['4 个', '6 个', '3 个'], rec: 0 },
      { q: '要不要联系方式区块？', opts: ['要，放邮箱', '要，放社交账号', '先不要'], rec: 0 }
    ],
    plan: ['理清身份、作品与联系方式', '搭出主页结构，建好 index.html', '写自我介绍与作品文案', '接上标签筛选与作品展开', '自己点一遍 4 条路径，整理验收清单并交付'],
    notDo: '后台管理、真实图片上传、评论系统',
    checks: [
      { t: '自我介绍和作品列表都在', h: '看：顶部有名字与一句话介绍，下方有 4 张作品卡。' },
      { t: '标签筛选工作正常', h: '试：点「设计」标签，只应留下带该标签的作品。' },
      { t: '点作品能看到更多说明', h: '试：点任意一张作品卡，应展开它的说明。' },
      { t: '窄屏变单列', h: '试：切到手机宽度，作品卡应一张一行。' }
    ]
  },
  todo: {
    id: 'todo', glyph: '具', accent: '#2F7A4F', cat: '小工具 · 效率', name: '待办清单',
    title: '专注待办清单', desc: '添加、勾选、筛选，带「今天完成了多少」计数。', audience: '所有想理清一天的人',
    prompt: '做一个待办清单小工具，可以添加、勾选完成、按未完成/已完成筛选。',
    ta: '#2F7A4F', tb: '#EAF3EA',
    questions: [
      { q: '要不要优先级？', opts: ['要，高 / 中 / 低', '不要，越简单越好', '要，加截止日期'], rec: 0 },
      { q: '要不要统计？', opts: ['要，「今天完成了多少」', '不要统计', '要，按标签统计'], rec: 0 },
      { q: '输入方式？', opts: ['回车就添加', '点按钮添加', '两者都要'], rec: 0 }
    ],
    plan: ['理清待办的数据与操作', '搭出工具界面，建好 index.html', '写样式与初始示例', '接上添加、勾选、筛选与计数', '自己点一遍 4 条路径，整理验收清单并交付'],
    notDo: '账号同步、多端协作、推送提醒',
    checks: [
      { t: '能添加一条待办', h: '试：输入「买咖啡豆」按回车，清单里应出现这一条。' },
      { t: '勾选后计入已完成', h: '试：勾选它，顶部计数和「已完成」筛选应同步更新。' },
      { t: '筛选能正确切换', h: '试：切到「未完成」，已勾选的条目应隐藏。' },
      { t: '空输入不会被添加', h: '试：什么都不填直接回车，清单不应变化。' }
    ]
  }
};

/* ---------- 不只做网页：四种产物类型 + 大量实例模板 ---------- */
const KINDS = {
  web: { label: '网页应用', glyph: '网', accent: '#2F7A4F', tint: '#E6EFE2', short: '能做交互的网页：报名页、小店、看板、小工具…', deliver: '一个能直接打开的网页' },
  slides: { label: 'PPT 演示', glyph: '演', accent: '#B0463A', tint: '#F6E5DF', short: '16:9 可全屏放映的幻灯片：汇报、路演、课件…', deliver: '一份可以全屏放映的幻灯片' },
  doc: { label: '文档', glyph: '文', accent: '#2F6F8F', tint: '#E3EEF4', short: '把一件事写清楚的长文：周报、纪要、策划、简历…', deliver: '一份可以直接看、能打印的文档' },
  sheet: { label: '表格', glyph: '表', accent: '#8A5A2B', tint: '#F3E9DB', short: '能填能算的表格：预算、排期、盘点、OKR…', deliver: '一张能填能算的表格（可导出成 Excel）' }
};
const KIND_ORDER = ['web', 'slides', 'doc', 'sheet'];
['market', 'shop', 'dashboard', 'launch', 'portfolio', 'todo'].forEach(id => { TEMPLATES[id].kind = 'web'; });

/* 新类型的默认三问、默认计划、默认验收点（同一类型共用，轻量但真实） */
const KIND_QS = {
  slides: [
    { q: '这份 PPT 讲给谁听？', opts: ['老板 / 客户', '同事 / 团队', '公开分享'], rec: 0 },
    { q: '大概讲多少页？', opts: ['精简版（8–10 页）', '标准版（12–15 页）', '丰富版（18 页以上）'], rec: 1 },
    { q: '整体想要什么风格？', opts: ['简洁专业', '温暖手作感', '大胆撞色'], rec: 0 }
  ],
  doc: [
    { q: '这份文档主要给谁看？', opts: ['老板 / 客户', '同事 / 团队', '公开分享'], rec: 0 },
    { q: '写到什么程度？', opts: ['一页讲完', '标准篇幅', '越详细越好'], rec: 1 },
    { q: '整体想要什么风格？', opts: ['简洁专业', '温暖手作感', '轻松口语'], rec: 0 }
  ],
  sheet: [
    { q: '这张表最先要解决什么？', opts: ['先把数据记全', '自动算合计 / 统计', '能筛选和排序'], rec: 1 },
    { q: '要多细？', opts: ['精简（8 列以内）', '标准（10–15 列）', '尽量全'], rec: 1 },
    { q: '主要给谁用？', opts: ['我自己', '团队一起填', '给老板 / 客户看'], rec: 1 }
  ]
};
const KIND_PLAN = {
  slides: t => ['理清听众和要讲的重点：' + t.name, '排好页序：封面、目录、几个重点页、结尾', '写每一页的标题和要点文案', '配版式、数字与图表，做成 16:9 可全屏放映的幻灯片', '自己从头翻一遍每一页，整理验收清单并交付'],
  doc: t => ['理清读者和想传达的要点：' + t.name, '搭好文档结构：标题、开头、几个小节、结尾', '把每一节的正文写完整、写顺', '排版：字号、行距、打印样式', '自己通读一遍，整理验收清单并交付'],
  sheet: t => ['理清要记哪些字段、要算什么数：' + t.name, '搭好表头：列名、格式、两行示例数据', '写好合计 / 统计 / 筛选 / 排序', '配样式：冻结表头、重点数字着色', '自己试填几行，整理验收清单并交付']
};
const KIND_NOTDO = { slides: '真实配图生成、动画特效、导出 .pptx（放路线图）', doc: '在线多人协作、复杂排版模板', sheet: '接真实数据库、多人实时协作' };
const KIND_CHECKS = {
  slides: [
    { t: '封面和目录都在', h: '看：第一页有大标题与日期，第二页是目录。' },
    { t: '每一页都能正常翻', h: '试：按 → 或空格往后翻，← 往前翻，页码随之变化。' },
    { t: '重点页有数字或图表', h: '看：中间的重点页用数字卡片或图表说话，而不是整页文字。' },
    { t: '全屏 / 窄屏都不变形', h: '试：把预览切到手机宽度，每页内容仍完整可见。' }
  ],
  doc: [
    { t: '标题和开头的摘要都在', h: '看：顶部有大标题，下面一段话把结论先说清楚。' },
    { t: '小节齐全、顺序清楚', h: '看：正文按小标题分节，每节有一两段完整的话。' },
    { t: '结尾有下一步或行动项', h: '看：文末列了接下来要做什么、谁来做。' },
    { t: '打印样式正常', h: '试：切到手机宽度或直接打印预览，文字不溢出、不被截断。' }
  ],
  sheet: [
    { t: '表头清楚、有示例行', h: '看：第一行是列名，下面有两三行示例数据。' },
    { t: '合计 / 统计会自动算', h: '试：改一个单元格的数字，合计跟着变。' },
    { t: '能筛选或排序', h: '试：点某一列的表头或筛选框，只留下想看的那几行。' },
    { t: '窄屏下能横向滑动看全', h: '试：把预览切到手机宽度，表格可以左右滑动看清每一列。' }
  ]
};

/* 实例模板：PPT / 文档 / 表格 各一组（另外 6 个网页应用在上面） */
const EXTRA_TEMPLATES = [
  { id: 'ppt-launch', kind: 'slides', glyph: '演', accent: '#B0463A', cat: '汇报 · 发布', name: '新品发布会', desc: '10 页左右：痛点、产品亮点、价格、上市节奏。', audience: '产品、市场', prompt: '做一份新品发布会 PPT，讲清楚痛点、产品亮点、价格和上市节奏。' },
  { id: 'ppt-review', kind: 'slides', glyph: '复', accent: '#2F6F8F', cat: '汇报 · 复盘', name: '季度经营复盘', desc: '业绩数字、关键动作、问题与下季度计划。', audience: '老板、业务负责人', prompt: '做一份季度经营复盘 PPT，有业绩数字、关键动作、遇到的问题和下季度计划。' },
  { id: 'ppt-weekly', kind: 'slides', glyph: '周', accent: '#2F7A4F', cat: '汇报 · 周报', name: '项目周报汇报', desc: '本周进展、风险、下周计划，一页一个重点。', audience: '项目组、PM', prompt: '做一份项目周报 PPT，讲本周进展、风险和下周计划。' },
  { id: 'ppt-pitch', kind: 'slides', glyph: '融', accent: '#C2571A', cat: '汇报 · 路演', name: '融资路演', desc: '问题、方案、市场、商业模式、团队、融资计划。', audience: '创业者、BD', prompt: '做一份 10 页的融资路演 PPT，包含问题、方案、市场、商业模式、团队和融资计划。' },
  { id: 'ppt-class', kind: 'slides', glyph: '课', accent: '#5B5F97', cat: '分享 · 培训', name: '培训课件', desc: '概念、案例、操作步骤、小练习，讲完能上手。', audience: '培训师、分享者', prompt: '做一份课程培训 PPT，讲清一个知识点：概念、案例、操作步骤和一个小练习。' },
  { id: 'ppt-defense', kind: 'slides', glyph: '辩', accent: '#8A5A2B', cat: '分享 · 答辩', name: '开题 / 答辩汇报', desc: '背景、目标、方法、进度安排与预期成果。', audience: '学生、研究者', prompt: '做一份开题答辩 PPT，包含研究背景、目标、方法、进度安排和预期成果。' },
  { id: 'doc-weekly', kind: 'doc', glyph: '报', accent: '#2F7A4F', cat: '文档 · 周报', name: '工作周报', desc: '本周做了什么、结果如何、下周计划，一页讲完。', audience: '所有上班族', prompt: '帮我写一份本周工作周报，包含本周做了什么、结果、遇到的问题和下周计划。' },
  { id: 'doc-minutes', kind: 'doc', glyph: '纪', accent: '#2F6F8F', cat: '文档 · 纪要', name: '会议纪要', desc: '议题、结论、待办（谁在什么时候做完）。', audience: 'PM、行政', prompt: '整理一份会议纪要文档，包含议题、讨论要点、结论和待办事项。' },
  { id: 'doc-plan', kind: 'doc', glyph: '案', accent: '#C2571A', cat: '文档 · 策划', name: '活动策划案', desc: '目标、流程、分工、预算、风险预案。', audience: '运营、活动主理人', prompt: '写一份活动策划案文档，包含活动目标、流程安排、人员分工、预算和风险预案。' },
  { id: 'doc-proposal', kind: 'doc', glyph: '方', accent: '#5B5F97', cat: '文档 · 方案', name: '项目方案书', desc: '背景、目标、方案、里程碑与所需资源。', audience: 'PM、销售', prompt: '写一份项目方案书文档，包含背景、目标、整体方案、里程碑和所需资源。' },
  { id: 'doc-resume', kind: 'doc', glyph: '历', accent: '#8A5A2B', cat: '文档 · 求职', name: '个人简历', desc: '一页纸：自我介绍、经历、能力、代表项目。', audience: '求职者', prompt: '帮我写一份一页纸的个人简历文档，包含自我介绍、工作经历、能力和代表项目。' },
  { id: 'sheet-budget', kind: 'sheet', glyph: '预', accent: '#9A6A14', cat: '表格 · 预算', name: '活动预算表', desc: '科目、单价、数量、小计，自动合计与剩余。', audience: '运营、行政', prompt: '做一张活动预算表，列有科目、单价、数量、小计，自动算合计和剩余。' },
  { id: 'sheet-schedule', kind: 'sheet', glyph: '期', accent: '#2F6F8F', cat: '表格 · 排期', name: '项目排期表', desc: '任务、负责人、开始、截止、状态，超期标红。', audience: 'PM', prompt: '做一张项目排期表，包含任务、负责人、开始日期、截止日期和状态，超期自动标红。' },
  { id: 'sheet-okr', kind: 'sheet', glyph: 'O', accent: '#2F7A4F', cat: '表格 · 目标', name: 'OKR 跟踪表', desc: '目标、关键结果、进度、信心指数，自动算完成率。', audience: '团队负责人', prompt: '做一张 OKR 跟踪表，包含目标、关键结果、当前进度和信心指数，自动算完成率。' },
  { id: 'sheet-inventory', kind: 'sheet', glyph: '盘', accent: '#8A5A2B', cat: '表格 · 盘点', name: '库存盘点表', desc: '品名、分类、入库、出库、结余，低于安全线提醒。', audience: '店主、仓管', prompt: '做一张库存盘点表，包含品名、分类、入库、出库和结余，低于安全库存时标红。' },
  { id: 'sheet-signup', kind: 'sheet', glyph: '统', accent: '#C2571A', cat: '表格 · 统计', name: '报名统计表', desc: '姓名、联系方式、场次、是否到场，按场次自动计数。', audience: '运营、活动主理人', prompt: '做一张报名统计表，包含姓名、联系方式、场次和是否到场，按场次自动统计人数。' }
];
EXTRA_TEMPLATES.forEach(x => {
  const t = Object.assign({}, x);
  t.title = x.title || x.name;
  t.questions = KIND_QS[t.kind];
  t.plan = KIND_PLAN[t.kind](t);
  t.notDo = x.notDo || KIND_NOTDO[t.kind];
  t.checks = KIND_CHECKS[t.kind];
  TEMPLATES[t.id] = t;
});
const TPL_ORDER = ['market', 'shop', 'dashboard', 'launch', 'portfolio', 'todo',
  'ppt-launch', 'ppt-review', 'ppt-weekly', 'ppt-pitch', 'ppt-class', 'ppt-defense',
  'doc-weekly', 'doc-minutes', 'doc-plan', 'doc-proposal', 'doc-resume',
  'sheet-budget', 'sheet-schedule', 'sheet-okr', 'sheet-inventory', 'sheet-signup'];
const tplsOfKind = k => TPL_ORDER.filter(id => TEMPLATES[id].kind === k);

const PRESETS = {
  deepseek: { label: 'DeepSeek', base: 'https://api.deepseek.com/v1', model: 'deepseek-chat', models: ['deepseek-chat', 'deepseek-reasoner'] },
  openai: { label: 'OpenAI', base: 'https://api.openai.com/v1', model: 'gpt-4o-mini', models: ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4.1'] },
  qwen: { label: '通义千问', base: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus', models: ['qwen-plus', 'qwen-turbo', 'qwen-max'] },
  kimi: { label: 'Kimi', base: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k', models: ['moonshot-v1-8k', 'moonshot-v1-32k'] },
  openrouter: { label: 'OpenRouter', base: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini', models: ['openai/gpt-4o-mini', 'anthropic/claude-3.5-sonnet'] },
  custom: { label: '自定义', base: '', model: '', models: [] }
};
const PRESET_ORDER = ['deepseek', 'openai', 'qwen', 'kimi', 'openrouter', 'custom'];

/* ---------- 生成物：周末市集报名页 V1（清爽青绿） ---------- */
const PREVIEW_V1 = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>周末市集 · 秋日场</title>
<style>
:root{--g:#2F7A4F;--g2:#1F5A3A;--soft:#EAF2EA;--ring:rgba(47,122,79,.14);--ink:#22251F;--muted:#6E7268;--line:#DCE3D6;--bg:#F7F4EC;--card:#FFFDF8}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;font-family:-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;color:var(--ink);background:var(--bg);line-height:1.65;font-size:15px}
a{color:inherit;text-decoration:none}
.wrap{max-width:920px;margin:0 auto;padding:0 22px}
header{position:sticky;top:0;z-index:5;background:rgba(247,244,236,.93);backdrop-filter:blur(6px);border-bottom:1px solid var(--line)}
.nav{display:flex;align-items:center;justify-content:space-between;height:56px}
.logo{font-family:Georgia,"Songti SC",serif;font-weight:700;letter-spacing:1px;color:var(--g2);font-size:18px}
.nav nav{display:flex;gap:18px;font-size:13.5px;color:#4c5047}
.hero{padding:46px 0 34px;background:radial-gradient(120% 120% at 85% 0%,rgba(226,163,59,.22),transparent 55%)}
.tag{display:inline-block;font-size:12px;letter-spacing:2px;color:var(--g);border:1px solid var(--g);border-radius:999px;padding:2px 10px}
.hero h1{font-family:Georgia,"Songti SC",serif;font-size:38px;line-height:1.25;margin:14px 0 10px;letter-spacing:1px}
.hero p{color:var(--muted);max-width:520px;margin:0 0 20px}
.btn{display:inline-flex;align-items:center;gap:6px;background:var(--g);color:#fff;border:0;border-radius:999px;padding:10px 20px;font-size:14px;font-weight:600;cursor:pointer}
section{padding:26px 0}
.sec-h{font-family:Georgia,"Songti SC",serif;font-size:22px;margin:0 0 14px}
.facts{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.fact{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px}
.fact b{display:block;font-family:Georgia,"Songti SC",serif;font-size:20px;color:var(--g2)}
.fact span{font-size:13px;color:var(--muted)}
.sessions{display:grid;gap:10px}
.sess{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;text-align:left;background:var(--card);border:1.5px solid var(--line);border-radius:14px;padding:13px 16px;cursor:pointer;font:inherit;color:inherit}
.sess.sel{border-color:var(--g);background:var(--soft);box-shadow:0 0 0 3px var(--ring)}
.sess .t{font-weight:600}.sess .m{font-size:12.5px;color:var(--muted)}
.left{font-size:12.5px;border-radius:999px;background:var(--soft);color:var(--g2);padding:2px 10px;white-space:nowrap}
.left.low{background:#FBEFD9;color:#8A5A12}
.left.full{background:#F3E2DE;color:#9B3B2A}
form{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px;display:grid;gap:12px}
label{font-size:13px;font-weight:600;display:block;margin-bottom:4px}
input[type=text],input[type=tel]{width:100%;border:1px solid var(--line);border-radius:10px;padding:10px 12px;font:inherit;background:#fff;outline:none}
input:focus{border-color:var(--g);box-shadow:0 0 0 3px var(--ring)}
.row2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.hint{font-size:12.5px;color:var(--muted);min-height:18px}
.hint.bad{color:#B4432F}
.done{display:none;background:var(--soft);border:1px solid var(--g);border-radius:14px;padding:14px 16px}
.done.show{display:block}
.done b{color:var(--g2)}
.roster{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:6px}
.roster li{display:flex;justify-content:space-between;gap:10px;font-size:13px;background:var(--card);border:1px solid var(--line);border-radius:9px;padding:7px 11px}
.roster li span:last-child{color:var(--muted)}
footer{border-top:1px solid var(--line);color:var(--muted);font-size:12.5px;text-align:center;padding:22px 0 30px;margin-top:24px}
@media(max-width:640px){.hero h1{font-size:28px}.facts{grid-template-columns:1fr}.row2{grid-template-columns:1fr}.nav nav{display:none}}
</style>
</head>
<body>
<header><div class="wrap nav"><div class="logo">周末市集 · 秋日场</div><nav><a href="#about">关于</a><a href="#sessions">场次</a><a href="#signup">报名</a></nav></div></header>
<section class="hero"><div class="wrap"><span class="tag">10 月 · 城市客厅</span><h1>把周末交给手作与风。</h1><p>20 多个手作摊位、两场现场音乐和一杯认真冲的咖啡。选一个你喜欢的时段，来摆摊、来逛、来发呆都可以。</p><a class="btn" href="#sessions">选个场次报名 ↓</a></div></section>
<section id="about"><div class="wrap"><h2 class="sec-h">这场市集有什么</h2><div class="facts"><div class="fact"><b>20+</b><span>手作与独立品牌摊位</span></div><div class="fact"><b>2 场</b><span>午后现场音乐</span></div><div class="fact"><b>免费</b><span>入场，报名优先留位</span></div></div></div></section>
<section id="sessions"><div class="wrap"><h2 class="sec-h">选一个场次</h2><div class="sessions" id="sessions"></div></div></section>
<section id="signup"><div class="wrap"><h2 class="sec-h">填表报名</h2><form id="form" novalidate>
<div class="row2"><div><label for="name">怎么称呼你</label><input id="name" type="text" placeholder="例如：小豆" autocomplete="off"></div><div><label for="phone">手机号</label><input id="phone" type="tel" placeholder="11 位手机号" autocomplete="off" maxlength="11"></div></div>
<div><button class="btn" type="submit">确认报名</button> <span class="hint" id="hint" style="margin-left:8px"></span></div>
<div class="done" id="done"><b>报名成功，摊位见！</b><div id="doneText"></div></div>
</form>
<h3 class="sec-h" style="font-size:17px;margin-top:22px">已报名的小伙伴</h3><ul class="roster" id="roster"></ul></div></section>
<footer>周末市集 · 秋日场 ｜ 示例页面由 青云 生成</footer>
<script>
var SESSIONS=[{id:'sat-am',t:'周六 上午场',m:'10:00 – 12:00 · 城市客厅 A 区',cap:20,n:2},{id:'sat-pm',t:'周六 下午场',m:'14:00 – 16:00 · 城市客厅 A 区',cap:20,n:1},{id:'sun-am',t:'周日 上午场',m:'10:00 – 12:00 · 城市客厅 B 区',cap:20,n:0}];
var selected='sat-am';
var roster=[{name:'林小满',s:'周六 上午场'},{name:'阿泽',s:'周六 上午场'},{name:'陆青',s:'周六 下午场'}];
function $(id){return document.getElementById(id)}
function renderSessions(){var box=$('sessions');box.innerHTML='';SESSIONS.forEach(function(s){var left=s.cap-s.n;var b=document.createElement('button');b.type='button';b.className='sess'+(s.id===selected?' sel':'');b.setAttribute('data-id',s.id);var lc=left===0?'full':(left<=3?'low':'');b.innerHTML='<span><span class="t">'+s.t+'</span><div class="m">'+s.m+'</div></span><span class="left '+lc+'">'+(left===0?'已满':'余位 '+left)+'</span>';b.onclick=function(){selected=s.id;renderSessions();$('hint').textContent='';$('hint').className='hint'};box.appendChild(b)})}
function renderRoster(){var ul=$('roster');ul.innerHTML='';roster.forEach(function(r,i){var li=document.createElement('li');li.innerHTML='<span>'+(i+1)+'. '+r.name+'</span><span>'+r.s+'</span>';ul.appendChild(li)})}
$('form').addEventListener('submit',function(e){e.preventDefault();var name=$('name').value.trim();var phone=$('phone').value.trim();var hint=$('hint');var ok=true;if(name.length<1){ok=false;hint.textContent='先告诉我们怎么称呼你～'}else if(!/^1[3-9]\\d{9}$/.test(phone)){ok=false;hint.textContent='手机号看起来不太对，需要 11 位数字'}hint.className='hint'+(ok?'':' bad');if(!ok)return;var s=SESSIONS.filter(function(x){return x.id===selected})[0];if(!s){hint.textContent='还没选场次哦';hint.className='hint bad';return}if(s.cap-s.n<=0){hint.textContent='这个场次已满，换一个试试';hint.className='hint bad';return}s.n++;roster.push({name:name,s:s.t});hint.textContent='';$('doneText').textContent=name+'，你已报名「'+s.t+'」（'+s.m+'）。记得准时来，带上好心情。';$('done').classList.add('show');$('name').value='';$('phone').value='';renderSessions();renderRoster()});
renderSessions();renderRoster();
<\/script>
</body>
</html>`;

/* ---------- 生成物 V2（市集暖橙 + 往期回顾），由 V1 派生 ---------- */
const PAST_SECTION = '<section id="past"><div class="wrap"><h2 class="sec-h">往期回顾</h2><div class="past"><div class="p"><div class="cv a"></div><b>春分场</b><span>3 月 · 40+ 摊位</span></div><div class="p"><div class="cv b"></div><b>夏夜市集</b><span>7 月 · 夜场音乐</span></div><div class="p"><div class="cv c"></div><b>中秋手作</b><span>9 月 · 亲子专场</span></div></div></div></section>\n';
const PAST_CSS = '.past{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.past .p{background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:hidden;padding-bottom:12px}.past .cv{height:82px;margin-bottom:9px}.past .cv.a{background:linear-gradient(135deg,#BFD8C4,#E9D8A8)}.past .cv.b{background:linear-gradient(135deg,#2D3E5C,#C97B4A)}.past .cv.c{background:linear-gradient(135deg,#E8C9A0,#B7623C)}.past .p b{display:block;font-family:Georgia,"Songti SC",serif;font-size:16px;padding:0 13px}.past .p span{font-size:12.5px;color:var(--muted);padding:0 13px}@media(max-width:640px){.past{grid-template-columns:1fr}}';
const PREVIEW_V2 = PREVIEW_V1
  .replace('--g:#2F7A4F;--g2:#1F5A3A;--soft:#EAF2EA;--ring:rgba(47,122,79,.14);', '--g:#C2571A;--g2:#8F3D10;--soft:#FBEFE3;--ring:rgba(194,87,26,.16);')
  .replace('--line:#DCE3D6;--bg:#F7F4EC;', '--line:#EADCCB;--bg:#FBF5EC;')
  .replace('header{position:sticky;top:0;z-index:5;background:rgba(247,244,236,.93);', 'header{position:sticky;top:0;z-index:5;background:rgba(251,245,236,.93);')
  .replace('footer{border-top', PAST_CSS + 'footer{border-top')
  .replace('<a href="#sessions">场次</a><a href="#signup">报名</a>', '<a href="#sessions">场次</a><a href="#past">往期</a><a href="#signup">报名</a>')
  .replace('<section id="signup">', PAST_SECTION + '<section id="signup">');

const PREVIEWS = { market: { v1: PREVIEW_V1, v2: PREVIEW_V2 } };

/* ---------- 活动流（人话 + 可展开明细） ---------- */
/* 每一步背后做了什么，用人话讲；开发者视图里再附上技术原名 */
const TOOL_LABEL = { read_anchor: '读确认单', write_plan: '排计划', write_file: '写文件', edit_file: '改文件', static_check: '自己点一遍检查', finalize: '整理交付', read_file: '读当前文件', summarize_diff: '写变更说明' };
const ACTS_V1 = [
  { actor: '产品 · 小豆', ch: '豆', color: '#B0463A', tool: 'read_anchor', calls: 0, dur: '1.6s', tokens: 0,
    text: '读了一遍确认单，把页面拆成 4 块内容：活动介绍、场次选择、报名表、已报名名单。',
    detail: '读取需求锚点与 3 项已定选择，输出 4 个区块与先后顺序。' },
  { actor: '队长 · 阿禾', ch: '禾', color: '#1F5A3A', tool: 'write_plan', calls: 1, dur: '6.8s', tokens: 820,
    text: '定好了页面结构，准备开始写 index.html。',
    detail: '整页分 5 段：页头、主视觉、活动信息、场次、报名；只用一个文件，不依赖别的东西。' },
  { actor: '工程 · 阿青', ch: '青', color: '#2F7A4F', tool: 'write_file', calls: 1, dur: '9.4s', tokens: 1260,
    text: '把页面内容和文案写出来了：大标题、三张活动亮点卡、三个场次、报名表和名单。',
    detail: '写了 75 行页面代码；文案按「手作风 + 人话」的口径。' },
  { actor: '工程 · 阿青', ch: '青', color: '#2F7A4F', tool: 'edit_file', calls: 1, dur: '8.1s', tokens: 1040,
    text: '按「清爽青绿」配好了颜色和间距，手机上会自动收成单列。',
    detail: '主题变量 --g:#2F7A4F；窄屏断点 640px；表单焦点态加绿色描边。' },
  { actor: '工程 · 阿青', ch: '青', color: '#2F7A4F', tool: 'edit_file', calls: 1, dur: '7.9s', tokens: 760,
    text: '接上了报名逻辑：手机号校验、每场余位、报名成功后名字进入名单。',
    detail: '余位 = 名额 − 已报名；满场提示并阻止提交；成功后重置表单。' },
  { actor: '自检 · 小满', ch: '满', color: '#6B7F5A', tool: 'static_check', calls: 0, dur: '1.2s', tokens: 0,
    text: '自己点了一遍：空名字、错手机号、换场次、满场，4 条路径都符合预期。',
    detail: '自己点了一遍：该拦的都拦住了，余位不会算成负数，名单和报名结果对得上。顺手改了 1 处按钮文案。' },
  { actor: '队长 · 阿禾', ch: '禾', color: '#1F5A3A', tool: 'finalize', calls: 0, dur: '0.4s', tokens: 0,
    text: '整理成交付卡和验收清单。',
    detail: '保存产物 index.html；依据已定验收点生成 4 条人话验收项。' }
];

const ACTS_V2 = [
  { actor: '产品 · 小豆', ch: '豆', color: '#B0463A', tool: 'read_file', calls: 0, dur: '1.3s', tokens: 0,
    text: '读了一遍现在的页面和你的要求，确认只改两处：主题色、新增「往期回顾」，其余保持不动。',
    detail: '读取当前 index.html 与本次要求；范围锁定 2 项，不触碰报名逻辑。' },
  { actor: '工程 · 阿青', ch: '青', color: '#2F7A4F', tool: 'edit_file', calls: 2, dur: '38.6s', tokens: 420,
    text: '改主题色，并加上「往期回顾」区块。',
    detail: '主色换成暖橙；新增「往期回顾」区块与 3 张往期卡；导航加「往期」。第一次问模型超时（30 秒），自动再问 1 次后成功。',
    retryNote: '第一次超时（30.0s），自动重试 1 次后成功', failNote: '模型接口超时（30 秒没回应），正在自动重试 1/2…' },
  { actor: '自检 · 小满', ch: '满', color: '#6B7F5A', tool: 'static_check', calls: 0, dur: '1.1s', tokens: 0,
    text: '又点了一遍：暖橙配色、往期导航锚点、报名全流程都正常。',
    detail: '又点了一遍那 4 条路径；报名功能没被改坏。' },
  { actor: '队长 · 阿禾', ch: '禾', color: '#1F5A3A', tool: 'summarize_diff', calls: 1, dur: '2.4s', tokens: 310,
    text: '写好变更摘要和验收清单，页面已经更新。',
    detail: '写了 3 条人话变更要点与 3 段代码对比。' }
];

const CHANGE_ITEMS = [
  '主色从青绿换成了市集暖橙，按钮、标签和输入框的选中态一起换了。',
  '新增「往期回顾」区块：春分场、夏夜市集、中秋手作三张卡片，导航里也加了「往期」。'
];

const DIFF_LINES = [
  { t: 'hunk', s: '@@ 主题变量（配色）' },
  { t: 'del', s: '- :root{--g:#2F7A4F;--g2:#1F5A3A;--soft:#EAF2EA;--ring:rgba(47,122,79,.14);--line:#DCE3D6;--bg:#F7F4EC}' },
  { t: 'add', s: '+ :root{--g:#C2571A;--g2:#8F3D10;--soft:#FBEFE3;--ring:rgba(194,87,26,.16);--line:#EADCCB;--bg:#FBF5EC}' },
  { t: 'hunk', s: '@@ 导航（新增「往期」锚点）' },
  { t: 'del', s: '-     <a href="#sessions">场次</a><a href="#signup">报名</a>' },
  { t: 'add', s: '+     <a href="#sessions">场次</a><a href="#past">往期</a><a href="#signup">报名</a>' },
  { t: 'hunk', s: '@@ 新增区块 · 往期回顾' },
  { t: 'add', s: '+ <section id="past">' },
  { t: 'add', s: '+   <div class="wrap"><h2 class="sec-h">往期回顾</h2>' },
  { t: 'add', s: '+     <div class="past">' },
  { t: 'add', s: '+       <div class="p"><div class="cv a"></div><b>春分场</b><span>3 月 · 40+ 摊位</span></div>' },
  { t: 'add', s: '+       <div class="p"><div class="cv b"></div><b>夏夜市集</b><span>7 月 · 夜场音乐</span></div>' },
  { t: 'add', s: '+       <div class="p"><div class="cv c"></div><b>中秋手作</b><span>9 月 · 亲子专场</span></div>' },
  { t: 'add', s: '+     </div></div></section>' },
  { t: 'hunk', s: '@@ 其余内容未改动' }
];

const RAW_EVENTS = [
  'event: run.started      { "run": 1, "kind": "initial", "plan_steps": 5 }',
  'event: activity.start   { "step": 1, "actor": "pm",      "tool": "read_anchor" }',
  'event: activity.end     { "step": 1, "ok": true,  "duration_ms": 1600, "model_calls": 0, "tokens": 0 }',
  'event: activity.start   { "step": 2, "actor": "lead",    "tool": "write_plan" }',
  'event: activity.end     { "step": 2, "ok": true,  "duration_ms": 6800, "model_calls": 1, "tokens": 820 }',
  'event: activity.start   { "step": 3, "actor": "engineer","tool": "write_file" }',
  'event: activity.end     { "step": 3, "ok": true,  "duration_ms": 9400, "model_calls": 1, "tokens": 1260 }',
  'event: activity.start   { "step": 4, "actor": "engineer","tool": "edit_file" }',
  'event: activity.end     { "step": 4, "ok": true,  "duration_ms": 8100, "model_calls": 1, "tokens": 1040 }',
  'event: activity.start   { "step": 5, "actor": "engineer","tool": "edit_file" }',
  'event: activity.end     { "step": 5, "ok": true,  "duration_ms": 7900, "model_calls": 1, "tokens": 760 }',
  'event: activity.end     { "step": 6, "actor": "qa",      "tool": "static_check", "ok": true, "duration_ms": 1200 }',
  'event: artifact.saved   { "file": "index.html", "bytes": 8124 }',
  'event: activity.end     { "step": 7, "actor": "lead",    "tool": "finalize", "ok": true, "duration_ms": 400 }',
  'event: done             { "run": 1, "status": "completed", "duration_ms": 35400 }',
  '',
  '# —— 第二轮：继续修改 ——',
  'event: run.started      { "run": 2, "kind": "iterate", "request": "把主色换成暖橙，再加一个往期回顾区块" }',
  'event: activity.end     { "step": 8, "actor": "pm", "tool": "read_file", "ok": true, "duration_ms": 1300 }',
  'event: error            { "step": 9, "kind": "timeout", "human": "模型接口超时（30 秒没回应）", "retry": 1, "max_retry": 1, "will_retry": true }',
  'event: activity.end     { "step": 9, "actor": "engineer", "tool": "edit_file", "ok": true, "duration_ms": 38600, "model_calls": 2, "tokens": 420, "retried": 1 }',
  'event: artifact.saved   { "file": "index.html", "bytes": 9640, "updated": true }',
  'event: done             { "run": 2, "status": "completed", "duration_ms": 43400 }'
];

/* =========================================================================
 * 2. 状态与工具
 * ========================================================================= */
const S = {
  view: 'home',
  configured: false,       // 派生：至少连接了一个模型
  connections: [],         // 已连接的模型 [{ id, preset, base, model, key, lastTest }]
  defaultConn: null,       // 默认模型的 id
  prompt: '',
  selectedTpl: null,
  devView: false,
  project: null,
  rightTab: 'preview',
  tplCat: 'all',           // 模板页当前筛选的类型：all | web | slides | doc | sheet
  rightOpen: true,         // 右栏（预览 / 代码 / …）是否展开；没有产物时默认收起
  device: 'desktop',
  diffOpen: false,
  retestBusy: false,
  retestAt: '',
  composer: '',
  runIndex: 0,
  iterIndex: 0,
  modal: null,        // null | 'manage'
  adding: false,      // 模型弹层里：是否正在填写「添加模型」表单
  editingId: null,    // 正在替换密钥的模型 id（null = 新增）
  renaming: null,     // 左栏就地重命名：{ kind: 'project' | 'conv', id } | null
  renameVal: '',
  pendingStart: null, // { prompt, tplId }
  dialog: null,
  cfg: { preset: 'deepseek', key: '', base: PRESETS.deepseek.base, model: PRESETS.deepseek.model, models: [], tested: false, testing: false, msg: '', msgType: '', revealed: false }
};

let timers = [];
let lastFrameKey = null;
let lastShareKey = null;
let connSeq = 0;

/* 历史数据（原型内存）——两层：项目 → 对话；对话里只有一份当前产物（p.art），修改直接覆盖，不分版本
 * STORE.projects[id] = { id, title, tplId, expanded, convIds: [] }
 * STORE.convs[cid]   = 对话线程（phase / art / plan / answers …）
 */
const STORE = { pOrder: [], projects: {}, convs: {} };
let pidSeq = 0;
let cidSeq = 0;
const newPid = () => 'proj' + (++pidSeq);
const newCid = () => 'conv' + (++cidSeq);
const DEFAULT_ITER = '把主色换成暖橙，再加一个往期回顾区块';

function projectOf(p) { return p ? STORE.projects[p.projectId] : null; }
function addProject(proj, conv) {
  STORE.projects[proj.id] = proj;
  conv.projectId = proj.id;
  proj.convIds.push(conv.id);
  STORE.convs[conv.id] = conv;
  STORE.pOrder.unshift(proj.id);
}
function addConv(proj, conv) {
  conv.projectId = proj.id;
  proj.convIds.unshift(conv.id);
  STORE.convs[conv.id] = conv;
}
function latestConv(proj) { return STORE.convs[proj.convIds[0]]; }
function connById(id) { return S.connections.find(c => c.id === id) || null; }
function defaultConn() { return connById(S.defaultConn) || S.connections[0] || null; }
function syncConfigured() { S.configured = S.connections.length > 0; if (!connById(S.defaultConn)) S.defaultConn = S.connections[0] ? S.connections[0].id : null; }
function connText(d) { return (S.connections.length > 1 && d) ? (d.model + ' 等 ' + S.connections.length + ' 个') : (d ? d.model : ''); }
const autoRight = p => ['running', 'done', 'error', 'iterating'].includes(p.phase);

/* 切换对话前，把还在跑的动画收尾成稳定状态，避免卡在半路 */
function settleBusy() {
  const p = S.project;
  if (!p) return;
  if (p.phase === 'running') { p.phase = 'done'; p.art = 'v1'; S.runIndex = 7; }
  else if (p.phase === 'iterating') { p.phase = 'done'; p.art = 'v2'; S.iterIndex = 7; }
}

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Number(n).toLocaleString('en-US');
const tpl = p => TEMPLATES[p.tplId];
const hasArtifact = p => !!(p && p.art);
const isWarm = p => !!(p && p.art === 'v2');
const canShare = p => hasArtifact(p);

function later(fn, ms) { const id = setTimeout(fn, ms); timers.push(id); return id; }
function clearTimers() { timers.forEach(clearTimeout); timers = []; }

function stateInfo(p) {
  switch (p.phase) {
    case 'draft': return { t: '新对话', c: 'line' };
    case 'clarify': return { t: '等你回答', c: 'warn' };
    case 'confirm': return { t: '等你确认', c: 'warn' };
    case 'plan': return { t: '等你确认计划', c: 'warn' };
    case 'running': return { t: '正在生成', c: 'ok' };
    case 'iterating': return { t: '正在修改', c: 'ok' };
    case 'done': return { t: '已完成', c: 'ok' };
    case 'error': return { t: '需要重试', c: 'bad' };
    default: return { t: '', c: '' };
  }
}

/* 一条对话线程（从澄清开始） */
function newConvState(tplId, idea, convTitle) {
  const t = TEMPLATES[tplId];
  return {
    id: newCid(), projectId: '', convTitle: convTitle || '新对话', timeLabel: '刚刚',
    tplId: tplId, idea: idea || t.prompt, answers: {}, plan: t.plan.slice(), confirmed: false,
    phase: 'clarify', art: null,
    iterRequest: '把主色换成暖橙，再加一个往期回顾区块'
  };
}

/* 一条还没开口的新对话：只有底部输入框，没有引导 */
function newDraftConv(convTitle) {
  return {
    id: newCid(), projectId: '', convTitle: convTitle || '新对话', timeLabel: '刚刚',
    tplId: 'market', idea: '', answers: {}, plan: [], confirmed: false,
    phase: 'draft', art: null,
    iterRequest: '把主色换成暖橙，再加一个往期回顾区块'
  };
}

function defaultProject(tplId) { return newConvState(tplId); }

/* 预置的示例项目：项目「周末市集报名页」下一条「主对话」，已完成（暖橙 + 往期回顾），无 Key 可看 */
function sampleConv() {
  const p = newConvState('market');
  p.id = 'sample-market'; p.projectId = 'proj-sample'; p.timeLabel = '12-20 12:05'; p.convTitle = '主对话';
  p.answers = { 0: 0, 1: 0, 2: 0 }; p.confirmed = true;
  p.art = 'v2'; p.phase = 'done';
  return p;
}
function ensureSample() {
  if (!STORE.projects['proj-sample']) {
    const proj = { id: 'proj-sample', title: '周末市集报名页', tplId: 'market', expanded: true, convIds: [] };
    addProject(proj, sampleConv());
  }
  return STORE.convs['sample-market'];
}

/* =========================================================================
 * 3. 顶栏 / 首页 / 项目 / 分享页
 * ========================================================================= */
function modelBtnHTML() {
  const d = defaultConn();
  const label = d ? '模型 · ' + connText(d) : '连接模型';
  return `<button class="model-btn ${d ? '' : 'off'}" data-action="open-model" title="青云自己不提供模型：用你在模型平台申请的访问钥匙，可以连多个模型"><span class="dot"></span><span>${esc(label)}</span></button>`;
}

function renderChrome() {
  const el = document.getElementById('chrome');
  const brand = `<button class="brand" data-action="go-home"><span class="logo-mark">云</span><span class="brand-name">青云</span><span class="brand-sub">AI 创作工坊</span></button>`;
  if (S.view === 'workspace' && S.project) {
    const p = S.project, st = stateInfo(p), prj = projectOf(p);
    const crumb = (prj && p.convTitle && p.convTitle !== prj.title && p.convTitle !== '主对话' && p.convTitle !== '新对话') ? ' · ' + p.convTitle : '';
    el.innerHTML = `<div class="topbar ws"><div class="ws-left">${brand}<span class="vline"></span><span class="proj-title">${esc(prj ? prj.title : tpl(p).title)}${esc(crumb)}</span><span class="pill ${st.c}">${st.t}</span></div><div class="topbar-right">${S.devView ? '<span class="dev-flag" title="开发者视图：活动卡显示工具名 / 模型调用 / tokens，运行记录里有原始事件">DEV</span>' : ''}<div class="seg" title="简洁模式隐藏工具名与技术细节，开发者模式全部展开"><button class="${!S.devView ? 'on' : ''}" data-action="set-view" data-dev="0">简洁</button><button class="${S.devView ? 'on' : ''}" data-action="set-view" data-dev="1">开发者</button></div>${(!S.rightOpen && canShare(p)) ? '<button class="btn ghost sm ws-expand" data-action="toggle-right" title="展开预览与代码">展开预览 ▸</button>' : ''}${modelBtnHTML()}<button class="btn ghost sm" data-action="open-share" ${canShare(p) ? '' : 'disabled'}>分享</button><span class="avatar">H</span></div></div>`;
    return;
  }
  if (S.view === 'share') {
    el.innerHTML = `<div class="topbar">${brand}<span class="pill ok" style="margin-left:6px">只读分享 · 无需登录</span><div class="topbar-right"><button class="btn ghost sm" data-action="go-home">我也做一个 →</button></div></div>`;
    return;
  }
  const onHome = S.view === 'home', onTpl = S.view === 'templates';
  el.innerHTML = `<div class="topbar">${brand}<nav class="topnav"><button class="${onHome ? 'on' : ''}" data-action="go-home">首页</button><button class="${onTpl ? 'on' : ''}" data-action="open-templates" data-cat="all">模板</button></nav><div class="topbar-right">${modelBtnHTML()}</div></div>`;
}

function noticeHTML() {
  const d = defaultConn();
  if (!d) {
    return `<div class="notice-card"><span class="n-ico">⚿</span><div class="n-text"><b>还没连接模型。</b>青云自己不提供模型——填上你在模型平台申请的访问钥匙，就能开工。</div><button class="btn primary sm" data-action="open-model">去连接</button></div>`;
  }
  const more = S.connections.length > 1 ? `（共 ${S.connections.length} 个，默认用 ${esc(d.model)}）` : '';
  return `<div class="notice-card ok"><span class="n-ico">✓</span><div class="n-text"><b>已连接 · ${esc(PRESETS[d.preset].label)} · ${esc(d.model)}${more}</b>，用的是你自己申请的模型；访问钥匙加密保存，别人看不到。</div><button class="btn ghost sm" data-action="open-model">管理</button></div>`;
}

function thumbHTML(ta, tb, pill) {
  return `<div class="thumb" style="--ta:${ta};--tb:${tb}">${pill ? `<span class="t-pill">${esc(pill)}</span>` : ''}<div class="t-bar"></div><div class="t-h"></div><div class="t-h2"></div><div class="t-row"><i></i><i></i><i></i></div></div>`;
}

function homeHTML() {
  const dc = defaultConn();
  const kinds = KIND_ORDER.map(k => {
    const K = KINDS[k], list = tplsOfKind(k);
    const sample = list.slice(0, 4).map(id => TEMPLATES[id].name).join('、');
    return `<button class="kind-card" data-action="open-templates" data-cat="${k}">
      <span class="glyph" style="background:${K.accent}">${K.glyph}</span>
      <span class="kind-main"><b>${K.label}</b><span class="kind-sub">${K.short}</span><span class="kind-ex">例如：${sample}</span></span>
      <span class="kind-n">${list.length} 个模板 →</span>
    </button>`;
  }).join('');
  return `
  <section class="hero" id="top">
    <div class="hero-inner">
      <div class="kicker">浏览器里的 AI 创作工坊</div>
      <h1>把一句话，做成能用的东西。</h1>
      <p class="sub">网页应用、PPT、文档、表格都行：先问清 3 个关键选择，给一份你能改的计划，再动手做。做完直接点着试——不满意就接着说，它会直接帮你改好。</p>
      <div class="prompt-card">
        <textarea id="homePrompt" rows="2" placeholder="比如：帮我做一个周末市集报名页 / 一份新品发布会 PPT / 一张活动预算表…">${esc(S.prompt)}</textarea>
        <div class="prompt-foot"><span class="prompt-hint ${dc ? '' : 'off'}"><span class="dot"></span>${dc ? '用你的模型 · 默认 ' + esc(dc.model) + (S.connections.length > 1 ? '（共 ' + S.connections.length + ' 个模型）' : '') : '还没连接模型（先连上就能开工）'}</span><span class="grow"></span><button class="btn primary" data-action="start">开始创造 →</button></div>
      </div>
      <div class="hero-foot"><span>不用装软件</span><span>做出来的东西放心点开</span><span>你填的访问钥匙别人看不到</span></div>
    </div>
  </section>
  <div class="home-body">
    ${noticeHTML()}
    <div class="sec-head"><h2>能做什么</h2><span class="sec-note">四种都能做 · <button class="link" data-action="open-templates" data-cat="all">浏览全部 ${TPL_ORDER.length} 个模板 →</button></span></div>
    <div class="kind-grid">${kinds}</div>
    <p class="home-foot">青云 · 笔试 Demo 原型 · 生成物由你自带的模型产出 · 演示用，不写入真实数据</p>
  </div>`;
}

/* 模板页：四种类型的全部实例模板，按类型筛选 */
function templatesHTML() {
  const cat = S.tplCat || 'all';
  const cats = [['all', '全部', TPL_ORDER.length]].concat(KIND_ORDER.map(k => [k, KINDS[k].label, tplsOfKind(k).length]));
  const tabs = cats.map(([k, l, n]) => `<button class="cat-tab ${cat === k ? 'on' : ''}" data-action="set-tpl-cat" data-cat="${k}">${l}<span>${n}</span></button>`).join('');
  const list = cat === 'all' ? TPL_ORDER : tplsOfKind(cat);
  const cards = list.map(id => {
    const t = TEMPLATES[id], K = KINDS[t.kind];
    const subCat = t.cat.indexOf(K.label + ' · ') === 0 ? t.cat.slice(K.label.length + 3) : t.cat;
    return `<button class="tpl-card" data-action="pick-tpl" data-tpl="${id}"><div class="tpl-top"><span class="glyph" style="background:${t.accent}">${t.glyph}</span><div><span class="t-name">${esc(t.name)}</span><span class="t-cat">${K.label} · ${esc(subCat)}</span></div></div><div class="tpl-desc">${esc(t.desc)}</div><div class="tpl-foot"><span>${esc(t.audience)} · 3 个问题</span><span class="go">用它起步 →</span></div></button>`;
  }).join('');
  return `<div class="page">
    <div class="page-head"><div><h1>模板</h1><p>挑一个最接近的：起手句、默认三个问题和验收点都替你备好了；点一下带回去，还能改。</p></div><span class="sec-note">共 ${TPL_ORDER.length} 个实例模板 · 4 种产物</span></div>
    <div class="cat-tabs">${tabs}</div>
    <div class="tpl-grid">${cards}</div>
    <p class="home-foot">没找到合适的？<button class="link" data-action="go-home-focus">回首页用自己的话起手 →</button></p>
  </div>`;
}

function shareHTML() {
  return `<div class="share-wrap">
    <div class="share-head">
      <div class="s-kicker">只读分享</div>
      <h1>周末市集报名页</h1>
      <div class="s-meta"><span>由 Holly 用 青云 生成</span><span>·</span><span>2026-12-20</span><span class="pill line">已更新 · 暖橙 + 往期回顾</span><span class="pill ok">只读</span><span class="pill line">7 天内有效</span></div>
    </div>
    <div class="share-frame"><div class="pv-browser">
      <div class="pv-url"><span class="pv-dots"><i></i><i></i><i></i></span><span class="pv-addr"><span class="lock">▣</span> qingyun.app/s/7f3a2c · 只读分享 · 不调用模型</span></div>
      <div class="pv-viewport"><iframe id="shareFrame" title="只读分享的作品" sandbox="allow-scripts"></iframe></div>
    </div></div>
    <div class="share-cards">
      <div class="card"><div class="card-head"><span class="ico">✓</span><h4>这个作品能做什么</h4></div><ul><li>看活动介绍：三张事实卡、三场时间与地点</li><li>选场次：每场 20 人，实时显示余位</li><li>填姓名和手机报名：手机号校验、满场提示</li><li>报名成功后余位减 1，名字出现在名单里</li></ul></div>
      <div class="card"><div class="card-head"><span class="ico">⛨</span><h4>关于这个分享</h4></div><ul><li>只读：没有编辑、删除或重新生成的入口</li><li>不用登录，也看不到作者填的访问钥匙</li><li>别人打开这个分享，不会消耗作者的模型</li></ul></div>
    </div>
    <div class="share-cta"><p>也想把一句话做成能用的东西？</p><button class="btn primary" data-action="go-home">去青云做一个 →</button></div>
  </div>`;
}

function syncShareFrame() {
  const f = document.getElementById('shareFrame');
  if (!f || f.dataset.loaded === '1') return;
  f.dataset.loaded = '1';
  f.srcdoc = PREVIEWS.market.v2;
}

/* =========================================================================
 * 4. 工作台：左栏 / 中栏 / 时间线组件
 * ========================================================================= */
/* 重命名：左栏的项目名、对话名都可以双击或点 ✎ 就地改名 */
const isRenaming = (kind, id) => !!(S.renaming && S.renaming.kind === kind && S.renaming.id === id);
function renameInputHTML(kind, id) {
  return `<input class="rename-input" data-rename="${kind}" data-id="${id}" value="${esc(S.renameVal)}" maxlength="40" spellcheck="false" autocomplete="off">`;
}
function startRename(kind, id) {
  const pr = kind === 'project' ? STORE.projects[id] : null;
  const c = kind === 'conv' ? STORE.convs[id] : null;
  if (!pr && !c) return;
  S.renaming = { kind: kind, id: id };
  S.renameVal = pr ? pr.title : c.convTitle;
  render('keep');
  const inp = document.querySelector('.rename-input');
  if (inp) { inp.focus(); inp.select(); }
}
function commitRename(save) {
  const r = S.renaming;
  if (!r) return;
  S.renaming = null;
  if (save === false) { render('keep'); return; }
  const v = (S.renameVal || '').trim();
  if (!v) { render('keep'); toast('名字不能为空，已保留原来的名字'); return; }
  if (r.kind === 'project') { const pr = STORE.projects[r.id]; if (pr && pr.title !== v) { pr.title = v; toast('项目已改名为「' + v + '」'); } }
  else { const c = STORE.convs[r.id]; if (c && c.convTitle !== v) { c.convTitle = v; toast('对话已改名为「' + v + '」'); } }
  render('keep');
}

/* 左栏：＋新建项目 → 项目树（项目 → 对话），类似 Proma 的「项目 → 会话」 */
function railHTML(p) {
  const items = STORE.pOrder.map(pid => {
    const pr = STORE.projects[pid];
    const open = pr.expanded !== false;
    const latest = latestConv(pr), lst = stateInfo(latest), rt = TEMPLATES[pr.tplId];
    const prRen = isRenaming('project', pid);
    let h = `<div class="pnode ${open ? 'open' : ''}">
      <div class="prow">
        <button class="chev-btn" data-action="toggle-project" data-id="${pid}" title="${open ? '收起' : '展开'}" aria-label="${open ? '收起' : '展开'}">${open ? '▾' : '▸'}</button>
        ${prRen ? renameInputHTML('project', pid) : `<button class="phit" data-action="toggle-project" data-id="${pid}" data-dbl="rename-project" title="点击展开/收起，双击改名"><span class="ri-glyph" style="background:${rt.accent}">${rt.glyph}</span><span class="proj-name">${esc(pr.title)}</span><span class="pill mini ${lst.c}">${esc(lst.t)}</span></button><button class="rail-edit" data-action="start-rename" data-kind="project" data-id="${pid}" title="重命名项目" aria-label="重命名项目">✎</button>`}
      </div>`;
    if (open) {
      h += '<div class="clist">';
      pr.convIds.forEach(cid => {
        const c = STORE.convs[cid], on = c.id === p.id, cRen = isRenaming('conv', cid);
        h += `<div class="cnode ${on ? 'on' : ''}"><div class="crow">`;
        if (cRen) h += renameInputHTML('conv', cid);
        else h += `<button class="chit" data-action="switch-conv" data-id="${cid}" data-dbl="rename-conv" title="点击进入对话，双击改名"><span class="conv-ico">💬</span><span class="conv-name">${esc(c.convTitle || '新对话')}</span>${on ? '<span class="conv-cur" title="当前对话"></span>' : ''}</button><button class="rail-edit" data-action="start-rename" data-kind="conv" data-id="${cid}" title="重命名对话" aria-label="重命名对话">✎</button>`;
        h += '</div></div>';
      });
      h += `<button class="cnew" data-action="new-conv" data-pid="${pid}" title="在「${esc(pr.title)}」里再开一条对话">＋ 新对话</button>`;
      h += '</div>';
    }
    return h + '</div>';
  }).join('');
  return `<aside class="rail">
    <button class="btn primary sm rail-new" data-action="new-project">＋ 新建项目</button>
    <div class="rail-label">项目<span>${STORE.pOrder.length} 个</span></div>
    <div class="rail-tree">${items}</div>
    <div class="rail-bottom"><button data-action="go-home">← 回首页</button></div>
  </aside>`;
}

const GENERIC_ACTS_TEXT = [
  '读了一遍确认单，把要做的内容列成了 4 块。',
  '定好了整体结构，准备开始写成文件。',
  '把主体内容和文案写出来了。',
  '按你选的风格配好了颜色和排版。',
  '把关键细节补齐，并把主要路径跑了一遍。',
  '自己点了一遍：4 条关键路径都符合预期。',
  '整理成交付卡和验收清单。'
];
function actListV1(p) {
  if (p.tplId === 'market') return ACTS_V1;
  return ACTS_V1.map((a, i) => Object.assign({}, a, { text: GENERIC_ACTS_TEXT[i] }));
}

function bubbleU(text) { return `<div class="msg-user"><div class="bubble">${esc(text)}</div></div>`; }
function aiBlock(inner, name) {
  return `<div class="ai-row"><div class="ai-avatar">云</div><div class="ai-body"><div class="ai-name"><b>青云</b>${name ? ' · ' + esc(name) : ''}</div>${inner}</div></div>`;
}

function actHTML(a, opts) {
  opts = opts || {};
  const pending = !!opts.pending;
  return `<div class="act ${pending ? 'pending' : ''}">
    <div class="dot" style="background:${a.color}">${a.ch}</div>
    <div class="body">
      <div class="line"><div class="txt">${esc(a.text)}</div>${pending ? '<span class="spinner"></span>' : `<span class="dur">${a.dur}</span>`}</div>
      ${(a.retryNote && !pending) ? `<div class="sub retry-ok">↻ ${esc(a.retryNote)}</div>` : ''}
      <div class="meta"><span>${esc(a.actor)}</span><span>用了：${esc(TOOL_LABEL[a.tool] || a.tool)}</span><span>问模型 ${a.calls} 次</span><span>大约 ${a.tokens ? fmt(a.tokens) : 0} 字</span><span class="m-raw">${esc(a.tool)}</span></div>
      ${opts.noDetail ? '' : `<details><summary>看它做了什么</summary><div class="d-body">${esc(a.detail)}</div></details>`}
    </div>
  </div>`;
}

function actsV1HTML(n, p) {
  const list = actListV1(p);
  let h = '<div class="acts">';
  for (let i = 0; i < Math.min(n, list.length); i++) h += actHTML(list[i]);
  h += '</div>';
  return h;
}

function clarifyCardHTML(p) {
  const t = tpl(p), ans = p.answers || {};
  const qs = t.questions.map((q, qi) => {
    const opts = q.opts.map((o, oi) => `<button class="opt ${ans[qi] === oi ? 'sel' : ''}" data-action="pick-opt" data-q="${qi}" data-o="${oi}">${esc(o)}${oi === q.rec ? ' <span class="star">★ 推荐</span>' : ''}</button>`).join('');
    return `<div class="q"><div class="q-title"><span class="q-no">${qi + 1}</span>${esc(q.q)}</div><div class="opts">${opts}</div></div>`;
  }).join('');
  const answered = Object.keys(ans).length;
  return `<div class="card">
    <div class="card-head"><span class="ico">?</span><h4>需要你拍板的 3 个小问题</h4><span class="pill ok sp">约 20 秒</span></div>
    <div class="card-sub">都不难，点一下就行。拿不准的，点「你来定」我会按推荐项来。</div>
    ${qs}
    <div class="card-foot"><span class="foot-note">已选 ${answered} / ${t.questions.length} 题</span><button class="btn ghost sm" data-action="auto-answers">你来定，直接开始</button><button class="btn primary sm" data-action="submit-answers">就按这个来 →</button></div>
  </div>`;
}

const shortQ = q => q.replace(/？$/, '');
function confirmCardHTML(p, locked) {
  const t = tpl(p), ans = p.answers || {};
  const rows = t.questions.map((q, i) => `<div class="kv"><span class="k">${esc(shortQ(q.q))}</span><span class="v">${esc(q.opts[ans[i] != null ? ans[i] : q.rec])}</span></div>`).join('');
  return `<div class="card confirm-wrap">
    ${locked ? '<div class="stamp">已确认</div>' : ''}
    <div class="card-head"><span class="ico">▤</span><h4>一页确认单</h4><span class="pill ${locked ? 'ok' : 'warn'} sp">${locked ? '已锁定 · 作为后续依据' : '确认后才会动手'}</span></div>
    <h3 style="font-family:var(--serif);font-size:20px;margin:2px 0 8px;letter-spacing:.5px">${esc(t.title)}</h3>
    <div class="anchor"><div class="a-label">⚿ 你的原话 · 后续每次修改都会带上它</div><div class="a-text">${esc(p.idea)}</div></div>
    <div class="kv"><span class="k">要做成什么</span><span class="v">${esc(t.desc)}</span></div>
    ${rows}
    <div class="kv"><span class="k">这次先不做</span><span class="v">${esc(t.notDo)}</span></div>
    <div class="kv"><span class="k">交付形式</span><span class="v">一个可以直接打开的文件 · 不用登录 · 可以下载</span></div>
    ${locked ? '' : `<div class="card-foot"><span class="foot-note">确认后，这几项会作为每一次修改的依据</span><button class="btn ghost sm" data-action="back-clarify">有要改的</button><button class="btn primary sm" data-action="confirm-sheet">确认，就这样 ✓</button></div>`}
  </div>`;
}

function planCardHTML(p) {
  const steps = p.plan.map((s, i) => `<div class="plan-step"><span class="num">${i + 1}</span><span class="p-text" contenteditable="true" data-plan-step="${i}" spellcheck="false">${esc(s)}</span><span class="p-pen">✎</span></div>`).join('');
  return `<div class="card plan-card">
    <div class="card-head"><span class="ico">▦</span><h4 class="plan-title">执行计划</h4><span class="pill warn sp">可改</span></div>
    <div class="card-sub">点任意一步的文字就能改措辞；开始后我会严格按这份计划走。</div>
    ${steps}
    <div class="card-foot"><span class="foot-note">预计 1–2 分钟 · 大约问 5 次模型 · 用你自己的模型账号</span><button class="btn ghost sm" data-action="reset-plan">恢复默认</button><button class="btn primary sm" data-action="start-run">开始执行 →</button></div>
  </div>`;
}

function progressCard(n) {
  const names = ['理清要做什么', '定结构', '写内容', '试一遍', '完成'], thr = [1, 2, 4, 5, 7];
  let html = `<div class="card progress-card"><div class="progress-top"><span><b>正在做第一版</b> · 你不用盯着，去忙别的也可以</span><span>已完成 ${Math.min(n, 7)} / 7 步 · 大约还要 ${Math.max(4, Math.round((7 - n) * 1.25))} 秒</span></div><div class="p-nodes">`;
  names.forEach((nm, i) => {
    const d = n >= thr[i], cur = !d && (i === 0 || n >= thr[i - 1]);
    if (i > 0) html += `<span class="p-link ${n >= thr[i] ? 'done' : ''}"></span>`;
    html += `<div class="p-node ${d ? 'done' : (cur ? 'cur' : '')}"><i></i><span>${nm}</span></div>`;
  });
  return html + '</div></div>';
}

function iterBlockHTML(it) {
  let h = '<div class="acts">';
  if (it >= 1) h += actHTML(ACTS_V2[0]);
  if (it === 2) h += actHTML(ACTS_V2[1], { pending: true, noDetail: true });
  if (it === 3) h += `<div class="act"><div class="dot warn">!</div><div class="body"><div class="line"><div class="txt">${esc(ACTS_V2[1].text)}</div><span class="spinner"></span></div><div class="sub err">${esc(ACTS_V2[1].failNote)}</div></div></div>`;
  if (it >= 4) h += actHTML(ACTS_V2[1]);
  if (it >= 5) h += actHTML(ACTS_V2[2]);
  if (it >= 6) h += actHTML(ACTS_V2[3]);
  h += '</div>';
  if (it === 1 || it === 4 || it === 5) h += '<div class="thinking"><i></i><i></i><i></i> 正在处理下一步…</div>';
  return h;
}

function deliverCardHTML(p) {
  const t = tpl(p), warm = isWarm(p);
  return `<div class="deliver">
    <div class="deliver-top"><span class="glyph" style="background:${t.accent}">${t.glyph}</span><div><div class="d-kicker">交付卡</div><h4>${esc(t.title)}</h4></div><span class="pill ok">${warm ? '已更新' : '已保存'}</span></div>
    <p>${esc(t.desc)}</p>
    <div class="chips"><span>${esc(KINDS[t.kind].deliver)}</span><span>1 个文件${t.id === 'market' ? ' · 75 行' : ''}</span><span>自检 4 / 4 通过</span><span>可下载</span></div>
    <div class="deliver-actions"><button class="btn primary sm" data-action="open-tab" data-tab="preview">打开预览</button><button class="btn ghost sm" data-action="open-tab" data-tab="accept">看验收清单</button><button class="btn ghost sm" data-action="download">下载文件</button></div>
  </div>`;
}

function changeCardHTML() {
  return `<div class="card" style="margin-top:12px">
    <div class="card-head"><span class="ico">✎</span><h4>这次改了什么</h4><span class="pill ok sp">已更新</span></div>
    <ul class="change-list">${CHANGE_ITEMS.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <div class="chips"><span>3 处修改</span><span>1 个文件</span><span>其余内容未动</span></div>
    <div class="deliver-actions"><button class="btn primary sm" data-action="open-diff">查看代码改动</button><button class="btn ghost sm" data-action="open-tab" data-tab="preview">看更新后的页面</button></div>
  </div>`;
}

function errorCardHTML() {
  return `<div class="card err-card">
    <div class="card-head"><span class="ico">!</span><h4>模型接口超时了</h4><span class="pill bad sp">自动重试 1 次后仍失败</span></div>
    <p>等了 30 秒没有回应，已经自动重试 1 次，仍然没成功。多半是模型那边暂时拥堵，或者你的模型账号余额不够、网络不太好——不是你的操作有问题。</p>
    <p class="muted">你的页面和访问钥匙都没有受影响，已经做好的内容还在，右边预览依然可以点。</p>
    <div class="deliver-actions"><button class="btn primary sm" data-action="retry-iter">再试一次</button><button class="btn ghost sm" data-action="open-tab" data-tab="obs">看运行记录</button></div>
  </div>`;
}

function suggHTML(p) {
  if (p.phase !== 'done' || p.tplId !== 'market') return '';
  return `<div class="sugg"><button data-action="demo-iterate">把主色换成暖橙，再加一个往期回顾区块</button><button data-action="demo-iterate-2">还能怎么改？举个例子</button></div>`;
}

function timelineHTML(p) {
  let h = '';
  const idea = p.idea;
  const firstBlock = actsV1HTML(7, p) + deliverCardHTML(p);
  const revised = isWarm(p);
  const firstMsg = '第一版做好了，右边可以直接点着试；想改哪里，在下面接着说就行。';
  if (p.phase === 'draft') return `<div class="tl-inner"></div>`;
  h += bubbleU(idea);
  switch (p.phase) {
    case 'clarify':
      h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">好主意，动工之前我想先和你确认 3 件小事——都是点一下就能选的问题。拿不准的，直接点「你来定」。</div>` + clarifyCardHTML(p), '先问三件事');
      break;
    case 'confirm':
      h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">收到，我把你的想法和刚才的选择整理成了一页确认单。你确认之后我才开始动手。</div>` + confirmCardHTML(p, false), '整理成确认单');
      break;
    case 'plan':
      h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">确认单已锁定，它会跟着这条对话一直保留。下面是我准备怎么干——点任意一步的文字就能改，改完再开始。</div>` + confirmCardHTML(p, true) + '<div style="height:10px"></div>' + planCardHTML(p), '排了一个计划');
      break;
    case 'running':
      h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">开始执行。这一步你什么都不用做，去忙别的也可以；每做完一件事都会记在下面。</div>` + progressCard(S.runIndex) + actsV1HTML(S.runIndex, p) + (S.runIndex < 7 ? '<div class="thinking"><i></i><i></i><i></i> 正在处理下一步…</div>' : ''), '开始动手');
      break;
    case 'done':
      h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">${firstMsg}</div>` + firstBlock, '第一版交付');
      if (revised) {
        h += bubbleU(p.iterRequest);
        h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">改好了，页面已经直接更新成新版（旧的已被替换）。代码改动默认折叠着，先给你一段人话版。</div>` + iterBlockHTML(7) + changeCardHTML() + suggHTML(p), '改好了');
      } else {
        h += suggHTML(p);
      }
      break;
    case 'error':
      h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">${firstMsg}</div>` + firstBlock, '第一版交付');
      h += bubbleU(p.iterRequest);
      h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">收到，我来改这两处，其余保持不动。</div>` + errorCardHTML(), '这次修改没跑完');
      break;
    case 'iterating':
      h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">${firstMsg}</div>` + firstBlock, '第一版交付');
      h += bubbleU(p.iterRequest);
      h += aiBlock(`<div class="ai-text" style="margin-bottom:8px">收到，只改你说的两处，其余保持不动。</div>` + iterBlockHTML(S.iterIndex), '继续修改');
      break;
  }
  return `<div class="tl-inner">${h}</div>`;
}

function composerPlaceholder(p) {
  switch (p.phase) {
    case 'draft': return '说说你想做什么…';
    case 'clarify': return '先选一下上面的问题，或者点「你来定」';
    case 'confirm': return '看一遍确认单，点「确认，就这样」继续';
    case 'plan': return '计划确认后点「开始执行」';
    case 'running': return '正在生成第一版，稍等一会儿…';
    case 'iterating': return '正在修改，稍等一会儿…';
    case 'done': return '接着说你想改的地方，比如：把主色换成暖橙…';
    case 'error': return '可以点「再试一次」，或者在这里补充要求';
    default: return '';
  }
}
function composerEnabled(p) { return ['draft', 'done', 'error'].includes(p.phase); }

function centerHTML(p) {
  const enabled = composerEnabled(p);
  const tip = p.phase === 'draft' ? '' : (p.phase === 'running' || p.phase === 'iterating') ? '不用盯着 · 完成后会出现在右栏' : 'Enter 发送 · Shift+Enter 换行';
  return `<section class="center">
    <div class="tl-scroll" id="tlScroll">${timelineHTML(p)}</div>
    <div class="composer"><div class="composer-box"><textarea id="composer" rows="1" placeholder="${esc(composerPlaceholder(p))}" ${enabled ? '' : 'disabled'}>${esc(S.composer)}</textarea><button class="send" data-action="send" ${enabled ? '' : 'disabled'} title="发送" aria-label="发送"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg></button></div><div class="composer-tip">${tip}</div></div>
  </section>`;
}

function renderStage() {
  const stage = document.getElementById('stage');
  if (S.view === 'home') stage.innerHTML = homeHTML();
  else if (S.view === 'templates') stage.innerHTML = templatesHTML();
  else if (S.view === 'share') { stage.innerHTML = shareHTML(); syncShareFrame(); }
  else if (S.view === 'workspace' && S.project) {
    const p = S.project;
    stage.innerHTML = railHTML(p) + centerHTML(p);
  }
}

/* =========================================================================
 * 5. 右栏：预览 / 代码 / 变更 / 验收 / 运行记录
 * ========================================================================= */
const OBS_WHAT_V1 = ['读确认单，拆出 4 块内容', '定页面结构', '写页面内容和文案', '配色与排版（清爽青绿）', '接上报名功能', '自己点了 4 条关键路径', '整理交付与验收清单'];
const OBS_WHAT_V2 = ['读当前页面与本次要求', '改主题色 + 加往期回顾', '又点了 4 条关键路径', '写变更说明与验收清单'];

function pvToolbarHTML(p) {
  return `<div class="seg"><button class="${S.device === 'desktop' ? 'on' : ''}" data-action="device" data-device="desktop">桌面</button><button class="${S.device === 'mobile' ? 'on' : ''}" data-action="device" data-device="mobile">手机</button></div><button class="tool-btn" data-action="reload-preview">↻ 刷新</button><button class="tool-btn" data-action="new-window" ${hasArtifact(p) ? '' : 'disabled'}>↗ 新窗口</button><span class="sp"></span><button class="tool-btn" data-action="open-share" ${canShare(p) ? '' : 'disabled'}>只读分享链接</button>`;
}

function previewNote(p) {
  if (p.phase === 'iterating') return '正在按你的要求修改… 这里先显示修改前的页面，改完会自动更新。';
  return '';
}

function runningHumanLine(n) {
  if (n <= 0) return '正在读确认单…';
  if (n === 1) return '在定整体结构…';
  if (n === 2) return '在写主体内容和文案…';
  if (n <= 4) return '在配颜色、排版和主要功能…';
  if (n === 5) return '在自己点一遍…';
  return '在收尾整理…';
}

function previewCover(p) {
  const t = tpl(p);
  if (p.phase === 'draft') {
    return `<span class="cover-badge">◌</span><b>预览会出现在这里</b><span>生成第一版之后就能在这里点着试。</span>`;
  }
  if (p.phase === 'clarify' || p.phase === 'confirm' || p.phase === 'plan') {
    const msg = p.phase === 'clarify' ? '先在左边回答 3 个小问题，确认之后第一版就会出现在这里。' : (p.phase === 'confirm' ? '确认单锁定后，再排个计划就可以开工了。' : '计划确认后点「开始执行」，第一版生成完就能在这里点着试。');
    return `<span class="cover-badge">◌</span><b>预览会出现在这里</b><span>${msg}</span>`;
  }
  if (p.phase === 'running') {
    return `<div class="skel"><i></i><i></i><i></i><i></i></div><b>正在搭建第一版…</b><span>${runningHumanLine(S.runIndex)}</span>`;
  }
  if (p.tplId !== 'market') {
    return `<span class="cover-badge amber" style="background:${KINDS[t.kind].tint};color:${KINDS[t.kind].accent}">${t.glyph}</span><b>「${esc(t.name)}」在原型里没有内置真实产物</b><span>原型只为「活动报名页」内置了可交互的生成示例；其他模板演示「起手 → 澄清 → 确认 → 计划 → 通用交付」这段流程。真实版本里，它会产出：${esc(KINDS[t.kind].deliver)}。</span>`;
  }
  return '';
}

function syncPreviewFrame(p) {
  const f = document.getElementById('previewFrame');
  if (!f) return;
  const t = tpl(p);
  let html = null, key = 'none:' + t.id;
  if (t.id === 'market' && hasArtifact(p)) {
    const v = isWarm(p) ? 'v2' : 'v1';
    html = PREVIEWS.market[v]; key = 'market:' + v;
  }
  if (key === lastFrameKey) return;
  lastFrameKey = key;
  f.srcdoc = html || '<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px;color:#999">（无内置预览）</body></html>';
}

function codeLinesHTML(src) {
  return src.split('\n').map((l, i) => `<div class="code-line"><span class="ln">${i + 1}</span><span class="lc">${esc(l) || ' '}</span></div>`).join('');
}

function paneCodeHTML(p) {
  if (!hasArtifact(p)) {
    return `<div class="empty-card"><b>还没有可看的文件</b>第一版生成后，这里会出现做好的文件，可以一行行看。右边预览看到的就是它。</div>`;
  }
  const t = tpl(p);
  if (t.id !== 'market') return `<div class="empty-card"><b>该模板在原型里没有内置产物代码</b>原型为「活动报名页」内置了真实可看的文件；其他模板演示流程到「通用交付」。真实版本会产出：${esc(KINDS[t.kind].deliver)}。</div>`;
  const v = isWarm(p) ? 'v2' : 'v1';
  const src = PREVIEWS.market[v], lines = src.split('\n');
  return `<div class="pane-title-row"><b>文件</b><span class="code-meta"><span style="font-family:var(--mono);font-size:11px;background:#F1ECE0;border-radius:5px;padding:1px 6px">index.html</span><span>1 个文件 · ${lines.length} 行 · ${(src.length / 1024).toFixed(1)} KB</span></span></div><div class="code-box"><pre>${codeLinesHTML(src)}</pre></div><p class="pane-note">右边预览看到的就是这个文件，不用安装任何东西。刷新预览后，表单里已经填过的内容会清空，这是正常的。</p>`;
}

function changeSummaryHTML() {
  const diffToggle = `<button class="btn ghost sm" data-action="toggle-diff">${S.diffOpen ? '收起代码改动' : '查看代码改动（3 处）'}</button>`;
  const diff = S.diffOpen ? `<div class="code-box diff-box" style="margin-top:10px">${DIFF_LINES.map(d => `<div class="code-line ${d.t}"><span class="lc">${esc(d.s) || ' '}</span></div>`).join('')}</div>` : '';
  return `<div class="card" style="margin-bottom:10px"><div class="card-head"><span class="ico">✎</span><h4>这次改了什么</h4><span class="pill ok sp">已更新</span></div><ul class="change-list">${CHANGE_ITEMS.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="chips"><span>3 处修改</span><span>1 个文件</span><span>其余内容未动</span></div><div class="deliver-actions">${diffToggle}</div>${diff}</div>`;
}

function paneChangesHTML(p) {
  if (!hasArtifact(p)) {
    if (p.phase === 'running') return `<div class="empty-card"><b>第一版正在生成</b>等它跑完、继续提修改后，这里会出现「一段人话说明 + 默认收起来的代码对比」。</div>`;
    return `<div class="empty-card"><b>还没有变更</b>第一版生成后，继续提修改要求才会产生「改了什么」。</div>`;
  }
  if (p.phase === 'done' && !isWarm(p)) {
    return `<div class="empty-card"><b>还没有改过</b>继续在下面说要改哪里，这里会出现两样东西：一段看得懂的说明，和默认收起来的逐行代码对比。<button class="btn ghost sm" data-action="demo-iterate">试试让它改一改 →</button></div>`;
  }
  if (p.phase === 'iterating') return `<div class="empty-card"><b><span class="spinner"></span> 正在修改…</b>完成后会在这里给出这次的变更摘要与 diff。</div>`;
  if (p.phase === 'error') return `<div class="empty-card"><b>这次修改没有跑完</b>已做好的页面没有受影响，变更记录也不会写入。回到会话里点「再试一次」就好。</div>`;
  if (isWarm(p)) return `<div class="pane-title-row"><b>最近一次修改</b><span class="pill line">代码默认折叠</span></div>${changeSummaryHTML()}<p class="pane-note">只有点开「查看代码改动」才会显示一行行的代码对比——平时只看上面两句话就够了。</p>`;
  return '';
}

function paneAcceptHTML(p) {
  if (!hasArtifact(p)) {
    return `<div class="empty-card"><b>验收清单会在交付时自动生成</b>每一条都用「你可以这样点一遍」写成，不看代码也能自己确认做得对不对。</div>`;
  }
  const t = tpl(p), n = t.checks.length;
  const stamp = S.retestAt ? `上次复测：${S.retestAt} · ${n} / ${n} 通过` : `交付时已经自动验过一遍 · ${n} / ${n} 通过`;
  const items = t.checks.map(c => `<div class="acc-item"><span class="acc-check">✓</span><div class="a-main"><div class="a-t">${esc(c.t)}</div><div class="a-h">${esc(c.h)}</div></div><span class="pill ok">通过</span></div>`).join('');
  const versionNote = '';
  return `<div class="acc-head"><b>验收清单 · 点一遍就知道好不好</b><button class="btn ghost sm" data-action="retest" ${S.retestBusy ? 'disabled' : ''}>${S.retestBusy ? '正在再验一遍…' : '↻ 再验一遍'}</button></div><div class="acc-sub">每条都写清楚「看什么 / 试什么」。${versionNote}</div>${items}<div class="acc-foot">${stamp}。再验一遍会重新走一次那几条关键路径（原型里是演示）。</div>`;
}

function rowFromAct(a, what) { return { what: what, actor: a.actor, tool: a.tool, calls: a.calls, dur: a.dur, tokens: a.tokens }; }
function sumRows(rows) {
  let d = 0, calls = 0, tokens = 0;
  rows.forEach(r => { d += parseFloat(r.dur) || 0; calls += r.calls || 0; tokens += r.tokens || 0; });
  const dur = d >= 60 ? Math.floor(d / 60) + ' 分 ' + Math.round(d % 60) + ' 秒' : d.toFixed(1) + 's';
  return { dur: dur, calls: calls, tools: rows.length, tokens: tokens };
}
function tilesHTML(t) {
  return `<div class="obs-tiles"><div class="obs-tile"><b>${t.dur}</b><span>总共花了</span></div><div class="obs-tile"><b>${t.calls} 次</b><span>问了模型几次</span></div><div class="obs-tile"><b>${t.tools} 步</b><span>做了几步</span></div><div class="obs-tile"><b>约 ${fmt(t.tokens)} 字</b><span>估计的字数</span></div></div>`;
}
function obsTableHTML(rows) {
  const body = rows.map((r, i) => `<tr class="${r.fail ? 'fail' : ''}"><td class="num">${i + 1}</td><td class="t-what">${esc(r.what)}</td><td>${esc(r.actor)}<br><span class="t-tool">${esc(TOOL_LABEL[r.tool] || r.tool)}</span>${S.devView ? ' <span class="t-tool raw">' + esc(r.tool) + '</span>' : ''}</td><td class="num">${r.calls}</td><td class="num">${r.dur}</td><td class="num">${r.tokens ? '≈' + fmt(r.tokens) : '0'}</td><td>${r.fail ? '<span class="pill bad">' + esc(r.fail) + '</span>' : '<span class="pill ok">完成</span>'}</td></tr>`).join('');
  return `<div class="obs-scroll"><table class="obs-table"><thead><tr><th>#</th><th>做的事</th><th>谁在做 · 做了什么</th><th>问了模型</th><th>花了</th><th>大约字数</th><th>结果</th></tr></thead><tbody>${body}</tbody></table></div>`;
}

function paneObsHTML(p) {
  if (!hasArtifact(p)) {
    if (p.phase === 'running') {
      const list = actListV1(p), rows = list.slice(0, S.runIndex).map((a, i) => rowFromAct(a, OBS_WHAT_V1[i]));
      if (!rows.length) return `<div class="empty-card"><b>每一步都会记在这里</b>哪一步、谁在做、做了什么、花了多久、问了几次模型——做完一步记一步。<div style="margin-top:8px"><span class="spinner"></span></div></div>`;
      return `<div class="pane-title-row"><b>运行记录 · 第一轮进行中</b><span class="spinner"></span></div>${tilesHTML(sumRows(rows))}${obsTableHTML(rows)}<p class="obs-foot">字数按字数粗估，不是精确值。</p>`;
    }
    return `<div class="empty-card"><b>还没有运行记录</b>开始之后，这里会记下每一步：谁在做、做了什么、花了多久、问了几次模型、大概用了多少字。</div>`;
  }
  const rows1 = actListV1(p).map((a, i) => rowFromAct(a, OBS_WHAT_V1[i]));
  const rows2ok = ACTS_V2.map((a, i) => rowFromAct(a, OBS_WHAT_V2[i]));
  const rows2fail = [rowFromAct(ACTS_V2[0], OBS_WHAT_V2[0]), { what: '改主题色 + 加往期回顾（首次）', actor: '工程 · 阿青', tool: 'edit_file', calls: 2, dur: '60.0s', tokens: 0, fail: '超时' }];
  const runs = [{ title: '第 1 轮 · 初次生成', pill: '<span class="pill ok">完成</span>', rows: rows1 }];
  let all = rows1.slice();
  if (isWarm(p)) { runs.push({ title: '第 2 轮 · 继续修改', pill: '<span class="pill ok">完成 · 含 1 次自动重试</span>', rows: rows2ok }); all = all.concat(rows2ok); }
  else if (p.phase === 'error') { runs.push({ title: '第 2 轮 · 继续修改', pill: '<span class="pill bad">失败</span>', rows: rows2fail }); all = all.concat(rows2fail); }
  else if (p.phase === 'iterating') { runs.push({ title: '第 2 轮 · 继续修改', pill: '<span class="pill warn">进行中</span>', rows: [] }); }
  const tables = runs.map(r => `<div class="obs-run"><div class="obs-run-head"><b>${r.title}</b>${r.pill}</div>${r.rows.length ? obsTableHTML(r.rows) : '<div class="empty-card" style="text-align:left;padding:10px 12px"><span class="spinner"></span> 正在修改：改主题色 + 加往期回顾…</div>'}</div>`).join('');
  const raw = S.devView ? `<details class="raw-box"><summary>原始记录（给开发者看的，${RAW_EVENTS.filter(x => x && x[0] !== '#').length} 条）</summary><pre>${esc(RAW_EVENTS.join('\n'))}</pre></details>` : '';
  return `<div class="pane-title-row"><b>运行记录</b><span class="pill line">青云自己记的 · 不靠外部后台</span></div>${tilesHTML(sumRows(all))}${tables}<p class="obs-foot">字数：模型那边报了真实数字就用真实的，没报就按字数估算并标「估算」。花多久、多少次都是青云自己记下来的；切到顶栏「开发者」还能看到最原始的记录。</p>${raw}`;
}

function renderRightPanel() {
  const p = S.project;
  if (!p || S.view !== 'workspace' || !S.rightOpen) return;
  const tabs = [['preview', '预览'], ['code', '代码'], ['changes', '变更'], ['accept', '验收'], ['obs', '运行记录']];
  const obsDot = (p.phase === 'running' || p.phase === 'iterating') ? '<span class="t-dot"></span>' : '';
  document.getElementById('rpTabs').innerHTML = tabs.map(([k, l]) => `<button class="rp-tab ${S.rightTab === k ? 'on' : ''}" data-action="rtab" data-tab="${k}">${l}${k === 'obs' ? obsDot : ''}${k === 'changes' && isWarm(p) ? '<span class="t-cnt">改</span>' : ''}</button>`).join('') + `<button class="rp-collapse" data-action="toggle-right" title="收起预览与代码">»</button>`;
  document.querySelectorAll('.rp-pane').forEach(pane => pane.classList.toggle('active', pane.dataset.pane === S.rightTab));
  document.getElementById('pvToolbar').innerHTML = pvToolbarHTML(p);
  document.getElementById('pvNote').textContent = previewNote(p);
  document.getElementById('pvAddr').innerHTML = '<span class="lock">▣</span> preview.qingyun.app/p/7f3a2c · 安全预览 · 独立小窗';
  document.getElementById('pvStage').classList.toggle('mobile', S.device === 'mobile');
  const cover = document.getElementById('pvCover');
  const cv = previewCover(p);
  if (cv) { cover.classList.remove('hide'); cover.innerHTML = cv; } else { cover.classList.add('hide'); cover.innerHTML = ''; }
  document.getElementById('paneCode').innerHTML = paneCodeHTML(p);
  document.getElementById('paneChanges').innerHTML = paneChangesHTML(p);
  document.getElementById('paneAccept').innerHTML = paneAcceptHTML(p);
  document.getElementById('paneObs').innerHTML = paneObsHTML(p);
  syncPreviewFrame(p);
}

/* =========================================================================
 * 6. 弹层：连接模型 / 确认弹窗 / 轻提示
 * ========================================================================= */
const maskKey = k => !k ? 'sk-••••••••' : 'sk-••••••••' + k.slice(-4);

function renderModal() {
  const root = document.getElementById('modalRoot');
  if (!S.modal) { root.innerHTML = ''; return; }
  const cfg = S.cfg;
  const editing = S.editingId ? connById(S.editingId) : null;

  const cards = S.connections.map(c => {
    const isDef = c.id === S.defaultConn;
    return `<div class="conn-item ${isDef ? 'is-def' : ''}">
      <div class="ci-main">
        <div class="ci-top"><b>${esc(c.model)}</b>${isDef ? '<span class="pill ok">默认</span>' : ''}<span class="pill line">${esc(PRESETS[c.preset].label)}</span></div>
        <div class="ci-sub">地址 ${esc(c.base)}</div>
        <div class="ci-sub">访问钥匙 ${esc(maskKey(c.key))} · ${esc(c.lastTest || '已测试正常')}</div>
      </div>
      <div class="ci-actions">
        ${isDef ? '' : `<button class="tool-btn" data-action="set-default" data-id="${c.id}" type="button">设为默认</button>`}
        <button class="tool-btn" data-action="replace-key" data-id="${c.id}" type="button">换一把钥匙</button>
        <button class="tool-btn danger" data-action="delete-conn" data-id="${c.id}" type="button">移除</button>
      </div>
    </div>`;
  }).join('');

  let form = '';
  if (S.adding) {
    const presets = PRESET_ORDER.map(k => `<button class="preset ${cfg.preset === k ? 'on' : ''}" data-action="pick-preset" data-preset="${k}" type="button">${PRESETS[k].label}</button>`).join('');
    const chips = (cfg.models && cfg.models.length) ? `<div class="model-chips">${cfg.models.map(m => `<button data-action="pick-model" data-model="${esc(m)}" type="button">${esc(m)}</button>`).join('')}</div>` : '';
    const tline = cfg.testing ? `<div class="test-line"><span class="spinner"></span> 正在试着连接…</div>` : (cfg.msg ? `<div class="test-line ${cfg.msgType}">${cfg.msgType === 'ok' ? '✓' : '!'} ${esc(cfg.msg)}</div>` : `<div class="test-line">还没试过能不能连上</div>`);
    const title = editing ? '给「' + esc(editing.model) + '」换一把访问钥匙' : (S.connections.length ? '再连一个模型' : '连接你的模型');
    const saveLabel = S.connections.length ? '保存' : '保存并开始';
    form = `<div class="add-form ${S.connections.length ? '' : 'first'}">
      <div class="add-title">${title}</div>
      <label class="form-label">用哪家的模型</label><div class="preset-row">${presets}</div>
      <label class="form-label" for="cfgKey">访问钥匙</label><div class="input-row"><input class="form-input mono" id="cfgKey" type="${cfg.revealed ? 'text' : 'password'}" placeholder="sk- 开头的那串，在模型平台后台可以申请" value="${esc(cfg.key)}" autocomplete="off" spellcheck="false"><button class="tool-btn" data-action="toggle-reveal" type="button">${cfg.revealed ? '隐藏' : '显示'}</button></div>
      <label class="form-label" for="cfgBase">服务地址</label><input class="form-input mono" id="cfgBase" type="text" placeholder="一般选了上面的服务商会自动填好" value="${esc(cfg.base)}" autocomplete="off" spellcheck="false">
      <label class="form-label" for="cfgModel">具体用哪个模型</label><div class="input-row"><input class="form-input mono" id="cfgModel" type="text" placeholder="例如 deepseek-chat" value="${esc(cfg.model)}" autocomplete="off" spellcheck="false"><button class="tool-btn" data-action="fetch-models" type="button">查可用模型</button></div>
      ${chips}${tline}
      <div class="modal-actions">${S.connections.length ? '<button class="btn ghost sm" data-action="cancel-add" type="button">取消</button>' : ''}<span class="sp"></span><button class="btn ghost sm" data-action="test-model" ${cfg.testing ? 'disabled' : ''}>${cfg.testing ? '正在试…' : '试一下能不能连上'}</button><button class="btn primary sm" data-action="save-model" ${cfg.testing ? 'disabled' : ''}>${saveLabel}</button></div>
    </div>`;
  }

  root.innerHTML = `<div class="overlay"><div class="modal" role="dialog" aria-modal="true">
    <div class="modal-head"><span class="m-ico">⚿</span><div><h3>模型</h3><p>青云自己不提供模型。填上你自己的访问钥匙，就能用你自己的模型账号；可以连多个，并指定一个默认。</p></div><button class="modal-x" data-action="close-modal" aria-label="关闭">×</button></div>
    <div class="modal-body">
      ${S.pendingStart ? '<div class="modal-tip">开工前，先连上你自己的模型：青云自己不提供模型，用的是你自己的模型账号。</div>' : ''}
      ${S.connections.length ? `<div class="conn-list">${cards}</div>` : ''}
      ${(!S.adding && S.connections.length) ? `<div class="conn-add-row"><button class="btn ghost sm" data-action="add-conn" type="button">＋ 添加模型</button><span class="conn-add-hint">可以再接一家或者另一个模型；干活时用标了「默认」的那个</span></div>` : ''}
      ${form}
      <ul class="sec-notes"><li>访问钥匙加密保存，页面上只显示最后几位</li><li>钥匙只在青云自己的服务器上使用：不会发给别人的浏览器，不会写进你的作品，也不会留在记录里</li><li>分享出去的作品是只读的，别人打开不会消耗你的模型</li></ul>
    </div></div></div>`;
}

function renderDialog() {
  const root = document.getElementById('dialogRoot');
  if (!S.dialog) { root.innerHTML = ''; return; }
  const d = S.dialog;
  root.innerHTML = `<div class="overlay dlg"><div class="dialog" role="alertdialog" aria-modal="true"><h3>${esc(d.title)}</h3><p>${esc(d.text)}</p><div class="d-actions"><button class="btn ghost sm" data-action="dlg-cancel">再想想</button><button class="btn primary sm" data-action="dlg-ok">${esc(d.ok || '确定')}</button></div></div></div>`;
}

function askConfirm(d) { S.dialog = d; renderDialog(); }

function toast(msg) {
  const root = document.getElementById('toastRoot');
  while (root.children.length >= 2) root.removeChild(root.firstChild);
  const el = document.createElement('div');
  el.className = 'toast'; el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => { el.style.transition = 'opacity .25s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 260); }, 2800);
}

function closeModal() { S.modal = null; S.pendingStart = null; S.cfg.testing = false; S.adding = false; S.editingId = null; renderModal(); }

function resetCfgForm(presetKey) {
  const pr = PRESETS[presetKey || 'deepseek'];
  Object.assign(S.cfg, { preset: presetKey || 'deepseek', key: '', base: pr.base, model: pr.model, models: [], tested: false, testing: false, msg: '', msgType: '', revealed: false });
}
function openModelModal(adding) {
  S.modal = 'manage';
  S.adding = !!adding || S.connections.length === 0;
  S.editingId = null;
  if (S.adding) resetCfgForm('deepseek');
  renderModal();
}
function closeNav() { document.getElementById('protoNav').classList.remove('open'); }

/* =========================================================================
 * 7. 渲染主入口
 * ========================================================================= */
function render(scrollMode) {
  scrollMode = scrollMode || 'keep';
  const prev = document.getElementById('tlScroll');
  const prevTop = prev ? prev.scrollTop : 0;
  const prevRail = document.querySelector('.rail');
  const railTop = prevRail ? prevRail.scrollTop : 0;
  document.getElementById('app').className = (S.view === 'workspace') ? ('workspace' + (S.rightOpen ? '' : ' right-hidden')) : '';
  document.body.classList.toggle('dev', S.devView);
  renderChrome();
  renderStage();
  renderRightPanel();
  renderModal();
  renderDialog();
  const tl = document.getElementById('tlScroll');
  if (tl) { if (scrollMode === 'bottom') tl.scrollTop = tl.scrollHeight; else if (scrollMode === 'keep') tl.scrollTop = prevTop; }
  const railEl = document.querySelector('.rail');
  if (railEl) railEl.scrollTop = railTop;
}

/* =========================================================================
 * 8. 流程控制
 * ========================================================================= */
/* 进入一条对话：收尾上一个对话的动画 → 展开所属项目 → 切换选中 → 决定右栏开关 */
function enterConv(c, opts) {
  opts = opts || {};
  settleBusy(); clearTimers();
  const proj = projectOf(c);
  if (proj) proj.expanded = true;
  S.project = c; S.view = 'workspace'; S.rightTab = 'preview';
  S.rightOpen = opts.rightOpen != null ? opts.rightOpen : autoRight(c);
  S.device = 'desktop'; S.diffOpen = false; S.composer = ''; S.retestBusy = false; S.retestAt = '';
  S.runIndex = 7; S.iterIndex = 7;
  lastFrameKey = null;
  render('bottom');
  if (c.phase === 'draft') { const cm = document.getElementById('composer'); if (cm) cm.focus(); }
}

function openSample() {
  const c = ensureSample();
  Object.assign(c, sampleConv());
  const proj = STORE.projects['proj-sample'];
  proj.title = '周末市集报名页'; proj.tplId = 'market'; proj.expanded = true;
  enterConv(c, { rightOpen: true });
  toast('示例项目：已经做好的「周末市集报名页」，打开就能看，不用连模型');
}

function switchConv(cid) {
  const c = STORE.convs[cid];
  if (!c) return;
  if (S.project && S.project.id === cid && S.view === 'workspace') return;
  enterConv(c);
}

function openProject(pid) {
  const pr = STORE.projects[pid];
  if (!pr) return;
  enterConv(latestConv(pr), { rightOpen: autoRight(latestConv(pr)) });
}

/* 首页起手：新建一个项目 + 它的第一条对话（主对话） */
function startProject(prompt, tplId) {
  settleBusy(); clearTimers();
  const t = TEMPLATES[tplId];
  const p = newConvState(tplId, prompt && prompt.trim() ? prompt.trim() : t.prompt, '主对话');
  const proj = { id: newPid(), title: t.title, tplId: tplId, expanded: true, convIds: [] };
  addProject(proj, p);
  S.prompt = ''; S.selectedTpl = null;
  enterConv(p, { rightOpen: false });
  toast('已建好项目「' + t.title + '」，先确认 3 个小问题（左栏可以随时新建或切回别的对话）');
}

/* 左栏「＋ 新建项目」：不跳首页，直接在左栏建一个未命名项目并进入它的第一条对话 */
function createNewProject() {
  settleBusy(); clearTimers();
  const p = newDraftConv('新对话');
  const proj = { id: newPid(), title: '未命名项目', tplId: 'market', expanded: true, convIds: [] };
  addProject(proj, p);
  enterConv(p, { rightOpen: false });
  toast('新项目已建好：在下面用一句话起手，或点一个模板');
}

/* 在某个项目下再开一条新对话（同一项目里的另一个话题） */
function newConvInProject(projId) {
  const proj = STORE.projects[projId];
  if (!proj) return;
  settleBusy(); clearTimers();
  proj.expanded = true;
  const n = proj.convIds.length + 1;
  const conv = newDraftConv('新对话');
  addConv(proj, conv);
  enterConv(conv, { rightOpen: false });
  toast('已在「' + proj.title + '」下新开一条对话：用一句话说说这次想做什么');
}

/* 一句话里没选模板时，按关键词挑一个最接近的模板骨架（原型里的启发式） */
function detectTpl(text) {
  const t = text || '';
  if (/待办|todo/i.test(t)) return 'todo';
  if (/简历/.test(t)) return 'doc-resume';
  if (/作品集|portfolio/i.test(t)) return 'portfolio';
  if (/PPT|ppt|幻灯片|演示|路演|答辩|课件|培训/.test(t)) {
    if (/路演|融资/.test(t)) return 'ppt-pitch';
    if (/复盘/.test(t)) return 'ppt-review';
    if (/周报/.test(t)) return 'ppt-weekly';
    if (/答辩|开题/.test(t)) return 'ppt-defense';
    if (/课件|培训|课程|分享/.test(t)) return 'ppt-class';
    return 'ppt-launch';
  }
  if (/预算/.test(t)) return 'sheet-budget';
  if (/排期/.test(t)) return 'sheet-schedule';
  if (/OKR|okr|目标跟踪/.test(t)) return 'sheet-okr';
  if (/盘点|库存/.test(t)) return 'sheet-inventory';
  if (/统计表|报名统计/.test(t)) return 'sheet-signup';
  if (/周报|纪要|策划|方案书|方案|文档/.test(t)) {
    if (/纪要/.test(t)) return 'doc-minutes';
    if (/策划/.test(t)) return 'doc-plan';
    if (/方案/.test(t)) return 'doc-proposal';
    return 'doc-weekly';
  }
  if (/表格|excel|Excel/.test(t)) return 'sheet-budget';
  if (/看板|数据|报表|dashboard/i.test(t)) return 'dashboard';
  if (/落地页|官网|新品|发布页|landing/i.test(t)) return 'launch';
  if (/小店|下单|商城|咖啡|商品|购物车|菜单/.test(t)) return 'shop';
  return 'market';
}

/* 新对话（draft）开口：一句话或模板 → 进入澄清 */
/* 从第一句话里取一个短标题（去掉「帮我做一个」之类的开头），之后双击可改名 */
function autoTitle(text) {
  let t = (text || '').replace(/^(请|帮我|帮忙|我想|我要|想|给我)*\s*(做|写|开发|生成|搭|建|弄)(一个|一份|个|套)?\s*/, '');
  t = t.split(/[，,。.;；!！?？\n]/)[0].trim();
  return (t || text || '新对话').slice(0, 14);
}

function startFromDraft(text, tplIdOpt) {
  const p = S.project;
  if (!p || p.phase !== 'draft') return;
  const textIn = text && text.trim() ? text.trim() : null;
  const tplId = tplIdOpt || detectTpl(textIn || '');
  const t = TEMPLATES[tplId];
  p.tplId = tplId; p.idea = textIn || t.prompt;
  p.answers = {}; p.plan = t.plan.slice(); p.confirmed = false; p.phase = 'clarify';
  const proj = projectOf(p);
  const short = autoTitle(textIn || t.title);
  if (p.convTitle === '新对话') p.convTitle = short;
  if (proj && proj.title === '未命名项目') { proj.title = short; proj.tplId = tplId; }
  S.composer = ''; S.prompt = '';
  render('bottom');
  toast('已进入澄清 · ' + t.name);
}

function doStart() {
  const text = (S.prompt || '').trim();
  if (!text) { toast('先用一句话说说你想做什么'); const ta = document.getElementById('homePrompt'); if (ta) ta.focus(); return; }
  let tplId = detectTpl(text);
  if (S.selectedTpl && text === TEMPLATES[S.selectedTpl].prompt) tplId = S.selectedTpl;
  if (!S.connections.length) { S.pendingStart = { kind: 'home', prompt: text, tplId: tplId }; openModelModal(true); return; }
  startProject(text, tplId);
}

function startRunning() {
  clearTimers();
  const p = S.project;
  p.phase = 'running'; p.art = null;
  S.runIndex = 0; S.rightTab = 'preview'; S.rightOpen = true; S.retestBusy = false; S.retestAt = '';
  lastFrameKey = null;
  render('bottom');
  later(stepRunning, 750);
}
function stepRunning() {
  const p = S.project;
  if (!p || p.phase !== 'running') return;
  S.runIndex++;
  if (S.runIndex >= 7) {
    p.phase = 'done'; p.art = 'v1'; S.rightTab = 'preview';
    render('bottom');
    toast(S.rightOpen ? '第一版做好了，去右边点着试试' : '第一版做好了，点顶部的「展开预览」就能看');
    return;
  }
  render('bottom');
  later(stepRunning, S.runIndex === 1 ? 900 : 1300);
}

function beginIteration(text) {
  const p = S.project;
  if (!p) return;
  if (p.tplId !== 'market') { toast('原型只为「周末市集报名页」内置了迭代演示；其他模板演示到交付为止'); return; }
  if (!['done', 'error'].includes(p.phase)) return;
  if (!S.connections.length) { toast('模型连接已断开，先重新连接模型'); S.pendingStart = null; openModelModal(true); return; }
  clearTimers();
  p.iterRequest = (text && text.trim()) || DEFAULT_ITER;
  S.composer = ''; S.iterIndex = 0; S.rightTab = 'preview'; S.rightOpen = true; S.diffOpen = false;
  p.phase = 'iterating';
  render('bottom');
  later(stepIteration, 650);
}
function stepIteration() {
  const p = S.project;
  if (!p || p.phase !== 'iterating') return;
  S.iterIndex++;
  if (S.iterIndex >= 7) {
    p.phase = 'done'; p.art = 'v2'; S.rightTab = 'preview';
    render('bottom');
    toast('改好了：暖橙配色 + 往期回顾，页面已更新');
    return;
  }
  render('bottom');
  later(stepIteration, S.iterIndex === 3 ? 1500 : 1250);
}

function doSend() {
  const p = S.project;
  if (!p || !composerEnabled(p)) return;
  const text = (S.composer || '').trim();
  if (p.phase === 'draft') {
    if (!text) { toast('说说你想做什么吧'); const c = document.getElementById('composer'); if (c) c.focus(); return; }
    if (!S.connections.length) { S.pendingStart = { kind: 'draft', prompt: text }; openModelModal(true); return; }
    startFromDraft(text); return;
  }
  if (p.phase === 'error') { beginIteration(text || DEFAULT_ITER); return; }
  if (p.tplId !== 'market') { toast('原型只为「周末市集报名页」内置了迭代演示；其他模板演示到交付为止'); return; }
  if (!text) { toast('先说说想改哪里，比如：把主色换成暖橙'); const c = document.getElementById('composer'); if (c) c.focus(); return; }
  beginIteration(text);
}

function demoConnections() {
  if (!S.connections.length) {
    S.connections = [{ id: 'c-demo-1', preset: 'deepseek', base: PRESETS.deepseek.base, model: 'deepseek-chat', key: 'sk-demo-0000000000004f2a', lastTest: '连得上 · 0.6 秒' }];
    S.defaultConn = 'c-demo-1'; syncConfigured();
  }
}

function jumpTo(j) {
  settleBusy(); clearTimers();
  closeNav();
  if (j === 'home') { S.view = 'home'; render(); window.scrollTo(0, 0); return; }
  if (j === 'templates') { S.view = 'templates'; S.tplCat = 'all'; render(); window.scrollTo(0, 0); return; }
  if (j === 'share') { S.view = 'share'; render(); window.scrollTo(0, 0); return; }
  if (j === 'model') {
    S.view = 'home'; S.connections = []; S.defaultConn = null; syncConfigured(); S.pendingStart = null;
    openModelModal(true);
    render(); window.scrollTo(0, 0); return;
  }
  demoConnections();
  const p = newConvState('market');
  p.id = 'sample-market'; p.projectId = 'proj-sample'; p.timeLabel = '12-20 12:05'; p.convTitle = '主对话';
  p.answers = { 0: 0, 1: 0, 2: 0 };
  p.confirmed = ['plan', 'running', 'done', 'error', 'iterating'].includes(j);
  S.runIndex = 7; S.iterIndex = 7;
  switch (j) {
    case 'clarify': p.phase = 'clarify'; p.answers = {}; p.confirmed = false; S.runIndex = 0; break;
    case 'confirm': p.phase = 'confirm'; p.confirmed = false; S.runIndex = 0; break;
    case 'plan': p.phase = 'plan'; S.runIndex = 0; break;
    case 'running': p.phase = 'running'; S.runIndex = 0; break;
    case 'done': p.phase = 'done'; p.art = 'v1'; break;
    case 'error': p.phase = 'error'; p.art = 'v1'; break;
    case 'done2': p.phase = 'done'; p.art = 'v2'; break;
  }
  ensureSample();
  STORE.convs['sample-market'] = p;
  STORE.projects['proj-sample'].expanded = true;
  enterConv(p);
  if (j === 'running') later(stepRunning, 750);
}

/* =========================================================================
 * 9. 交互事件
 * ========================================================================= */
function handleAction(act, el) {
  const p = S.project, t = p ? tpl(p) : null;
  switch (act) {
    case 'go-home': settleBusy(); clearTimers(); S.view = 'home'; render(); window.scrollTo(0, 0); break;
    case 'go-home-focus':
      settleBusy(); clearTimers(); S.view = 'home'; S.prompt = ''; S.selectedTpl = null; render(); window.scrollTo(0, 0);
      setTimeout(() => { const ta = document.getElementById('homePrompt'); if (ta) ta.focus(); }, 80);
      break;
    case 'open-templates': settleBusy(); clearTimers(); S.view = 'templates'; S.tplCat = el.dataset.cat || 'all'; render(); window.scrollTo(0, 0); break;
    case 'set-tpl-cat': S.tplCat = el.dataset.cat || 'all'; render(); window.scrollTo(0, 0); break;
    case 'new-project': createNewProject(); break;
    case 'new-conv': newConvInProject(el.dataset.pid); break;
    case 'toggle-project': {
      const pr = STORE.projects[el.dataset.id];
      if (!pr) break;
      pr.expanded = pr.expanded === false ? true : false;
      render('keep');
      break;
    }
    case 'switch-conv': switchConv(el.dataset.id); break;
    case 'open-project': openProject(el.dataset.id); break;
    case 'draft-tpl': {
      if (!p || p.phase !== 'draft') break;
      const id = el.dataset.tpl, pr = TEMPLATES[id];
      if (!S.connections.length) { S.pendingStart = { kind: 'draft', prompt: pr.prompt, tplId: id }; openModelModal(true); break; }
      startFromDraft(pr.prompt, id);
      break;
    }
    case 'toggle-right':
      S.rightOpen = !S.rightOpen;
      render('keep');
      toast(S.rightOpen ? '已展开预览区' : '已收起预览区，对话区更宽了');
      break;
    case 'open-model':
      S.pendingStart = null;
      openModelModal(false);
      break;
    case 'close-modal': closeModal(); break;
    case 'add-conn': resetCfgForm('deepseek'); S.editingId = null; S.adding = true; renderModal(); break;
    case 'cancel-add': S.adding = false; S.editingId = null; S.cfg.testing = false; renderModal(); break;
    case 'replace-key': {
      const c = connById(el.dataset.id); if (!c) break;
      S.editingId = c.id; S.adding = true;
      Object.assign(S.cfg, { preset: c.preset, key: '', base: c.base, model: c.model, models: [], tested: false, testing: false, msg: '换了一把新钥匙，要再试一次能不能连上，然后再保存', msgType: '', revealed: false });
      renderModal();
      break;
    }
    case 'set-default': {
      const c = connById(el.dataset.id); if (!c) break;
      S.defaultConn = c.id; syncConfigured(); render(); toast('默认模型已切换为 ' + c.model);
      break;
    }
    case 'delete-conn': {
      const c = connById(el.dataset.id); if (!c) break;
      askConfirm({ title: '移除「' + c.model + '」？', text: '会断开这个模型，并删掉它保存的访问钥匙；已经做好的项目不受影响。', ok: '移除', onOk() {
        S.connections = S.connections.filter(x => x.id !== c.id);
        if (S.editingId === c.id) { S.editingId = null; }
        syncConfigured();
        if (!S.connections.length) { S.adding = true; resetCfgForm('deepseek'); }
        render(); toast('已移除 · ' + c.model + (S.connections.length ? '，默认模型：' + defaultConn().model : '，已没有已连接的模型'));
      } });
      break;
    }
    case 'pick-preset': {
      const k = el.dataset.preset, pr = PRESETS[k];
      S.cfg.preset = k; S.cfg.base = pr.base; S.cfg.model = pr.model; S.cfg.models = []; S.cfg.tested = false; S.cfg.msg = ''; S.cfg.msgType = '';
      renderModal();
      break;
    }
    case 'toggle-reveal': S.cfg.revealed = !S.cfg.revealed; renderModal(); break;
    case 'pick-model': S.cfg.model = el.dataset.model; S.cfg.tested = false; S.cfg.msg = ''; S.cfg.msgType = ''; renderModal(); break;
    case 'fetch-models': {
      const c = S.cfg;
      if (!c.key || c.key.length < 8) { c.msg = '先把访问钥匙填好，才能查有哪些模型能用'; c.msgType = 'bad'; renderModal(); break; }
      const list = PRESETS[c.preset].models || [];
      if (!list.length) { c.msg = '这家查不到模型清单，直接在上面手动填模型名字就行'; c.msgType = ''; c.models = []; renderModal(); break; }
      c.models = list; c.msg = '找到了 ' + list.length + ' 个能用的模型，点下面的名字选一个'; c.msgType = 'ok'; renderModal();
      break;
    }
    case 'test-model': {
      const c = S.cfg;
      if (!c.key || c.key.length < 8) { c.msg = '访问钥匙好像没填对，检查一下（一般是 sk- 开头的一长串）'; c.msgType = 'bad'; renderModal(); break; }
      if (!/^https?:\/\/[^\s]+$/i.test(c.base || '')) { c.msg = '服务地址要以 https:// 开头'; c.msgType = 'bad'; renderModal(); break; }
      if (!c.model) { c.msg = '还没填要用的模型名字'; c.msgType = 'bad'; renderModal(); break; }
      c.testing = true; c.msg = ''; c.msgType = ''; renderModal();
      later(() => {
        c.testing = false; c.tested = true;
        c.msg = '连上了 · ' + c.model + ' 可以用 · 用时 0.6 秒（演示）'; c.msgType = 'ok';
        if (S.modal === 'manage' && S.adding) renderModal();
      }, 900);
      break;
    }
    case 'save-model': {
      const c = S.cfg;
      if (c.testing) break;
      if (!c.tested) { c.msg = '先点一下「试一下能不能连上」，确认能用了再保存'; c.msgType = 'bad'; renderModal(); break; }
      if (!S.editingId) {
        const dup = S.connections.find(x => x.base === c.base && x.model === c.model);
        if (dup) { c.msg = '这个模型已经连过了：把它设为默认就行，或者换一个模型'; c.msgType = 'bad'; renderModal(); break; }
      }
      let savedId;
      if (S.editingId) {
        const i = S.connections.findIndex(x => x.id === S.editingId);
        S.connections[i] = Object.assign({}, S.connections[i], { preset: c.preset, base: c.base, model: c.model, key: c.key, lastTest: '连得上 · 0.6 秒' });
        savedId = S.editingId;
      } else {
        savedId = 'c' + (++connSeq);
        S.connections.push({ id: savedId, preset: c.preset, base: c.base, model: c.model, key: c.key, lastTest: '连得上 · 0.6 秒' });
        if (!S.defaultConn) S.defaultConn = savedId;
      }
      syncConfigured();
      S.editingId = null; S.adding = false;
      const pend = S.pendingStart; S.pendingStart = null; S.modal = null;
      if (pend && pend.kind === 'draft') { startFromDraft(pend.prompt, pend.tplId); }
      else if (pend) { startProject(pend.prompt, pend.tplId); }
      else {
        render();
        toast('已保存 · ' + c.model + '（现在一共 ' + S.connections.length + ' 个模型，默认用的是 ' + defaultConn().model + '）');
      }
      break;
    }
    case 'set-view': {
      S.devView = el.dataset.dev === '1';
      render('keep');
      toast(S.devView ? '已切到开发者视图：每一步会多显示底层工具名、问了几次模型、大约多少字，运行记录里还能看到原始记录' : '已切回简洁视图：技术细节已收起');
      break;
    }
    case 'open-sample': openSample(); break;
    case 'locked-tpl': toast('这是原型里的静态示例；点首页的示例作品「周末市集报名页」可以走完整流程'); break;
    case 'pick-tpl': {
      const id = el.dataset.tpl; S.selectedTpl = id; S.prompt = TEMPLATES[id].prompt;
      if (S.view !== 'home') { S.view = 'home'; render(); }
      else { const ta = document.getElementById('homePrompt'); if (ta) ta.value = S.prompt; }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => { const ta2 = document.getElementById('homePrompt'); if (ta2) { ta2.focus(); ta2.setSelectionRange(ta2.value.length, ta2.value.length); } }, 280);
      toast('已填入「' + TEMPLATES[id].name + '」的起手句，可以直接改，也可以点「开始创造」');
      break;
    }
    case 'start': doStart(); break;
    case 'pick-opt':
      if (!p || p.phase !== 'clarify') break;
      p.answers[el.dataset.q] = +el.dataset.o; render('keep');
      break;
    case 'auto-answers':
      if (!p || p.phase !== 'clarify') break;
      t.questions.forEach((q, i) => { p.answers[i] = q.rec; });
      p.phase = 'confirm'; render('bottom'); toast('已按推荐项选好，看一下确认单');
      break;
    case 'submit-answers': {
      if (!p || p.phase !== 'clarify') break;
      const missing = t.questions.map((q, i) => p.answers[i] == null ? i : -1).filter(i => i >= 0);
      if (missing.length) { toast('还有 ' + missing.length + ' 题没选；也可以点「你来定」'); break; }
      p.phase = 'confirm'; render('bottom');
      break;
    }
    case 'back-clarify': if (p && p.phase === 'confirm') { p.phase = 'clarify'; render('bottom'); } break;
    case 'confirm-sheet': if (p && p.phase === 'confirm') { p.confirmed = true; p.phase = 'plan'; render('bottom'); toast('需求已锁定，看一下执行计划'); } break;
    case 'reset-plan': if (p && p.phase === 'plan') { p.plan = t.plan.slice(); render('keep'); toast('已恢复默认计划'); } break;
    case 'start-run': if (p && p.phase === 'plan') startRunning(); break;
    case 'demo-iterate': if (p && p.phase === 'done') beginIteration(DEFAULT_ITER); break;
    case 'demo-iterate-2': toast('比如：把主色换成暖橙，再加一个往期回顾区块——点左边那条就能看到完整过程'); break;
    case 'retry-iter': if (p && p.phase === 'error') beginIteration(p.iterRequest); break;
    case 'rtab': S.rightTab = el.dataset.tab; S.rightOpen = true; render('keep'); break;
    case 'open-tab': S.rightTab = el.dataset.tab; S.rightOpen = true; render('keep'); break;
    case 'open-diff': S.rightTab = 'changes'; S.rightOpen = true; S.diffOpen = true; render('keep'); toast('代码改动已展开——平时默认是折叠的'); break;
    case 'toggle-diff': S.diffOpen = !S.diffOpen; render('keep'); break;
    case 'device': S.device = el.dataset.device; render('keep'); break;
    case 'reload-preview': lastFrameKey = null; render('keep'); toast('预览已刷新'); break;
    case 'new-window': {
      if (!p || p.tplId !== 'market' || !hasArtifact(p)) { toast('当前没有可打开的产物'); break; }
      const v = isWarm(p) ? 'v2' : 'v1';
      const url = URL.createObjectURL(new Blob([PREVIEWS.market[v]], { type: 'text/html;charset=utf-8' }));
      window.open(url, '_blank');
      break;
    }
    case 'download': {
      if (!p || p.tplId !== 'market' || !hasArtifact(p)) { toast('当前没有可下载的产物'); break; }
      const v = isWarm(p) ? 'v2' : 'v1';
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([PREVIEWS.market[v]], { type: 'text/html;charset=utf-8' }));
      a.download = '周末市集报名页.html'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      toast('开始下载了，断网也能打开');
      break;
    }
    case 'open-share': if (p && canShare(p)) { clearTimers(); S.view = 'share'; render(); window.scrollTo(0, 0); } break;
    case 'retest':
      if (!p || !hasArtifact(p) || S.retestBusy) break;
      S.retestBusy = true; S.rightTab = 'accept'; S.rightOpen = true; render('keep');
      later(() => { S.retestBusy = false; S.retestAt = '刚刚'; toast('又验了一遍：' + t.checks.length + ' 条全过'); render('keep'); }, 900);
      break;
    case 'send': doSend(); break;
    case 'start-rename': startRename(el.dataset.kind, el.dataset.id); break;
    case 'dlg-ok': { const d = S.dialog; S.dialog = null; renderDialog(); if (d && d.onOk) d.onOk(); break; }
    case 'dlg-cancel': S.dialog = null; renderDialog(); break;
  }
}

document.addEventListener('click', e => {
  if (e.target.classList && e.target.classList.contains('overlay')) {
    if (e.target.classList.contains('dlg')) { S.dialog = null; renderDialog(); }
    else closeModal();
    return;
  }
  const jumpBtn = e.target.closest('[data-jump]');
  if (jumpBtn) { jumpTo(jumpBtn.dataset.jump); return; }
  if (S.renaming && !(e.target.closest && e.target.closest('.rename-input'))) {
    if (e.target.closest && e.target.closest('[data-action="start-rename"]')) { /* 直接切到另一个重命名 */ }
    else commitRename(true);
  }
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  handleAction(el.dataset.action, el);
});

document.addEventListener('dblclick', e => {
  const el = e.target.closest('[data-dbl]');
  if (!el) return;
  if (el.dataset.dbl === 'rename-project') startRename('project', el.dataset.id);
  else if (el.dataset.dbl === 'rename-conv') startRename('conv', el.dataset.id);
});

document.addEventListener('focusout', e => {
  if (e.target && e.target.matches && e.target.matches('.rename-input')) commitRename(true);
});
document.addEventListener('blur', e => {
  if (e.target && e.target.matches && e.target.matches('.rename-input')) commitRename(true);
}, true);

document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'homePrompt') { S.prompt = t.value; return; }
  if (t.id === 'composer') { S.composer = t.value; return; }
  if (t.classList && t.classList.contains('rename-input')) { S.renameVal = t.value; return; }
  if (t.dataset && t.dataset.planStep != null && S.project && S.project.plan) { S.project.plan[+t.dataset.planStep] = t.textContent.trim(); return; }
  if (t.id === 'cfgKey') { S.cfg.key = t.value.trim(); S.cfg.tested = false; return; }
  if (t.id === 'cfgBase') { S.cfg.base = t.value.trim(); S.cfg.tested = false; return; }
  if (t.id === 'cfgModel') { S.cfg.model = t.value.trim(); S.cfg.tested = false; return; }
});

document.addEventListener('keydown', e => {
  if (e.target && e.target.classList && e.target.classList.contains('rename-input')) {
    if (e.key === 'Enter') { e.preventDefault(); commitRename(true); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); S.renameVal = ''; commitRename(false); return; }
  }
  if (e.key === 'Escape') {
    if (S.dialog) { S.dialog = null; renderDialog(); }
    else if (S.modal) closeModal();
    return;
  }
  if (e.target.id === 'homePrompt' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doStart(); return; }
  if (e.target.id === 'composer' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doSend(); return; }
});

document.getElementById('pnToggle').addEventListener('click', e => {
  e.stopPropagation();
  document.getElementById('protoNav').classList.toggle('open');
});
document.addEventListener('click', e => {
  const pn = document.getElementById('protoNav');
  if (pn.classList.contains('open') && !e.target.closest('#protoNav')) pn.classList.remove('open');
});

ensureSample();
render();


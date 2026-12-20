import * as store from '@/lib/store.js';
import { requireSid } from '@/lib/session.js';
import { ok, handle, readJson, ApiError } from '@/lib/http.js';
import { newId } from '@/lib/crypto.js';
import { createBlankProject, clarifyFromIdea, autoTitle } from '@/lib/flow.js';
import { TEMPLATES } from '@/lib/templates.js';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => {
  const sid = await requireSid();
  return ok({ projects: await store.listProjects(sid) });
});

// 两种新建方式：
//  { mode: 'blank' }                     → 左栏「＋ 新建项目」：未命名项目 + 一条空对话，不跳首页
//  { mode: 'start', text, tplId? }       → 首页/模板页起手：直接进入澄清
export const POST = handle(async (req) => {
  const sid = await requireSid();
  const body = await readJson(req);
  if (body.mode === 'blank') {
    const { project, conv } = await createBlankProject(sid);
    return ok({ project, conv });
  }
  const text = String(body.text || '').trim();
  if (!text) throw new ApiError(400, 'EMPTY', '先用一句话说说你想做什么');
  const tplOverride = body.tplId && TEMPLATES[body.tplId] ? body.tplId : null;
  const now = Date.now();
  const conv = {
    id: newId('c'), projectId: '', sid, title: autoTitle(text), tplId: 'market', kind: 'web', phase: 'draft', idea: '',
    questions: [], answers: null, plan: [], confirmed: false, html: null, meta: null, runs: [], iterRequest: null, error: null,
    timeLabel: '刚刚', createdAt: now, updatedAt: now
  };
  const patch = clarifyFromIdea(conv, text, tplOverride);
  Object.assign(conv, patch);
  const project = { id: newId('p'), sid, title: autoTitle(text), tplId: conv.tplId, kind: conv.kind, expanded: true, createdAt: now, updatedAt: now };
  conv.projectId = project.id;
  await store.createProject(project);
  await store.createConversation(conv);
  return ok({ project, conv });
});

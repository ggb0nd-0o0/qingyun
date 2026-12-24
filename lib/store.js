// 数据层：线上用 Neon Postgres（DATABASE_URL），本地没有配置时自动落到 .data/db.json
import fs from 'node:fs';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';

// 本地 JSON 文件存储（QD_DATA_FILE 可改文件名，仅测试时用）
const FILE = path.join(process.cwd(), '.data', process.env.QD_DATA_FILE || 'db.json');
let _sql = null;
let _schemaReady = null;

function usingNeon() {
  return !!process.env.DATABASE_URL;
}
function sql() {
  if (!_sql) _sql = neon(process.env.DATABASE_URL);
  return _sql;
}

/* ------------------------------------------------------------------ */
/* 建表（幂等；首次访问时自动执行）                                     */
/* ------------------------------------------------------------------ */
const DDL = [
  `CREATE TABLE IF NOT EXISTS qd_credentials (
     id text PRIMARY KEY, sid text NOT NULL, preset text, base_url text, model text,
     enc_key text, key_tail text, last_test text, created_at bigint)`,
  `CREATE TABLE IF NOT EXISTS qd_settings (sid text PRIMARY KEY, default_cred_id text)`,
  `CREATE TABLE IF NOT EXISTS qd_projects (
     id text PRIMARY KEY, sid text NOT NULL, title text, tpl_id text, kind text,
     expanded boolean DEFAULT true, created_at bigint, updated_at bigint)`,
  `CREATE TABLE IF NOT EXISTS qd_conversations (
     id text PRIMARY KEY, project_id text, sid text NOT NULL, title text, tpl_id text, kind text,
     phase text, idea text, questions jsonb, answers jsonb, plan jsonb, confirmed boolean,
     html text, meta jsonb, runs jsonb, iter_request text, error jsonb, time_label text,
     created_at bigint, updated_at bigint)`,
  `CREATE TABLE IF NOT EXISTS qd_shares (
     token text PRIMARY KEY, conv_id text, sid text, created_at bigint, expires_at bigint)`,
  `CREATE INDEX IF NOT EXISTS qd_projects_sid ON qd_projects(sid)`,
  `CREATE INDEX IF NOT EXISTS qd_conv_project ON qd_conversations(project_id)`,
  `CREATE INDEX IF NOT EXISTS qd_cred_sid ON qd_credentials(sid)`,
  `CREATE TABLE IF NOT EXISTS qd_flags (sid text NOT NULL, k text NOT NULL, v text, PRIMARY KEY (sid, k))`,
  // 生成物自己的数据（预览里页面的 localStorage 内容，按对话存一份，刷新/换设备都还在）
  `CREATE TABLE IF NOT EXISTS qd_art_state (conv_id text PRIMARY KEY, sid text, data text, updated_at bigint)`,
  // 临时默认模型的用量计数（按天 / 按 IP·小时 的键值计数；原子自增，超限不增）
  `CREATE TABLE IF NOT EXISTS qd_quota (k text PRIMARY KEY, n bigint NOT NULL DEFAULT 0, exp bigint)`,
  // 版本历史：每次成功的生成 / 修改存一份快照（每个对话最多留 10 个）
  `CREATE TABLE IF NOT EXISTS qd_versions (id text PRIMARY KEY, conv_id text, sid text, n int, label text, html text, meta jsonb, created_at bigint)`,
  `CREATE INDEX IF NOT EXISTS qd_versions_conv ON qd_versions(conv_id)`
];

function fileDb() {
  try {
    const raw = fs.readFileSync(FILE, 'utf8');
    return JSON.parse(raw);
  } catch {
    return { credentials: [], settings: {}, projects: [], conversations: [], shares: [], flags: {}, states: {}, quota: {}, versions: [] };
  }
}
function fileSave(db) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = FILE + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, FILE);
}

export async function ensureSchema() {
  if (!usingNeon()) return;
  if (!_schemaReady) {
    _schemaReady = (async () => {
      for (const stmt of DDL) await sql().query(stmt);
    })().catch((e) => {
      _schemaReady = null;
      throw e;
    });
  }
  await _schemaReady;
}

/* ------------------------------------------------------------------ */
/* 小工具                                                              */
/* ------------------------------------------------------------------ */
const parseJson = (v, fallback) => {
  if (v == null) return fallback;
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch { return fallback; }
};
const credOut = (r) => ({
  id: r.id, preset: r.preset, baseUrl: r.base_url ?? r.baseUrl, model: r.model,
  keyTail: r.key_tail ?? r.keyTail, lastTest: r.last_test ?? r.lastTest,
  createdAt: Number(r.created_at ?? r.createdAt)
});
function convOut(r) {
  return {
    id: r.id, projectId: r.project_id ?? r.projectId, sid: r.sid, title: r.title,
    tplId: r.tpl_id ?? r.tplId, kind: r.kind, phase: r.phase, idea: r.idea,
    questions: parseJson(r.questions, []),
    answers: parseJson(r.answers, null),
    plan: parseJson(r.plan, []),
    confirmed: !!r.confirmed,
    html: r.html || null,
    meta: parseJson(r.meta, null),
    runs: parseJson(r.runs, []),
    iterRequest: r.iter_request ?? r.iterRequest ?? null,
    error: parseJson(r.error, null),
    timeLabel: r.time_label ?? r.timeLabel ?? '',
    createdAt: Number(r.created_at ?? r.createdAt), updatedAt: Number(r.updated_at ?? r.updatedAt)
  };
}
const projOut = (r) => ({
  id: r.id, title: r.title, tplId: r.tpl_id ?? r.tplId, kind: r.kind,
  expanded: r.expanded !== false, createdAt: Number(r.created_at ?? r.createdAt), updatedAt: Number(r.updated_at ?? r.updatedAt)
});

/* ------------------------------------------------------------------ */
/* 模型凭据                                                            */
/* ------------------------------------------------------------------ */
export async function addCredential(c) {
  await ensureSchema();
  if (usingNeon()) {
    await sql()`INSERT INTO qd_credentials (id, sid, preset, base_url, model, enc_key, key_tail, last_test, created_at)
      VALUES (${c.id}, ${c.sid}, ${c.preset}, ${c.baseUrl}, ${c.model}, ${c.encKey}, ${c.keyTail}, ${c.lastTest}, ${c.createdAt})`;
  } else {
    const db = fileDb();
    db.credentials.push({ id: c.id, sid: c.sid, preset: c.preset, baseUrl: c.baseUrl, model: c.model, encKey: c.encKey, keyTail: c.keyTail, lastTest: c.lastTest, createdAt: c.createdAt });
    fileSave(db);
  }
  return c;
}
export async function listCredentials(sid) {
  await ensureSchema();
  if (usingNeon()) {
    const rows = await sql()`SELECT id, preset, base_url, model, key_tail, last_test, created_at FROM qd_credentials WHERE sid = ${sid} ORDER BY created_at ASC`;
    return rows.map(credOut);
  }
  return fileDb().credentials.filter((c) => c.sid === sid).sort((a, b) => a.createdAt - b.createdAt).map((c) => ({ id: c.id, preset: c.preset, baseUrl: c.baseUrl, model: c.model, keyTail: c.keyTail, lastTest: c.lastTest, createdAt: c.createdAt }));
}
export async function getCredentialRow(sid, id) {
  await ensureSchema();
  if (usingNeon()) {
    const rows = await sql()`SELECT * FROM qd_credentials WHERE sid = ${sid} AND id = ${id}`;
    return rows[0] || null;
  }
  return fileDb().credentials.find((c) => c.sid === sid && c.id === id) || null;
}
export async function updateCredential(sid, id, patch) {
  await ensureSchema();
  const keys = Object.keys(patch);
  if (!keys.length) return;
  if (usingNeon()) {
    const map = { encKey: 'enc_key', keyTail: 'key_tail', baseUrl: 'base_url', lastTest: 'last_test', model: 'model', preset: 'preset' };
    for (const k of keys) {
      const col = map[k];
      if (!col) continue;
      await sql().query(`UPDATE qd_credentials SET ${col} = $1 WHERE sid = $2 AND id = $3`, [patch[k], sid, id]);
    }
  } else {
    const db = fileDb();
    const c = db.credentials.find((x) => x.sid === sid && x.id === id);
    if (c) { Object.assign(c, patch); fileSave(db); }
  }
}
export async function deleteCredential(sid, id) {
  await ensureSchema();
  if (usingNeon()) {
    await sql()`DELETE FROM qd_credentials WHERE sid = ${sid} AND id = ${id}`;
    await sql()`UPDATE qd_settings SET default_cred_id = NULL WHERE sid = ${sid} AND default_cred_id = ${id}`;
  } else {
    const db = fileDb();
    db.credentials = db.credentials.filter((c) => !(c.sid === sid && c.id === id));
    if (db.settings[sid] === id) db.settings[sid] = null;
    fileSave(db);
  }
}
export async function getDefaultCredId(sid) {
  await ensureSchema();
  if (usingNeon()) {
    const rows = await sql()`SELECT default_cred_id FROM qd_settings WHERE sid = ${sid}`;
    return rows[0]?.default_cred_id || null;
  }
  return fileDb().settings[sid] || null;
}
export async function setDefaultCredId(sid, credId) {
  await ensureSchema();
  if (usingNeon()) {
    await sql()`INSERT INTO qd_settings (sid, default_cred_id) VALUES (${sid}, ${credId})
      ON CONFLICT (sid) DO UPDATE SET default_cred_id = EXCLUDED.default_cred_id`;
  } else {
    const db = fileDb(); db.settings[sid] = credId; fileSave(db);
  }
}

/* ------------------------------------------------------------------ */
/* 项目                                                                */
/* ------------------------------------------------------------------ */
export async function listProjects(sid) {
  await ensureSchema();
  if (usingNeon()) {
    const ps = await sql()`SELECT * FROM qd_projects WHERE sid = ${sid} ORDER BY created_at DESC`;
    const cs = await sql()`SELECT id, project_id, title, phase, updated_at, html IS NOT NULL AS has_art FROM qd_conversations WHERE sid = ${sid} ORDER BY created_at DESC`;
    return ps.map((p) => ({
      ...projOut(p),
      conversations: cs.filter((c) => c.project_id === p.id).map((c) => ({ id: c.id, title: c.title, phase: c.phase, updatedAt: Number(c.updated_at), hasArt: !!c.has_art }))
    }));
  }
  const db = fileDb();
  return db.projects.filter((p) => p.sid === sid).sort((a, b) => b.createdAt - a.createdAt).map((p) => ({
    id: p.id, title: p.title, tplId: p.tplId, kind: p.kind, expanded: p.expanded !== false, createdAt: p.createdAt, updatedAt: p.updatedAt,
    conversations: db.conversations.filter((c) => c.projectId === p.id).sort((a, b) => b.createdAt - a.createdAt)
      .map((c) => ({ id: c.id, title: c.title, phase: c.phase, updatedAt: c.updatedAt, hasArt: !!c.html }))
  }));
}
export async function createProject(p) {
  await ensureSchema();
  if (usingNeon()) {
    await sql()`INSERT INTO qd_projects (id, sid, title, tpl_id, kind, expanded, created_at, updated_at)
      VALUES (${p.id}, ${p.sid}, ${p.title}, ${p.tplId}, ${p.kind}, ${p.expanded !== false}, ${p.createdAt}, ${p.updatedAt})`;
  } else {
    const db = fileDb(); db.projects.push({ ...p, expanded: p.expanded !== false }); fileSave(db);
  }
  return p;
}
export async function getProject(sid, id) {
  await ensureSchema();
  if (usingNeon()) {
    const rows = await sql()`SELECT * FROM qd_projects WHERE sid = ${sid} AND id = ${id}`;
    return rows[0] ? projOut(rows[0]) : null;
  }
  const p = fileDb().projects.find((x) => x.sid === sid && x.id === id);
  return p ? { id: p.id, title: p.title, tplId: p.tplId, kind: p.kind, expanded: p.expanded !== false, createdAt: p.createdAt, updatedAt: p.updatedAt } : null;
}
export async function updateProject(sid, id, patch) {
  await ensureSchema();
  const now = Date.now();
  if (usingNeon()) {
    if (patch.title != null) await sql()`UPDATE qd_projects SET title = ${patch.title}, updated_at = ${now} WHERE sid = ${sid} AND id = ${id}`;
    if (patch.tplId != null || patch.kind != null) {
      await sql()`UPDATE qd_projects SET tpl_id = COALESCE(${patch.tplId ?? null}, tpl_id), kind = COALESCE(${patch.kind ?? null}, kind), updated_at = ${now} WHERE sid = ${sid} AND id = ${id}`;
    }
    if (patch.expanded != null) await sql()`UPDATE qd_projects SET expanded = ${!!patch.expanded} WHERE sid = ${sid} AND id = ${id}`;
  } else {
    const db = fileDb(); const p = db.projects.find((x) => x.sid === sid && x.id === id);
    if (p) { Object.assign(p, patch, { updatedAt: now }); fileSave(db); }
  }
}
export async function deleteProject(sid, id) {
  await ensureSchema();
  if (usingNeon()) {
    const cs = await sql()`SELECT id FROM qd_conversations WHERE sid = ${sid} AND project_id = ${id}`;
    for (const c of cs) { await sql()`DELETE FROM qd_shares WHERE conv_id = ${c.id}`; await sql()`DELETE FROM qd_art_state WHERE conv_id = ${c.id}`; await sql()`DELETE FROM qd_versions WHERE conv_id = ${c.id}`; }
    await sql()`DELETE FROM qd_conversations WHERE sid = ${sid} AND project_id = ${id}`;
    await sql()`DELETE FROM qd_projects WHERE sid = ${sid} AND id = ${id}`;
  } else {
    const db = fileDb();
    const ids = db.conversations.filter((c) => c.projectId === id && c.sid === sid).map((c) => c.id);
    db.shares = db.shares.filter((s) => !ids.includes(s.convId));
    if (db.states) for (const cid of ids) delete db.states[cid];
    if (db.versions) db.versions = db.versions.filter((v) => !ids.includes(v.convId));
    db.conversations = db.conversations.filter((c) => !(c.projectId === id && c.sid === sid));
    db.projects = db.projects.filter((p) => !(p.id === id && p.sid === sid));
    fileSave(db);
  }
}

/* ------------------------------------------------------------------ */
/* 对话                                                                */
/* ------------------------------------------------------------------ */
export async function createConversation(c) {
  await ensureSchema();
  if (usingNeon()) {
    await sql()`INSERT INTO qd_conversations (id, project_id, sid, title, tpl_id, kind, phase, idea, questions, answers, plan, confirmed, html, meta, runs, iter_request, error, time_label, created_at, updated_at)
      VALUES (${c.id}, ${c.projectId}, ${c.sid}, ${c.title}, ${c.tplId}, ${c.kind}, ${c.phase}, ${c.idea || ''}, ${JSON.stringify(c.questions || [])}::jsonb, ${c.answers ? JSON.stringify(c.answers) : null}::jsonb, ${JSON.stringify(c.plan || [])}::jsonb, ${!!c.confirmed}, ${c.html || null}, ${c.meta ? JSON.stringify(c.meta) : null}::jsonb, ${JSON.stringify(c.runs || [])}::jsonb, ${c.iterRequest || null}, ${c.error ? JSON.stringify(c.error) : null}::jsonb, ${c.timeLabel || ''}, ${c.createdAt}, ${c.updatedAt})`;
  } else {
    const db = fileDb(); db.conversations.push({ ...c }); fileSave(db);
  }
  return c;
}
export async function getConversation(sid, id) {
  await ensureSchema();
  if (usingNeon()) {
    const rows = await sql()`SELECT * FROM qd_conversations WHERE sid = ${sid} AND id = ${id}`;
    return rows[0] ? convOut(rows[0]) : null;
  }
  const c = fileDb().conversations.find((x) => x.sid === sid && x.id === id);
  return c ? convOut(c) : null;
}
const CONV_COLS = {
  title: 'title', tplId: 'tpl_id', kind: 'kind', phase: 'phase', idea: 'idea', questions: 'questions', answers: 'answers',
  plan: 'plan', confirmed: 'confirmed', html: 'html', meta: 'meta', runs: 'runs', iterRequest: 'iter_request', error: 'error', timeLabel: 'time_label'
};
const JSON_COLS = new Set(['questions', 'answers', 'plan', 'meta', 'runs', 'error']);
export async function updateConversation(sid, id, patch) {
  await ensureSchema();
  const now = Date.now();
  if (usingNeon()) {
    for (const k of Object.keys(patch)) {
      const col = CONV_COLS[k];
      if (!col) continue;
      const v = patch[k];
      if (JSON_COLS.has(k)) {
        await sql().query(`UPDATE qd_conversations SET ${col} = $1::jsonb, updated_at = $2 WHERE sid = $3 AND id = $4`, [v == null ? null : JSON.stringify(v), now, sid, id]);
      } else {
        await sql().query(`UPDATE qd_conversations SET ${col} = $1, updated_at = $2 WHERE sid = $3 AND id = $4`, [v ?? null, now, sid, id]);
      }
    }
    if (!Object.keys(patch).length) await sql()`UPDATE qd_conversations SET updated_at = ${now} WHERE sid = ${sid} AND id = ${id}`;
  } else {
    const db = fileDb(); const c = db.conversations.find((x) => x.sid === sid && x.id === id);
    if (c) { Object.assign(c, patch, { updatedAt: now }); fileSave(db); }
  }
}
export async function deleteConversation(sid, id) {
  await ensureSchema();
  if (usingNeon()) {
    await sql()`DELETE FROM qd_shares WHERE conv_id = ${id}`;
    await sql()`DELETE FROM qd_art_state WHERE conv_id = ${id}`;
    await sql()`DELETE FROM qd_versions WHERE conv_id = ${id}`;
    await sql()`DELETE FROM qd_conversations WHERE sid = ${sid} AND id = ${id}`;
  } else {
    const db = fileDb();
    db.shares = db.shares.filter((s) => s.convId !== id);
    if (db.states) delete db.states[id];
    if (db.versions) db.versions = db.versions.filter((v) => v.convId !== id);
    db.conversations = db.conversations.filter((c) => !(c.sid === sid && c.id === id));
    fileSave(db);
  }
}

/* ------------------------------------------------------------------ */
/* 一次性标记（例如：这个会话是否已经放过示例项目）                        */
/* ------------------------------------------------------------------ */
export async function getFlag(sid, k) {
  await ensureSchema();
  if (usingNeon()) {
    const rows = await sql()`SELECT v FROM qd_flags WHERE sid = ${sid} AND k = ${k}`;
    return rows[0]?.v || null;
  }
  const db = fileDb();
  return (db.flags && db.flags[sid + ':' + k]) || null;
}
export async function setFlag(sid, k, v) {
  await ensureSchema();
  if (usingNeon()) {
    await sql()`INSERT INTO qd_flags (sid, k, v) VALUES (${sid}, ${k}, ${v}) ON CONFLICT (sid, k) DO UPDATE SET v = EXCLUDED.v`;
  } else {
    const db = fileDb(); db.flags = db.flags || {}; db.flags[sid + ':' + k] = v; fileSave(db);
  }
}

/* ------------------------------------------------------------------ */
/* 生成物自己的数据（预览里页面的 localStorage 内容）                     */
/* ------------------------------------------------------------------ */
export async function getArtState(sid, convId) {
  await ensureSchema();
  if (usingNeon()) {
    const rows = await sql()`SELECT data FROM qd_art_state WHERE sid = ${sid} AND conv_id = ${convId}`;
    return rows[0]?.data ?? null;
  }
  const st = fileDb().states?.[convId];
  return st && st.sid === sid ? st.data : null;
}
export async function saveArtState(sid, convId, data) {
  await ensureSchema();
  const now = Date.now();
  const text = String(data == null ? '' : data);
  if (usingNeon()) {
    await sql()`INSERT INTO qd_art_state (conv_id, sid, data, updated_at) VALUES (${convId}, ${sid}, ${text}, ${now})
      ON CONFLICT (conv_id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`;
  } else {
    const db = fileDb(); db.states = db.states || {}; db.states[convId] = { sid, data: text, updatedAt: now }; fileSave(db);
  }
  return now;
}

/* ------------------------------------------------------------------ */
/* 用量计数（临时默认模型的护栏：全局每日 / 单 IP 每小时）                 */
/* ------------------------------------------------------------------ */
/** 原子占一个名额：成功返回 { ok:true, n }（n 是占完之后的计数）；超限返回 { ok:false }（不增加） */
export async function bumpQuota(k, limit, ttlMs) {
  await ensureSchema();
  const now = Date.now();
  const exp = now + ttlMs;
  if (usingNeon()) {
    // 顺手清一下过期的计数（每次调用都可能清，量很小）
    await sql()`DELETE FROM qd_quota WHERE exp < ${now}`.catch(() => {});
    const rows = await sql().query(
      `INSERT INTO qd_quota (k, n, exp) VALUES ($1, 1, $2)
       ON CONFLICT (k) DO UPDATE SET n = qd_quota.n + 1, exp = EXCLUDED.exp
       WHERE qd_quota.n < $3
       RETURNING n`,
      [k, exp, limit]
    );
    if (rows && rows.length) return { ok: true, n: Number(rows[0].n) };
    return { ok: false, n: limit };
  }
  const db = fileDb(); db.quota = db.quota || {};
  for (const key of Object.keys(db.quota)) { if (db.quota[key].exp < now) delete db.quota[key]; }
  const cur = db.quota[k] || { n: 0, exp };
  if (cur.n >= limit) { fileSave(db); return { ok: false, n: cur.n }; }
  cur.n += 1; cur.exp = exp; db.quota[k] = cur; fileSave(db);
  return { ok: true, n: cur.n };
}
/** 只读看一下当前计数（给界面显示「今日还剩 N 次」） */
export async function peekQuota(k) {
  await ensureSchema();
  if (usingNeon()) {
    const rows = await sql()`SELECT n, exp FROM qd_quota WHERE k = ${k}`;
    const r = rows[0];
    return r && Number(r.exp) >= Date.now() ? Number(r.n) : 0;
  }
  const q = (fileDb().quota || {})[k];
  return q && q.exp >= Date.now() ? q.n : 0;
}

/* ------------------------------------------------------------------ */
/* 版本历史（每次成功的生成 / 修改存一份快照；每个对话最多留 10 个）        */
/* ------------------------------------------------------------------ */
const VERSION_KEEP = 10;
const verOut = (r, withBody) => {
  const v = {
    id: r.id, convId: r.conv_id ?? r.convId, n: Number(r.n), label: r.label || '',
    createdAt: Number(r.created_at ?? r.createdAt),
    bytes: Number(r.bytes ?? (withBody ? String(r.html || '').length : 0)),
    stack: r.stack || (r.meta && r.meta.stack) || null
  };
  if (withBody) { v.html = r.html || ''; v.meta = parseJson(r.meta, null); }
  return v;
};
export async function addVersion({ id, convId, sid, label, html, meta, createdAt }) {
  await ensureSchema();
  const now = createdAt || Date.now();
  if (usingNeon()) {
    const maxRows = await sql()`SELECT COALESCE(MAX(n), 0) AS m FROM qd_versions WHERE conv_id = ${convId}`;
    const n = Number(maxRows[0]?.m || 0) + 1;
    await sql()`INSERT INTO qd_versions (id, conv_id, sid, n, label, html, meta, created_at)
      VALUES (${id}, ${convId}, ${sid}, ${n}, ${label || ''}, ${html || ''}, ${JSON.stringify(meta || null)}::jsonb, ${now})`;
    await sql()`DELETE FROM qd_versions WHERE conv_id = ${convId} AND id NOT IN (
      SELECT id FROM qd_versions WHERE conv_id = ${convId} ORDER BY n DESC LIMIT ${VERSION_KEEP})`;
    return { id, n };
  }
  const db = fileDb(); db.versions = db.versions || [];
  const n = db.versions.filter((v) => v.convId === convId).reduce((m, v) => Math.max(m, v.n), 0) + 1;
  db.versions.push({ id, convId, sid, n, label: label || '', html: html || '', meta: meta || null, createdAt: now });
  const mine = db.versions.filter((v) => v.convId === convId).sort((a, b) => b.n - a.n);
  const drop = new Set(mine.slice(VERSION_KEEP).map((v) => v.id));
  if (drop.size) db.versions = db.versions.filter((v) => !drop.has(v.id));
  fileSave(db);
  return { id, n };
}
export async function listVersions(sid, convId) {
  await ensureSchema();
  if (usingNeon()) {
    const rows = await sql()`SELECT id, conv_id, n, label, created_at, length(html) AS bytes, meta->>'stack' AS stack
      FROM qd_versions WHERE sid = ${sid} AND conv_id = ${convId} ORDER BY n DESC`;
    return rows.map((r) => verOut(r, false));
  }
  return (fileDb().versions || []).filter((v) => v.sid === sid && v.convId === convId).sort((a, b) => b.n - a.n).map((v) => ({ id: v.id, convId: v.convId, n: v.n, label: v.label, createdAt: v.createdAt, bytes: (v.html || '').length, stack: v.meta && v.meta.stack ? v.meta.stack : null }));
}
export async function getVersion(sid, convId, vid) {
  await ensureSchema();
  if (usingNeon()) {
    const rows = await sql()`SELECT * FROM qd_versions WHERE sid = ${sid} AND conv_id = ${convId} AND id = ${vid}`;
    return rows[0] ? verOut(rows[0], true) : null;
  }
  const v = (fileDb().versions || []).find((x) => x.sid === sid && x.convId === convId && x.id === vid);
  return v ? { id: v.id, convId: v.convId, n: v.n, label: v.label, createdAt: v.createdAt, bytes: (v.html || '').length, html: v.html || '', meta: v.meta || null } : null;
}

/* ------------------------------------------------------------------ */
/* 分享                                                                */
/* ------------------------------------------------------------------ */
export async function createShare(s) {
  await ensureSchema();
  if (usingNeon()) {
    await sql()`INSERT INTO qd_shares (token, conv_id, sid, created_at, expires_at) VALUES (${s.token}, ${s.convId}, ${s.sid}, ${s.createdAt}, ${s.expiresAt})`;
  } else {
    const db = fileDb(); db.shares = db.shares.filter((x) => x.convId !== s.convId); db.shares.push(s); fileSave(db);
  }
  return s;
}
export async function getShare(token) {
  await ensureSchema();
  if (usingNeon()) {
    const rows = await sql()`SELECT * FROM qd_shares WHERE token = ${token}`;
    const r = rows[0];
    return r ? { token: r.token, convId: r.conv_id, sid: r.sid, createdAt: Number(r.created_at), expiresAt: Number(r.expires_at) } : null;
  }
  const s = fileDb().shares.find((x) => x.token === token);
  return s || null;
}

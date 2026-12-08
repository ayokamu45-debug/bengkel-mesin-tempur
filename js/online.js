// Online features (v1.3): weekly MODE INFINITE leaderboard + player chat, backed by Supabase.
// Plain fetch against Supabase's REST endpoints (no library). Players get an anonymous account
// per device (no email); the session lives in its own localStorage key, apart from the game save.
// The URL and publishable key below are public by design: row level security on the server
// (supabase/setup.sql) decides what a player may read or write.

export const ONLINE = {
  url: 'https://tokevfsgtnlignugmfjp.supabase.co',
  key: 'sb_publishable_EPw0KCMJCeveQZ0GHK9mNw_ue6HIc2o', // publishable key (safe in the browser)
};

const SKEY = 'bmt.online';
let sess = null;
try { sess = JSON.parse(localStorage.getItem(SKEY)); } catch { sess = null; }
const keep = (s) => { sess = s; if (s) localStorage.setItem(SKEY, JSON.stringify(s)); else localStorage.removeItem(SKEY); };

export const onlineReady = () => !!(ONLINE.url && ONLINE.key);

async function req(path, { method = 'GET', body, auth = true, headers = {} } = {}) {
  const h = { apikey: ONLINE.key, 'Content-Type': 'application/json', ...headers };
  if (auth) { await session(); h.Authorization = `Bearer ${sess.access_token}`; }
  const r = await fetch(`${ONLINE.url}${path}`, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  const data = text ? JSON.parse(text) : null;
  if (!r.ok) { const e = new Error(data?.message || data?.msg || data?.error_description || `HTTP ${r.status}`); e.status = r.status; e.code = data?.code; throw e; }
  return data;
}

// A valid session: reuse, refresh when close to expiry, or sign up anonymously the first time.
async function session() {
  if (!onlineReady()) throw new Error('offline');
  const now = Date.now() / 1000;
  if (sess?.access_token && sess.expires_at - 60 > now) return sess;
  if (sess?.refresh_token) {
    try {
      const s = await req('/auth/v1/token?grant_type=refresh_token', { method: 'POST', auth: false, body: { refresh_token: sess.refresh_token } });
      keep({ ...s, expires_at: now + s.expires_in, profile: sess.profile || null });
      return sess;
    } catch { /* refresh token gone: fall through to a new account */ }
  }
  const s = await req('/auth/v1/signup', { method: 'POST', auth: false, body: { data: {} } });
  keep({ ...s, expires_at: now + s.expires_in, profile: null });
  return sess;
}
const uid = () => sess?.user?.id;

// ---- profile (nickname) ----
export const NAME_RE = /^[A-Za-z0-9_ .-]{3,16}$/;
export async function myProfile() {
  await session();
  if (sess.profile) return sess.profile;
  const rows = await req(`/rest/v1/profiles?id=eq.${uid()}&select=id,name,banned,avatar`);
  if (rows[0]) keep({ ...sess, profile: rows[0] });
  return rows[0] || null;
}
export async function setName(name) {
  name = name.trim();
  if (!NAME_RE.test(name)) throw new Error('Nama 3-16 huruf/angka.');
  const had = await myProfile();
  try {
    const rows = had
      ? await req(`/rest/v1/profiles?id=eq.${uid()}`, { method: 'PATCH', body: { name }, headers: { Prefer: 'return=representation' } })
      : await req('/rest/v1/profiles', { method: 'POST', body: { id: uid(), name }, headers: { Prefer: 'return=representation' } });
    keep({ ...sess, profile: { ...(had || {}), ...rows[0] } });
    return sess.profile;
  } catch (e) {
    if (e.code === '23505') throw new Error('Nama itu udah dipakai.');
    throw e;
  }
}

// ---- profile picture: a small pixel-art PNG data URL (or null to clear) ----
export async function setAvatar(avatar) {
  await myProfile();
  const rows = await req(`/rest/v1/profiles?id=eq.${uid()}`, { method: 'PATCH', body: { avatar }, headers: { Prefer: 'return=representation' } });
  keep({ ...sess, profile: { ...(sess.profile || {}), ...rows[0] } });
  return sess.profile;
}

// ---- weekly leaderboard ----
// returns this week's rank after the submit
export async function submitScore({ score, wave, kills, power }) {
  return req('/rest/v1/rpc/submit_score', { method: 'POST', body: { p_score: score, p_wave: wave, p_kills: kills, p_power: power } });
}
export async function leaderboard(limit = 50) {
  return req(`/rest/v1/leaderboard?select=user_id,name,score,wave,power,avatar&limit=${limit}`, { auth: false });
}
export const myId = () => uid();
// TOP 30 prizes of finished weeks not claimed yet: [{ week, rank }], each returned only once
export async function claimRewards() {
  return req('/rest/v1/rpc/claim_rewards', { method: 'POST', body: {} });
}
// REDEEM CODE (v2.8, supabase/redeem.sql): the reward JSON, or throws with the server's message
export async function redeemCode(code) {
  return req('/rest/v1/rpc/redeem_code', { method: 'POST', body: { p_code: code } });
}
// ---- WORLD BOSS (v2.0, supabase/worldboss.sql): one shared HP pool per week ----
// { week, max, dmg, mine, top: [{ user_id, name, avatar, dmg }] }
export async function bossState() {
  return req('/rest/v1/rpc/boss_state', { method: 'POST', body: {}, auth: !!sess?.access_token });
}
export async function bossHit(dmg, power) {
  return req('/rest/v1/rpc/boss_hit', { method: 'POST', body: { p_dmg: Math.round(dmg), p_power: Math.max(1, Math.round(power)) } });
}
// TOP 10 bonus of finished weeks not claimed yet: [{ week, rank }]
export async function bossClaim() {
  return req('/rest/v1/rpc/boss_claim', { method: 'POST', body: {} });
}
// nickname saved on this device (no network): null until the player picks one
export const cachedProfile = () => sess?.profile || null;

// ---- chat ----
export async function chatFetch(afterId = 0) {
  const q = afterId ? `&id=gt.${afterId}&order=id.asc&limit=50` : '&order=id.desc&limit=40';
  const rows = await req(`/rest/v1/messages?select=id,body,created_at,user_id,profiles(name,avatar)${q}`, { auth: false });
  return afterId ? rows : rows.reverse();
}
export async function chatSend(body) {
  body = body.trim().slice(0, 200);
  if (!body) return;
  try { await req('/rest/v1/messages', { method: 'POST', body: { body } }); } catch (e) {
    if (e.code === '42501') throw new Error('Pelan-pelan, tunggu 3 detik.');
    throw e;
  }
}
export async function chatReport(messageId) {
  try { await req('/rest/v1/reports', { method: 'POST', body: { message_id: messageId } }); } catch (e) { if (e.code !== '23505') throw e; }
}

// ---- DISKUSI (questions + answers) ----
const WHO = 'user_id,profiles(name,avatar)';
export async function forumList(limit = 40) {
  return req(`/rest/v1/posts?select=id,title,answers,created_at,last_at,${WHO}&order=last_at.desc&limit=${limit}`, { auth: false });
}
export async function forumThread(id) {
  const [posts, answers] = await Promise.all([
    req(`/rest/v1/posts?id=eq.${Number(id)}&select=id,title,body,answers,created_at,${WHO}`, { auth: false }),
    req(`/rest/v1/answers?post_id=eq.${Number(id)}&select=id,body,created_at,${WHO}&order=id.asc&limit=200`, { auth: false }),
  ]);
  return { post: posts[0] || null, answers };
}
export async function forumAsk(title, body) {
  try {
    const rows = await req('/rest/v1/posts', { method: 'POST', body: { title: title.trim().slice(0, 80), body: body.trim().slice(0, 600) }, headers: { Prefer: 'return=representation' } });
    return rows[0];
  } catch (e) {
    if (e.code === '42501') throw new Error('Tunggu 1 menit sebelum bikin pertanyaan lagi.');
    throw e;
  }
}
export async function forumAnswer(postId, body) {
  try { await req('/rest/v1/answers', { method: 'POST', body: { post_id: Number(postId), body: body.trim().slice(0, 400) } }); } catch (e) {
    if (e.code === '42501') throw new Error('Pelan-pelan, tunggu 10 detik.');
    throw e;
  }
}
export async function forumReport(kind, refId) {
  try { await req('/rest/v1/forum_reports', { method: 'POST', body: { kind, ref_id: Number(refId) } }); } catch (e) { if (e.code !== '23505') throw e; }
}

// Words masked in chat for everyone (shown as ***). Lowercase, matched as whole words.
const BAD = ['anjing', 'anjg', 'anj', 'bangsat', 'bgst', 'babi', 'kontol', 'kntl', 'memek', 'mmk', 'ngentot', 'ngntt', 'jancok', 'jancuk', 'goblok', 'tolol', 'kampret', 'asu', 'tai', 'pepek', 'pantek', 'fuck', 'shit', 'bitch', 'nigga', 'nigger'];
const BAD_RE = new RegExp(`\\b(${BAD.join('|')})\\w*`, 'gi');
export const cleanText = (t) => t.replace(BAD_RE, (w) => '*'.repeat(w.length));

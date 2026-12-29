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

// CLAN (supabase/clan.sql): its columns are only asked for once the server has answered with a clan state, so the game also runs before that file is installed
const CKEY = 'bmt.clan';
const LKEY = 'bmt.lv'; // LEVEL PEMAIN (supabase/level.sql): the same for its column; holds whose level the server has
const cc = () => (localStorage.getItem(CKEY) === '1' ? ',clan,juara' : '') + (localStorage.getItem(LKEY) ? ',lv' : '');
// ---- photos ----
// A photo weighs far more than the text around it, so lists come without photos: each one is fetched once, kept on this device
// and looked at again after a month, or after a week when there was none. FACES holds id -> { a: photo or null, t: when }.
const FKEY = 'bmt.faces', DAY = 864e5, FACE_MAX = 200, BARE_MAX = 400; // BARE: people without a photo, they weigh next to nothing
let faces = {};
try { faces = JSON.parse(localStorage.getItem(FKEY)) || {}; } catch { faces = {}; }
const keepFaces = () => {
  const ids = Object.keys(faces).sort((a, b) => faces[b].t - faces[a].t); // newest first
  for (const id of [...ids.filter((k) => faces[k].a).slice(FACE_MAX), ...ids.filter((k) => !faces[k].a).slice(BARE_MAX)]) delete faces[id];
  try { localStorage.setItem(FKEY, JSON.stringify(faces)); } catch { localStorage.removeItem(FKEY); } // storage full: the save goes first
};
// rows with user_id; the photo goes into row.profiles, or into the row itself. max: only the first so many may be asked for, the others show what is kept here
export async function withFaces(rows, max = Infinity) {
  const now = Date.now(), put = (r) => { const p = r.profiles || r; if (r.user_id) p.avatar = faces[r.user_id]?.a || null; };
  const ids = [...new Set(rows.slice(0, max).map((r) => r.user_id))].filter((id) => id && !(now - faces[id]?.t < (faces[id]?.a ? 30 : 7) * DAY));
  if (ids.length) {
    try {
      const got = await req(`/rest/v1/profiles?id=in.(${ids.join(',')})&select=id,avatar`, { auth: false });
      for (const id of ids) faces[id] = { a: null, t: now };
      for (const r of got) faces[r.id].a = r.avatar;
    } catch { /* letters instead of photos this time */ }
  }
  rows.forEach(put);
  if (ids.length) keepFaces();
  return rows;
}
export const onlineReady = () => !!(ONLINE.url && ONLINE.key);

// ---- Google account (v13): Supabase's hosted sign-in, tokens come back in the address after '#' ----
// Google becomes the only way in once it is switched on in Supabase (see supabase/google.sql); the answer is remembered
// so a player without a connection still gets the right title screen.
const GKEY = 'bmt.google';
export const googleReady = () => localStorage.getItem(GKEY) === '1';
export async function googleCheck() {
  if (!onlineReady()) return false;
  if (googleReady()) return true;
  try {
    const r = await fetch(`${ONLINE.url}/auth/v1/settings`, { headers: { apikey: ONLINE.key }, signal: AbortSignal.timeout?.(6000) });
    if (r.ok) localStorage.setItem(GKEY, (await r.json())?.external?.google ? '1' : '0');
  } catch { /* offline: keep the last answer */ }
  return googleReady();
}
export const account = () => { const u = sess?.user; return { google: !!u && !u.is_anonymous, id: u?.id, email: u?.email }; };
const backTo = () => encodeURIComponent(location.origin + location.pathname);
export async function googleStart(fresh = false) {
  // an older nickname account is linked, so its name, scores and prizes stay
  if (!fresh && sess?.refresh_token && !account().google) {
    try {
      const r = await req(`/auth/v1/user/identities/authorize?provider=google&skip_http_redirect=true&redirect_to=${backTo()}`);
      if (r?.url) { location.href = r.url; return; }
    } catch { /* linking is off on the server: a plain sign-in still works */ }
  }
  location.href = `${ONLINE.url}/auth/v1/authorize?provider=google&redirect_to=${backTo()}`;
}
export async function takeRedirect() {
  const q = new URLSearchParams(location.hash.slice(1) || location.search.slice(1)), tok = q.get('access_token'), bad = q.get('error_code') || q.get('error');
  if (!tok && !bad) return null;
  history.replaceState(history.state, '', location.pathname);
  if (bad) return bad === 'identity_already_exists' ? { again: true } : { error: 'Login batal atau gagal. Coba lagi.' };
  try {
    const r = await fetch(`${ONLINE.url}/auth/v1/user`, { headers: { apikey: ONLINE.key, Authorization: `Bearer ${tok}` } });
    if (!r.ok) throw new Error('login');
    const user = await r.json();
    keep({ access_token: tok, refresh_token: q.get('refresh_token'), expires_at: Date.now() / 1000 + Number(q.get('expires_in') || 3600), user, profile: sess?.user?.id === user.id ? sess.profile : null });
    return { ok: true };
  } catch { return { error: 'Login gagal. Cek internet, terus coba lagi.' }; }
}
export async function signOut() {
  try { await req('/auth/v1/logout?scope=local', { method: 'POST' }); } catch { /* the token dies by itself */ }
  keep(null);
}
// ---- cloud save: one row per account, only its owner can read or write it ----
export async function cloudGet() { const rows = await req(`/rest/v1/saves?user_id=eq.${uid()}&select=data`); return rows[0]?.data || null; }
export async function cloudAt() { const rows = await req(`/rest/v1/saves?user_id=eq.${uid()}&select=at:data->at`); return Number(rows[0]?.at) || 0; }
export async function cloudPut(data, last = false) {
  await req('/rest/v1/saves?on_conflict=user_id', { method: 'POST', body: { user_id: uid(), data }, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, keepalive: last });
}
// Writes only over the save this page knows (`seen` is its time): false when another device wrote meanwhile. One call instead of looking first.
export async function cloudSwap(data, seen, last = false) {
  const rows = await req(`/rest/v1/saves?user_id=eq.${uid()}&data->>at=eq.${seen}&select=at:data->at`, { method: 'PATCH', body: { data }, headers: { Prefer: 'return=representation' }, keepalive: last });
  return rows.length > 0;
}
// ---- the weekly champion's video: weeks won but not answered yet, and the answer ----
export async function videoWeeks() {
  const won = await req('/rest/v1/claims?rank=eq.1&select=week&order=week.desc'); if (!won.length) return []; // nearly everybody
  const done = new Set((await req('/rest/v1/video_requests?select=week')).map((r) => r.week));
  return won.map((r) => r.week).filter((w) => !done.has(w));
}
export async function videoSend(week, machine, note) { return req('/rest/v1/rpc/request_video', { method: 'POST', body: { p_week: week, p_machine: machine, p_note: note } }); }

async function req(path, { method = 'GET', body, auth = true, headers = {}, keepalive = false } = {}) {
  const h = { apikey: ONLINE.key, 'Content-Type': 'application/json', ...headers };
  if (auth) { await session(); h.Authorization = `Bearer ${sess.access_token}`; }
  const r = await fetch(`${ONLINE.url}${path}`, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), keepalive: keepalive && JSON.stringify(body).length < 60000 });
  const text = await r.text();
  const data = text ? JSON.parse(text) : null;
  if (!r.ok) { const e = new Error(data?.message || data?.msg || data?.error_description || `HTTP ${r.status}`); e.status = r.status; e.code = data?.code; throw e; }
  return data;
}

let fresh = null; // calls that start together share one refresh. One that hangs is only shared for 20 seconds: a later call tries again
function refresh() {
  if (fresh) return fresh;
  const p = fresh = (async () => {
    const now = Date.now() / 1000, s = await req('/auth/v1/token?grant_type=refresh_token', { method: 'POST', auth: false, body: { refresh_token: sess.refresh_token } });
    keep({ ...s, expires_at: now + s.expires_in, profile: sess.profile || null });
  })(), done = () => { if (fresh === p) fresh = null; };
  p.then(done, done); setTimeout(done, 20000);
  return p;
}
// A valid session: reuse, refresh when close to expiry, or sign up anonymously the first time.
async function session() {
  if (!onlineReady()) throw new Error('offline');
  const now = Date.now() / 1000;
  if (sess?.access_token && sess.expires_at - 60 > now) return sess;
  if (sess?.refresh_token) {
    try { await refresh(); return sess; } catch (e) {
      if (account().google && !(e.status >= 400 && e.status < 500 && e.status !== 429)) throw e; // offline or too busy: the account is still ours
      if (account().google) keep(null);
    }
  }
  if (googleReady()) throw new Error('Login Google dulu ya.');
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
  const rows = await req(`/rest/v1/profiles?id=eq.${uid()}&select=id,name,banned,avatar,peak,border,title,titles${cc()}`);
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
    keep({ ...sess, profile: { ...(had || {}), ...rows[0] } }); board = null;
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
  faces[uid()] = { a: avatar, t: Date.now() }; keepFaces();
  return sess.profile;
}

// ---- weekly leaderboard ----
let board = null; // the rows of the last answer { limit, at, rows (a promise) }: good for two minutes, 20 seconds while they are still on their way. Dropped when my own line may have changed
const boardOk = (limit) => board?.limit === limit && Date.now() - board.at < 12e4;
// returns this week's rank after the submit
export async function submitScore({ score, wave, kills, power }) {
  try { return await req('/rest/v1/rpc/submit_score', { method: 'POST', body: { p_score: score, p_wave: wave, p_kills: kills, p_power: power } }); } finally { board = null; }
}
export async function leaderboard(limit = 50, photos = true) {
  if (!boardOk(limit)) {
    const b = board = { limit, at: Date.now() - 1e5, rows: req(`/rest/v1/leaderboard?select=user_id,name,score,wave,peak,border,title${cc()}&limit=${limit}`, { auth: false }) };
    b.rows.then(() => { b.at = Date.now(); }, () => { if (board === b) board = null; });
  }
  const rows = (await board.rows).map((r) => ({ ...r }));
  return photos ? withFaces(rows) : rows;
}
// my place in this week's top 50, 0 when I am not in it
export async function weekRank() {
  const rows = await (boardOk(50) ? board.rows : req('/rest/v1/leaderboard?select=user_id&limit=50', { auth: false }));
  return rows.findIndex((r) => r.user_id === uid()) + 1;
}
export const myId = () => uid();
// ---- TURNAMEN (v15, supabase/turnamen.sql): reading goes straight to the database, everything that counts through the Edge Function
const ENGINE = 2; // the same number as in supabase/functions/turnamen/index.js: an old copy of the game is told to reload
// a connection that hangs must not lock the arena (around everything, so a login refresh counts too)
const inTime = (p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Object.assign(new Error('timeout'), { name: 'TimeoutError' })), 20000))]);
export const arenaRpc = (name, args = {}) => inTime(req(`/rest/v1/rpc/${name}`, { method: 'POST', body: args }));
export const arenaCall = (body) => inTime(req('/functions/v1/turnamen', { method: 'POST', body: { v: ENGINE, ...body } }));
// TOP UP: the server makes the Saweria bill (supabase/functions/beli), { id, rp }
export const topupBill = (body) => inTime(req('/functions/v1/beli', { method: 'POST', body }));
export const keepFlair = (f) => { board = null; if (sess?.profile) keep({ ...sess, profile: { ...sess.profile, ...f } }); };
// the player's level for the others to see: only sent when it changed
export async function sendLv(lv) {
  const k = `${uid()}:${lv}`;
  if (!sess?.profile || localStorage.getItem(LKEY) === k) return;
  try { const got = await arenaRpc('set_lv', { p_lv: lv }); if (got) { localStorage.setItem(LKEY, k); keepFlair({ lv: got }); } } catch (e) { if (e.status === 404) localStorage.removeItem(LKEY); }
}
// TOP 30 prizes of finished weeks not claimed yet: [{ week, rank }], each returned only once
export async function claimRewards() {
  return req('/rest/v1/rpc/claim_rewards', { method: 'POST', body: {} });
}
// REDEEM CODE (v2.8, supabase/redeem.sql): the reward JSON, or throws with the server's message
// The key stays the same until an answer came: a code whose answer got lost can be sent again and gives its reward after all.
const RKEY = 'bmt.redeem';
export async function redeemCode(code) {
  let k = null; try { k = JSON.parse(localStorage.getItem(RKEY)); } catch { /* made below */ }
  if (k?.code !== code) { k = { code, key: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}` }; localStorage.setItem(RKEY, JSON.stringify(k)); }
  try {
    const r = await req('/rest/v1/rpc/redeem_code', { method: 'POST', body: { p_code: code, p_key: k.key } })
      .catch((e) => { if (e.code !== 'PGRST202') throw e; return req('/rest/v1/rpc/redeem_code', { method: 'POST', body: { p_code: code } }); }); // jualan.sql not run yet: the older function
    localStorage.removeItem(RKEY); return r;
  } catch (e) { if (e.code === 'P0001') localStorage.removeItem(RKEY); throw e; }
}
// what codes opened for this account: { auto_until }
export const redeemPerks = () => req('/rest/v1/rpc/redeem_perks', { method: 'POST', body: {} });
// ---- WORLD BOSS (v2.0, supabase/worldboss.sql): one shared HP pool per week ----
// { week, max, dmg, mine, top: [{ user_id, name, avatar, dmg }] }
const bossSaw = async (s) => { await withFaces(s.top); return s; };
export async function bossState(photos = true) {
  const s = await req('/rest/v1/rpc/boss_state', { method: 'POST', body: {}, auth: !!sess?.access_token });
  return photos ? bossSaw(s) : s;
}
export async function bossHit(dmg, power) {
  return bossSaw(await req('/rest/v1/rpc/boss_hit', { method: 'POST', body: { p_dmg: Math.round(dmg), p_power: Math.max(1, Math.round(power)) } }));
}
// TOP 10 bonus of finished weeks not claimed yet: [{ week, rank }]
export async function bossClaim() {
  return req('/rest/v1/rpc/boss_claim', { method: 'POST', body: {} });
}
// ---- CLAN: every rule is on the server, see supabase/clan.sql ----
// the photos of s.top are asked for by the screen that shows them: withFaces(s.top)
const clanSaw = (s) => { localStorage.setItem(CKEY, '1'); keepFlair({ clan: s.me?.clan || null, juara: s.me?.juara || null }); return s; };
export async function clanState() {
  try { return clanSaw(await arenaRpc('clan_state')); } catch (e) { if (e.status === 404) localStorage.removeItem(CKEY); throw e; }
}
export const clanJoin = async (clan) => clanSaw(await arenaRpc('clan_join', { p_clan: clan }));
export const clanAim = (land) => arenaRpc('clan_aim', { p_land: land });
export const clanClaim = () => arenaRpc('clan_claim');
// one finished game -> points. A lost answer is asked again once; the key keeps it from counting twice.
export async function clanHit(kind, n = 1) {
  const body = { p_kind: kind, p_n: Math.round(n), p_key: crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 12)}` };
  try { return await arenaRpc('clan_hit', body); } catch (e) { if (e.status) throw e; await new Promise((r) => setTimeout(r, 4000)); return arenaRpc('clan_hit', body); }
}
// SERBU MARKAS (supabase/serbu.sql)
export const serbuState = () => arenaRpc('serbu_state');
export const serbuGuard = (unit, power) => arenaRpc('serbu_guard', { p_unit: unit, p_power: Math.round(power) });
export const serbuStart = (target, power) => arenaRpc('serbu_start', { p_target: target, p_power: Math.round(power) });
// the guards of the clan { n, list }: the server sends the list only when it is not the one kept here (h: its fingerprint)
const AKEY = 'bmt.pasukan';
export async function pasukanState() {
  const who = `${uid()}|${sess?.profile?.clan}`; let had = null;
  try { had = JSON.parse(localStorage.getItem(AKEY)); } catch { /* asked for whole */ }
  if (had?.who !== who) had = null;
  const r = await arenaRpc('pasukan_state', { p_have: had?.h || null });
  if (!r.list) return { n: r.n, list: had.list };
  try { localStorage.setItem(AKEY, JSON.stringify({ who, h: r.h, list: r.list })); } catch { localStorage.removeItem(AKEY); } // storage full: the save goes first
  return { n: r.n, list: r.list };
}
export const perangState = (have = null) => arenaRpc('perang_state', { p_have: have });
export const serbuEnd = ({ id, dmg, res }) => arenaRpc('serbu_end', { p_id: id, p_dmg: Math.round(dmg), p_res: res || null });
export async function clanChatFetch(afterId = 0) {
  const q = afterId ? `&id=gt.${afterId}&order=id.asc&limit=50` : '&order=id.desc&limit=40';
  const rows = await req(`/rest/v1/clan_messages?select=id,body,created_at,user_id,profiles(name,peak,border,title${cc()})${q}`);
  return withFaces(afterId ? rows : rows.reverse());
}
export const clanSay = (body) => arenaRpc('clan_say', { p_body: body.trim().slice(0, 200) });
export async function clanReport(messageId) {
  try { await req('/rest/v1/clan_reports', { method: 'POST', body: { message_id: messageId } }); } catch (e) { if (e.code !== '23505') throw e; }
}
// nickname saved on this device (no network): null until the player picks one
export const cachedProfile = () => sess?.profile || null;

// ---- chat ----
export async function chatFetch(afterId = 0) {
  const q = afterId ? `&id=gt.${afterId}&order=id.asc&limit=50` : '&order=id.desc&limit=40';
  const rows = await req(`/rest/v1/messages?select=id,body,created_at,user_id,profiles(name,peak,border,title${cc()})${q}`, { auth: false });
  return withFaces(afterId ? rows : rows.reverse());
}
// how many messages from others are newer (10 = many): only their numbers are asked for
export async function chatUnread(afterId) {
  const me = uid();
  return (await req(`/rest/v1/messages?select=id&id=gt.${afterId}${me ? `&user_id=neq.${me}` : ''}&order=id.desc&limit=10`, { auth: false })).length;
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
const WHO = () => `user_id,profiles(name,peak,border,title${cc()})`;
export async function forumList(limit = 40) {
  return withFaces(await req(`/rest/v1/posts?select=id,title,answers,created_at,last_at,${WHO()}&order=last_at.desc&limit=${limit}`, { auth: false }));
}
export async function forumThread(id) {
  const [posts, answers] = await Promise.all([
    req(`/rest/v1/posts?id=eq.${Number(id)}&select=id,title,body,answers,created_at,${WHO()}`, { auth: false }),
    req(`/rest/v1/answers?post_id=eq.${Number(id)}&select=id,body,created_at,${WHO()}&order=id.asc&limit=200`, { auth: false }),
  ]);
  await withFaces(answers);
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

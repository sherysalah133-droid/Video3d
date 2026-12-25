"use strict";
/* ============ CONFIG ============ */
const API_URL = 'https://hsxjcmoocmbubjazoosz.supabase.co/rest/v1/rpc/';
const API_KEY = 'sb_publishable_DPEti2Oza3YzbniP12G4nw_pKQURwC3';
const TZ = 'Africa/Cairo';
const APP_VERSION = '20261225232238';
const LOCALE = typeof AR !== 'undefined' && AR ? 'ar-EG-u-nu-latn' : 'en-GB';
if (typeof langBtn === 'undefined') window.langBtn = () => '';
const APP = document.body.dataset.app || 'main';
const ADMIN_APP = APP === 'admin', ATT_APP = APP === 'attendance', VIEW_APP = APP === 'managers' || APP === 'leaders' || ATT_APP, PANEL = ADMIN_APP || VIEW_APP;
const APP_INFO = {
  main: { name: 'TRU Finance', sub: 'SALES OPERATIONS' },
  admin: { name: 'TRU Admin', sub: 'MANAGEMENT', roles: ['admin'] },
  managers: { name: 'TRU Sales Managers', sub: 'HEAD OF SALES · SALES MANAGER', roles: ['manager', 'admin'] },
  leaders: { name: 'TRU Team Leaders', sub: 'TEAM LEADERS', roles: ['leader', 'admin'] },
  attendance: { name: 'TRU Attendance', sub: 'WHO IS AT WORK', roles: ['manager', 'admin', 'leader'] } }[APP];
const ROLE_APP = { agent: ['TRU Finance', ''], leader: ['TRU Team Leaders', 'leaders/'], manager: ['TRU Sales Managers', 'managers/'], admin: ['TRU Admin', 'admin/'] };
const ROLE_NAME = { agent: 'Agent', leader: 'Team Leader', manager: 'Sales Manager', admin: 'Admin' };
const BASE = APP === 'main' ? './' : '../';
const isAdmin = () => S.me && S.me.role === 'admin';
const ADMIN_MAP = { overview: 'a_home', approvals: 'a_appr', team: 'a_team', reports: 'a_reports', locations: 'a_locs', settings: 'a_settings' };
function goMgr(tab, arg) { if (PANEL) go(ADMIN_MAP[tab] || 'a_home', arg); else go('mgr', tab); }

/* ============ STATE ============ */
// each app keeps its own sign-in, so signing in to one app never signs you in to another
const TOKEN_KEY = APP === 'main' ? 'TRU_TOKEN' : 'TRU_TOKEN_' + APP;
if (APP !== 'main' && !store(TOKEN_KEY) && store('TRU_TOKEN') && !store('TRU_TOKEN_SPLIT_' + APP)) store(TOKEN_KEY, store('TRU_TOKEN'));
store('TRU_TOKEN_SPLIT_' + APP, '1');
const S = { token: store(TOKEN_KEY), me: null, cfg: null, view: null, gps: null, gpsWatch: null, cache: {} };

function store(k, v) {
  try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; }
}
// company-wide switches and names the admin sets in Settings (cached so the first screen needs no wait)
let PUB = (() => { try { return JSON.parse(store('TRU_PUB') || 'null'); } catch (e) { return null; } })() || { features: {}, labels: {}, shift_hours: 9 };
const FEAT = k => !(PUB.features && PUB.features[k] === false);
const SHIFT_MIN = () => Math.round(Number((S.cfg && S.cfg.shift_hours) || PUB.shift_hours || 9) * 60);
async function loadPub() {
  try { const r = await api('api_public_config', {}); if (!r || !r.features) return; const was = JSON.stringify(PUB); PUB = r; store('TRU_PUB', JSON.stringify(r));
    if (typeof setLabels === 'function') setLabels(r.labels || {}); return was !== JSON.stringify(r); } catch (e) { return false; }
}
function deviceId() {
  let d = store('TRU_DEVICE_ID');
  if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)); store('TRU_DEVICE_ID', d); }
  return d;
}
function deviceLabel() {
  const ua = navigator.userAgent;
  const os = /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? ((ua.match(/Android[^;)]*;\s*([^;)]+)/) || [])[1] || 'Android') : /Windows/.test(ua) ? 'Windows PC' : /Mac/.test(ua) ? 'Mac' : 'Device';
  const br = /Edg\//.test(ua) ? 'Edge' : /CriOS|Chrome/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : /Firefox/.test(ua) ? 'Firefox' : 'Browser';
  return os + ' · ' + br;
}

/* ============ API ============ */
async function api(fn, params, opts) {
  let res, body, resent = false;
  for (let attempt = 0; attempt < 4; attempt++) {
    const ac = new AbortController(), timer = setTimeout(() => ac.abort(), 25000); // a weak network never leaves a button stuck
    try {
      res = await fetch(API_URL + fn, { method: 'POST', headers: { apikey: API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(params || {}), signal: ac.signal });
      body = await res.json().catch(() => null);
      clearTimeout(timer);
      if ((res.status >= 500 || res.status === 429) && attempt < 3) { resent = true; await sleep(700 * (attempt + 1) + Math.random() * 500); continue; }
      break;
    } catch (e) { clearTimeout(timer); if (attempt === 3) throw new Error('No internet connection. Please try again.'); resent = true; await sleep(800 * (attempt + 1) + Math.random() * 500); }
  }
  if (!res) throw new Error('No internet connection. Please try again.');
  if (!res.ok) {
    const m = (body && body.message) || 'Something went wrong. Please try again.';
    // the first try reached the server but its answer was lost: the customer is already saved, so this is a success
    if (resent && fn === 'api_add_customer' && /already added a customer with this phone/.test(m)) return { ok: true };
    if (m.startsWith('SESSION_EXPIRED')) { signOutLocal(m.replace('SESSION_EXPIRED: ', '')); throw new Error('__handled__'); }
    throw new Error(m);
  }
  return body;
}
const T = p => Object.assign({ p_token: S.token }, p || {});
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ============ HELPERS ============ */
const $ = s => document.querySelector(s);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tm = v => v ? new Date(v).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ }) : '—';
const dt = v => v ? new Date(String(v).length <= 10 ? v + 'T12:00:00' : v).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', timeZone: TZ }) : '—';
const dtw = v => v ? new Date(String(v).length <= 10 ? v + 'T12:00:00' : v).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'short', timeZone: TZ }) : '—';
const dayName = v => new Date(v + 'T12:00:00').toLocaleDateString(LOCALE, { weekday: 'short', timeZone: TZ });
const money = v => Number(v || 0).toLocaleString('en-US');
const hm = v => v ? String(v).slice(0, 5) : '';
function todayStr() { return new Date().toLocaleDateString('en-CA', { timeZone: TZ }); }
function msg(id, text, kind) { const el = $('#' + id); if (!el) return; el.className = 'msg' + (text ? ' show ' + (kind || 'error') : ''); el.textContent = text || ''; }
function toast(text, err) { const t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.textContent = text; document.body.appendChild(t); setTimeout(() => t.remove(), 2800); }
async function busy(btn, fn) {
  if (btn.disabled) return; const old = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Please wait…';
  try { await fn(); } catch (e) { if (e.message !== '__handled__') throw e; } finally { if (btn.isConnected) { btn.disabled = false; btn.innerHTML = old; } }
}
function guard(btn, msgId, fn) { return busy(btn, async () => { msg(msgId, ''); try { await fn(); } catch (e) { if (e.message !== '__handled__') msg(msgId, e.message); } }); }
const CUST_ST = ['pending', 'approved', 'rejected', 'refused'];
const stPick = (name, cur) => `<div class="stl">${CUST_ST.map(x => `<label class="st st-${x}"><input type="radio" name="${name}" value="${x}" ${x === cur ? 'checked' : ''}><span>${x[0].toUpperCase() + x.slice(1)}</span></label>`).join('')}</div>`;
const stVal = (name, noteId) => { const r = document.querySelector(`input[name="${name}"]:checked`); if (!r) throw new Error('Please choose the customer status.');
  if (r.value === 'refused' && $('#' + noteId).value.trim().length < 3) { $('#' + noteId).focus(); throw new Error('Please write why the customer refused in Notes.'); } return r.value; };
// Notes label turns required when Refused is ticked
const stWatch = (name, labelId) => { const f = () => { const r = document.querySelector(`input[name="${name}"]:checked`), l = $('#' + labelId); if (l) l.textContent = r && r.value === 'refused' ? 'Refusal reason *' : 'Notes (optional)'; }; document.querySelectorAll(`input[name="${name}"]`).forEach(i => i.onchange = f); f(); };
function badge(status) { return `<span class="badge b-${esc(status)}">${esc(status[0].toUpperCase() + status.slice(1))}</span>`; }
function closeModal() { const m = $('.modalBg'); if (m) m.remove(); }
function modal(html) { closeModal(); const bg = document.createElement('div'); bg.className = 'modalBg'; bg.innerHTML = `<div class="modal">${html}</div>`; bg.addEventListener('click', e => { if (e.target === bg) closeModal(); }); document.body.appendChild(bg); return bg; }
const ICONS = {
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  home: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  leave: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  hist: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  team: '<circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5M16 14.5c2.8 0 4.8 1.6 5.6 4.5"/>'
};
Object.assign(ICONS, {
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  brief: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  check: '<path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="9"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.6-1.4 1.7-2 3-2s2.4.6 3 2M15 10h3M15 13h3"/>',
  device: '<rect x="5" y="2" width="14" height="20" rx="2"/><circle cx="12" cy="18" r="1"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  out: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  plus: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  menu: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'
});
const svg = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`;
const header = (right) => `<div class="top"><div class="brand"><div class="logo">TRU</div><div><b>${APP_INFO.name}</b><small>${APP_INFO.sub}</small></div></div>${right || ''}</div>`;

/* ============ WELCOME PAGE (sales team structure) ============ */
// Edit this list to change the structure shown on the welcome page.
const ORG = {
  head: { name: 'Kapo', role: 'Head of Sales' },
  managers: [
    { name: 'Shereen Salahelden', role: 'Sales Operations Manager', hi: 1 }, { name: 'Hoda Saeed', role: 'Sales Support Manager' },
    { name: 'Maha Salem', role: 'Sales Support' }, { name: 'Yara Mostafa', role: 'Sales Support' }],
  salesManager: { name: 'Said Mohamed', role: 'Sales Manager' },
  teams: [
    { name: 'Nancy', role: 'Senior', area: 'Alex', leaders: [['Mohamed Ali', 'Alex']] },
    { name: 'Hamed Mohamed', role: 'Senior', area: 'Cairo', leaders: [['Tarek Saeed'], ['Mohamed Raey'], ['Mohamed Elhosseny']] },
    { name: 'Sayed Mohamed', role: 'Senior', area: 'Giza', leaders: [['Ahmed Adel'], ['Yasser']] },
    { name: 'Mostafa Zawam', teamLabel: 'Direct Sales Team', leaders: [] }]
};
function showLanding() {
  setNav(null);
  const nm = n => `<span data-notr>${esc(n)}</span>`;
  $('#app').innerHTML = `<div class="wrap land">${header('<span class="chip">SALES TEAM PORTAL</span>')}
  <div class="lhero"><div class="eyebrow">TRU FINANCE</div><div class="big">SALES <span class="y">OPERATIONS</span></div>
  <p>A centralized platform designed to support our sales team, organize daily operations, and keep sales activities and performance clear and connected.</p>
  <div class="pills"><span>DAILY SALES</span><span>PERFORMANCE</span><span>LEAVES</span><span>REQUESTS</span></div></div>
  <h2 class="secT">Sales Team Structure</h2>
  <div class="org"><div class="node ntop">${'<b class="y">' + nm(ORG.head.name) + '</b><small>' + esc(ORG.head.role) + '</small>'}</div><div class="vline"></div>
  <div class="row5">${ORG.managers.map(m => `<div class="node"><b class="${m.hi ? 'y' : ''}">${nm(m.name)}</b><small>${esc(m.role)}</small></div>`).join('')}</div>
  <div class="vline"></div><div class="node ntop sm2"><b class="y">${nm(ORG.salesManager.name)}</b><small>${esc(ORG.salesManager.role)}</small></div><div class="vline"></div>
  <div class="row4">${ORG.teams.map(t => `<div class="team"><div class="lead"><b>${nm(t.name)}</b>${t.role ? `<small>${esc(t.role)} <span>${esc(t.area)}</span></small>` : ''}</div>
   ${t.teamLabel ? `<div class="tl">${esc(t.teamLabel)}</div>` : ''}${t.leaders.map(([n, a]) => `<div class="tl">${nm(n)} — <span>Team Leader</span>${a ? ` <span>${esc(a)}</span>` : ''}</div>`).join('')}</div>`).join('')}</div></div>
  <div class="center" style="margin:34px 0 20px"><button class="btn" id="goLogin" style="width:auto;padding:14px 40px">Continue to Login →</button></div>
  <div class="center">${langBtn()}</div></div>`;
  $('#goLogin').onclick = () => showLogin();
}

/* ============ AUTH SCREENS ============ */
const AUTH_IC = {
  mail: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  lock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  eye: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>' };
function authShell(inner) {
  return `<div class="auth"><aside class="aSide"><div class="brand"><div class="logo">TRU</div><div><b>${esc(APP_INFO.name)}</b><small>${esc(APP_INFO.sub)}</small></div></div>
  <div class="aMid"><div class="eyebrow">TRU FINANCE</div><div class="big">SALES<br><span class="y">OPERATIONS</span></div>
  <p>A centralized platform designed to support our sales team, organize daily operations, and keep sales activities and performance clear and connected.</p>
  <div class="pills"><span>DAILY SALES</span><span>PERFORMANCE</span><span>LEAVES</span><span>REQUESTS</span></div></div>
  <small class="aCopy">© TRU Finance · Sales Operations</small></aside>
  <main class="aMain"><div class="authCard"><div class="aMob"><div class="logo big">TRU</div><div class="aMobN">${esc(APP_INFO.name)}</div></div>${inner}</div></main></div>`;
}
function bindAuthShell() {
  document.querySelectorAll('[data-eye]').forEach(b => b.onclick = () => { const i = $('#' + b.dataset.eye); i.type = i.type === 'password' ? 'text' : 'password'; b.classList.toggle('on', i.type === 'text'); });
  const w = $('#toWelcome'); if (w) w.onclick = showLanding;
}
function showLogin(note, kind) {
  setNav(null);
  $('#app').innerHTML = authShell(`<h1>Welcome back</h1><div class="sub">Sign in to continue to ${esc(APP_INFO.name)}</div>
  <div class="card"><div id="lm" class="msg"></div>
  <label>Email</label><div class="ifld"><span class="ic">${AUTH_IC.mail}</span><input id="em" type="email" autocomplete="username" placeholder="name@example.com" value="${esc(store('TRU_LOGIN_EMAIL') || '')}"></div>
  <label>Password</label><div class="ifld"><span class="ic">${AUTH_IC.lock}</span><input id="pw" type="password" autocomplete="current-password" placeholder="Enter your password"><button type="button" class="eye" data-eye="pw" aria-label="Show password">${AUTH_IC.eye}</button></div>
  <button class="btn" id="lb">Sign In</button>
  ${FEAT('forgot') || ADMIN_APP ? '<button class="link fgL" id="toForgot">Forgot password?</button>' : ''}
  ${ATT_APP || !ADMIN_APP && !FEAT('signup_' + APP) ? '' : `<div class="or"><span>or</span></div>
  <button class="btn ghost" id="toSignup">First time? Create an account</button>`}</div>
  <div class="aFoot">${APP === 'main' ? '<button class="link" id="toWelcome">← Back to welcome page</button>' : ''}${langBtn()}</div>`);
  bindAuthShell();
  if (note) msg('lm', note, kind || 'info');
  const go = () => guard($('#lb'), 'lm', async () => {
    const email = $('#em').value.trim().toLowerCase(), pass = $('#pw').value;
    if (!email || !pass) throw new Error('Please enter your email and password.');
    const r = await api('api_login', { p_email: email, p_password: pass, p_device_id: deviceId(), p_device_label: deviceLabel(), p_app: APP });
    store('TRU_LOGIN_EMAIL', email);
    if (!r.ok) { msg('lm', r.message, r.device_pending ? 'info' : 'error'); return; }
    S.token = r.token; store(TOKEN_KEY, r.token); await boot();
  });
  $('#lb').onclick = go; $('#pw').onkeydown = e => { if (e.key === 'Enter') go(); };
  if ($('#toSignup')) $('#toSignup').onclick = showSignup;
  if ($('#toForgot')) $('#toForgot').onclick = showForgot;
  if (store(FG_KEY)) api('api_forgot_status', { p_key: store(FG_KEY) }).then(r => {
    const b = $('#toForgot'); if (!b) return;
    if (r.status === 'approved') { b.textContent = tr('Approved: set your new password'); b.classList.add('fgOk'); }
    else if (r.status === 'pending') b.textContent = tr('Password request: waiting for approval');
  }).catch(() => {});
}
// forgot password: the new password waits for the admin's approval (Approvals → Password changes)
const FG_KEY = 'TRU_FG_KEY';
function fgShell(title, sub, body) {
  $('#app').innerHTML = authShell(`<h1>${title}</h1><div class="sub">${sub}</div>
  <div class="card"><div id="fm" class="msg"></div>${body}
  <button class="link fgL" id="fBack">← Back to sign in</button></div>
  <div class="aFoot">${langBtn()}</div>`);
  bindAuthShell();
  $('#fBack').onclick = () => showLogin();
}
async function showForgot() {
  const key = store(FG_KEY);
  if (key) {
    let st = 'pending';
    try { st = (await api('api_forgot_status', { p_key: key })).status; } catch (e) {}
    if (st === 'approved') return showForgotSet(key);
    if (st === 'pending') return showForgotWait();
    store(FG_KEY, null);
    if (st === 'rejected' || st === 'expired') return showForgotAsk(st === 'rejected' ? 'Your request was not approved. Ask your manager, or send a new request.' : 'Your approval expired. Send a new request.');
  }
  showForgotAsk();
}
function showForgotAsk(note) {
  fgShell('Forgot password', 'Send a request. When your manager approves it, you choose your new password here.', `
  <label>Email</label><div class="ifld"><span class="ic">${AUTH_IC.mail}</span><input id="fe" type="email" autocomplete="username" placeholder="name@example.com" value="${esc(store('TRU_LOGIN_EMAIL') || '')}"></div>
  ${APP === 'managers' || ADMIN_APP ? '' : '<label>Mobile number on your account</label><input id="fp" type="tel" inputmode="tel" autocomplete="tel">'}
  <button class="btn" id="fb">Send request</button>`);
  if (note) msg('fm', note, 'error');
  $('#fb').onclick = () => guard($('#fb'), 'fm', async () => {
    const email = $('#fe').value.trim().toLowerCase();
    const ph = $('#fp') ? $('#fp').value.trim() : '';
    if (!email || ($('#fp') && !ph)) throw new Error($('#fp') ? 'Please enter your email and mobile number.' : 'Please enter your email.');
    const r = await api('api_forgot_password', { p_email: email, p_phone: ph, p_app: APP });
    store('TRU_LOGIN_EMAIL', email); store(FG_KEY, r.key);
    showForgotWait();
  });
}
function showForgotWait() {
  fgShell('Waiting for approval', 'Your request was sent. When it is approved, open this page again to choose your new password.', `
  <div class="fgInfo">${APP === 'managers' || ADMIN_APP ? 'If your email was wrong, nothing is sent: ask the admin.' : 'If your email or mobile number was wrong, nothing is sent: ask the admin.'}</div>
  <button class="btn" id="fc">Check again</button>
  <button class="link fgL" id="fNew">Send a new request</button>`);
  $('#fc').onclick = () => guard($('#fc'), 'fm', async () => {
    const st = (await api('api_forgot_status', { p_key: store(FG_KEY) })).status;
    if (st === 'pending') throw new Error('Not approved yet. Try again later.');
    showForgot();
  });
  $('#fNew').onclick = () => { store(FG_KEY, null); showForgotAsk(); };
}
function showForgotSet(key) {
  fgShell('New password', 'Your request was approved. Choose your new password.', `
  <label>New password (8+ characters)</label><div class="ifld"><span class="ic">${AUTH_IC.lock}</span><input id="f1" type="password" autocomplete="new-password"><button type="button" class="eye" data-eye="f1" aria-label="Show password">${AUTH_IC.eye}</button></div>
  <label>Confirm new password</label><div class="ifld"><span class="ic">${AUTH_IC.lock}</span><input id="f2" type="password" autocomplete="new-password"></div>
  <button class="btn" id="fb">Save password</button>`);
  $('#fb').onclick = () => guard($('#fb'), 'fm', async () => {
    if ($('#f1').value.length < 8) throw new Error('New password must be at least 8 characters.');
    if ($('#f1').value !== $('#f2').value) throw new Error('Passwords do not match.');
    await api('api_forgot_set', { p_key: key, p_new_password: $('#f1').value });
    store(FG_KEY, null);
    showLogin('Password changed. Sign in with your new password.', 'ok');
  });
}
const MGR_SIGNUP = APP === 'managers';
function showSignup() {
  $('#app').innerHTML = authShell(`<h1>Create account</h1><div class="sub">${APP === 'managers' || ADMIN_APP ? 'The admin will approve it' : 'Your manager will approve it'}</div>
  <div class="card"><div id="sm" class="msg"></div>
  <label>Full name</label><input id="fn" autocomplete="name">
  <label>Email</label><input id="em" type="email" placeholder="name@example.com">
  ${MGR_SIGNUP ? `<label>Title</label><input id="ti" list="tiL" placeholder="e.g. Sales Manager"><datalist id="tiL"><option value="Sales Manager"><option value="Head of Sales"><option value="Area Manager"></datalist>` : `<label>Mobile</label><input id="ph" type="tel" inputmode="tel">
  <label>Team / Area</label><input id="tm" placeholder="e.g. Cairo, Giza, Alex">`}
  <label>Password (8+ characters)</label><input id="pw" type="password" autocomplete="new-password">
  <label>Confirm password</label><input id="pw2" type="password" autocomplete="new-password">
  <div id="scBox" class="hide"><label>Admin setup code</label><input id="sc" autocomplete="off" placeholder="Only for the first admin"></div>
  <button class="btn" id="sb">Create Account</button>
  <button class="link" id="toLogin">Already have an account? Sign in</button>
  ${MGR_SIGNUP ? '' : '<button class="link" id="toAdmin" style="font-size:11px;color:var(--muted);font-weight:400">I have an admin setup code</button>'}</div>
  <div class="aFoot">${langBtn()}</div>`);
  bindAuthShell();
  $('#toLogin').onclick = () => showLogin();
  if ($('#toAdmin')) $('#toAdmin').onclick = () => { $('#scBox').classList.remove('hide'); $('#toAdmin').remove(); };
  $('#sb').onclick = () => guard($('#sb'), 'sm', async () => {
    if (MGR_SIGNUP && !$('#ti').value.trim()) throw new Error('Please enter your title.');
    if ($('#pw').value !== $('#pw2').value) throw new Error('Passwords do not match.');
    const v = id => $(id) ? $(id).value : null;
    const r = await api('api_signup', { p_email: $('#em').value, p_password: $('#pw').value, p_full_name: $('#fn').value, p_phone: v('#ph'), p_employee_code: null, p_team: v('#tm'), p_setup_code: (v('#sc') || '').trim() || null, p_app: APP, p_title: v('#ti') });
    store('TRU_LOGIN_EMAIL', $('#em').value.trim().toLowerCase());
    showLogin(r.message, 'ok');
  });
}
function signOutLocal(note) {
  S.token = null; S.me = null; store(TOKEN_KEY, null); stopGps(); closeModal(); showLogin(note);
}
async function signOut() { try { await api('api_logout', T()); } catch (e) {} signOutLocal('You signed out.'); }

/* ============ BOOT & NAV ============ */
async function boot() {
  if (!boot.pub) { boot.pub = 1; const first = !store('TRU_PUB'); const p = loadPub(); if (first) await p; }
  if (!S.token) return APP === 'main' ? showLanding() : showLogin();
  $('#app').innerHTML = '<div class="loading"><span class="spin"></span></div>';
  try { S.cfg = await api('api_config', T()); S.me = S.cfg.employee; }
  catch (e) { if (e.message !== '__handled__') { $('#app').innerHTML = `<div class="wrap"><div class="card center"><p>${esc(e.message)}</p><button class="btn" onclick="boot()">Try again</button></div></div>`; } return; }
  const wrongApp = () => { $('#app').innerHTML = `<div class="wrap"><div class="authCard"><div class="logo big">TRU</div><h1>Not an account for this app</h1><div class="sub">You are signed in with your ${esc(ROLE_NAME[S.me.role])} account. Sign out, then sign in with your account for ${esc(APP_INFO ? APP_INFO.name : 'TRU Finance')}. No account here yet? Tap “Create an account”.</div><button class="btn" id="so2">Sign out</button></div></div>`; $('#so2').onclick = () => signOutLocal(); };
  const wantHourly = HOURLY_APP && location.hash === '#hourly' && ['admin', 'manager'].includes(S.me.role);
  if (HOURLY_APP && ['admin', 'manager'].includes(S.me.role)) pushResync();
  if (VIEW_APP) { if (!APP_INFO.roles.includes(S.me.role)) return wrongApp(); return wantHourly ? go('a_hourly') : go(ATT_APP ? 'at_live' : APP === 'leaders' && S.me.role === 'leader' ? 'today' : 'a_home'); }
  if (APP === 'main' && S.me.role === 'manager') return wrongApp();
  if (ADMIN_APP) {
    if (S.me.role !== 'admin') return wrongApp();
    return go(wantHourly ? 'a_hourly' : 'a_home');
  }
  go(S.me.role === 'admin' ? 'mgr' : 'today');
}
function navItems() {
  const r = S.me.role, items = [];
  if (ATT_APP) return [['at_live', 'Today', 'home'], ['at_days', 'Days', 'hist'], ['at_people', 'People', 'team'], ['profile', 'Account', 'user']];
  if (APP === 'managers') return [['a_home', 'Home', 'home'], ['a_appr', 'Approvals', 'check'], ['a_team', 'Team', 'team'], ['a_anal', 'Analysis', 'chart'], ['a_reports', 'Reports', 'list'], ['profile', 'Account', 'user']];
  if (APP === 'leaders' && r === 'leader') return [['today', 'Home', 'home'], ['a_home', 'My team', 'team'], ['a_appr', 'Leaves', 'check'], ['a_reports', 'Reports', 'list'], ['profile', 'Account', 'user']];
  if (VIEW_APP) return [['a_home', 'Home', 'home'], ['a_appr', 'Leaves', 'check'], ['a_team', 'Team', 'team'], ['a_reports', 'Reports', 'list'], ['profile', 'Account', 'user']];
  if (ADMIN_APP) return [['a_home', 'Home', 'home'], ['a_appr', 'Approvals', 'check'], ['a_team', 'Team', 'team'], ['a_data', 'Customers', 'list'], ['a_more', 'More', 'menu']];
  if (r !== 'admin') items.push(['today', 'Today', 'home'], ['leaves', 'Leaves', 'leave'], ['history', 'My report', 'hist']);
  if (r === 'admin') items.push(['mgr', 'Manager', 'team']);
  items.push(['profile', 'Profile', 'user']);
  return items;
}
function setNav(active) {
  const n = $('#nav');
  if (!active) { n.classList.add('hide'); document.body.classList.add('noNav'); return; }
  n.classList.remove('hide'); document.body.classList.remove('noNav');
  n.innerHTML = navItems().map(([k, l, i]) => `<button data-k="${k}" class="${k === active ? 'on' : ''}">${svg(i)}${l}${(k === 'mgr' || k === 'a_appr') && S.cache.pendingCount ? `<span class="dot">${S.cache.pendingCount}</span>` : ''}</button>`).join('');
  n.querySelectorAll('button').forEach(b => b.onclick = () => go(b.dataset.k));
}
function go(view, arg) {
  S.view = view; window.scrollTo(0, 0); closeModal();
  if (view !== 'today') stopGps();
  const V = { today: viewToday, leaves: viewLeaves, history: viewHistory, profile: viewProfile, mgr: viewManager,
    a_home: () => mgrOverview(adminRender()), a_appr: () => mgrApprovals(adminRender()), a_team: () => mgrTeam(adminRender()),
    a_data: () => adminCustomers(adminRender()), a_more: adminMore, a_reports: () => mgrReports(adminRender(ADMIN_APP)), a_anal: () => mgrAnalysis(adminRender(ADMIN_APP)),
    a_locs: () => mgrLocations(adminRender(true)), a_backup: () => adminBackup(adminRender(true)), a_settings: () => mgrSettings(adminRender(true)), a_activity: () => adminActivity(adminRender(true)),
    a_agent: id => adminAgent(adminRender(true), id), a_hourly: () => hourlyReport(adminRender()), at_live: d => attLive(adminRender(), d), at_days: () => attDays(adminRender()), at_people: () => attPeople(adminRender()) };
  const navKey = (view === 'a_hourly' ? { a_hourly: 'a_home' } : ADMIN_APP ? { a_anal: 'a_more', a_reports: 'a_more', a_backup: 'a_more', a_locs: 'a_more', a_settings: 'a_more', a_activity: 'a_more', profile: 'a_more', a_agent: 'a_team' } : VIEW_APP ? { a_agent: ATT_APP ? 'at_people' : APP === 'leaders' && S.me.role === 'leader' ? 'a_home' : 'a_team' } : {})[view] || view;
  setNav(navKey);
  $('#app').innerHTML = '<div class="loading"><span class="spin"></span></div>';
  Promise.resolve(V[view](arg)).catch(e => { if (e.message !== '__handled__') $('#app').innerHTML = `<div class="wrap">${header()}<div class="card center"><p>${esc(e.message)}</p><button class="btn" id="rt">Try again</button></div></div>`, $('#rt') && ($('#rt').onclick = () => go(view, arg)); });
}

/* ============ HOURLY REPORT ============ */
const HOURLY_APP = APP === 'managers' || ADMIN_APP;
const IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
const pushOk = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const b64u8 = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function pushSub() { if (!pushOk()) return null; const r = await navigator.serviceWorker.getRegistration(); return r ? r.pushManager.getSubscription() : null; }
async function pushSend(sub) { const j = sub.toJSON(); await api('api_push_subscribe', T({ p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_app: ADMIN_APP ? 'admin' : 'managers', p_lang: LANG })); }
async function pushEnable() {
  if (!pushOk()) throw new Error(IS_IOS ? 'On iPhone: tap Share → “Add to Home Screen”, open the app from the home screen, then turn this on.' : 'This phone or browser does not support notifications. Try Chrome.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Notifications are blocked. Allow notifications for this site in your phone settings, then try again.');
  const reg = await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u8(await api('api_push_public_key', {})) });
  await pushSend(sub);
}
async function pushDisable() { const sub = await pushSub(); if (sub) { await api('api_push_unsubscribe', T({ p_endpoint: sub.endpoint })).catch(() => {}); await sub.unsubscribe(); } }
async function pushResync() { try { if (pushOk() && Notification.permission === 'granted') { const sub = await pushSub(); if (sub) await pushSend(sub); } } catch (e) {} }
if (pushOk()) navigator.serviceWorker.addEventListener('message', ev => { if (ev.data && ev.data.open === 'hourly' && S.token) go('a_hourly'); });
const hourlyCard = () => `<div class="hrCard"><div class="hrCi">${svg('bell')}</div><div class="hrCt"><b>Hourly report</b><small id="hrSt">Who is in, who is not, and customers – every hour from 10 AM to 12 midnight</small></div>
  <div class="hrCb"><button class="btn sm" id="hrOpen">Open report</button><button class="btn sm ghost" id="hrPush">Turn on notifications</button></div></div>`;
async function bindHourlyCard() {
  const b = $('#hrPush'), o = $('#hrOpen'); if (!b) return;
  o.onclick = () => go('a_hourly');
  const show = on => { b.textContent = tr(on ? 'Notifications on ✓' : 'Turn on notifications'); b.classList.toggle('on', on); b.dataset.on = on ? '1' : ''; };
  show(!!(pushOk() && Notification.permission === 'granted' && await pushSub().catch(() => null)));
  b.onclick = async () => {
    b.disabled = true;
    try {
      if (b.dataset.on) { if (confirm(tr('Stop hourly report notifications on this phone?'))) { await pushDisable(); show(false); } }
      else { await pushEnable(); show(true); toast('You will get the report every hour ✓'); }
    } catch (e) { alert(tr(e.message)); } finally { b.disabled = false; }
  };
}
async function hourlyReport(render) {
  const r = await api('api_hourly_report', T());
  const P = r.people, tgt = r.daily_target || 0;
  const notIn = P.filter(p => !p.check_in_at && !p.on_leave), leave = P.filter(p => !p.check_in_at && p.on_leave);
  const zero = P.filter(p => p.check_in_at && !p.today), idle = P.filter(p => p.check_in_at && !p.check_out_at && p.today && !p.last_hour);
  const working = P.filter(p => p.check_in_at).sort((a, b) => b.today - a.today || b.approved - a.approved);
  const nm = p => `<b>${esc(p.full_name)}</b><small>${esc(p.team || 'No team')}</small>`;
  const list = (arr, right, empty) => arr.length ? `<div class="hrL">${arr.map(p => `<div class="hrR" data-ag="${p.id}"><div class="hrN">${nm(p)}</div><div class="hrV">${right(p)}</div></div>`).join('')}</div>` : `<div class="hrEmpty">${empty}</div>`;
  const inAt = p => `<span class="hrK">In</span> ${tm(p.check_in_at)}${p.late_minutes ? ` <span class="badge b-late">Late ${p.late_minutes}m</span>` : ''}${p.check_out_at ? ` <span class="badge b-muted">Out ${tm(p.check_out_at)}</span>` : ''}`;
  const tile = (cls, label, val, sub) => `<div class="hrT ${cls}"><small>${label}</small><b>${val}</b><span>${sub}</span></div>`;
  render(`<div class="rTop"><h1>Hourly report</h1><button class="btn sm ghost" id="hrRf" style="width:auto;margin:0">↻ <span>Refresh</span></button></div>
  <div class="hrAt"><span>Updated</span> ${tm(r.at)} · <span>${dt(r.date)}</span></div>
  <div class="hrTiles">
    ${tile('ok', 'Checked in', `${r.checked_in}<i>/${r.total}</i>`, `${r.working} working now · ${r.checked_out} left`)}
    ${tile('bad', 'Not in', r.not_in, `${r.on_leave} on leave · ${r.late} late`)}
    ${tile('y', 'Customers today', r.customers, `+${r.last_hour} in the last hour`)}
    ${tile('', 'Approved / Rejected', `${r.approved} / ${r.rejected}`, `${r.pending} pending · ${r.reached_target} reached target`)}
  </div>
  <div class="secs">
    ${sec('hr_not', 'out', 'Did not check in', `${notIn.length} people`, list(notIn, () => '<span class="badge b-bad">Not in</span>', 'Everyone came ✓') + (leave.length ? `<div class="hrSub">On leave (${leave.length})</div>` + list(leave, () => '<span class="badge b-muted">On leave</span>', '') : ''), 'open')}
    ${sec('hr_zero', 'list', 'Checked in – no customers yet', `${zero.length} people`, list(zero, p => inAt(p), 'Everyone at work has customers ✓'), 'open')}
    ${sec('hr_idle', 'hist', 'No customers in the last hour', `${idle.length} people`, list(idle, p => `<span class="hrK">Today</span> <b>${p.today}</b> · <span class="hrK">Last</span> ${tm(p.last_customer_at)}`, 'Everyone added a customer in the last hour ✓'), 'open')}
    ${sec('hr_all', 'team', 'Customers by person', `${working.length} at work · target ${tgt}`, working.length ? `<div class="hrTbl"><div class="hrH"><span>Name</span><span>Today</span><span>Last hour</span><span>✓</span><span>✗</span><span>Left</span></div>${working.map(p => `<div class="hrRow" data-ag="${p.id}"><span class="hrN">${nm(p)}</span><span class="n"><b>${p.today}</b></span><span class="n ${p.last_hour ? 'g' : 'm'}">${p.last_hour ? '+' + p.last_hour : '0'}</span><span class="n g">${p.approved}</span><span class="n r">${p.rejected}</span><span class="n">${p.today >= tgt ? '✓' : tgt - p.today}</span></div>`).join('')}</div>` : '<div class="hrEmpty">No one checked in yet.</div>', 'open')}
  </div>`);
  $('#hrRf').onclick = () => go('a_hourly');
  document.querySelectorAll('[data-ag]').forEach(x => x.onclick = () => { S.prev = ['a_hourly']; go('a_agent', x.dataset.ag); });
  if (location.hash === '#hourly') history.replaceState(null, '', location.pathname + location.search);
}

/* ============ CHECK-OUT PHOTOS ============ */
// photos live in private storage; this server function checks the session
async function photoFn(body) {
  let r, j;
  try { r = await fetch(API_URL.replace('/rest/v1/rpc/', '/functions/v1/checkout-photos'), { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: API_KEY }, body: JSON.stringify(Object.assign({ token: S.token }, body)) }); j = await r.json(); }
  catch (e) { throw new Error('No internet connection. Please try again.'); }
  if (!r.ok || j.error) throw new Error(j.error || 'Something went wrong. Please try again.');
  return j;
}
function checkoutPhotos(a, left, end, ds) {
  const ph = { app: null, aramex: null }, LA = ds ? ds.left_approved : 0, LR = ds ? ds.left_rejected : 0, early = ds ? LA + LR - ds.today_approved - ds.today_rejected : 0, PH = FEAT('checkout_photos');
  const step = (k, n, title, hint) => `<div class="cpS" id="cp_${k}"><div class="cpN">${n}</div><div class="cpB"><b>${title}</b><small>${hint}</small>
    <div class="cpP hide"><img alt=""><button class="link" style="width:auto;margin:6px 0 0" data-re="${k}">Retake</button></div>
    <label class="btn sm cpT"><input type="file" accept="image/*" capture="environment" data-k="${k}" hidden>📷 <span>Take photo</span></label></div></div>`;
  modal(`<h2>Before you check out</h2><div class="sub">${!ds ? 'Take 2 photos of today\'s applications' : PH ? 'Hand in your applications and take 2 photos' : 'Hand in your applications'}</div><div id="cpm" class="msg"></div>
    ${ds ? `<div class="dlBox"><div class="dlH">Applications not handed in yet</div>
      <div class="dlG"><div class="ok"><b>${LA}</b><span>Approved</span></div><div class="rj"><b>${LR}</b><span>Rejected</span></div></div>
      <div class="dlS"><span>Today: ${ds.today_approved} approved · ${ds.today_rejected} rejected</span>${early > 0 ? `<span class="dlW">${early} from earlier days still not handed in</span>` : ''}${ds.deliv_approved + ds.deliv_rejected ? `<span>Handed in before: ${ds.deliv_approved} approved · ${ds.deliv_rejected} rejected</span>` : ''}</div>
      <b class="dlQ">How many are you handing in now?</b>
      <div class="row"><div><label>Approved</label><input id="dA" type="number" inputmode="numeric" min="0" max="${LA}" value="${LA}"></div><div><label>Rejected</label><input id="dR" type="number" inputmode="numeric" min="0" max="${LR}" value="${LR}"></div></div>
      <div class="dlL" id="dlL"></div></div>` : ''}
    <div id="cpSteps">${step('app', 1, 'The applications', 'All of today’s applications, clear and readable')}
    ${step('aramex', 2, 'In the Aramex envelope', 'The applications inside the Aramex envelope, with the policy showing')}</div>
    ${left > 0 ? `<div class="msg show info">Your shift ends at ${tm(end.toISOString())}. Checking out now is ${left} min early and will be recorded as leaving early.</div>` : ''}
    <button class="btn" id="cpGo" disabled>Check out</button><button class="btn ghost" onclick="closeModal()">Cancel</button>`);
  const num = (id, mx) => Math.max(0, Math.min(mx, parseInt($(id).value, 10) || 0));
  const ready = () => { if (!ds) { $('#cpGo').disabled = !(ph.app && ph.aramex); return; }
    const dA = num('#dA', LA), dR = num('#dR', LR), n = dA + dR, rest = LA - dA + LR - dR;
    $('#dlL').className = 'dlL' + (rest ? '' : ' ok');
    $('#dlL').textContent = rest ? tr(`After this: ${rest} still not handed in (${LA - dA} approved · ${LR - dR} rejected)`) : tr('All applications handed in ✓');
    $('#cpSteps').classList.toggle('hide', !n || !PH);
    $('#cpGo').disabled = PH && n > 0 && !(ph.app && ph.aramex);
    $('#cpGo').textContent = tr(n ? 'Check out' : 'Check out without handing in'); };
  if (ds) ['#dA', '#dR'].forEach(id => $(id).oninput = ready);
  document.querySelectorAll('.cpS input[type=file]').forEach(inp => inp.onchange = async () => {
    const k = inp.dataset.k, f = inp.files[0]; if (!f) return;
    try { const r = await readFile(f); if (r.mime !== 'image/jpeg') throw new Error('Please take a photo.'); ph[k] = r;
      const box = $('#cp_' + k); box.querySelector('img').src = 'data:image/jpeg;base64,' + r.data; box.querySelector('.cpP').classList.remove('hide'); box.querySelector('.cpT').classList.add('hide'); box.classList.add('ok'); msg('cpm', '');
    } catch (e) { msg('cpm', e.message, 'error'); }
    inp.value = ''; ready();
  });
  document.querySelectorAll('.cpS [data-re]').forEach(b => b.onclick = () => $('#cp_' + b.dataset.re + ' input').click());
  ready();
  $('#cpGo').onclick = () => guard($('#cpGo'), 'cpm', async () => {
    const dA = ds ? num('#dA', LA) : null, dR = ds ? num('#dR', LR) : null;
    if (ds && String(dA) !== $('#dA').value.trim() || String(dR) !== $('#dR').value.trim()) { $('#dA').value = dA; $('#dR').value = dR; ready(); throw new Error(tr(`You have ${LA} approved and ${LR} rejected applications to hand in.`)); }
    let p1 = {}, p2 = {};
    if (PH && (!ds || dA + dR)) { $('#cpGo').textContent = tr('Uploading photos…');
      [p1, p2] = await Promise.all(['app', 'aramex'].map(k => photoFn({ action: 'upload', kind: k, mime: 'image/jpeg', data: ph[k].data }))); }
    const p = await getOnce();
    const r = await api('api_check_out', T({ p_lat: p && p.lat, p_lng: p && p.lng, p_photo_app: p1.path || null, p_photo_aramex: p2.path || null, p_deliv_approved: dA, p_deliv_rejected: dR }));
    closeModal(); toast(r && r.early_minutes ? `Checked out · left early ${r.early_minutes} min` : 'Checked out ✓', r && r.early_minutes ? 1 : 0); go('today');
  });
}
async function showCheckoutPhotos(attId, name, day) {
  modal(`<h2>Check-out photos</h2><div class="sub"><span data-notr>${esc(name || '')}</span>${day ? ' · ' + dt(day) : ''}</div>
    <div class="cpV"><div><b>1. The applications</b><div class="cpI" id="cv_app"><span class="spin"></span></div></div><div><b>2. In the Aramex envelope</b><div class="cpI" id="cv_aramex"><span class="spin"></span></div></div></div>
    <button class="btn ghost" style="margin-top:12px" onclick="closeModal()">Close</button>`);
  for (const k of ['app', 'aramex']) photoFn({ action: 'view', attendance_id: attId, kind: k }).then(r => { const b = $('#cv_' + k); if (!b) return;
    b.innerHTML = r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener"><img src="${esc(r.url)}" alt=""></a>` : `<div class="empty">${tr('No photo')}</div>`; })
    .catch(e => { const b = $('#cv_' + k); if (b) b.innerHTML = `<div class="empty">${esc(tr(e.message))}</div>`; });
}

/* ============ GPS ============ */
const APPROX_HELP = 'Your phone is sharing only an approximate location, so check-in will not work. Tap the lock icon next to the address → Permissions → Location → turn on “Use precise location”, then reload. On iPhone: Settings → Privacy & Security → Location Services → your browser → turn on Precise Location.';
function startGps(onUpdate) {
  stopGps();
  if (!navigator.geolocation) { S.gps = { error: 'This browser does not support location.' }; onUpdate(); return; }
  S.gps = { waiting: true }; onUpdate();
  S.gpsWatch = navigator.geolocation.watchPosition(p => {
    S.gps = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, at: Date.now() }; onUpdate();
  }, err => {
    S.gps = { error: err.code === 1 ? (/iPhone|iPad|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document ? 'Location is blocked. On iPhone/iPad: Settings → Privacy & Security → Location Services → turn it ON, then open Chrome (or Safari Websites) → While Using the App. Then close this app and open it again.' : 'Location is blocked. Allow location for this site in your browser settings (tap the lock icon next to the address), then reload.') : 'Could not get your location. Turn on GPS / Location and try again.' }; onUpdate();
  }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
}
function stopGps() { if (S.gpsWatch != null && navigator.geolocation) navigator.geolocation.clearWatch(S.gpsWatch); S.gpsWatch = null; }
function getOnce() {
  return new Promise(res => {
    if (S.gps && S.gps.lat && Date.now() - S.gps.at < 20000) return res(S.gps);
    if (!navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }), () => res(null), { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 });
  });
}
function distM(a, b, c, d) { const R = 6371000, r = x => x * Math.PI / 180, x = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); }
// Metres outside a mall outline ([[lng,lat],...]); 0 when inside. Same rule as the server.
function areaOutside(lat, lng, area) {
  const kx = 111320 * Math.cos(lat * Math.PI / 180), ky = 110540; let inside = false, best = Infinity;
  for (let i = 0, j = area.length - 1; i < area.length; j = i++) {
    const xi = (area[i][0] - lng) * kx, yi = (area[i][1] - lat) * ky, xj = (area[j][0] - lng) * kx, yj = (area[j][1] - lat) * ky;
    if ((yi > 0) !== (yj > 0) && 0 < (xj - xi) * (0 - yi) / (yj - yi) + xi) inside = !inside;
    const dx = xj - xi, dy = yj - yi, t = dx || dy ? Math.max(0, Math.min(1, -(xi * dx + yi * dy) / (dx * dx + dy * dy))) : 0;
    best = Math.min(best, Math.hypot(xi + t * dx, yi + t * dy));
  }
  return inside ? 0 : best;
}

/* ============ AGENT: TODAY ============ */
async function viewToday() {
  const d = await api('api_dashboard', T());
  S.me = d.employee;
  if (!d.attendance) return viewCheckIn();
  const a = d.attendance, pctD = Math.min(100, Math.round(d.today_sales / Math.max(1, d.daily_target) * 100)), ach = d.month_approved || 0, tgt = d.monthly_target || 0, pctT = tgt ? Math.round(ach / tgt * 100) : 0;
  const tile = (ic, label, val, sub, bar) => `<div class="hT"><div class="hTi">${svg(ic)}</div><small>${label}</small><b>${val}</b>${bar != null ? `<div class="bar"><i style="width:${bar}%"></i></div>` : ''}<span>${sub}</span></div>`;
  $('#app').innerHTML = `<div class="wrap home">${header()}
  <div class="hHero"><div class="hHi"><div class="ey">${dt(todayStr())}</div><h1>Hi, ${esc(S.me.full_name.split(' ')[0])} 👋</h1>
    <div class="hTags"><span class="hTag">${svg('hist')}Checked in <b class="y">${tm(a.check_in_at)}</b></span>${a.late_minutes ? `<span class="badge b-late">Late ${a.late_minutes} min</span>` : '<span class="badge b-ok">On time</span>'}${a.check_out_at ? `<span class="hTag">Checked out ${tm(a.check_out_at)}</span>` : ''}${earlyBadge(a)}</div>
    <div class="hTags"><span class="hTag">${svg('pin')}<span data-notr>${esc(a.location_name || a.sales_type)}</span></span><span class="hTag">${esc(a.shift)}</span></div></div>
    <div class="hGoal"><div class="ring big" style="--p:${Math.min(100, pctT)}"><b>${pctT}%</b></div><div><small>Monthly target</small><b><span class="y">${ach}</span> / ${tgt}</b><span>${Math.max(0, tgt - ach)} left to reach your target</span></div></div></div>
  <div class="hTiles">
    ${tile('list', "Today's customers", `${d.today_sales} <em>/ ${d.daily_target}</em>`, `${d.today_approved || 0} approved`, pctD)}
    ${tile('hist', 'Customers this month', d.month_sales, `${ach} approved`)}
    ${tile('check', 'Days worked', d.month_days, `${d.month_late} late`)}
    ${tile('leave', 'Annual leave left', `${esc(S.me.annual_balance)} <em>days</em>`, 'balance')}
  </div>
  <div class="hCols">
  ${a.check_out_at ? '' : `<div class="card hAdd"><h2>${svg('user')}Add customer</h2><div id="cm" class="msg"></div>
    <div class="row"><div><label>Customer name *</label><input id="cn" autocomplete="off"></div>
    <div><label>Mobile number *</label><input id="cp" type="tel" inputmode="tel" autocomplete="off"></div></div>
    <label>Status *</label>${stPick('cs', '')}
    <label id="cxl">Notes (optional)</label><textarea id="cx" rows="2"></textarea>
    <button class="btn" id="cb">Save Customer</button></div>`}
  <div class="hSide"><div class="card"><h2 class="hH">${svg('list')}Today's customers <span class="cnt">${d.today_sales}</span></h2><div class="list">${d.recent_customers.length ? d.recent_customers.map(c => `<div class="item hC"><div class="av sm">${esc(ini(c.customer_name))}</div><div class="hCm"><div class="t" data-notr>${esc(c.customer_name)}</div><div class="d">${esc(c.phone || '')} · ${tm(c.created_at)}${c.notes ? ' · “' + esc(c.notes) + '”' : ''}</div></div><div class="hCr">${badge(c.status)}<button class="btn sm ghost" data-cst="${c.id}">${a.check_out_at ? 'Change' : svg('edit') + 'Edit'}</button></div></div>`).join('') : '<div class="empty">No customers yet today.</div>'}</div></div>
  ${a.check_out_at ? `<div class="card hOut dClosed"><div><h2>${svg('lock')}Day closed</h2><div class="sub" style="margin:0">You checked out at ${tm(a.check_out_at)}.${a.early_minutes ? ` That was ${a.early_minutes} min before the end of your shift, so it is recorded as leaving early.` : ''} To work again today, your team leader or manager must reopen your day.</div></div><div id="rqm" class="msg"></div>
    ${a.reopen_requested_at ? `<div class="msg show info" style="margin:0">Request sent at ${tm(a.reopen_requested_at)} · waiting for approval</div>` : '<button class="btn ghost" id="rq">Ask to reopen my day</button>'}</div>`
  : `<div class="card hOut"><div><h2>End of shift</h2><div class="sub" style="margin:0">${shiftEnd(a) ? `Your shift ends at ${tm(shiftEnd(a).toISOString())} (9 hours). ` : ''}You must be at your location to check out.</div></div><div id="om" class="msg"></div><button class="btn ghost" id="ob">Check Out</button></div>`}
  </div></div>
  </div>`;
  document.querySelectorAll('[data-cst]').forEach(b => b.onclick = () => {
    const c = d.recent_customers.find(x => x.id === b.dataset.cst);
    const open = !a.check_out_at;
    modal(`<h2>${open ? 'Edit customer' : 'Customer status'}</h2><div class="sub"><span data-notr>${esc(c.customer_name)}</span> · ${esc(c.phone || '')}</div><div id="sm2" class="msg"></div>
    ${open ? `<label>Customer name *</label><input id="en2" autocomplete="off" value="${esc(c.customer_name)}"><label>Mobile number *</label><input id="ep2" type="tel" inputmode="tel" autocomplete="off" value="${esc(c.phone || '')}">` : ''}
    <label>Status</label>${stPick('ss2', c.status)}<label id="sx2l">Notes (optional)</label><textarea id="sx2" rows="2">${esc(c.notes || '')}</textarea>
    <button class="btn" id="ssv">Save</button>${open ? `<button class="btn ghost pOut" id="sdl" style="margin-top:10px">${svg('out')}Delete customer</button>` : ''}<button class="btn ghost" style="margin-top:10px" onclick="closeModal()">Close</button>`);
    stWatch('ss2', 'sx2l');
    $('#ssv').onclick = () => guard($('#ssv'), 'sm2', async () => {
      if (open) await api('api_edit_customer', T({ p_id: c.id, p_name: $('#en2').value, p_phone: $('#ep2').value, p_status: stVal('ss2', 'sx2'), p_notes: $('#sx2').value }));
      else await api('api_set_customer_status', T({ p_id: c.id, p_status: stVal('ss2', 'sx2'), p_notes: $('#sx2').value }));
      closeModal(); toast('Saved ✓'); go('today'); });
    if (open) $('#sdl').onclick = () => guard($('#sdl'), 'sm2', async () => { if (!confirm(tr('Delete this customer?'))) return; await api('api_delete_customer', T({ p_id: c.id })); closeModal(); toast('Customer deleted'); go('today'); });
  });
  if (!a.check_out_at) {
    stWatch('cs', 'cxl');
    $('#cb').onclick = () => guard($('#cb'), 'cm', async () => {
      await api('api_add_customer', T({ p_name: $('#cn').value, p_phone: $('#cp').value, p_status: stVal('cs', 'cx'), p_notes: $('#cx').value }));
      toast('Customer saved ✓'); go('today');
    });
    $('#ob').onclick = () => guard($('#ob'), 'om', async () => {
      const end = shiftEnd(a), left = end ? Math.ceil((end - new Date()) / 60000) : 0;
      const ds = S.me.role === 'agent' && FEAT('delivery') ? await api('api_delivery_status', T()) : null;
      if (ds && ds.left_approved + ds.left_rejected > 0) return checkoutPhotos(a, left, end, ds);
      if (!ds && S.me.role === 'agent' && FEAT('checkout_photos') && d.today_sales > 0) return checkoutPhotos(a, left, end, null);
      if (!confirm(left > 0 ? `Your shift ends at ${tm(end.toISOString())}. Checking out now is ${left} min early and will be recorded as leaving early (counts as late).\n\nAfter checking out you cannot sign in to work again today without approval. Check out anyway?` : 'Check out now? After checking out you cannot add customers or sign in to work again today without approval.')) return;
      const p = await getOnce();
      const r = await api('api_check_out', T(Object.assign({ p_lat: p && p.lat, p_lng: p && p.lng }, ds ? { p_deliv_approved: 0, p_deliv_rejected: 0 } : {})));
      toast(r && r.early_minutes ? `Checked out · left early ${r.early_minutes} min` : 'Checked out ✓', r && r.early_minutes ? 1 : 0); go('today');
    });
  }
  if ($('#rq')) $('#rq').onclick = () => guard($('#rq'), 'rqm', async () => { await api('api_request_reopen', T()); toast('Request sent ✓'); go('today'); });
}

async function viewCheckIn() {
  const shifts = S.cfg.shifts || [];
  let type = store('TRU_LAST_TYPE') || '', locs = [], locId = '', shift = '';
  $('#app').innerHTML = `<div class="wrap">${header(`<span class="chip">${dt(todayStr())}</span>`)}
  <h1>Welcome, ${esc(S.me.full_name.split(' ')[0])}</h1><div class="sub">Complete your check-in to start your day</div>
  <div class="card"><div id="km" class="msg"></div>
  <label>Sales type</label><div class="types">${['Merchant', 'Booth', 'Direct Sales'].map(t => `<div class="type" data-t="${t}">${t}</div>`).join('')}</div>
  <div id="klw"><label>Location</label><select id="kl"><option value="">Select sales type first</option></select><div id="kli" class="hide"></div></div>

  <label>Shift</label><select id="ks"><option value="">Select shift</option>${shifts.map(s => `<option value="${esc(s.name)}">${esc(s.name)} (${esc(s.start)})</option>`).join('')}</select>
  <div class="gps" id="gps"></div>
  <button class="btn" id="kb">Check In</button></div></div>`;
  const drawGps = () => {
    const g = S.gps || {}, el = $('#gps'); if (!el) return;
    const loc = locs.find(l => l.id === locId);
    if (S.me.skip_location) { el.innerHTML = `<b style="color:var(--ok)">🧪 Test account</b>Location check is off for this account.`; return; }
    if (g.error) el.innerHTML = `<b style="color:var(--bad)">📍 Location problem</b>${esc(g.error)}`;
    else if (g.waiting || !g.lat) el.innerHTML = `<b>📍 Finding your location…</b>Make sure GPS is on. If your phone asks, choose “Precise”, then “Allow while visiting the site”.`;
    else if (g.acc > 500) el.innerHTML = `<b style="color:var(--bad)">📍 Approximate location – turn on Precise</b>${APPROX_HELP}`;
    else {
      let line = `Accuracy ±${Math.round(g.acc)} m`;
      if (loc && loc.area) { const out = Math.round(areaOutside(g.lat, g.lng, loc.area)), ok = out <= (S.cfg.mall_edge_tolerance_m || 30); line += ` · ${ok ? `<span style="color:var(--ok)">✓ Inside <span data-notr>${esc(loc.name)}</span></span>` : `<span style="color:var(--bad)">✗ ${out} m outside <span data-notr>${esc(loc.name)}</span></span>`}`; }
      else if (loc && loc.latitude != null) { const dd = Math.round(distM(g.lat, g.lng, loc.latitude, loc.longitude)); line += ` · ${dd <= loc.radius_m ? '<span style="color:var(--ok)">' : '<span style="color:var(--bad)">'}${dd} m from ${esc(loc.name)} (allowed ${loc.radius_m} m)</span>`; }
      el.innerHTML = `<b style="color:var(--ok)">📍 Location found</b>${line}`;
    }
  };
  startGps(drawGps);
  const pickType = async t => {
    type = t; store('TRU_LAST_TYPE', t);
    document.querySelectorAll('.type').forEach(x => x.classList.toggle('on', x.dataset.t === t));
    const field = t === 'Direct Sales'; $('#klw').classList.toggle('hide', field); $('#gps').classList.toggle('hide', field);
    if (field) { locs = []; locId = ''; $('#kli').innerHTML = ''; drawGps(); return; }
    $('#kl').innerHTML = '<option value="">Loading…</option>';
    locs = await api('api_locations', T({ p_sales_type: t }));
    const trc = c => typeof tr === 'function' ? tr(c) : c, cities = [...new Set(locs.map(l => l.city || ''))];
    $('#kl').innerHTML = `<option value="">${locs.length ? 'Select location' : 'No locations for this type yet'}</option>` + cities.map(c => { const o = locs.filter(l => (l.city || '') === c).map(l => `<option value="${l.id}" data-notr>${esc(l.name)}</option>`).join(''); return c ? `<optgroup label="${esc(trc(c))}">${o}</optgroup>` : o; }).join('');
    const last = store('TRU_LAST_LOC'); if (last && locs.some(l => l.id === last)) { $('#kl').value = last; locId = last; } else locId = '';
    locInfo(); drawGps();
  };
  document.querySelectorAll('.type').forEach(x => x.onclick = () => pickType(x.dataset.t).catch(e => msg('km', e.message)));
  const locInfo = () => { const l = locs.find(x => x.id === locId); $('#kli').innerHTML = l && (l.address || l.hours) ? `${l.address ? `<div data-notr>📍 ${esc(l.address)}</div>` : ''}${l.hours ? `<div>🕑 ${esc(l.hours)}</div>` : ''}<a class="y" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.latitude != null ? l.latitude + ',' + l.longitude : l.name + ' ' + (l.address || l.city || ''))}">🗺️ Open in Google Maps</a>` : ''; };
  $('#kl').onchange = e => { locId = e.target.value; store('TRU_LAST_LOC', locId); locInfo(); drawGps(); };
  $('#ks').onchange = e => shift = e.target.value;
  if (type) pickType(type).catch(() => {});
  $('#kb').onclick = () => guard($('#kb'), 'km', async () => {
    if (!type) throw new Error('Please select your sales type.');
    const field = type === 'Direct Sales';
    if (!field && !locId) throw new Error('Please select your location.');
    if (!shift) throw new Error('Please select your shift.');
    const skip = !!S.me.skip_location; // test accounts skip the location rules
    const g = S.gps && S.gps.lat ? S.gps : field || skip ? null : await getOnce();
    if (!field && !skip && g && g.acc > 500) throw new Error('Your phone is sharing an approximate location. Turn on Precise location for this site, then try again.');
    if (!field && !skip && (!g || !g.lat)) throw new Error((S.gps && S.gps.error) || 'Waiting for your location. Make sure GPS is on and location is allowed.');
    const r = await api('api_check_in', T({ p_sales_type: type, p_location_id: type === 'Direct Sales' ? null : locId, p_shift: shift, p_lat: g && g.lat, p_lng: g && g.lng, p_accuracy: g && g.acc }));
    stopGps(); toast(r.attendance && r.attendance.late_minutes ? `Checked in · late ${r.attendance.late_minutes} min` : 'Checked in ✓', r.attendance && r.attendance.late_minutes);
    go('today');
  });
}

/* ============ AGENT: LEAVES ============ */
async function viewLeaves() {
  const h = await api('api_my_history', T({ p_month: todayStr() }));
  const usedPerm = h.leaves.filter(l => l.leave_type === 'Permission' && l.status !== 'rejected' && l.start_date.slice(0, 7) === todayStr().slice(0, 7)).length;
  const pend = h.leaves.filter(l => l.status === 'pending').length, appr = h.leaves.filter(l => l.status === 'approved').length, permMax = S.cfg.permissions_per_month;
  const tile = (ic, label, val, sub) => `<div class="hT"><div class="hTi">${svg(ic)}</div><small>${label}</small><b>${val}</b><span>${sub}</span></div>`;
  const TYPES = [['Annual', 'Annual leave', 'leave'], ['Emergency', 'Emergency leave', 'sun'], ['Sick', 'Sick leave', 'plus'], ['Permission', 'Permission (hours)', 'hist']];
  const dBlk = d => `<div class="dBlk"><b>${new Date(d + 'T12:00:00').getDate()}</b><small>${new Date(d + 'T12:00:00').toLocaleDateString(LOCALE, { month: 'short' })}</small></div>`;
  $('#app').innerHTML = `<div class="wrap home rep">${header()}
  <div class="rTop"><div><div class="ey">Time off</div><h1>Leaves & Permissions</h1></div></div>
  <div class="hTiles">
    ${tile('leave', 'Annual balance', `${esc(h.annual_balance)} <em>days</em>`, 'left this year')}
    ${tile('hist', 'Permissions this month', `${usedPerm} <em>/ ${permMax}</em>`, `${Math.max(0, permMax - usedPerm)} left`)}
    ${tile('menu', 'Pending', pend, 'waiting for review')}
    ${tile('check', 'Approved', appr, 'requests')}
  </div>
  <div class="hCols">
  <div class="card"><h2>${svg('leave')}New request</h2><div id="vm" class="msg"></div>
  <label>Type</label><div class="lTypes">${TYPES.map(([v, l, e]) => `<button type="button" class="lType${v === 'Annual' ? ' on' : ''}" data-lt="${v}"><span class="lIc">${svg(e)}</span>${l}</button>`).join('')}</div>
  <select id="vt" class="hide">${TYPES.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>
  <div id="vDates" class="row"><div><label>From</label><input id="vs" type="date" value="${todayStr()}"></div><div><label>To</label><input id="ve" type="date" value="${todayStr()}"></div></div>
  <div id="vTimes" class="hide"><label>Date</label><input id="vd" type="date" value="${todayStr()}"><div class="row"><div><label>From time</label><input id="vf" type="time"></div><div><label>To time</label><input id="vto" type="time"></div></div><div class="sub" style="margin:6px 0 0">Max ${S.cfg.permission_max_hours} hours · ${permMax} per month</div></div>
  <div id="vFile" class="hide"><label>Medical report (photo or PDF) *</label><input id="vfl" type="file" accept="image/*,application/pdf"></div>
  <label>Reason</label><textarea id="vr" rows="2" placeholder="Optional"></textarea>
  <button class="btn" id="vb">Submit Request</button></div>
  <div class="card"><h2 class="hH">${svg('list')}My requests <span class="cnt">${h.leaves.length}</span></h2><div class="list">${h.leaves.length ? h.leaves.map(l => `<div class="item hC">${dBlk(l.start_date)}<div class="hCm"><div class="t">${esc(l.leave_type)} ${l.leave_type === 'Permission' ? `· ${hm(l.from_time)}–${hm(l.to_time)}` : `· ${l.days} day${l.days == 1 ? '' : 's'}`}</div><div class="d">${dt(l.start_date)}${l.end_date !== l.start_date ? ' → ' + dt(l.end_date) : ''}${l.review_note ? ' · “' + esc(l.review_note) + '”' : ''}</div></div>${badge(l.status)}${l.status === 'pending' ? `<div class="lvAct">${l.leave_type !== 'Sick' ? `<button class="btn sm ghost" data-mle="${l.id}">${svg('edit')}Edit</button>` : ''}<button class="btn sm ghost pOut" data-mlc="${l.id}">${svg('out')}Cancel request</button></div>` : ''}</div>`).join('') : '<div class="empty">No requests yet.</div>'}</div></div>
  </div></div>`;
  document.querySelectorAll('[data-lt]').forEach(b => b.onclick = () => { $('#vt').value = b.dataset.lt; document.querySelectorAll('[data-lt]').forEach(x => x.classList.toggle('on', x === b)); sync(); });
  const sync = () => { const t = $('#vt').value; $('#vDates').classList.toggle('hide', t === 'Permission'); $('#vTimes').classList.toggle('hide', t !== 'Permission'); $('#vFile').classList.toggle('hide', t !== 'Sick'); };
  $('#vt').onchange = sync;
  document.querySelectorAll('[data-mlc]').forEach(b => b.onclick = async () => { if (!confirm(tr('Cancel this request?'))) return; b.disabled = true; try { await api('api_cancel_leave', T({ p_id: b.dataset.mlc })); toast('Request cancelled'); go('leaves'); } catch (e) { b.disabled = false; if (e.message !== '__handled__') toast(e.message, true); } });
  document.querySelectorAll('[data-mle]').forEach(b => b.onclick = () => myLeaveEdit(h.leaves.find(x => x.id === b.dataset.mle)));
  $('#vb').onclick = () => guard($('#vb'), 'vm', async () => {
    const t = $('#vt').value, perm = t === 'Permission';
    let file = null;
    if (t === 'Sick' && $('#vfl').files[0]) { file = await readFile($('#vfl').files[0]); file.path = (await medFn({ action: 'upload', mime: file.mime, data: file.data })).path; }
    await api('api_submit_leave', T({ p_type: t, p_start: perm ? $('#vd').value : $('#vs').value, p_end: perm ? null : $('#ve').value, p_from: perm ? $('#vf').value || null : null, p_to: perm ? $('#vto').value || null : null, p_reason: $('#vr').value, p_file_name: file && file.name, p_mime: file && file.mime, p_file_base64: null, p_file_path: file && file.path }));
    toast('Request sent ✓'); go('leaves');
  });
}
function myLeaveEdit(l) {
  const perm = l.leave_type === 'Permission';
  modal(`<h2>Edit request</h2><div class="sub">${esc(l.leave_type)} · ${'Pending'}</div><div id="em" class="msg"></div>
  ${perm ? `<label>Date</label><input id="ed" type="date" value="${l.start_date}"><div class="row"><div><label>From time</label><input id="ef" type="time" value="${hm(l.from_time)}"></div><div><label>To time</label><input id="eto" type="time" value="${hm(l.to_time)}"></div></div>`
    : `<div class="row"><div><label>From</label><input id="es" type="date" value="${l.start_date}"></div><div><label>To</label><input id="ee" type="date" value="${l.end_date}"></div></div>`}
  <label>Reason</label><textarea id="er" rows="2" placeholder="Optional">${esc(l.reason || '')}</textarea>
  <button class="btn" id="eb">Save changes</button><button class="btn ghost" id="ec" style="margin-top:10px">Close</button>`);
  $('#ec').onclick = closeModal;
  $('#eb').onclick = () => guard($('#eb'), 'em', async () => {
    await api('api_edit_leave', T({ p_id: l.id, p_start: perm ? $('#ed').value : $('#es').value, p_end: perm ? null : $('#ee').value, p_from: perm ? $('#ef').value || null : null, p_to: perm ? $('#eto').value || null : null, p_reason: $('#er').value }));
    closeModal(); toast('Request updated ✓'); go('leaves');
  });
}
// medical reports live in private file storage; this server function checks the session and gives short links
async function medFn(body) {
  let r, j;
  try { r = await fetch(API_URL.replace('/rest/v1/rpc/', '/functions/v1/medical'), { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: API_KEY }, body: JSON.stringify(Object.assign({ token: S.token }, body)) }); j = await r.json(); }
  catch (e) { throw new Error('No internet connection. Please try again.'); }
  if (!r.ok || j.error) {
    const m = j.error || 'Something went wrong. Please try again.';
    if (m.startsWith('SESSION_EXPIRED')) { closeModal(); signOutLocal(m.replace('SESSION_EXPIRED: ', '')); throw new Error('__handled__'); }
    throw new Error(m);
  }
  return j;
}
async function readFile(f) {
  if (f.type.startsWith('image/')) {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not read the photo.')); i.src = URL.createObjectURL(f); });
    const k = Math.min(1, 1400 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return { name: f.name.replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.7).split(',')[1] };
  }
  if (f.size > 3 * 1024 * 1024) throw new Error('The file is too large (max 3 MB).');
  const data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = () => rej(new Error('Could not read the file.')); r.readAsDataURL(f); });
  return { name: f.name, mime: f.type || 'application/octet-stream', data };
}

/* ============ AGENT: HISTORY ============ */
async function viewHistory(month, tab) {
  month = month || todayStr().slice(0, 7); tab = tab || S.cache.histTab || 'day'; S.cache.histTab = tab;
  const h = await api('api_my_history', T({ p_month: month + '-01' }));
  const late = h.attendance.filter(a => a.late_minutes > 0), cus = h.customers || [], cnt = st => cus.filter(c => c.status === st).length;
  const ach = cnt('approved'), tgt = h.target || 0, pct = tgt ? Math.round(ach / tgt * 100) : 0;
  const months = []; const now = new Date(todayStr() + 'T12:00:00'); for (let i = 0; i < 6; i++) { const m = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push(m.toLocaleDateString('en-CA').slice(0, 7)); }
  const lateMin = late.reduce((s, a) => s + a.late_minutes, 0), mName = m => new Date(m + '-01T12:00:00').toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' });
  const tile = (ic, label, val, sub) => `<div class="hT"><div class="hTi">${svg(ic)}</div><small>${label}</small><b>${val}</b><span>${sub}</span></div>`;
  $('#app').innerHTML = `<div class="wrap home rep">${header()}
  <div class="rTop"><div><div class="ey">Performance</div><h1>My report</h1></div><select id="hm">${months.map(m => `<option value="${m}" ${m === month ? 'selected' : ''}>${mName(m)}</option>`).join('')}</select></div>
  <div class="hHero"><div class="hHi"><div class="ey">${mName(month)}</div><h1 style="font-size:22px">Monthly target</h1>
    <div class="hTags"><span class="hTag">${svg('check')}<b class="y">${ach}</b> approved</span><span class="hTag">${svg('list')}${cus.length} customers</span></div></div>
    <div class="hGoal"><div class="ring big" style="--p:${Math.min(100, pct)}"><b>${pct}%</b></div><div><small>Achieved</small><b><span class="y">${ach}</span> / ${tgt}</b><span>${Math.max(0, tgt - ach)} left to reach your target</span></div></div></div>
  <div class="hTiles">
    ${tile('check', 'Days worked', h.attendance.length, 'this month')}
    ${tile('hist', 'Late days', late.length, `${h.attendance.length - late.length} on time`)}
    ${tile('hist', 'Late minutes', lateMin, 'total')}
    ${tile('list', 'Customers', cus.length, `${ach} approved`)}
  </div>
  ${statusBoxes({ approved: ach, pending: cnt('pending'), rejected: cnt('rejected'), refused: cnt('refused') }, 'Customers this month')}
  <div class="tabs"><button data-ht="day" class="${tab === 'day' ? 'on' : ''}">Day report</button><button data-ht="cus" class="${tab === 'cus' ? 'on' : ''}">Customers</button><button data-ht="att" class="${tab === 'att' ? 'on' : ''}">Attendance</button></div>
  <div id="dayBox" class="${tab === 'day' ? '' : 'hide'}"></div>
  <div class="card ${tab === 'cus' ? '' : 'hide'}"><h2 class="hH">${svg('list')}Customers <span class="cnt">${cus.length}</span></h2><div class="list">${cus.length ? cus.map(c => `<div class="item hC"><div class="av sm">${esc(ini(c.customer_name))}</div><div class="hCm"><div class="t" data-notr>${esc(c.customer_name)}</div><div class="d">${esc(c.phone || '')} · ${dt(c.sale_date)} ${tm(c.created_at)}${c.notes ? ' · “' + esc(c.notes) + '”' : ''}</div></div>${badge(c.status)}</div>`).join('') : '<div class="empty">No customers this month.</div>'}</div></div>
  <div class="card ${tab === 'att' ? '' : 'hide'}"><h2 class="hH">${svg('check')}Attendance <span class="cnt">${h.attendance.length}</span></h2><div class="list">${h.attendance.length ? h.attendance.map(a => `<div class="item hC"><div class="dBlk"><b>${new Date(a.work_date + 'T12:00:00').getDate()}</b><small>${dayName(a.work_date)}</small></div><div class="hCm"><div class="t" data-notr>${esc(a.location_name || a.sales_type)}</div><div class="d">${esc(a.shift)} · In ${tm(a.check_in_at)} · Out ${tm(a.check_out_at)} · ${a.sales} customers</div></div><div class="hCr">${a.late_minutes ? `<span class="badge b-late">Late ${a.late_minutes}m</span>` : a.early_minutes ? '' : '<span class="badge b-ok">On time</span>'}${earlyBadge(a, 1)}</div></div>`).join('') : '<div class="empty">No attendance this month.</div>'}</div></div>
  <button class="btn ghost ${tab === 'day' ? 'hide' : ''}" id="hdl">Download Excel (CSV)</button></div>`;
  if (tab === 'day') dayReport('dayBox', null, S.cache.dayDate);
  $('#hm').onchange = e => go('history', e.target.value);
  document.querySelectorAll('[data-ht]').forEach(b => b.onclick = () => viewHistory(month, b.dataset.ht).catch(err => toast(err.message, 1)));
  $('#hdl').onclick = () => {
    const q = v => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const rows = tab === 'cus'
      ? [['Date', 'Time', 'Customer', 'Mobile', 'Status', 'Notes'], ...cus.map(c => [c.sale_date, tm(c.created_at), c.customer_name, c.phone, c.status, c.notes])]
      : [['Date', 'Shift', 'Location', 'Check in', 'Check out', 'Late minutes', 'Left early minutes', 'Customers'], ...h.attendance.map(a => [a.work_date, a.shift, a.location_name || a.sales_type, tm(a.check_in_at), tm(a.check_out_at), a.late_minutes, a.early_minutes || 0, a.sales])];
    const csv = '\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `TRU-my-${tab === 'cus' ? 'customers' : 'attendance'}-${month}.csv`; document.body.appendChild(a); a.click(); a.remove();
  };
}

/* ============ DAILY REPORT (one person, one day) ============ */
// Customer totals by status as 4 big numbers
function statusBoxes(c, title) {
  const total = (c.approved || 0) + (c.pending || 0) + (c.rejected || 0) + (c.refused || 0);
  const box = (k, l) => { const v = c[k] || 0, pc = total ? Math.round(v / total * 100) : 0;
    return `<div class="sbx sbx-${k}"><div class="ring" style="--p:${pc}"><b>${v}</b></div><small>${l}</small><span class="pc">${pc}%</span></div>`; };
  return `<div class="card"><div class="sHead"><h2>${title}</h2><span class="sTot">Total ${total}</span></div>
    <div class="sgrid">${box('approved', 'Approved')}${box('rejected', 'Rejected')}${box('refused', 'Refused')}${box('pending', 'Pending')}</div></div>`;
}
function dayReportHtml(r, own) {
  const a = r.attendance, cus = r.customers, n = st => cus.filter(c => c.status === st).length, ap = n('approved');
  const pct = r.target ? Math.round(r.month_approved / r.target * 100) : 0;
  const worked = a && a.check_in_at ? Math.max(0, Math.round(((a.check_out_at ? new Date(a.check_out_at) : r.date === r.today ? new Date() : new Date(a.check_in_at)) - new Date(a.check_in_at)) / 60000)) : 0;
  const status = a ? (a.late_minutes ? `<span class="badge b-late">Late ${a.late_minutes} min</span>` : '<span class="badge b-ok">On time</span>') + earlyBadge(a) + (a.check_out_at ? ' <span class="badge b-muted">Checked out</span>' : r.date === r.today ? ' <span class="badge b-approved">Working now</span>' : ' <span class="badge b-pending">No check-out</span>')
    : r.leave ? `<span class="badge b-muted">On leave</span> <span>${esc(r.leave.leave_type)}</span>` : '<span class="badge b-bad">Not checked in</span>';
  const row = (k, v) => `<div class="item"><span class="muted">${k}</span><b>${v}</b></div>`;
  return `${own ? '' : `<div class="card"><h2 style="margin-bottom:4px"><span data-notr>${esc(r.employee.full_name)}</span></h2><div class="sub" style="margin:0 0 10px">${dayName(r.date)} ${dt(r.date)} · Team ${esc(r.employee.team || '—')}</div><div>${status}</div>
    ${a ? `<div class="list" style="margin-top:12px">${row('Sales type', esc(a.sales_type))}${row('Location', `<span data-notr>${esc(a.location_name || '—')}</span>`)}${row('Shift', `${esc(a.shift)} (${esc(a.shift_start || '')})`)}${row('Check in', tm(a.check_in_at))}${row('Check out', a.check_out_at ? tm(a.check_out_at) : '—')}${row('Hours worked', `${Math.floor(worked / 60)}h ${worked % 60}m`)}</div>` : ''}</div>`}
  <div class="hTiles two">
    <div class="hT"><div class="hTi">${svg('list')}</div><small>Daily target</small><b>${cus.length} <em>/ ${r.daily_target}</em></b><div class="bar"><i style="width:${Math.min(100, Math.round(cus.length / Math.max(1, r.daily_target) * 100))}%"></i></div><span>${ap} approved</span></div>
    <div class="hT"><div class="hTi">${svg('check')}</div><small>Monthly target · achieved (approved)</small><b>${r.month_approved} <em>/ ${r.target}</em></b><div class="bar"><i style="width:${Math.min(100, pct)}%"></i></div><span>${pct}% achieved · ${Math.max(0, r.target - r.month_approved)} left</span></div>
  </div>
  ${statusBoxes({ approved: ap, pending: n('pending'), rejected: n('rejected'), refused: n('refused') }, 'Customers this day')}
  <div class="card home"><h2 class="hH">${svg('list')}Customers <span class="cnt">${cus.length}</span></h2><div class="list">${cus.length ? cus.map(c => `<div class="item hC"><div class="av sm">${esc(ini(c.customer_name))}</div><div class="hCm"><div class="t" data-notr>${esc(c.customer_name)}</div><div class="d">${esc(c.phone || '')} · ${tm(c.created_at)}${c.notes ? ' · “' + esc(c.notes) + '”' : ''}</div></div>${badge(c.status)}</div>`).join('') : '<div class="empty">No customers this day.</div>'}</div></div>`;
}
async function dayReport(boxId, empId, date) {
  const box = $('#' + boxId); if (!box) return;
  box.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  try {
    const r = await api('api_day_report', T({ p_employee_id: empId || null, p_date: date || null }));
    if (!$('#' + boxId)) return;
    box.innerHTML = `<div class="dPick"><label for="${boxId}d">${svg('leave')}Day</label><input type="date" id="${boxId}d" value="${r.date}" max="${r.today}"></div>` + dayReportHtml(r, !empId);
    $('#' + boxId + 'd').onchange = e => { S.cache.dayDate = e.target.value; dayReport(boxId, empId, e.target.value); };
  } catch (e) { if (e.message !== '__handled__') box.innerHTML = `<div class="card center">${esc(e.message)}</div>`; }
}

/* ============ PROFILE ============ */
// The manager (senior) over this person's team leader, from the ORG structure on the welcome page.
function myManager(m) {
  const norm = x => String(x || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const has = (full, short) => { const f = norm(full).split(' '); return norm(short).split(' ').every(w => f.includes(w)); };
  const leaders = m.role === 'leader' ? [m.full_name] : String((S.cfg && S.cfg.team_leader) || '').split(',');
  for (const t of ORG.teams) for (const [ln] of t.leaders) if (leaders.some(l => l.trim() && has(l, ln))) return t.name;
  const team = norm(m.team);
  for (const t of ORG.teams) if (team && ((t.teamLabel && norm(t.teamLabel).includes(team)) || (t.teamLabel && team.includes('direct') && norm(t.teamLabel).includes('direct')))) return t.name;
  return '';
}
function viewProfile() {
  const m = S.me;
  const info = (ic, l, v) => `<div class="pInfo"><span class="lIc">${svg(ic)}</span><div><small>${l}</small><b>${v}</b></div></div>`;
  $('#app').innerHTML = `<div class="wrap home rep">${header()}
  <div class="hHero pHero"><div class="pAv">${esc(ini(m.full_name))}</div><div class="hHi"><div class="ey">My account</div><h1 data-notr>${esc(m.full_name)}</h1>
    <div class="hTags"><span class="hTag">${svg('user')}${esc(ROLE_NAME[m.role] || m.role)}</span><span class="hTag">${svg('mail')}<span data-notr>${esc(m.email)}</span></span></div></div></div>
  <div class="pGrid">${info('team', 'Team', esc(m.team || '—'))}${m.role === 'agent' ? info('user', 'Team leader', `<span data-notr>${esc((S.cfg && S.cfg.team_leader) || '—')}</span>`) : ''}${['agent', 'leader'].includes(m.role) ? info('brief', 'My manager', `<span data-notr>${esc(myManager(m) || '—')}</span>`) : ''}${info('phone', 'Mobile', esc(m.phone || '—'))}</div>
  <div class="card"><h2>${svg('menu')}Settings</h2><div class="pRow"><span class="lIc">${svg('globe')}</span><div class="pRm"><b>Language</b><small>English / العربية</small></div>${langBtn()}</div></div>
  ${m.role === 'admin' ? `<div class="card"><h2>${svg('lock')}Change password</h2><div id="pm" class="msg"></div>
   <div class="row"><div><label>Current password</label><input id="p0" type="password" autocomplete="current-password"></div>
   <div><label>New password</label><input id="p1" type="password" autocomplete="new-password"></div></div>
   <button class="btn ghost" id="pb">Update Password</button></div>` : `<div class="card"><div class="pRow"><span class="lIc">${svg('lock')}</span><div class="pRm"><b>Password</b><small>To change your password, ask the admin.</small></div></div></div>`}
  ${APP === 'main' && m.role === 'leader' ? `<div class="card"><div class="sub" style="margin:0">Approve your team's leaves and see their attendance in the <a class="y" href="leaders/">TRU Team Leaders</a> app.</div></div>` : ''}
  <button class="btn ghost pOut" id="so">${svg('out')}Sign Out</button></div>`;
  if ($('#pb')) $('#pb').onclick = () => guard($('#pb'), 'pm', async () => { await api('api_change_password', T({ p_old: $('#p0').value, p_new: $('#p1').value })); $('#p0').value = $('#p1').value = ''; msg('pm', 'Password updated.', 'ok'); });
  $('#so').onclick = () => busy($('#so'), signOut);
}

/* ============ MANAGER ============ */
const MGR_TABS = [['overview', 'Today'], ['approvals', 'Approvals'], ['team', 'Team'], ['reports', 'Reports'], ['locations', 'Locations', 'admin'], ['settings', 'Settings', 'admin']];
async function viewManager(tab) {
  tab = tab || S.cache.mgrTab || 'overview';
  if (tab.startsWith('agent:')) { const id = tab.slice(6); return adminAgent(inner => { $('#app').innerHTML = `<div class="wrap">${header()}<button class="btn sm ghost" id="bk" style="margin-bottom:12px">← Back to team</button>${inner}</div>`; $('#bk').onclick = () => go('mgr', 'team'); }, id); }
  S.cache.mgrTab = tab;
  const tabs = MGR_TABS.filter(t => !t[2] || S.me.role === 'admin');
  const shell = inner => `<div class="wrap">${header(ATT_APP ? '' : `<span class="chip">${S.me.role === 'admin' ? 'Admin' : 'Team ' + esc(S.me.team || '')}</span>`)}<div class="tabs">${tabs.map(([k, l]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('')}</div>${inner}</div>`;
  const render = inner => { $('#app').innerHTML = shell(inner); document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => go('mgr', b.dataset.t)); };
  await ({ overview: mgrOverview, approvals: mgrApprovals, team: mgrTeam, reports: mgrReports, locations: mgrLocations, settings: mgrSettings })[tab](render);
}
async function refreshPending(o) {
  const n = (o.pending_accounts || 0) + (o.pending_devices || 0) + (o.pending_passwords || 0) + (APP === 'managers' ? 0 : o.pending_leaves || 0) + (o.pending_reopens || 0);
  S.cache.reopens = o.pending_reopens || 0;
  if (n !== S.cache.pendingCount) { S.cache.pendingCount = n; setNav(S.view); }
}
const locChip = a => a.check_in_at ? `<div class="locC">${svg('pin')}<span data-notr>${esc(a.location_name || a.sales_type || '—')}</span>${a.location_name && a.sales_type ? ` <em>· ${esc(a.sales_type)}</em>` : ''}</div>` : '';
// who arrived late on one day: shift start, check-in time and minutes late
function lateByAgent(o, date) {
  const rows = o.agents.filter(a => a.check_in_at && a.late_minutes > 0).sort((x, y) => y.late_minutes - x.late_minutes);
  const tot = rows.reduce((t, a) => t + a.late_minutes, 0);
  modal(`<h2>${date === todayStr() ? 'Late today' : `Late on ${dt(date)}`}</h2>
  <div class="sub"><span>${plp(rows.length)}</span> · <span>${tot} min in total</span></div>
  ${rows.length > 5 ? '<input id="lq" placeholder="Search name or team" style="margin-bottom:10px">' : ''}
  <div class="list" id="lal">${rows.map(a => `<div class="item caR" data-s="${esc((a.full_name + ' ' + (a.team || '')).toLowerCase())}">
    <div class="caH"><div class="hCm"><button class="link t" style="width:auto;margin:0;text-align:start" data-ag="${a.id}" data-notr>${esc(a.full_name)}</button>
      <div class="d"><span>Team ${esc(a.team || '—')}</span></div></div>
      <span class="badge b-late">Late ${a.late_minutes}m</span></div>${locChip(a)}
    <div class="ltT"><div><small>Shift starts</small><b>${a.shift_start ? esc(a.shift_start.slice(0, 5)) : '—'}</b></div><div><small>Arrived at</small><b class="bad">${tm(a.check_in_at)}</b></div><div><small>Late by</small><b class="bad">${a.late_minutes} min</b></div></div>
    ${a.check_out_at ? `<div class="caL">Checked out ${tm(a.check_out_at)}${a.early_minutes ? ` · left ${a.early_minutes} min early` : ''}</div>` : ''}</div>`).join('') || '<div class="empty">No one late ✓</div>'}</div>
  <button class="btn ghost" style="margin-top:12px" onclick="closeModal()">Close</button>`);
  if ($('#lq')) $('#lq').oninput = e => { const q = e.target.value.toLowerCase().trim(); document.querySelectorAll('#lal [data-s]').forEach(r => r.classList.toggle('hide', !!q && !r.dataset.s.includes(q))); };
  document.querySelectorAll('#lal [data-ag]').forEach(b => b.onclick = () => { closeModal(); go('a_agent', b.dataset.ag); });
}
// applications handed in (Aramex) vs still with the agent, from approved + rejected customers
function dlLine(a) {
  const u = a.dl; if (!u || !FEAT('delivery')) return '';
  const rest = u.left_approved + u.left_rejected, today = a.deliv_approved != null ? a.deliv_approved + a.deliv_rejected : null;
  if (!rest && today == null) return '';
  return `<div class="dlLn ${rest ? '' : 'ok'}">${today != null ? `<span>Handed in today: ${a.deliv_approved} approved · ${a.deliv_rejected} rejected</span>` : ''}${rest ? `<span class="dlW">Not handed in: ${rest} (${u.left_approved} approved · ${u.left_rejected} rejected)</span>` : '<span>All applications handed in ✓</span>'}</div>`;
}
function dlCard(u) {
  const rest = u.left_approved + u.left_rejected;
  return `<div class="card dlBox"><div class="dlH">Applications (Aramex)</div>
    <div class="dlG"><div class="ok"><b>${u.deliv_approved + u.deliv_rejected}</b><span>Handed in</span><small>${u.deliv_approved} approved · ${u.deliv_rejected} rejected</small></div>
    <div class="${rest ? 'rj' : 'ok'}"><b>${rest}</b><span>Not handed in</span><small>${u.left_approved} approved · ${u.left_rejected} rejected</small></div></div></div>`;
}
// per-agent customers for one day: totals by status, what is left to the daily target, and when the shift ends
function custByAgent(o, date) {
  const dtg = o.daily_target || 0, Z = { approved: 0, pending: 0, rejected: 0, refused: 0 };
  const endAt = a => { if (!a.shift_start) return ''; const [h, m] = a.shift_start.split(':').map(Number); const t = h * 60 + m + SHIFT_MIN(); return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
  const rows = o.agents.filter(a => a.check_in_at || a.sales).map(a => Object.assign({}, a, { st: Object.assign({}, Z, a.st || {}) }));
  const done = rows.filter(a => dtg && a.sales >= dtg).length;
  modal(`<h2>${date === todayStr() ? 'Customers today' : `Customers on ${dt(date)}`}</h2>
  <div class="sub">${o.sales} customers · ${o.approved ?? 0} approved · daily target ${dtg} each · ${done} of ${rows.length} reached it</div>
  <input id="caq" placeholder="Search name or team" style="margin-bottom:10px">
  <div class="list" id="cal">${rows.map(a => { const left = Math.max(0, dtg - a.sales), e = endAt(a);
    return `<div class="item caR" data-s="${esc((a.full_name + ' ' + (a.team || '')).toLowerCase())}">
      <div class="caH"><div class="hCm"><button class="link t" style="width:auto;margin:0;text-align:start" data-ag="${a.id}" data-notr>${esc(a.full_name)}</button>
        <div class="d"><span>Team ${esc(a.team || '—')}</span>${a.check_out_at ? ` · <span>Left at ${tm(a.check_out_at)}</span>` : e ? ` · <span>Shift ends ${e}</span>` : ''}</div>${a.photos ? `<button class="link" style="width:auto;margin:4px 0 0;font-size:13px" data-cph="${a.attendance_id}">📷 <span>Check-out photos</span></button>` : ''}</div>
        <div class="caT"><b>${a.sales}</b><small>/ ${dtg}</small></div></div>${locChip(a)}${dlLine(a)}
      <div class="caS"><span class="ok"><b>${a.st.approved}</b>Approved</span><span class="pe"><b>${a.st.pending}</b>Pending</span><span class="rj"><b>${a.st.rejected}</b>Rejected</span><span class="rf"><b>${a.st.refused}</b>Refused</span></div>
      <div class="bar"><i style="width:${dtg ? Math.min(100, Math.round(a.sales / dtg * 100)) : 0}%"></i></div>
      <div class="caL ${left ? '' : 'ok'}">${left ? `${left} left to the daily target` : 'Daily target reached ✓'}</div>
      ${a.sales ? `<button class="btn sm ghost caB" data-cl="${a.id}">${svg('list')}<span>Show ${a.sales} customers</span></button><div class="caC hide" id="cc_${a.id}"></div>` : ''}</div>`; }).join('') || '<div class="empty">No one checked in yet.</div>'}</div>
  <button class="btn ghost" style="margin-top:12px" onclick="closeModal()">Close</button>`);
  $('#caq').oninput = e => { const q = e.target.value.toLowerCase().trim(); document.querySelectorAll('#cal [data-s]').forEach(r => r.classList.toggle('hide', !!q && !r.dataset.s.includes(q))); };
  document.querySelectorAll('#cal [data-ag]').forEach(b => b.onclick = () => { closeModal(); go('a_agent', b.dataset.ag); });
  document.querySelectorAll('#cal [data-cph]').forEach(b => b.onclick = () => { const r = rows.find(x => x.attendance_id === b.dataset.cph); showCheckoutPhotos(b.dataset.cph, r && r.full_name, date); });
  const stName = { approved: 'Approved', pending: 'Pending', rejected: 'Rejected', refused: 'Refused' };
  document.querySelectorAll('#cal [data-cl]').forEach(b => b.onclick = async () => {
    const box = $('#cc_' + b.dataset.cl), opening = box.classList.contains('hide'), n = rows.find(r => r.id === b.dataset.cl).sales;
    box.classList.toggle('hide', !opening); b.querySelector('span').textContent = tr(opening ? 'Hide customers' : `Show ${n} customers`);
    if (!opening || box.dataset.ok) return;
    box.innerHTML = '<div class="loading"><span class="spin"></span></div>';
    try { const cs = await api('api_agent_day_customers', T({ p_employee: b.dataset.cl, p_date: date })); box.dataset.ok = 1;
      box.innerHTML = cs.map((c, i) => `<div class="caI"><span class="caN">${i + 1}</span><div class="caM"><b data-notr>${esc(c.customer_name)}</b><small><a href="tel:${esc(c.phone || '')}" data-notr>${esc(c.phone || '—')}</a> · ${tm(c.created_at)}${c.notes ? ` · <span data-notr>“${esc(c.notes)}”</span>` : ''}</small></div><span class="caX ${c.status}">${stName[c.status] || esc(c.status)}</span></div>`).join('') || '<div class="empty">No customers.</div>';
    } catch (e) { box.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
  });
}
async function mgrOverview(render, date) {
  date = date || todayStr();
  const o = await api('api_admin_overview', T({ p_date: date })); refreshPending(o);
  const notIn = o.agents.filter(a => !a.check_in_at && !a.on_leave), MG = APP === 'managers', LD = APP === 'leaders' && S.me.role === 'leader', SX = MG || APP === 'leaders' || ADMIN_APP;
  const onLeave = o.agents.filter(a => a.on_leave).length, pIn = pctOf(o.checked_in, o.active_agents);
  const tile = (ic, label, val, sub) => `<div class="hT"><div class="hTi">${svg(ic)}</div><small>${label}</small><b>${val}</b><span>${sub}</span></div>`;
  const stBadge = a => a.on_leave ? '<span class="badge b-muted">On leave</span>' : !a.check_in_at ? '<span class="badge b-bad">Not in</span>' : a.late_minutes ? `<span class="badge b-late">Late ${a.late_minutes}m</span>${earlyBadge(a, 1)}` : a.early_minutes ? earlyBadge(a, 1) : '<span class="badge b-ok">On time</span>';
  render(`<div class="rTop"><h1>${o.team ? 'Team ' + esc(o.team) : 'Team today'}</h1><input id="od" type="date" value="${date}"></div>
  <div class="hHero"><div class="hHi"><div class="ey">${date === todayStr() ? '<span>Today</span> · ' : ''}<span>${dt(date)}</span></div><h1>${date === todayStr() ? 'Today at a glance' : 'Day at a glance'}</h1>
    <div class="hTags"><span class="hTag">${svg('team')}${o.active_agents} people</span><span class="hTag">${svg('hist')}${o.late} late</span><span class="hTag">${svg('leave')}${onLeave} on leave</span></div></div>
    <div class="hGoal"><div class="ring big" style="--p:${Math.min(100, pIn)}"><b>${pIn}%</b></div><div><small>Checked in</small><b><span class="y">${o.checked_in}</span> / ${o.active_agents}</b><span>${notIn.length} not in yet</span></div></div></div>
  ${MG ? (o.pending_accounts + o.pending_devices + (o.pending_passwords || 0) + (o.pending_reopens || 0) ? `<div class="msg show info" style="cursor:pointer" id="pend">Waiting for you: ${o.pending_accounts} accounts · ${o.pending_devices} devices · ${o.pending_passwords ? `${o.pending_passwords} passwords · ` : ''}${o.pending_reopens || 0} reopen requests → Review</div>` : '')
    : (o.pending_accounts + o.pending_devices + (o.pending_passwords || 0) + o.pending_leaves) ? `<div class="msg show info" style="cursor:pointer" id="pend">Waiting for you: ${isAdmin() ? `${o.pending_accounts} accounts · ${o.pending_devices} devices · ${o.pending_passwords || 0} passwords · ` : ''}${o.pending_leaves} leave requests → Review</div>` : ''}
  ${HOURLY_APP && FEAT('hourly') && ['admin', 'manager'].includes(S.me.role) && date === todayStr() ? hourlyCard() : ''}
  <div class="hTiles"><div class="tapT" id="tCust">${tile('list', 'Customers', o.sales, `${date === todayStr() ? 'added today' : 'added'} · tap for details`)}</div><div class="tapT" id="tAppr">${tile('check', 'Approved', o.approved ?? 0, `${pctOf(o.approved ?? 0, o.sales)}% of customers`)}</div><div class="tapT" id="tLate">${tile('hist', 'Late', o.late, 'arrived late · tap for details')}</div>${tile('out', 'Not in', notIn.length, `${onLeave} on leave`)}</div>
  ${SX ? `<div class="secs">
    ${LD ? sec('h_board', 'chart', 'My team this month', '<span id="bdSum">…</span>', '<div id="tmBoard"><div class="loading"><span class="spin"></span></div></div>') : ''}
    ${ADMIN_APP && o.month_status ? sec('h_month', 'chart', 'Customers this month', `${o.month_status.approved || 0} approved · ${o.month_status.rejected || 0} rejected · ${o.month_status.pending || 0} pending · ${o.month_status.refused || 0} refused`, statusBoxes(o.month_status, `Customers this month (to ${dt(date)})`)) : ''}
    ${!MG && o.day_status ? sec('h_cust', 'list', date === todayStr() ? 'Customers today' : `Customers on ${dt(date)}`, `${o.day_status.approved || 0} approved · ${o.day_status.rejected || 0} rejected · ${o.day_status.pending || 0} pending · ${o.day_status.refused || 0} refused`, statusBoxes(o.day_status, date === todayStr() ? 'Customers today' : `Customers on ${dt(date)}`)) : ''}
    ${sec('h_att', 'team', 'Attendance', `${o.checked_in} in · ${o.late} late · ${notIn.length} not in · ${onLeave} on leave`, '<div id="attBody"></div>')}
    ${sec('h_top', 'star', date === todayStr() ? 'Top 5 today' : 'Top 5', '<span id="topSum">…</span>', '<div id="top5"></div>')}
    <div id="roWrap" class="hide">${sec('h_ro', 'lock', 'Reopen requests', '<span id="roSum"></span>', '<div id="reopen"></div>')}</div></div>` : `<div id="reopen"></div>
  <div id="top5"><div class="card"><div class="loading"><span class="spin"></span></div></div></div>`}
  ${SX ? '' : o.day_status ? statusBoxes(o.day_status, date === todayStr() ? 'Customers today' : `Customers on ${dt(date)}`) : ''}
  ${!SX && o.month_status ? statusBoxes(o.month_status, `Customers this month (to ${dt(date)})`) : ''}
  <div class="card"><h2 class="hH">${svg('team')}Attendance <span class="cnt">${o.agents.length}</span></h2><div class="fChips" id="ofc">${[['all', 'All', o.agents.length], ['notin', 'Not in', notIn.length], ['late', 'Late / left early', o.agents.filter(a => a.late_minutes || a.early_minutes).length], ['leave', 'On leave', onLeave], ['in', 'On time', o.agents.filter(a => a.check_in_at && !a.late_minutes && !a.early_minutes).length]].map(([k, l, c], i) => `<button data-f="${k}" class="${i ? '' : 'on'}">${l} <b>${c}</b></button>`).join('')}</div>
  <input id="oq" placeholder="Search name or team" style="margin-bottom:10px">
  <div class="list" id="ob">${o.agents.map(a => `<div class="item hC" data-f="${a.on_leave ? 'leave' : !a.check_in_at ? 'notin' : a.late_minutes || a.early_minutes ? 'late' : 'in'}" data-s="${esc((a.full_name + ' ' + (a.team || '')).toLowerCase())}"><div class="av sm" data-notr>${esc(ini(a.full_name))}</div>
    <div class="hCm"><button class="link t" style="width:auto;margin:0;text-align:start" data-ag="${a.id}" data-notr>${esc(a.full_name)}</button><div class="d">Team ${esc(a.team || '—')}${a.check_in_at ? ` · In ${tm(a.check_in_at)}${a.check_out_at ? ' · Out ' + tm(a.check_out_at) : ''}` : ''}${a.location_name ? ` · <span data-notr>${esc(a.location_name)}</span>` : ''}</div></div>
    <div class="hCr">${stBadge(a)}${MG ? '' : `<span class="cnt">${a.sales}</span>`}</div></div>`).join('') || '<div class="empty">No active agents yet.</div>'}</div><button class="btn ghost hide" id="omore"></button></div>`);
  if (SX) { const card = $('#ob').closest('.card'); card.querySelector('h2').remove(); $('#attBody').appendChild(card); }
  topFive($('#top5'), date, date, true).then(() => { const s = $('#topSum'); if (!s) return; const f = document.querySelector('#top5 .tp'); s.innerHTML = f ? `1. <span data-notr>${esc(f.querySelector('.tpN .link').textContent)}</span> · ${f.querySelector('.tpM.ok b').textContent} approved` : 'No results yet'; });
  if (date === todayStr()) reopenBox($('#reopen'), () => mgrOverview(render, date), SX ? n => { if ($('#roWrap')) { $('#roWrap').classList.toggle('hide', !n); $('#roSum').innerHTML = `<span class="y">${n} waiting</span>`; } } : null);
  bindHourlyCard(); $('#tCust').onclick = $('#tAppr').onclick = () => custByAgent(o, date);
  $('#tLate').onclick = () => lateByAgent(o, date);
  $('#od').onchange = e => mgrOverview(render, e.target.value).catch(err => toast(err.message, 1));
  const of = { f: 'all', all: false };
  const filt = () => { const q = $('#oq').value.toLowerCase(); let shown = 0, match = 0;
    document.querySelectorAll('#ob [data-s]').forEach(r => { const ok = r.dataset.s.includes(q) && (of.f === 'all' || r.dataset.f === of.f); if (ok) match++; const vis = ok && (of.all || q || shown < 10); if (vis) shown++; r.classList.toggle('hide', !vis); });
    const mb = $('#omore'); mb.classList.toggle('hide', of.all || !!q || match <= 10); mb.textContent = `Show all ${match}`; };
  $('#oq').oninput = filt; $('#omore').onclick = () => { of.all = true; filt(); };
  document.querySelectorAll('#ofc button').forEach(b => b.onclick = () => { of.f = b.dataset.f; of.all = false; document.querySelectorAll('#ofc button').forEach(x => x.classList.toggle('on', x === b)); filt(); });
  filt();
  if ($('#pend')) $('#pend').onclick = () => goMgr('approvals');
  if (LD) { const [f, t] = repPeriod('month'); api('api_people_summary', T({ p_from: f, p_to: t })).then(d => { const box = $('#tmBoard'); if (!box) return; box.innerHTML = leaderBoard(d.people, d.me); bindPeople(box); const bs = $('#bdSum'); if (bs) { const t = sumP(d.people); bs.textContent = `${pctOf(t.approved, t.target)}% of target · ${t.approved} approved · ${pl(d.people.filter(p => p.role === 'agent').length, 'agent')}`; } }).catch(e => { const box = $('#tmBoard'); if (box) box.innerHTML = `<div class="msg show error">${esc(e.message)}</div>`; }); }
  document.querySelectorAll('[data-ag]').forEach(b => b.onclick = () => { S.cache.agentTab = 'day'; S.cache.dayDate = date; PANEL ? go('a_agent', b.dataset.ag) : go('mgr', 'agent:' + b.dataset.ag); });
}
/* ---- Top 5 of the day: most approved; a tie goes to the higher total (approved + rejected) ---- */
function topCard(day, agents, single) {
  return `<div class="card top5"><h2 class="hH">${svg('star')}${single ? 'Top 5 today' : 'Top 5'} <span class="cnt" data-notr>${dayName(day)} ${dt(day)}</span></h2>
    ${agents.length ? agents.map(a => `<div class="tp"><span class="rk rk${a.rank}">${a.rank}</span><div class="av sm" data-notr>${esc(ini(a.full_name))}</div>
      <div class="tpN"><button class="link" data-ag="${a.id}" data-notr>${esc(a.full_name)}</button><small>${a.role === 'leader' ? '<span>Team leader</span> · ' : ''}<span>Team ${esc(a.team || '—')}</span></small></div>
      <div class="tpMs"><div class="tpM ok"><b>${a.approved}</b><small>Approved</small></div><div class="tpM bad"><b>${a.rejected}</b><small>Rejected</small></div><div class="tpM"><b>${a.total}</b><small>Total</small></div></div></div>`).join('')
    : '<div class="empty">No approved or rejected customers yet.</div>'}
    <div class="tpNote">Ranked by approved. Same approved → higher total (approved + rejected) comes first.</div></div>`;
}
async function topFive(box, from, to, single) {
  if (!box) return;
  try {
    const days = await api('api_top_daily', T({ p_from: from, p_to: to, p_limit: 5 }));
    if (!box.isConnected) return;
    box.innerHTML = single ? topCard(from, (days.find(d => d.date === from) || { agents: [] }).agents, from === todayStr())
      : days.map(d => topCard(d.date, d.agents)).join('') || '<div class="card empty">No approved or rejected customers in this period.</div>';
    bindPeople(box);
  } catch (e) { if (box.isConnected) box.innerHTML = e.message === '__handled__' ? '' : `<div class="msg show error">${esc(e.message)}</div>`; }
}
async function mgrApprovals(render) {
  const p = await api('api_admin_pending', T());
  const MGA = APP === 'managers'; if (MGA) { p.leaves = []; p.decided = []; }
  S.cache.pendingCount = p.accounts.length + p.devices.length + (p.passwords || []).length + (MGA ? 0 : p.leaves.length) + (S.cache.reopens || 0); setNav(PANEL ? 'a_appr' : 'mgr');
  const yn = (kind, id) => `<div class="row" style="flex:0 0 auto;min-width:0;gap:6px"><button class="btn sm green" data-a="${kind}" data-id="${id}" data-y="1">Approve</button><button class="btn sm ghost" data-a="${kind}" data-id="${id}" data-y="0">Reject</button></div>`;
  const adm = isAdmin(), acc = adm || S.me.role === 'manager';
  const np = (p.passwords || []).length;
  render(`<div class="rTop"><h1>${acc ? 'Approvals' : 'Leave approvals'}</h1></div><div class="sub" style="margin-top:-6px">${MGA ? 'New accounts, new devices, password changes, and agents asking to work again after check-out' : adm ? 'New accounts, new devices, password changes and leave requests' : 'Annual, sick (medical) and permission requests from your team'}</div>
  ${adm ? `<div class="hTiles">${aTile('user', 'New accounts', p.accounts.length, 'waiting')}${aTile('device', 'New devices', p.devices.length, 'waiting')}${aTile('lock', 'Passwords', np, 'waiting')}${aTile('leave', 'Leaves', p.leaves.length, 'waiting')}</div>` : ''}
  ${MGA ? `<div class="hTiles three">${aTile('user', 'New accounts', p.accounts.length, 'waiting')}${aTile('device', 'New devices', p.devices.length, 'waiting')}<div id="roTile">${aTile('lock', 'Reopen requests', '…', 'today')}</div></div>` : ''}
  <div id="reopen"></div>
  ${acc ? `<div class="card"><h2 class="hH">${svg('user')}New accounts <span class="cnt">${p.accounts.length}</span></h2><div class="list">${p.accounts.map(a => `<div class="item hC"><div class="av sm" data-notr>${esc(ini(a.full_name))}</div><div class="hCm"><div class="t" data-notr>${esc(a.full_name)}</div><div class="d">${[esc(a.email), a.phone ? esc(a.phone) : '', a.team ? 'Team ' + esc(a.team) : ''].filter(Boolean).join(' · ')}</div>${a.role && a.role !== 'agent' ? `<span class="badge b-late">Wants: ${esc(ROLE_NAME[a.role] || a.role)}</span>` : ''}${a.title ? ` <span class="badge b-muted" data-notr>${esc(a.title)}</span>` : ''}</div>${yn('acc', a.id)}</div>`).join('') || '<div class="empty">Nothing waiting.</div>'}</div></div>
  <div class="card"><h2 class="hH">${svg('device')}New devices <span class="cnt">${p.devices.length}</span></h2><div class="list">${p.devices.map(d => `<div class="item hC"><div class="av sm" data-notr>${esc(ini(d.full_name))}</div><div class="hCm"><div class="t" data-notr>${esc(d.full_name)}</div><div class="d">${esc(d.label || 'Unknown device')} · ${dt(d.created_at)} ${tm(d.created_at)}${d.other_devices ? ` · <span style="color:var(--warn)">already has ${d.other_devices} approved device(s)</span>` : ''}</div></div>${yn('dev', d.id)}</div>`).join('') || '<div class="empty">Nothing waiting.</div>'}</div></div>
${(p.passwords || []).length || acc ? `  <div class="card"><h2 class="hH">${svg('lock')}Password changes <span class="cnt">${np}</span></h2><div class="list">${(p.passwords || []).map(r => `<div class="item hC"><div class="av sm" data-notr>${esc(ini(r.full_name))}</div><div class="hCm"><div class="t" data-notr>${esc(r.full_name)}</div><div class="d">${esc(r.email)} · Team ${esc(r.team || '—')} · ${dt(r.created_at)} ${tm(r.created_at)}</div></div>${yn('pw', r.id)}</div>`).join('') || '<div class="empty">Nothing waiting.</div>'}</div></div>` : ''}` : ''}
  ${MGA ? '' : `<div class="card"><h2 class="hH">${svg('leave')}Leave requests <span class="cnt">${p.leaves.length}</span></h2>${p.leaves.length ? '' : '<div class="empty">Nothing waiting.</div>'}</div>`}
  ${p.leaves.map(l => { const perm = l.leave_type === 'Permission', ann = l.leave_type === 'Annual';
    const ini = l.full_name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase(), left = ann ? l.annual_balance - l.days : 0;
    return `<div class="card rv rv-${esc(l.leave_type.toLowerCase())}"><div class="rvh"><div class="av" data-notr>${esc(ini)}</div><div style="flex:1;min-width:0"><button class="link rvn" data-ag="${l.employee_id}" data-notr>${esc(l.full_name)}</button><div class="sub" style="margin:2px 0 0">Team ${esc(l.team || '—')}${l.phone ? ' · ' + esc(l.phone) : ''}</div></div><span class="rvt">${esc(l.leave_type)}</span></div>
    <div class="rvb"><div><small>When</small><b>${dt(l.start_date)}${l.end_date !== l.start_date ? ' → ' + dt(l.end_date) : ''}</b></div><div><small>${perm ? 'Hours' : 'Days'}</small><b>${perm ? `${hm(l.from_time)}–${hm(l.to_time)}` : l.days}</b></div></div>
    ${ann ? `<div class="bal"><div class="row" style="justify-content:space-between;align-items:baseline;margin:0"><small>Balance after approval</small><b>${l.annual_balance} → <span class="${left < 0 ? 'neg' : ''}">${left}</span> days</b></div><div class="balbar"><i style="width:${Math.max(0, Math.min(100, left / Math.max(1, l.annual_balance) * 100))}%"></i><i class="use" style="width:${Math.min(100, l.days / Math.max(1, l.annual_balance) * 100)}%"></i></div></div>` : ''}
    ${l.reason ? `<div class="rvr">“${esc(l.reason)}”</div>` : ''}${l.has_report ? `<button class="link" style="width:auto;margin-top:10px" data-rep="${l.id}">View medical report</button>` : ''}
    <div class="rva"><button class="btn ghost" data-a="lv" data-id="${l.id}" data-y="0">Reject</button><button class="btn" data-a="lv" data-id="${l.id}" data-y="1">Approve</button></div></div>`; }).join('')}
  <div class="card ${MGA ? 'hide' : ''}"><h2 class="hH">${svg('hist')}Decided in the last 30 days <span class="cnt">${(p.decided || []).length}</span></h2><div class="list">${(p.decided || []).map(l => `<div class="item hC"><div class="av sm" data-notr>${esc(ini(l.full_name))}</div><div class="hCm"><div class="t"><span data-notr>${esc(l.full_name)}</span> · ${esc(l.leave_type)}</div><div class="d">Team ${esc(l.team || '—')} · ${dt(l.start_date)}${l.end_date !== l.start_date ? ' → ' + dt(l.end_date) : ''} ${l.leave_type === 'Permission' ? `· ${hm(l.from_time)}–${hm(l.to_time)}` : `· ${l.days} days`}${l.reason ? ' · “' + esc(l.reason) + '”' : ''}</div><div class="d">by ${esc(l.reviewed_by || '—')} · ${dt(l.reviewed_at)} ${tm(l.reviewed_at)}${l.review_note ? ' · “' + esc(l.review_note) + '”' : ''}</div></div>${badge(l.status)}</div>`).join('') || '<div class="empty">No decisions yet.</div>'}</div></div>`);
  if (MGA) { // managers: one heading per kind of request, details inside
    const wrap = (card, id, ic, title, n) => { if (!card) return; const h = card.querySelector('h2'); if (h) h.remove(); const t = document.createElement('div'); t.innerHTML = sec(id, ic, title, n ? `<span class="y">${n} waiting</span>` : 'Nothing waiting', ''); const d = t.firstElementChild; card.replaceWith(d); d.querySelector('.secB').appendChild(card); return d; };
    const byTitle = re => [...document.querySelectorAll('#app .card')].find(c => c.querySelector('h2') && re.test(c.querySelector('h2').textContent));
    const ts = document.querySelector('#app .hTiles.three'); if (ts) ts.remove();
    const holder = document.createElement('div'); holder.className = 'secs'; const ro = $('#reopen'); ro.replaceWith(holder);
    const t = document.createElement('div'); t.innerHTML = sec('ap_ro', 'lock', 'Reopen requests', '<span id="roSum2">…</span>', ''); holder.appendChild(t.firstElementChild); holder.querySelector('[data-sec="ap_ro"] .secB').appendChild(ro);
    [[/New accounts/, 'ap_acc', 'user', 'New accounts', p.accounts.length], [/New devices/, 'ap_dev', 'device', 'New devices', p.devices.length], [/Password changes/, 'ap_pw', 'lock', 'Password changes', np]].forEach(([re, id, ic, title, n]) => { const d = wrap(byTitle(re), id, ic, title, n); if (d) holder.appendChild(d); });
  }
  if (ADMIN_APP) { // admin: accounts, devices and passwords as headings
    const ts = document.querySelector('#app .hTiles'); if (ts) ts.remove();
    const byT = re => [...document.querySelectorAll('#app .card')].find(c => c.querySelector('h2') && re.test(c.querySelector('h2').textContent));
    const first = byT(/New accounts/); if (first) { const holder = document.createElement('div'); holder.className = 'secs'; first.before(holder);
      [[/New accounts/, 'ap_acc', 'user', 'New accounts', p.accounts.length], [/New devices/, 'ap_dev', 'device', 'New devices', p.devices.length], [/Password changes/, 'ap_pw', 'lock', 'Password changes', np]].forEach(([re, id, ic, title, n]) => { const card = byT(re); if (!card) return; card.querySelector('h2').remove(); const t = document.createElement('div'); t.innerHTML = sec(id, ic, title, n ? `<span class="y">${n} waiting</span>` : 'Nothing waiting', ''); const d = t.firstElementChild; d.querySelector('.secB').appendChild(card); holder.appendChild(d); }); }
  }
  if (APP === 'leaders' || ADMIN_APP) { // leave requests and decided ones as headings
    const cards = [...document.querySelectorAll('#app .card')], head = cards.find(c => c.querySelector('h2') && /Leave requests/.test(c.querySelector('h2').textContent)), dec = cards.find(c => c.querySelector('h2') && /Decided in/.test(c.querySelector('h2').textContent));
    if (head) { const t = document.createElement('div'); t.innerHTML = `<div class="secs">${sec('lv_req', 'leave', 'Leave requests', p.leaves.length ? `<span class="y">${p.leaves.length} waiting</span>` : 'Nothing waiting', '')}${dec ? sec('lv_dec', 'hist', 'Decided in the last 30 days', pl((p.decided || []).length, 'request'), '') : ''}</div>`; const box = t.firstElementChild; head.replaceWith(box);
      const b1 = box.querySelector('[data-sec="lv_req"] .secB'); if (!p.leaves.length) b1.innerHTML = '<div class="empty">Nothing waiting.</div>'; document.querySelectorAll('#app .card.rv').forEach(c => b1.appendChild(c));
      if (dec) { dec.querySelector('h2').remove(); box.querySelector('[data-sec="lv_dec"] .secB').appendChild(dec); } }
    const ro = $('#reopen'); if (ro) { const t = document.createElement('div'); t.innerHTML = `<div id="roWrap" class="hide secs">${sec('lv_ro', 'lock', 'Reopen requests', '<span id="roSum2">…</span>', '')}</div>`; const w = t.firstElementChild; ro.replaceWith(w); w.querySelector('.secB').appendChild(ro); }
  }
  document.querySelectorAll('[data-ag]').forEach(b => b.onclick = () => PANEL ? go('a_agent', b.dataset.ag) : go('mgr', 'agent:' + b.dataset.ag));
  document.querySelectorAll('[data-a]').forEach(b => b.onclick = () => busy(b, async () => {
    const y = b.dataset.y === '1', id = b.dataset.id;
    try {
      let r = {};
      if (b.dataset.a === 'acc') r = await api('api_admin_review_account', T({ p_id: id, p_approve: y, p_team: null, p_role: null }));
      if (b.dataset.a === 'pw') await api('api_admin_password_request', T({ p_id: id, p_approve: y }));
      if (b.dataset.a === 'dev') r = await api('api_admin_review_device', T({ p_id: id, p_approve: y }));
      if (r && r.already) { toast('Already done by someone else ✓'); goMgr('approvals'); return; }
      if (b.dataset.a === 'lv') { let note = null; if (!y) { note = prompt('Reason for rejecting (optional):'); if (note === null) return; } await api('api_admin_review_leave', T({ p_id: id, p_approve: y, p_note: note })); }
      toast(y ? 'Approved ✓' : 'Rejected'); goMgr('approvals');
    } catch (e) { if (e.message !== '__handled__') { toast(e.message, 1); if (/already/i.test(e.message)) goMgr('approvals'); } }
  }));
  document.querySelectorAll('[data-rep]').forEach(b => b.onclick = () => showReport(b.dataset.rep));
  reopenBox($('#reopen'), () => goMgr('approvals'), MGA || APP === 'leaders' || ADMIN_APP ? n => { const s2 = $('#roSum2'); if (s2) s2.innerHTML = n ? `<span class="y">${n} waiting</span>` : 'Nothing waiting'; if ($('#roWrap')) $('#roWrap').classList.toggle('hide', !n); } : null, MGA);
}
// Agents who checked out and ask to work again today
async function reopenBox(box, again, onCount, showEmpty) {
  if (!box) return;
  let list; try { list = await api('api_reopen_requests', T()); } catch (e) { return; }
  if (onCount) onCount(list.length);
  if (S.cache.reopens !== list.length) { S.cache.pendingCount = (S.cache.pendingCount || 0) - (S.cache.reopens || 0) + list.length; S.cache.reopens = list.length; setNav(S.view); }
  if (!box.isConnected) return;
  if (!list.length) { if (showEmpty) box.innerHTML = `<div class="card"><h2 class="hH">${svg('lock')}Asking to reopen their day <span class="cnt">0</span></h2><div class="empty">Nothing waiting.</div></div>`; return; }
  box.innerHTML = `<div class="card"><h2 class="hH">${svg('lock')}Asking to reopen their day <span class="cnt">${list.length}</span></h2><div class="list">${list.map(r => `<div class="item hC"><div class="av sm" data-notr>${esc(ini(r.full_name))}</div>
    <div class="hCm"><button class="link t" style="width:auto;margin:0;text-align:start" data-ag="${r.employee_id}" data-notr>${esc(r.full_name)}</button><div class="d">Team ${esc(r.team || '—')} · In ${tm(r.check_in_at)} · Out ${tm(r.check_out_at)}${r.early_minutes ? ` · left early ${r.early_minutes} min` : ''} · asked ${tm(r.requested_at)}</div></div>
    <div class="hCr"><button class="btn sm green" data-ro="${r.id}" data-y="1">Reopen</button><button class="btn sm ghost" data-ro="${r.id}" data-y="0">Refuse</button></div></div>`).join('')}</div></div>`;
  bindPeople(box);
  box.querySelectorAll('[data-ro]').forEach(b => b.onclick = () => busy(b, async () => {
    try { const r = await api('api_reopen_day', T({ p_id: b.dataset.ro, p_approve: b.dataset.y === '1' })); toast(r && r.already ? 'Already done by someone else ✓' : b.dataset.y === '1' ? 'Day reopened ✓' : 'Refused'); again(); } catch (e) { if (e.message !== '__handled__') toast(e.message, 1); }
  }));
}
async function mgrTeam(render) {
  const list = await api('api_admin_employees', T());
  const act = list.filter(e => e.status === 'active'), cnt = r => act.filter(e => e.role === r).length;
  const tile = (ic, label, val) => `<div class="hT"><div class="hTi">${svg(ic)}</div><small>${label}</small><b>${val}</b></div>`;
  render(`<div class="rTop"><h1>Team</h1>${S.me.role === 'admin' ? '<button class="btn sm" id="tAdd" style="width:auto">+ Add agent</button>' : ''}</div>
  <div class="hTiles">${tile('team', 'Active people', act.length)}${tile('user', 'Agents', cnt('agent'))}${tile('star', 'Team leaders', cnt('leader'))}${tile('out', 'Disabled', list.length - act.length)}</div>
  <div class="card"><h2 class="hH">${svg('team')}Everyone <span class="cnt">${list.length}</span></h2><div class="fChips" id="tfc">${[['all', 'All', list.length], ['agent', 'Agents', list.filter(e => e.role === 'agent').length], ['leader', 'Team leaders', list.filter(e => e.role === 'leader').length], ['off', 'Disabled', list.length - act.length]].map(([k, l, c], i) => `<button data-f="${k}" class="${i ? '' : 'on'}">${l} <b>${c}</b></button>`).join('')}</div>
  <input id="tq" placeholder="Search name, email or team" style="margin-bottom:10px">
  <div class="list" id="tb">${list.map(e => `<div class="item hC" data-f="${e.status !== 'active' ? 'off' : e.role}" data-s="${esc((e.full_name + ' ' + e.email + ' ' + (e.team || '')).toLowerCase())}"><div class="av sm${e.role === 'leader' ? ' ld' : ''}" data-notr>${esc(ini(e.full_name))}</div>
    <div class="hCm"><div class="t" data-notr>${esc(e.full_name)}</div><div class="d">${esc(ROLE_NAME[e.role] || e.role)} · Team ${esc(e.team || '—')} · Leave ${e.annual_balance} days${isAdmin() ? ` · ${pl(e.devices, 'device')}` : ''}</div></div>
    <div class="hCr">${e.status === 'active' ? '' : '<span class="badge b-bad">Disabled</span>'}<button class="btn sm" data-v="${e.id}">Open</button>${isAdmin() ? `<button class="btn sm ghost" data-e="${e.id}">Edit</button>` : ''}</div></div>`).join('') || '<div class="empty">No one yet.</div>'}</div><button class="btn ghost hide" id="tmore"></button></div>`);
  if (APP === 'managers' || ADMIN_APP) {
    const box = $('#tb').closest('.card'), teams = [...new Set(act.map(e => e.team || ''))].sort((a, b) => (!a) - (!b) || a.localeCompare(b));
    const row = e => `<div class="item hC" data-s="${esc((e.full_name + ' ' + e.email + ' ' + (e.team || '')).toLowerCase())}"><div class="av sm${e.role === 'leader' ? ' ld' : ''}" data-notr>${esc(ini(e.full_name))}</div><div class="hCm"><div class="t" data-notr>${esc(e.full_name)}</div><div class="d">${esc(ROLE_NAME[e.role] || e.role)}${isAdmin() ? ` · Leave ${e.annual_balance} days · ${pl(e.devices, 'device')}` : ''}${e.status === 'active' ? '' : ' · <span class="badge b-bad">Disabled</span>'}</div></div><div class="hCr"><button class="btn sm" data-v="${e.id}">Open</button>${isAdmin() ? `<button class="btn sm ghost" data-e="${e.id}">Edit</button>` : ''}</div></div>`;
    const grp = (id, title, people) => { const ld = people.filter(e => e.role === 'leader'), ag = people.filter(e => e.role !== 'leader');
      return sec(id, 'team', title, `${ld.length ? 'Leader ' + ld.map(e => `<span data-notr>${esc(e.full_name)}</span>`).join(', ') : 'No team leader'} · ${pl(ag.length, 'agent')}`, `<div class="list">${[...ld, ...ag].map(row).join('')}</div>`, `data-grp`); };
    box.outerHTML = `<input id="tq2" placeholder="Search name, email or team" style="margin-bottom:10px"><div class="secs" id="tgs">${teams.map(t => grp('t_' + t, t ? (/^team\b/i.test(t) ? '' : 'Team ') + '<span data-notr>' + esc(t) + '</span>' : 'No team', act.filter(e => (e.team || '') === t))).join('')}${list.length - act.length ? grp('t__off', 'Disabled', list.filter(e => e.status !== 'active')) : ''}</div>`;
    $('#tq2').oninput = e => { const q = e.target.value.toLowerCase().trim(); document.querySelectorAll('#tgs details').forEach(d => { let any = false; d.querySelectorAll('[data-s]').forEach(r => { const ok = !q || r.dataset.s.includes(q); r.classList.toggle('hide', !ok); any = any || ok; }); d.classList.toggle('hide', !any); if (q) d.open = any; }); };
    document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { S.cache.agentTab = 'day'; S.cache.dayDate = null; go('a_agent', b.dataset.v); });
    document.querySelectorAll('[data-e]').forEach(b => b.onclick = () => editEmployee(list.find(x => x.id === b.dataset.e)));
    if ($('#tAdd')) $('#tAdd').onclick = createEmployee;
    return;
  }
  const tf = { f: 'all', all: false };
  const tfilt = () => { const q = $('#tq').value.toLowerCase(); let shown = 0, match = 0;
    document.querySelectorAll('#tb [data-s]').forEach(r => { const ok = r.dataset.s.includes(q) && (tf.f === 'all' || r.dataset.f === tf.f); if (ok) match++; const vis = ok && (tf.all || q || shown < 15); if (vis) shown++; r.classList.toggle('hide', !vis); });
    const mb = $('#tmore'); mb.classList.toggle('hide', tf.all || !!q || match <= 15); mb.textContent = `Show all ${match}`; };
  $('#tq').oninput = tfilt; $('#tmore').onclick = () => { tf.all = true; tfilt(); };
  document.querySelectorAll('#tfc button').forEach(b => b.onclick = () => { tf.f = b.dataset.f; tf.all = false; document.querySelectorAll('#tfc button').forEach(x => x.classList.toggle('on', x === b)); tfilt(); });
  tfilt();
  document.querySelectorAll('[data-e]').forEach(b => b.onclick = () => editEmployee(list.find(x => x.id === b.dataset.e)));
  document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { S.cache.agentTab = 'day'; S.cache.dayDate = null; PANEL ? go('a_agent', b.dataset.v) : go('mgr', 'agent:' + b.dataset.v); });
  if ($('#tAdd')) $('#tAdd').onclick = createEmployee;
}
function editEmployee(e) {
  const admin = S.me.role === 'admin';
  modal(`<h2>${esc(e.full_name)}</h2><div class="sub">${esc(e.email)}</div><div id="em2" class="msg"></div>
  <label>Full name</label><input id="ef" value="${esc(e.full_name)}">
  ${admin ? `<label>Email</label><input id="ee" type="email" value="${esc(e.email)}">` : ''}
  <label>Mobile</label><input id="ep" inputmode="tel" value="${esc(e.phone || '')}">
  ${admin ? `<div class="row"><div><label>Team</label><input id="et" value="${esc(e.team || '')}"></div><div><label>Role</label><select id="er">${['agent', 'leader', 'manager', 'admin'].map(r => `<option ${r === e.role ? 'selected' : ''} value="${r}">${ROLE_NAME[r]}${r === 'manager' ? ' / Head of Sales' : ''}</option>`).join('')}</select></div></div>
  <div class="row"><div><label>Annual leave balance (days)</label><input id="eb" type="number" value="${esc(e.annual_balance)}"></div><div><label>Monthly target (approvals)</label><input id="eg" type="number" min="0" inputmode="numeric" value="${e.monthly_target ?? ''}" placeholder="Default ${esc(S.cfg.monthly_target ?? '')}"></div></div>` : ''}
  <label>Status</label><select id="es"><option value="active" ${e.status === 'active' ? 'selected' : ''}>Active</option><option value="disabled" ${e.status === 'disabled' ? 'selected' : ''}>Disabled</option></select>
  <label>Set new password (optional)</label><input id="en" type="text" placeholder="Leave empty to keep">
  <label style="display:flex;gap:8px;align-items:center;font-weight:500"><input id="ed" type="checkbox" style="width:auto"> Remove all approved devices (agent must get new approval)</label>
  ${admin ? `<label style="display:flex;gap:8px;align-items:center;font-weight:500"><input id="esk" type="checkbox" style="width:auto" ${e.skip_location ? 'checked' : ''}> Test account (can check in from anywhere)</label>` : ''}
  <button class="btn" id="esb">Save</button>${admin && e.id !== S.me.id ? '<button class="btn red" id="edel">Delete account</button>' : ''}<button class="btn ghost" onclick="closeModal()">Cancel</button>`);
  if ($('#edel')) $('#edel').onclick = () => guard($('#edel'), 'em2', async () => {
    if (!confirm(`Delete ${e.full_name}'s account and ALL their attendance, customers and leaves? This cannot be undone. To keep the history, set Status to Disabled instead.`)) return;
    await api('api_admin_delete_employee', T({ p_id: e.id })); closeModal(); toast('Account deleted'); goMgr('team');
  });
  $('#esb').onclick = () => guard($('#esb'), 'em2', async () => {
    const pw = $('#en').value.trim(); if (pw && pw.length < 8) throw new Error('Password must be at least 8 characters.');
    await api('api_admin_update_employee', T({ p_id: e.id, p_full_name: $('#ef').value, p_phone: $('#ep').value, p_employee_code: null,
      p_team: admin ? $('#et').value.trim() : null, p_role: admin ? $('#er').value : null, p_status: $('#es').value,
      p_annual_balance: admin ? Number($('#eb').value) : null, p_reset_devices: $('#ed').checked, p_new_password: pw || null }));
    if (admin) { const em = $('#ee').value.trim().toLowerCase(), sk = $('#esk').checked; if (em !== e.email || sk !== !!e.skip_location) await api('api_admin_set_account_extra', T({ p_id: e.id, p_email: em, p_skip_location: sk })); }
    if (admin) { const g = $('#eg').value.trim(); if (String(e.monthly_target ?? '') !== g) await api('api_admin_set_target', T({ p_id: e.id, p_target: g === '' ? null : Number(g) })); }
    closeModal(); toast('Saved ✓');
    if (S.view === 'a_agent') go('a_agent', e.id); else if (S.view === 'mgr' && String(S.cache.lastArg || '').startsWith('agent:')) go('mgr', 'agent:' + e.id); else goMgr('team');
  });
}
// Reports: pick a report and a period, it shows straight away
const REP_KINDS = () => [['overview', 'Overview'], ['top5', 'Top 5 daily'], ['performance', 'Performance'], ['sales', 'Customers'], ['attendance', 'Attendance'], ['late', 'Late arrivals'], ['leaves', 'Leaves']].filter(k => (k[0] !== 'sales' || isAdmin()) && (k[0] !== 'leaves' || APP !== 'managers'));
const REP_COLS = { date: 'Date', time: 'Time', agent: 'Agent', team: 'Team', sales_type: 'Sales type', location: 'Location', shift: 'Shift', shift_start: 'Shift start',
  check_in: 'Check in', check_out: 'Check out', late_minutes: 'Late (min)', left_early_minutes: 'Left early (min)', left_early_days: 'Left early days', applications: 'Customers', days_worked: 'Days worked', late_days: 'Late days',
  target: 'Target', achieved: 'Achieved', achieved_pct: 'Achieved %', pending: 'Pending', rejected_refused: 'Rejected / Refused', customer: 'Customer',
  phone: 'Mobile', status: 'Status', notes: 'Notes', type: 'Type', from: 'From', to: 'To', days: 'Days', from_time: 'From time', to_time: 'To time', reason: 'Reason', note: 'Review note' };
function repPeriod(k) {
  const t = new Date(todayStr() + 'T12:00:00'), f = d => d.toLocaleDateString('en-CA'), add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  if (k === 'today') return [f(t), f(t)];
  if (k === 'yesterday') return [f(add(t, -1)), f(add(t, -1))];
  if (k === 'week') return [f(add(t, -6)), f(t)];
  if (k === 'lastmonth') { const a = new Date(t.getFullYear(), t.getMonth() - 1, 1, 12), b = new Date(t.getFullYear(), t.getMonth(), 0, 12); return [f(a), f(b)]; }
  return [f(new Date(t.getFullYear(), t.getMonth(), 1, 12)), f(t)];
}
/* ---- people & teams overview ---- */
const ini = n => String(n || '').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const pctOf = (a, t) => t ? Math.round(a / t * 100) : 0;
function sumP(list) { const s = { people: list.length }; ['days_worked', 'late_days', 'late_minutes', 'customers', 'approved', 'pending', 'rejected', 'refused', 'target'].forEach(k => s[k] = list.reduce((a, p) => a + Number(p[k] || 0), 0)); return s; }
function personRow(p) {
  const pc = pctOf(p.approved, p.target);
  return `<div class="pr" data-s="${esc((p.full_name + ' ' + (p.employee_code || '') + ' ' + (p.phone || '')).toLowerCase())}"><div class="av sm${p.role === 'leader' ? ' ld' : ''}" data-notr>${esc(ini(p.full_name))}</div>
    <div class="prn"><button class="link" data-ag="${p.id}" data-notr>${esc(p.full_name)}</button><div class="d">${p.role === 'leader' ? '<span class="tg">Team leader</span> ' : ''}${pl(p.days_worked, 'day')} · ${p.late_days} late</div></div>
    <div class="prm"><b>${p.customers}</b><small>Customers</small></div><div class="prm ok"><b>${p.approved}</b><small>Approved</small></div>
    <div class="prt"><div class="prtl"><span>${p.approved} / ${p.target}</span><b>${pc}%</b></div><div class="bar"><i style="width:${Math.min(100, pc)}%"></i></div></div></div>`;
}
function numStrip(s) {
  const c = (l, v, k) => `<div class="ns${k ? ' ns-' + k : ''}"><b>${v}</b><small>${l}</small></div>`;
  return `<div class="nstrip">${c('Customers', s.customers)}${c('Approved', s.approved, 'approved')}${c('Pending', s.pending, 'pending')}${c('Rejected', s.rejected, 'rejected')}${c('Refused', s.refused, 'refused')}${c('Target', s.target)}</div>`;
}
function teamCard(team, members, title) {
  const leaders = members.filter(p => p.role === 'leader'), agents = members.filter(p => p.role !== 'leader'), s = sumP(members), pc = pctOf(s.approved, s.target);
  return `<div class="card tm" data-tm><div class="tmh"><div style="flex:1;min-width:0"><small class="ey">${title || 'Team'}</small><h2 data-notr>${esc(team || 'No team')}</h2>
    <div class="sub" style="margin:2px 0 0">${leaders.length ? 'Leader: ' + leaders.map(l => `<b data-notr>${esc(l.full_name)}</b>`).join(', ') : 'No team leader'} · ${pl(agents.length, 'agent')}</div></div>
    <div class="tmp"><div class="ring" style="--p:${Math.min(100, pc)}"><b>${pc}%</b></div><small>of target</small></div></div>
    ${numStrip(s)}
    ${leaders.length ? `<div class="tml">Team leader</div>${leaders.map(personRow).join('')}` : ''}
    <div class="tml">Agents (${agents.length})</div>${agents.map(personRow).join('') || '<div class="muted center" style="padding:8px">No agents in this team.</div>'}</div>`;
}
function leaderBoard(people, meId) {
  const me = people.find(p => p.id === meId), team = people.filter(p => p.id !== meId && p.role === 'agent'), s = sumP(people);
  const mine = me ? `<div class="card tm"><div class="tmh"><div class="av" data-notr>${esc(ini(me.full_name))}</div><div style="flex:1;min-width:0"><small class="ey">My numbers this month</small><h2 data-notr>${esc(me.full_name)}</h2><div class="sub" style="margin:2px 0 0">${pl(me.days_worked, 'day')} · ${me.late_days} late</div></div>
    <div class="tmp"><div class="ring" style="--p:${Math.min(100, pctOf(me.approved, me.target))}"><b>${pctOf(me.approved, me.target)}%</b></div><small>${me.approved} / ${me.target}</small></div></div>${numStrip(me)}</div>` : '';
  return `${mine}<div class="card tm"><div class="tmh"><div style="flex:1;min-width:0"><small class="ey">Team numbers this month</small><h2 data-notr>${esc(S.me.team ? 'Team ' + S.me.team : 'My team')}</h2><div class="sub" style="margin:2px 0 0">You + ${pl(team.length, 'agent')}</div></div>
    <div class="tmp"><div class="ring" style="--p:${Math.min(100, pctOf(s.approved, s.target))}"><b>${pctOf(s.approved, s.target)}%</b></div><small>${s.approved} / ${s.target}</small></div></div>${numStrip(s)}
    <div class="tml">Agents (${team.length})</div>${team.map(personRow).join('') || '<div class="muted center" style="padding:8px">No agents in your team yet.</div>'}</div>`;
}
function bindPeople(root) {
  root.querySelectorAll('[data-ag]').forEach(b => b.onclick = () => { S.cache.agentTab = 'day'; S.cache.dayDate = null; PANEL ? go('a_agent', b.dataset.ag) : go('mgr', 'agent:' + b.dataset.ag); });
}
const REP_SECS = () => APP === 'managers' || APP === 'leaders' || ADMIN_APP;
async function peopleOverview(st) {
  let d;
  try { d = await api('api_people_summary', T({ p_from: st.from, p_to: st.to })); }
  catch (e) { if (e.message !== '__handled__') { $('#rout').innerHTML = ''; msg('rm', e.message); } return; }
  const out = $('#rout'); if (!out) return;
  const ppl = d.people, s = sumP(ppl), pc = pctOf(s.approved, s.target), range = st.from === st.to ? dt(st.from) : `${dt(st.from)} → ${dt(st.to)}`;
  const teams = {}; ppl.forEach(p => (teams[p.team || ''] = teams[p.team || ''] || []).push(p));
  const names = Object.keys(teams).sort((a, b) => (a === '') - (b === '') || sumP(teams[b]).approved - sumP(teams[a]).approved || a.localeCompare(b));
  out.innerHTML = `<div class="srch"><input id="pq" placeholder="Search agent or team leader name" autocomplete="off"><div id="pres" class="pres hide"></div></div>
  <div class="hero"><div class="tmp"><div class="ring big" style="--p:${Math.min(100, pc)}"><b>${pc}%</b></div><small>of target</small></div>
    <div class="hgrid"><div><small>Agents</small><b>${ppl.filter(p => p.role === 'agent').length}</b></div><div><small>Team leaders</small><b>${ppl.filter(p => p.role === 'leader').length}</b></div><div><small>Days worked</small><b>${s.days_worked}</b></div><div><small>Late days</small><b>${s.late_days}</b></div><div><small>Approved</small><b class="ok">${s.approved}</b></div><div><small>Target</small><b>${s.target}</b></div></div></div>
  ${statusBoxes(s, `Customers · ${range}`)}
  <h2 style="margin:22px 0 10px">Teams (${names.length})</h2>
  ${names.map(n => teamCard(n, teams[n])).join('') || '<div class="card muted center">No agents yet.</div>'}`;
  bindPeople(out);
  const q = $('#pq'), res = $('#pres');
  q.oninput = () => {
    const v = q.value.trim().toLowerCase();
    if (!v) { res.classList.add('hide'); return; }
    const hit = ppl.filter(p => (p.full_name + ' ' + (p.employee_code || '') + ' ' + (p.phone || '')).toLowerCase().includes(v)).slice(0, 8);
    res.classList.remove('hide');
    res.innerHTML = hit.map(p => `<button data-ag="${p.id}"><span class="av sm${p.role === 'leader' ? ' ld' : ''}" data-notr>${esc(ini(p.full_name))}</span><span style="flex:1;min-width:0;text-align:start"><b data-notr>${esc(p.full_name)}</b><small>${esc(ROLE_NAME[p.role])} · Team ${esc(p.team || '—')}</small></span><span class="y">${p.approved} / ${p.target}</span></button>`).join('') || '<div class="muted center" style="padding:12px">No one found.</div>';
    bindPeople(res);
  };
  q.onkeydown = e => { if (e.key === 'Enter') { const b = res.querySelector('[data-ag]'); if (b) b.click(); } };
}
async function mgrReports(render) {
  const st = S.cache.rep = Object.assign({ kind: 'overview', period: 'month' }, S.cache.rep || {});
  if (!REP_KINDS().some(k => k[0] === st.kind)) st.kind = 'overview';
  if (st.period !== 'custom') [st.from, st.to] = repPeriod(st.period);
  const periods = [['today', 'Today'], ['yesterday', 'Yesterday'], ['week', 'Last 7 days'], ['month', 'This month'], ['lastmonth', 'Last month'], ['custom', 'Choose dates']];
  if (REP_SECS()) return repSecs(render, st, periods);
  render(`<h1>Reports</h1>
  <div class="repk">${REP_KINDS().map(([k, l]) => `<button data-rk="${k}" class="${k === st.kind ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div class="perk">${periods.map(([k, l]) => `<button data-rp="${k}" class="${k === st.period ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div class="row ${st.period === 'custom' ? '' : 'hide'}" id="rcus"><div><label>From</label><input id="rf" type="date" value="${st.from}"></div><div><label>To</label><input id="rt2" type="date" value="${st.to}"></div></div>
  <div id="rm" class="msg"></div><div id="rout"><div class="loading"><span class="spin"></span></div></div>`);
  document.querySelectorAll('[data-rk]').forEach(b => b.onclick = () => { st.kind = b.dataset.rk; mgrReports(render); });
  document.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => { st.period = b.dataset.rp; mgrReports(render); });
  const cus = () => { st.from = $('#rf').value; st.to = $('#rt2').value; if (st.from && st.to) mgrReports(render); };
  $('#rf').onchange = cus; $('#rt2').onchange = cus;
  if (st.kind === 'overview') return peopleOverview(st);
  if (st.kind === 'top5') { $('#rout').innerHTML = '<div class="card"><div class="loading"><span class="spin"></span></div></div>'; return topFive($('#rout'), st.from, st.to); }
  let rows;
  try { rows = await api('api_admin_report', T({ p_kind: st.kind, p_from: st.from, p_to: st.to })); }
  catch (e) { if (e.message !== '__handled__') { $('#rout').innerHTML = ''; msg('rm', e.message); } return; }
  if (!$('#rout')) return;
  const title = REP_KINDS().find(k => k[0] === st.kind)[1], range = st.from === st.to ? dt(st.from) : `${dt(st.from)} → ${dt(st.to)}`;
  if (!rows.length) { $('#rout').innerHTML = `<div class="card muted center">No data for ${range}.</div>`; return; }
  const cols = Object.keys(rows[0]), isDate = c => ['date', 'from', 'to'].includes(c);
  const cell = (c, v) => v == null || v === '' ? '<span class="muted">—</span>' : c === 'status' ? badge(String(v)) : isDate(c) ? dt(v) : c === 'achieved_pct' ? `<b>${esc(v)}%</b>` : ['agent', 'customer', 'location'].includes(c) ? `<span data-notr>${esc(v)}</span>` : esc(v);
  // quick totals for number columns
  const nums = cols.filter(c => !['achieved_pct', 'target'].includes(c) && rows.some(r => typeof r[c] === 'number') && rows.every(r => r[c] == null || typeof r[c] === 'number'));
  const tot = nums.length ? `<div class="grid" style="margin-bottom:12px">${nums.slice(0, 4).map(c => `<div class="stat"><small>${REP_COLS[c] || c}</small><b>${rows.reduce((a, r) => a + Number(r[c] || 0), 0)}</b></div>`).join('')}</div>` : '';
  const stat = st.kind === 'sales' ? statusBoxes({ approved: rows.filter(r => r.status === 'approved').length, pending: rows.filter(r => r.status === 'pending').length, rejected: rows.filter(r => r.status === 'rejected').length, refused: rows.filter(r => r.status === 'refused').length }, 'Customers') : '';
  $('#rout').innerHTML = `${tot}${stat}<div class="card"><div class="row" style="align-items:center;margin-bottom:10px"><div style="flex:2"><h2 style="margin:0">${title}</h2><div class="sub" style="margin:2px 0 0">${range} · ${rows.length} rows</div></div>
    <button class="btn sm ghost" id="rd" style="flex:0 0 auto">Download Excel</button></div>
    <input id="rq" placeholder="Search in this report" style="margin-bottom:10px">
    <div class="tbl"><table><thead><tr>${cols.map(c => `<th>${REP_COLS[c] || esc(c.replace(/_/g, ' '))}</th>`).join('')}</tr></thead><tbody id="rtb">${rows.slice(0, 500).map(r => `<tr data-s="${esc(Object.values(r).join(' ').toLowerCase())}">${cols.map(c => `<td>${cell(c, r[c])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    ${rows.length > 500 ? '<div class="sub">Showing first 500 rows. Download Excel for all.</div>' : ''}</div>`;
  $('#rq').oninput = e => { const q = e.target.value.toLowerCase(); document.querySelectorAll('#rtb tr').forEach(tr => tr.classList.toggle('hide', !tr.dataset.s.includes(q))); };
  $('#rd').onclick = () => {
    const q = v => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const csv = '\ufeff' + [cols.map(c => q(REP_COLS[c] || c)).join(','), ...rows.map(r => cols.map(c => q(r[c])).join(','))].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `TRU-${title.replace(/\W+/g, '-')}-${st.from}-to-${st.to}.csv`; document.body.appendChild(a); a.click(); a.remove();
  };
}
/* Reports as main points + headings (managers & admin) */
const REP_DESC = { performance: 'Customers, approved and target for each person', attendance: 'Check-in and check-out for every day', late: 'Who came late and by how many minutes', sales: 'Every customer with their status', leaves: 'Leave requests and decisions' };
async function repSecs(render, st, periods) {
  render(`<h1>Reports</h1>
  <div class="perk">${periods.map(([k, l]) => `<button data-rp="${k}" class="${k === st.period ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div class="row ${st.period === 'custom' ? '' : 'hide'}" id="rcus"><div><label>From</label><input id="rf" type="date" value="${st.from}"></div><div><label>To</label><input id="rt2" type="date" value="${st.to}"></div></div>
  <div id="rm" class="msg"></div><div id="rout"><div class="loading"><span class="spin"></span></div></div>`);
  document.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => { st.period = b.dataset.rp; mgrReports(render); });
  const cus = () => { st.from = $('#rf').value; st.to = $('#rt2').value; if (st.from && st.to) mgrReports(render); };
  $('#rf').onchange = cus; $('#rt2').onchange = cus;
  let d;
  try { d = await api('api_people_summary', T({ p_from: st.from, p_to: st.to })); }
  catch (e) { if (e.message !== '__handled__') { $('#rout').innerHTML = ''; msg('rm', e.message); } return; }
  const out = $('#rout'); if (!out) return;
  const ppl = d.people, s = sumP(ppl), pc = pctOf(s.approved, s.target), range = st.from === st.to ? dt(st.from) : `${dt(st.from)} → ${dt(st.to)}`;
  const teams = {}; ppl.forEach(p => (teams[p.team || ''] = teams[p.team || ''] || []).push(p));
  const names = Object.keys(teams).sort((a, b) => (a === '') - (b === '') || sumP(teams[b]).approved - sumP(teams[a]).approved || a.localeCompare(b));
  const tName = n => n ? (/^team\b/i.test(n) ? '' : 'Team ') + `<span data-notr>${esc(n)}</span>` : 'No team';
  const best = names.find(n => n), bs = best ? sumP(teams[best]) : null;
  const lazy = REP_KINDS().filter(k => REP_DESC[k[0]]);
  out.innerHTML = `<div class="srch"><input id="pq" placeholder="Search agent or team leader name" autocomplete="off"><div id="pres" class="pres hide"></div></div>
  <div class="hero"><div class="tmp"><div class="ring big" style="--p:${Math.min(100, pc)}"><b>${pc}%</b></div><small>of target</small></div>
    <div class="hgrid"><div><small>Approved</small><b class="ok">${s.approved}</b></div><div><small>Target</small><b>${s.target}</b></div><div><small>Customers</small><b>${s.customers}</b></div></div></div>
  <div class="sub" style="margin:0 0 10px">${range}</div>
  <div class="secs">
  ${sec('r_mix', 'list', 'Customer results', `${s.approved} approved · ${s.rejected} rejected · ${s.pending} pending · ${s.refused} refused`, statusBoxes(s, `Customers · ${range}`) + `<div class="hTiles">${aTile('user', 'Agents', ppl.filter(p => p.role === 'agent').length, '')}${aTile('star', 'Team leaders', ppl.filter(p => p.role === 'leader').length, '')}${aTile('hist', 'Days worked', s.days_worked, '')}${aTile('out', 'Late days', s.late_days, '')}</div>`)}
  ${sec('r_teams', 'team', 'Teams', best ? `${pl(names.length, 'team')} · best <span data-notr>${esc(best)}</span> ${pctOf(bs.approved, bs.target)}%` : 'No agents yet.', `<div class="secs">${names.map(n => { const m = teams[n], ld = m.filter(p => p.role === 'leader'), ag = m.filter(p => p.role !== 'leader'), ts = sumP(m);
    return sec('rt_' + n, null, tName(n), `${pctOf(ts.approved, ts.target)}% of target · ${ts.approved} approved · ${pl(ag.length, 'agent')}`,
      `<div class="sub" style="margin:0 0 8px">${ld.length ? 'Leader: ' + ld.map(l => `<b data-notr>${esc(l.full_name)}</b>`).join(', ') : 'No team leader'}</div>${numStrip(ts)}${ld.length ? `<div class="tml">Team leader</div>${ld.map(personRow).join('')}` : ''}<div class="tml">Agents (${ag.length})</div>${ag.map(personRow).join('') || '<div class="muted center" style="padding:8px">No agents in this team.</div>'}`); }).join('') || '<div class="empty">No agents yet.</div>'}</div>`)}
  ${sec('r_top5', 'star', 'Top 5 daily', '<span id="r5s">…</span>', '<div id="r5"><div class="loading"><span class="spin"></span></div></div>')}
  ${lazy.map(([k, l]) => sec('rk_' + k, { performance: 'chart', attendance: 'hist', late: 'hist', sales: 'list', leaves: 'leave' }[k], l, `<span id="rs_${k}">${REP_DESC[k]}</span>`, `<div id="rb_${k}"><div class="loading"><span class="spin"></span></div></div>`, `data-rk2="${k}"`)).join('')}
  </div>`;
  bindPeople(out);
  topFive($('#r5'), st.from, st.to).then(() => { const e = $('#r5s'); if (!e) return; const n = document.querySelectorAll('#r5 .tp').length, f = document.querySelector('#r5 .tp .tpN .link'); e.innerHTML = n ? `${pl(document.querySelectorAll('#r5 > .card').length, 'day')}${f ? ` · <span data-notr>${esc(f.textContent)}</span>` : ''}` : 'No results yet'; });
  out.querySelectorAll('[data-rk2]').forEach(dd => { const k = dd.dataset.rk2; let done = false; const go1 = () => { if (done || !dd.open) return; done = true; repTable($('#rb_' + k), $('#rs_' + k), k, st); }; dd.addEventListener('toggle', go1); go1(); });
  const q = $('#pq'), res = $('#pres');
  q.oninput = () => {
    const v = q.value.trim().toLowerCase();
    if (!v) { res.classList.add('hide'); return; }
    const hit = ppl.filter(p => (p.full_name + ' ' + (p.phone || '')).toLowerCase().includes(v)).slice(0, 8);
    res.classList.remove('hide');
    res.innerHTML = hit.map(p => `<button data-ag="${p.id}"><span class="av sm${p.role === 'leader' ? ' ld' : ''}" data-notr>${esc(ini(p.full_name))}</span><span style="flex:1;min-width:0;text-align:start"><b data-notr>${esc(p.full_name)}</b><small>${esc(ROLE_NAME[p.role])} · Team ${esc(p.team || '—')}</small></span><span class="y">${p.approved} / ${p.target}</span></button>`).join('') || '<div class="muted center" style="padding:12px">No one found.</div>';
    bindPeople(res);
  };
  q.onkeydown = e => { if (e.key === 'Enter') { const b = res.querySelector('[data-ag]'); if (b) b.click(); } };
}
async function repTable(box, sumEl, kind, st) {
  let rows;
  try { rows = await api('api_admin_report', T({ p_kind: kind, p_from: st.from, p_to: st.to })); }
  catch (e) { if (e.message !== '__handled__') box.innerHTML = `<div class="msg err">${esc(e.message)}</div>`; return; }
  if (!box.isConnected) return;
  const title = REP_KINDS().find(k => k[0] === kind)[1];
  if (!rows.length) { box.innerHTML = '<div class="empty">No data for this period.</div>'; sumEl.textContent = 'No data for this period.'; return; }
  const cols = Object.keys(rows[0]), isDate = c => ['date', 'from', 'to'].includes(c);
  const cell = (c, v) => v == null || v === '' ? '<span class="muted">—</span>' : c === 'status' ? badge(String(v)) : isDate(c) ? dt(v) : c === 'achieved_pct' ? `<b>${esc(v)}%</b>` : ['agent', 'customer', 'location'].includes(c) ? `<span data-notr>${esc(v)}</span>` : esc(v);
  const nums = cols.filter(c => !['achieved_pct', 'target'].includes(c) && rows.some(r => typeof r[c] === 'number') && rows.every(r => r[c] == null || typeof r[c] === 'number'));
  const tot = (list, c) => list.reduce((a, r) => a + Number(r[c] || 0), 0);
  const grouped = cols.includes('agent');
  const once = grouped && cols.includes('team') && new Set(rows.map(r => r.agent)).size === rows.length, key = once ? 'team' : 'agent';
  const sub = grouped ? cols.filter(c => c !== key && !(key === 'agent' && c === 'team')) : cols;
  const cnt = (n, u) => u === 'person' ? (n === 1 ? '1 person' : n + ' people') : pl(n, u);
  const unit = key === 'team' ? 'person' : kind === 'late' ? 'time' : kind === 'sales' ? 'customer' : kind === 'leaves' ? 'request' : 'day';
  const gN = sub.filter(c => nums.includes(c)).slice(0, 2);
  const table = list => `<div class="tbl"><table><thead><tr>${sub.map(c => `<th>${REP_COLS[c] || esc(c.replace(/_/g, ' '))}</th>`).join('')}</tr></thead><tbody>${list.slice(0, 300).map(r => `<tr data-s="${esc(Object.values(r).join(' ').toLowerCase())}">${sub.map(c => `<td>${cell(c, r[c])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  let body;
  if (grouped) {
    const groups = {}; rows.forEach(r => (groups[r[key] || ''] = groups[r[key] || ''] || []).push(r));
    const keys = Object.keys(groups).sort((a, b) => (a === '') - (b === '') || (key === 'team' ? a.localeCompare(b) : groups[b].length - groups[a].length || a.localeCompare(b)));
    body = `<div class="secs rgs">${keys.map(k => { const g = groups[k];
      return sec('rg_' + kind + '_' + k, null, k ? (key === 'team' && !/^team\b/i.test(k) ? 'Team ' : '') + `<span data-notr>${esc(k)}</span>` : 'No team', [cnt(g.length, unit), ...gN.map(c => `${REP_COLS[c] || c} ${tot(g, c)}`)].join(' · '), table(g)); }).join('')}</div>`;
    sumEl.innerHTML = [cnt(Object.keys(groups).length, key === 'team' ? 'team' : 'person'), ...nums.slice(0, 1).map(c => `${REP_COLS[c] || c} ${tot(rows, c)}`)].join(' · ');
  } else { body = table(rows); sumEl.innerHTML = [pl(rows.length, 'row'), ...nums.slice(0, 1).map(c => `${REP_COLS[c] || c} ${tot(rows, c)}`)].join(' · '); }
  box.innerHTML = `<div class="row" style="align-items:center;margin-bottom:10px;gap:8px"><input class="rq" placeholder="Search in this report" style="flex:1;margin:0"><button class="btn sm ghost rd" style="flex:0 0 auto">Download Excel</button></div>${body}${rows.length > 300 ? '<div class="sub">Long list: download Excel for everything.</div>' : ''}`;
  box.querySelector('.rq').oninput = e => { const q = e.target.value.toLowerCase();
    if (!grouped) { box.querySelectorAll('tbody tr').forEach(tr => tr.classList.toggle('hide', !tr.dataset.s.includes(q))); return; }
    box.querySelectorAll('.rgs > details').forEach(d => { let any = false; d.querySelectorAll('tbody tr').forEach(tr => { const h = !!q && !tr.dataset.s.includes(q); tr.classList.toggle('hide', h); any = any || !h; }); d.classList.toggle('hide', !any); if (q) d.open = any; }); };
  box.querySelector('.rd').onclick = () => {
    const q = v => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const csv = '\ufeff' + [cols.map(c => q(REP_COLS[c] || c)).join(','), ...rows.map(r => cols.map(c => q(r[c])).join(','))].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `TRU-${title.replace(/\W+/g, '-')}-${st.from}-to-${st.to}.csv`; document.body.appendChild(a); a.click(); a.remove();
  };
}
/* ============ ATTENDANCE APP ============ */
const plp = n => n === 1 ? '1 person' : n + ' people';
const attRow = (a, extra) => `<div class="item hC" data-s="${esc((a.full_name + ' ' + (a.team || '') + ' ' + (a.location_name || '')).toLowerCase())}"><div class="av sm" data-notr>${esc(ini(a.full_name))}</div>
  <div class="hCm"><button class="link t" style="width:auto;margin:0;text-align:start" data-ag="${a.id}" data-notr>${esc(a.full_name)}</button><div class="d">Team ${esc(a.team || '—')}${a.check_in_at ? ` · In ${tm(a.check_in_at)}${a.check_out_at ? ' · Out ' + tm(a.check_out_at) : ''}` : ''}${extra || ''}</div></div>
  <div class="hCr">${a.on_leave ? '<span class="badge b-muted">On leave</span>' : !a.check_in_at ? '<span class="badge b-bad">Not in</span>' : a.late_minutes ? `<span class="badge b-late">Late ${a.late_minutes}m</span>${earlyBadge(a, 1)}` : a.early_minutes ? earlyBadge(a, 1) : a.check_out_at ? '<span class="badge b-muted">Left</span>' : '<span class="badge b-ok">On time</span>'}</div></div>`;
const attSearch = (inp, holder) => { $(inp).oninput = e => { const q = e.target.value.toLowerCase().trim(); document.querySelectorAll(holder + ' > details').forEach(d => { let any = false; d.querySelectorAll('[data-s]').forEach(r => { const ok = !q || r.dataset.s.includes(q); r.classList.toggle('hide', !ok); any = any || ok; }); d.classList.toggle('hide', !any); if (q) d.open = any; }); }; };
const attOpen = root => root.querySelectorAll('[data-ag]').forEach(b => b.onclick = () => { S.cache.agentTab = 'day'; S.cache.dayDate = S.cache.attDate || null; go('a_agent', b.dataset.ag); });
async function attLive(render, date) {
  date = date || S.cache.attDate || todayStr(); S.cache.attDate = date;
  const o = await api('api_admin_overview', T({ p_date: date })), A = o.agents, today = date === todayStr();
  const notIn = A.filter(a => !a.check_in_at && !a.on_leave), leave = A.filter(a => a.on_leave), inn = A.filter(a => a.check_in_at), here = inn.filter(a => !a.check_out_at);
  const late = inn.filter(a => a.late_minutes), early = inn.filter(a => a.early_minutes), pIn = pctOf(inn.length, o.active_agents);
  const locs = {}; inn.forEach(a => (locs[a.location_name || ''] = locs[a.location_name || ''] || []).push(a));
  const lk = Object.keys(locs).sort((x, y) => (x === '') - (y === '') || locs[y].length - locs[x].length || x.localeCompare(y));
  const lst = list => `<div class="list">${list.map(a => attRow(a)).join('') || '<div class="empty">No one.</div>'}</div>`;
  render(`<div class="rTop"><h1>${today ? 'Attendance today' : 'Attendance'}</h1><input id="atd" type="date" value="${date}" max="${todayStr()}"></div>
  <div class="hHero"><div class="hHi"><div class="ey">${today ? '<span>Live</span> · ' : ''}<span>${dt(date)}</span></div><h1>${today ? 'Who is at work' : 'Who came to work'}</h1>
    <div class="hTags"><span class="hTag">${svg('team')}${o.active_agents} people</span><span class="hTag">${svg('hist')}${late.length} late</span><span class="hTag">${svg('leave')}${leave.length} on leave</span></div></div>
    <div class="hGoal"><div class="ring big" style="--p:${Math.min(100, pIn)}"><b>${pIn}%</b></div><div><small>Checked in</small><b><span class="y">${inn.length}</span> / ${o.active_agents}</b><span>${notIn.length} not in${today ? ' yet' : ''}</span></div></div></div>
  <div class="hTiles">${aTile('pin', today ? 'At work now' : 'Came to work', today ? here.length : inn.length, today ? `${inn.length - here.length} already left` : `${pl(lk.length, 'location')}`)}${aTile('hist', 'Late', late.length, `${late.reduce((t, a) => t + (a.late_minutes || 0), 0)} min in total`)}${aTile('out', today ? 'Not in yet' : 'Did not come', notIn.length, `${leave.length} on leave`)}${aTile('lock', 'Left early', early.length, `${early.reduce((t, a) => t + (a.early_minutes || 0), 0)} min in total`)}</div>
  ${today ? `<div class="sub" style="margin:0 0 10px">Updated ${new Date().toTimeString().slice(0, 5)} · refreshes every minute</div>` : ''}
  <input id="atq" placeholder="Search name, team or location" style="margin-bottom:10px">
  <div class="secs" id="ats">
  ${sec('at_notin', 'out', today ? 'Not in yet' : 'Did not come', notIn.length ? `<span class="y">${plp(notIn.length)}</span>` : 'Everyone came ✓', lst(notIn))}
  ${sec('at_late', 'hist', 'Late', late.length ? `${plp(late.length)} · longest ${Math.max(...late.map(a => a.late_minutes))} min` : 'No one late ✓', lst([...late].sort((x, y) => y.late_minutes - x.late_minutes)))}
  ${early.length ? sec('at_early', 'lock', 'Left early', `${plp(early.length)}`, lst(early)) : ''}
  ${lk.map(k => { const g = locs[k];
    return sec('at_l_' + k, 'pin', k ? `<span data-notr>${esc(k)}</span>` : 'No location', `${today ? `${g.filter(a => !a.check_out_at).length} here now · ` : ''}${g.length} came · ${g.filter(a => a.late_minutes).length} late`, `<div class="list">${[...g].sort((x, y) => String(x.check_in_at).localeCompare(String(y.check_in_at))).map(a => attRow(a, a.shift ? ` · <span data-notr>${esc(a.shift)}</span>` : '')).join('')}</div>`); }).join('')}
  ${leave.length ? sec('at_leave', 'leave', 'On leave', plp(leave.length), lst(leave)) : ''}
  </div>`);
  $('#atd').onchange = e => { S.cache.attDate = e.target.value || todayStr(); go('at_live'); };
  attSearch('#atq', '#ats'); attOpen($('#app'));
  clearInterval(S.attTimer); if (today) S.attTimer = setInterval(() => { if (S.view !== 'at_live') return clearInterval(S.attTimer); if (!document.hidden && !document.querySelector('#atq').value && !$('.modalBg')) { const y = scrollY; go('at_live'); setTimeout(() => scrollTo(0, y), 400); } }, 60000);
}
const attPeriods = [['today', 'Today'], ['yesterday', 'Yesterday'], ['week', 'Last 7 days'], ['month', 'This month'], ['lastmonth', 'Last month'], ['custom', 'Choose dates']];
function attTop(title, st, again) {
  if (st.period !== 'custom') [st.from, st.to] = repPeriod(st.period);
  return [`<h1>${title}</h1><div class="perk">${attPeriods.map(([k, l]) => `<button data-rp="${k}" class="${k === st.period ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div class="row ${st.period === 'custom' ? '' : 'hide'}" id="rcus"><div><label>From</label><input id="rf" type="date" value="${st.from}"></div><div><label>To</label><input id="rt2" type="date" value="${st.to}"></div></div><div id="rm" class="msg"></div>`,
  () => { document.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => { st.period = b.dataset.rp; again(); }); const cus = () => { st.from = $('#rf').value; st.to = $('#rt2').value; if (st.from && st.to) again(); }; $('#rf').onchange = cus; $('#rt2').onchange = cus; }];
}
const attCsv = (rows, name, st) => { if (!rows.length) return; const cols = Object.keys(rows[0]), q = v => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const csv = '\ufeff' + [cols.map(c => q(REP_COLS[c] || c)).join(','), ...rows.map(r => cols.map(c => q(r[c])).join(','))].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `TRU-${name}-${st.from}-to-${st.to}.csv`; document.body.appendChild(a); a.click(); a.remove(); };
async function attDays(render) {
  const st = S.cache.attD = Object.assign({ period: 'week' }, S.cache.attD || {}), [top, bind] = attTop('Days', st, () => go('at_days'));
  render(top + '<div id="aout"><div class="loading"><span class="spin"></span></div></div>'); bind();
  let rows; try { rows = await api('api_admin_report', T({ p_kind: 'attendance', p_from: st.from, p_to: st.to })); } catch (e) { if (e.message !== '__handled__') { $('#aout').innerHTML = ''; msg('rm', e.message); } return; }
  if (!$('#aout')) return;
  const by = {}; rows.forEach(r => (by[r.date] = by[r.date] || []).push(r)); const days = Object.keys(by).sort().reverse();
  const tl = rows.filter(r => r.late_minutes).length;
  $('#aout').innerHTML = `<div class="hTiles">${aTile('hist', 'Days', days.length, `${dt(st.from)} → ${dt(st.to)}`)}${aTile('team', 'Check-ins', rows.length, '')}${aTile('out', 'Late', tl, `${rows.reduce((t, r) => t + (r.late_minutes || 0), 0)} min in total`)}${aTile('lock', 'Left early', rows.filter(r => r.left_early_minutes).length, `${rows.reduce((t, r) => t + (r.left_early_minutes || 0), 0)} min in total`)}</div>
  <div class="row" style="align-items:center;gap:8px;margin-bottom:10px"><input id="adq" placeholder="Search name, team or location" style="flex:1;margin:0"><button class="btn sm ghost" id="adx" style="flex:0 0 auto">Download Excel</button></div>
  <div class="secs" id="ads">${days.map(d => { const g = by[d], lt = g.filter(r => r.late_minutes).length, ea = g.filter(r => r.left_early_minutes).length;
    return sec('ad_' + d, 'hist', dtw(d), `${g.length} came · ${lt ? `<span class="y">${lt} late</span>` : '0 late'}${ea ? ` · ${ea} left early` : ''}`, `<div class="list">${g.map(r => `<div class="item hC" data-s="${esc((r.agent + ' ' + (r.team || '') + ' ' + (r.location || '')).toLowerCase())}"><div class="av sm" data-notr>${esc(ini(r.agent))}</div><div class="hCm"><div class="t" data-notr>${esc(r.agent)}</div><div class="d">Team ${esc(r.team || '—')}${r.location ? ` · <span data-notr>${esc(r.location)}</span>` : ''} · In ${esc(r.check_in || '—')}${r.check_out ? ' · Out ' + esc(r.check_out) : ''}</div></div><div class="hCr">${r.late_minutes ? `<span class="badge b-late">Late ${r.late_minutes}m</span>` : '<span class="badge b-ok">On time</span>'}${r.left_early_minutes ? ` <span class="badge b-late">Left early ${r.left_early_minutes}m</span>` : ''}</div></div>`).join('')}</div>`); }).join('') || '<div class="card empty">No check-ins in this period.</div>'}</div>`;
  attSearch('#adq', '#ads'); $('#adx').onclick = () => attCsv(rows, 'Attendance', st);
}
async function attPeople(render) {
  const st = S.cache.attP = Object.assign({ period: 'month' }, S.cache.attP || {}), [top, bind] = attTop('People', st, () => go('at_people'));
  render(top + '<div id="aout"><div class="loading"><span class="spin"></span></div></div>'); bind();
  let d, rows; try { [d, rows] = await Promise.all([api('api_people_summary', T({ p_from: st.from, p_to: st.to })), api('api_admin_report', T({ p_kind: 'attendance', p_from: st.from, p_to: st.to }))]); } catch (e) { if (e.message !== '__handled__') { $('#aout').innerHTML = ''; msg('rm', e.message); } return; }
  if (!$('#aout')) return;
  const ppl = d.people.filter(p => p.role === 'agent' || p.role === 'leader'), by = {}; rows.forEach(r => (by[r.agent] = by[r.agent] || []).push(r)); Object.values(by).forEach(g => g.sort((a, b) => String(b.date).localeCompare(String(a.date))));
  const sort = st.sort || 'late', key = { late: p => -(p.late_days * 10000 + (p.late_minutes || 0)), days: p => -p.days_worked, name: () => 0 }[sort];
  const list = [...ppl].sort((a, b) => key(a) - key(b) || a.full_name.localeCompare(b.full_name));
  const s = sumP(ppl);
  $('#aout').innerHTML = `<div class="hTiles">${aTile('team', 'People', ppl.length, `${ppl.filter(p => !p.days_worked).length} did not come at all`)}${aTile('hist', 'Days worked', s.days_worked, `${dt(st.from)} → ${dt(st.to)}`)}${aTile('out', 'Late days', s.late_days, `${s.late_minutes} min in total`)}${aTile('lock', 'Left early', rows.filter(r => r.left_early_minutes).length, `${rows.reduce((t, r) => t + (r.left_early_minutes || 0), 0)} min in total`)}</div>
  <div class="anSort" style="margin-bottom:10px"><span>Sort by:</span>${[['late', 'Most late'], ['days', 'Days worked'], ['name', 'Name']].map(([k, l]) => `<button data-as="${k}" class="${k === sort ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div class="row" style="align-items:center;gap:8px;margin-bottom:10px"><input id="apq" placeholder="Search name or team" style="flex:1;margin:0"><button class="btn sm ghost" id="apx" style="flex:0 0 auto">Download Excel</button></div>
  <div class="secs" id="aps">${list.map(p => { const g = by[p.full_name] || [], ea = g.filter(r => r.left_early_minutes).length;
    return sec('ap_' + p.id, null, `<span data-notr>${esc(p.full_name)}</span>`, `${pl(p.days_worked, 'day')} · ${p.late_days ? `<span class="y">${p.late_days} late (${p.late_minutes || 0} min)</span>` : '0 late'}${ea ? ` · ${ea} left early` : ''}`, `<div class="sub" style="margin:0 0 8px">Team <span data-notr>${esc(p.team || '—')}</span> · ${esc(ROLE_NAME[p.role] || '')}</div><div class="list">${g.map(r => `<div class="item hC"><div class="hCm"><div class="t">${dtw(r.date)}</div><div class="d">${r.location ? `<span data-notr>${esc(r.location)}</span> · ` : ''}In ${esc(r.check_in || '—')}${r.check_out ? ' · Out ' + esc(r.check_out) : ''}</div></div><div class="hCr">${r.late_minutes ? `<span class="badge b-late">Late ${r.late_minutes}m</span>` : '<span class="badge b-ok">On time</span>'}${r.left_early_minutes ? ` <span class="badge b-late">Left early ${r.left_early_minutes}m</span>` : ''}</div></div>`).join('') || '<div class="empty">No check-ins in this period.</div>'}</div><button class="btn sm ghost" data-ag="${p.id}" style="margin-top:10px">Open agent page</button>`, `data-x data-s="${esc((p.full_name + ' ' + (p.team || '')).toLowerCase())}"`); }).join('') || '<div class="card empty">No one yet.</div>'}</div>`;
  document.querySelectorAll('[data-as]').forEach(b => b.onclick = () => { st.sort = b.dataset.as; attPeople(render); });
  $('#apq').oninput = e => { const q = e.target.value.toLowerCase().trim(); document.querySelectorAll('#aps > details').forEach(x => x.classList.toggle('hide', !!q && !x.dataset.s.includes(q))); };
  $('#apx').onclick = () => attCsv(rows, 'Attendance', st); attOpen($('#aout'));
}
/* ============ ANALYSIS (managers) ============ */
async function mgrAnalysis(render) {
  const st = S.cache.an = Object.assign({ period: 'month', tab: 'overview' }, S.cache.an || {});
  if (st.period !== 'custom') [st.from, st.to] = repPeriod(st.period);
  const periods = [['today', 'Today'], ['week', 'Last 7 days'], ['month', 'This month'], ['lastmonth', 'Last month'], ['custom', 'Choose dates']];
  const tabs = [['overview', 'Overall'], ['areas', 'Areas'], ['leaders', 'Team leaders'], ['agents', 'Agents']];
  render(`<div class="rTop"><h1>Analysis</h1></div>
  <div class="perk">${periods.map(([k, l]) => `<button data-ap="${k}" class="${k === st.period ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div class="row ${st.period === 'custom' ? '' : 'hide'}" id="acus"><div><label>From</label><input id="af" type="date" value="${st.from}"></div><div><label>To</label><input id="at" type="date" value="${st.to}"></div></div>
  <div class="anTabs">${tabs.map(([k, l]) => `<button data-at="${k}" class="${k === st.tab ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div id="am" class="msg"></div><div id="aout"><div class="loading"><span class="spin"></span></div></div>`);
  document.querySelectorAll('[data-ap]').forEach(b => b.onclick = () => { st.period = b.dataset.ap; mgrAnalysis(render); });
  document.querySelectorAll('[data-at]').forEach(b => b.onclick = () => { st.tab = b.dataset.at; document.querySelectorAll('[data-at]').forEach(x => x.classList.toggle('on', x === b)); if (S.cache.anData) anDraw(st, S.cache.anData); });
  const cus = () => { if ($('#af').value && $('#at').value) { st.from = $('#af').value; st.to = $('#at').value; mgrAnalysis(render); } };
  $('#af').onchange = cus; $('#at').onchange = cus;
  let d;
  try { d = await api('api_analysis', T({ p_from: st.from, p_to: st.to })); }
  catch (e) { if (e.message !== '__handled__') { $('#aout').innerHTML = ''; msg('am', e.message); } return; }
  if (!$('#aout')) return;
  S.cache.anData = d; anDraw(st, d);
}
const anRate = (a, r) => a + r ? Math.round(a * 100 / (a + r)) : 0;
const anDelta = (cur, prev) => { if (!prev) return cur ? '<span class="dUp">new</span>' : '<span class="dNo">—</span>'; const p = Math.round((cur - prev) * 100 / prev); return p > 0 ? `<span class="dUp">▲ ${p}%</span>` : p < 0 ? `<span class="dDn">▼ ${-p}%</span>` : '<span class="dNo">= 0%</span>'; };
const anTgt = (approved, target, days) => { const t = Math.round((target || 0) * Math.min(days, 31) / 30); return t ? Math.round(approved * 100 / t) : null; };
const anBar = (v, max) => `<div class="anBar"><i style="width:${max ? Math.max(v ? 3 : 0, Math.round(v * 100 / max)) : 0}%"></i></div>`;
const anMix = o => { const tot = o.approved + o.rejected + o.pending + o.refused; if (!tot) return ''; const seg = (k, c) => o[k] ? `<i class="m-${k}" style="flex:${o[k]}" title="${c}: ${o[k]}"></i>` : '';
  return `<div class="anMix">${seg('approved', 'Approved')}${seg('pending', 'Pending')}${seg('rejected', 'Rejected')}${seg('refused', 'Refused')}</div>
  <div class="anLeg"><span><i class="m-approved"></i>Approved <b>${o.approved}</b></span><span><i class="m-pending"></i>Pending <b>${o.pending}</b></span><span><i class="m-rejected"></i>Rejected <b>${o.rejected}</b></span><span><i class="m-refused"></i>Refused <b>${o.refused}</b></span></div>`; };
function anDraw(st, d) {
  const out = $('#aout'); if (!out) return;
  const range = d.from === d.to ? dt(d.from) : `${dt(d.from)} → ${dt(d.to)}`, prevR = d.prev_from === d.prev_to ? dt(d.prev_from) : `${dt(d.prev_from)} → ${dt(d.prev_to)}`;
  const o = d.overall, at = d.attendance, rate = anRate(o.approved, o.rejected), tg = anTgt(o.approved, d.target, d.days);
  const head = `<div class="sub anRange">${range} · compared with ${prevR}</div>`;
  if (st.tab === 'overview') {
    const maxDay = Math.max(1, ...d.by_day.map(x => x.customers)), bestA = d.by_area.find(a => a.customers), bestL = d.by_leader.find(l => l.customers), bestP = d.by_agent.find(a => a.customers);
    out.innerHTML = `${head}
    <div class="hHero"><div class="hHi"><div class="ey"><span>Whole company</span></div><h1>Overall performance</h1>
      <div class="hTags"><span class="hTag">${svg('team')}${at.active_people} / ${d.people} people worked</span><span class="hTag">${svg('hist')}${at.late_days} late days</span></div></div>
      <div class="hGoal"><div class="ring big" style="--p:${Math.min(100, tg || 0)}"><b>${tg == null ? '—' : tg + '%'}</b></div><div><small>Of target</small><b><span class="y">${o.approved}</span> approved</b><span>target ${Math.round(d.target * Math.min(d.days, 31) / 30)} for this period</span></div></div></div>
    <div class="hTiles">${aTile('list', 'Customers', o.customers, anDelta(o.customers, o.prev_customers))}${aTile('check', 'Approved', o.approved, anDelta(o.approved, o.prev_approved))}${aTile('star', 'Approval rate', rate + '%', 'approved ÷ (approved + rejected)')}${aTile('hist', 'Late / left early', at.late_days, `of ${at.days} work days`)}</div>
    <div class="secs">${sec('an_mix', 'list', 'Customer results', `${o.approved} approved · ${o.rejected} rejected · ${o.pending} pending · ${o.refused} refused`, anMix(o) || '<div class="empty">No customers in this period.</div>')}
    ${d.by_day.length > 1 ? sec('an_days', 'hist', 'Customers per day', `about ${Math.round(o.customers / d.by_day.length)} a day`, `<div class="anDays">${d.by_day.map(x => `<div class="anD" tabindex="0"><div class="anDc"><i style="height:${Math.round(x.customers * 100 / maxDay)}%"><em style="height:${x.customers ? Math.round(x.approved * 100 / x.customers) : 0}%"></em></i></div><small>${new Date(x.date + 'T12:00:00').getDate()}</small><span class="anTip">${dt(x.date)} · ${x.customers} customers · ${x.approved} approved</span></div>`).join('')}</div>
      <div class="anLeg"><span><i class="m-total"></i>All customers</span><span><i class="m-approved"></i>Approved</span></div>`) : ''}
    ${sec('an_best', 'star', 'Best performers', bestP ? `<span data-notr>${esc(bestP.full_name)}</span> · ${bestA ? esc(bestA.city) : ''}` : '—', `<div class="hTiles three">${aTile('pin', 'Best area', bestA ? esc(bestA.city) : '—', bestA ? `${bestA.approved} approved` : '')}${aTile('star', 'Best team', bestL ? esc(bestL.team) : '—', bestL ? `${bestL.approved} approved` : '')}${aTile('user', 'Best agent', bestP ? `<span data-notr>${esc(bestP.full_name)}</span>` : '—', bestP ? `${bestP.approved} approved` : '')}</div>`)}</div>`;
  }
  if (st.tab === 'areas') {
    const max = Math.max(1, ...d.by_area.map(a => a.approved));
    out.innerHTML = `${head}<div class="secs">${d.by_area.map((a, i) => sec('ar_' + a.city, null, `<span class="rk">${i + 1}</span><span>${esc(a.city)}</span>`, `${a.approved} approved · ${anRate(a.approved, a.rejected)}% rate · ${a.customers} customers`, `<div class="sub" style="margin:0">${a.locations} locations · ${a.people} people worked</div>
      ${anBar(a.approved, max)}
      <div class="anNums"><div><small>Customers</small><b>${a.customers}</b></div><div><small>Approval rate</small><b>${anRate(a.approved, a.rejected)}%</b></div><div><small>Work days</small><b>${a.days}</b></div><div><small>Late days</small><b>${a.late_days}</b></div></div>
      ${anMix(a)}<div class="anVs">vs previous period: ${anDelta(a.approved, a.prev_approved)}</div>`)).join('')}</div>`;
  }
  if (st.tab === 'leaders') {
    const max = Math.max(1, ...d.by_leader.map(l => l.approved));
    out.innerHTML = `${head}<div class="secs">${d.by_leader.map((l, i) => { const tp = anTgt(l.approved, l.target, d.days);
      return sec('ld_' + l.team, null, `<span class="rk">${i + 1}</span><span data-notr>${esc(l.leader || l.team)}</span>`, `${l.approved} approved · ${anRate(l.approved, l.rejected)}% rate · Team <span data-notr>${esc(l.team)}</span>`, `<div class="sub" style="margin:0">Team <span data-notr>${esc(l.team)}</span> · ${pl(l.agents, 'agent')}</div>${anBar(l.approved, max)}
        <div class="anNums sm"><div><small>Approved</small><b>${l.approved}</b></div><div><small>Customers</small><b>${l.customers}</b></div><div><small>Rate</small><b>${anRate(l.approved, l.rejected)}%</b></div><div><small>Target</small><b>${tp == null ? '—' : tp + '%'}</b></div><div><small>Late days</small><b>${l.late_days}</b></div></div>
        ${l.leader_id ? `<button class="btn sm ghost anOpen" data-ag="${l.leader_id}">Open team leader page</button>` : ''}`); }).join('') || '<div class="card empty">No teams yet.</div>'}</div>`;
    bindPeople(out);
  }
  if (st.tab === 'agents') {
    const cities = [...new Set(d.by_agent.map(a => a.city).filter(Boolean))];
    const sorts = [['approved', 'Approved'], ['rate', 'Approval rate'], ['customers', 'Customers'], ['late', 'Late days']];
    st.sort = st.sort || 'approved';
    const key = { approved: a => [a.approved, a.approved + a.rejected], rate: a => [anRate(a.approved, a.rejected), a.approved], customers: a => [a.customers, a.approved], late: a => [a.late_days, a.late_minutes] }[st.sort];
    const list = [...d.by_agent].sort((x, y) => { const p = key(x), q = key(y); return q[0] - p[0] || q[1] - p[1] || x.full_name.localeCompare(y.full_name); });
    const max = Math.max(1, ...list.map(a => a.approved));
    out.innerHTML = `${head}<div class="card"><h2 class="hH">${svg('user')}Every agent <span class="cnt">${list.length}</span></h2>
      <div class="anSort">Sort by: ${sorts.map(([k, l]) => `<button data-as="${k}" class="${k === st.sort ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${chips('anc', [['all', 'All areas', list.length], ...cities.map(c => [c.toLowerCase().replace(/\W+/g, '-'), c, list.filter(a => a.city === c).length])])}
      <input id="anq" placeholder="Search name, team or team leader" style="margin-bottom:10px">
      <div class="secs" id="anl">${list.map((a, i) => { const tp = anTgt(a.approved, a.target, d.days);
        return sec('ag_' + a.id, null, `<span class="rk">${i + 1}</span><span data-notr>${esc(a.full_name)}</span>`, `${a.approved} approved · ${anRate(a.approved, a.rejected)}% rate${a.city ? ' · ' + esc(a.city) : ''}`, `
        <div class="d">${a.city ? esc(a.city) + ' · ' : ''}Team <span data-notr>${esc(a.team || '—')}</span>${a.leader ? ` · Leader <span data-notr>${esc(a.leader)}</span>` : ''}</div>${anBar(a.approved, max)}
        <div class="anNums sm"><div><small>Approved</small><b>${a.approved}</b></div><div><small>Customers</small><b>${a.customers}</b></div><div><small>Rate</small><b>${anRate(a.approved, a.rejected)}%</b></div><div><small>Target</small><b>${tp == null ? '—' : tp + '%'}</b></div><div><small>Days</small><b>${a.days}</b></div><div><small>Late</small><b>${a.late_days}</b></div></div>
        <button class="btn sm ghost anOpen" data-ag="${a.id}">Open agent page</button>`, `data-f="${(a.city || '').toLowerCase().replace(/\W+/g, '-')}" data-s="${esc((a.full_name + ' ' + (a.team || '') + ' ' + (a.leader || '')).toLowerCase())}"`); }).join('') || '<div class="empty">No agents yet.</div>'}</div>
      <button class="btn ghost hide" id="anm"></button></div>`;
    out.querySelectorAll('[data-as]').forEach(b => b.onclick = () => { st.sort = b.dataset.as; anDraw(st, d); });
    listFilter('#anl', '#anc', '#anq', '#anm', 25);
    bindPeople(out);
  }
}
async function mgrLocations(render) {
  const list = await api('api_admin_locations', T());
  const types = [...new Set(list.map(l => l.sales_type).filter(Boolean))];
  render(`<div class="rTop"><h1>Locations</h1><button class="btn sm" id="ln" style="width:auto">+ Add location</button></div>
  <div class="hTiles">${aTile('pin', 'All locations', list.length)}${aTile('check', 'Active', list.filter(l => l.active).length)}${aTile('globe', 'With mall outline', list.filter(l => l.area).length)}${aTile('out', 'Hidden', list.filter(l => !l.active).length)}</div>
  <div class="card">${chips('lfc', [['all', 'All', list.length], ...types.map(t => [t.toLowerCase().replace(/\W+/g, '-'), t, list.filter(l => l.sales_type === t).length]), ['hidden', 'Hidden', list.filter(l => !l.active).length]])}
  <input id="lq" placeholder="Search name, city or address" style="margin-bottom:10px">
  <div class="list" id="ll">${list.map(l => `<div class="item hC" data-f="${esc(String(l.sales_type || '').toLowerCase().replace(/\W+/g, '-'))}${l.active ? '' : ' hidden'}" data-s="${esc((l.name + ' ' + (l.city || '') + ' ' + (l.address || '') + ' ' + (l.sales_type || '')).toLowerCase())}"><span class="lIc">${svg('pin')}</span>
    <div class="hCm"><div class="t" data-notr>${esc(l.name)}</div><div class="d">${esc(l.sales_type)}${l.city ? ' · <span data-notr>' + esc(l.city) + '</span>' : ''} · ${l.area ? 'Mall outline ✓ (must be inside)' : l.latitude != null ? `GPS · ${l.radius_m} m` : 'No GPS check (any place)'}</div>${l.address ? `<div class="d" data-notr>${esc(l.address)}</div>` : ''}</div>
    <div class="hCr">${l.active ? '' : '<span class="badge b-muted">Hidden</span>'}<button class="btn sm ghost" data-l="${l.id}">Edit</button></div></div>`).join('') || '<div class="empty">No locations yet. Add the malls, branches and booths where agents check in.</div>'}</div>
  <button class="btn ghost hide" id="lmore"></button></div>`);
  { // group locations by city: one heading per city
    const card = $('#ll').closest('.card'), rows = [...card.querySelectorAll('#ll .item')], by = {};
    list.forEach((l, i) => { const k = l.active ? (l.city || '') : '__hidden'; (by[k] = by[k] || []).push([l, rows[i]]); });
    const keys = Object.keys(by).sort((x, y) => (x === '__hidden') - (y === '__hidden') || (x === '') - (y === '') || by[y].length - by[x].length || x.localeCompare(y));
    const t = document.createElement('div'); t.innerHTML = `<input id="lq2" placeholder="Search name, city or address" style="margin-bottom:10px"><div class="secs" id="lgs">${keys.map(k => { const g = by[k].map(x => x[0]);
      return sec('lc_' + k, k === '__hidden' ? 'out' : 'pin', k === '__hidden' ? 'Hidden' : k ? `<span data-notr>${esc(k)}</span>` : 'No city', `${pl(g.length, 'location')} · ${g.filter(l => l.area || l.latitude != null).length} with GPS${g.some(l => !l.area && l.latitude == null) ? ` · <span class="y">${g.filter(l => !l.area && l.latitude == null).length} without GPS</span>` : ''}`, '<div class="list"></div>'); }).join('')}</div>`;
    card.replaceWith(...t.childNodes);
    keys.forEach(k => { const box = document.querySelector(`[data-sec="lc_${CSS.escape(k)}"] .list`); by[k].forEach(([, r]) => box.appendChild(r)); });
    $('#lq2').oninput = e => { const q = e.target.value.toLowerCase().trim(); document.querySelectorAll('#lgs > details').forEach(d => { let any = false; d.querySelectorAll('[data-s]').forEach(r => { const ok = !q || r.dataset.s.includes(q); r.classList.toggle('hide', !ok); any = any || ok; }); d.classList.toggle('hide', !any); if (q) d.open = any; }); };
  }
  $('#ln').onclick = () => editLocation({});
  document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => editLocation(list.find(x => x.id === b.dataset.l)));
}
function parseMapLink(v) {
  const pats = [/!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/, /@(-?\d{1,3}\.\d+),\s*(-?\d{1,3}\.\d+)/, /[?&](?:q|query|ll|center|destination)=(-?\d{1,3}\.\d+)(?:,|%2C)\s*(-?\d{1,3}\.\d+)/i, /^\s*(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/];
  for (const re of pats) { const m = v.match(re); if (m) return [(+m[1]).toFixed(6), (+m[2]).toFixed(6)]; }
  return null;
}
function editLocation(l) {
  modal(`<h2>${l.id ? 'Edit location' : 'New location'}</h2><div id="lm2" class="msg"></div>
  <label>Name</label><input id="lname" value="${esc(l.name || '')}" placeholder="e.g. City Stars Mall">
  <div class="row"><div><label>City</label><input id="lcity" value="${esc(l.city || '')}" placeholder="e.g. Cairo"></div><div><label>Working hours</label><input id="lhours" value="${esc(l.hours || '')}"></div></div>
  <label>Address</label><input id="laddr" value="${esc(l.address || '')}">
  <label>Sales type</label><select id="ltype">${['Merchant', 'Booth'].map(t => `<option ${t === l.sales_type ? 'selected' : ''}>${t}</option>`).join('')}</select>
  <label>Google Maps link or coordinates</label><input id="lgm" placeholder="Paste a Google Maps link or 30.0733, 31.3459">
  <div class="row"><div><label>Latitude</label><input id="llat" inputmode="decimal" value="${l.latitude ?? ''}"></div><div><label>Longitude</label><input id="llng" inputmode="decimal" value="${l.longitude ?? ''}"></div></div>
  <button class="btn ghost" id="lhere">📍 Use my current location</button>
  <div class="sub" style="margin:8px 0 0">Tip: in Google Maps, long-press the place and copy the numbers. Leave both empty for no GPS check.</div>
  <label>Allowed distance (meters)</label><input id="lrad" type="number" value="${l.radius_m || 200}">
  <label style="display:flex;gap:8px;align-items:center;font-weight:500"><input id="lact" type="checkbox" style="width:auto" ${l.active === false ? '' : 'checked'}> Show to agents</label>
  ${l.area ? `<label style="display:flex;gap:8px;align-items:center;font-weight:500"><input id="larea" type="checkbox" style="width:auto" checked> Use the mall outline (agents must be inside the mall). Untick to use the distance above instead.</label>` : ''}
  <button class="btn" id="lsave">Save</button>${l.id ? '<button class="btn red" id="ldel">Delete location</button>' : ''}<button class="btn ghost" onclick="closeModal()">Cancel</button>`);
  if ($('#ldel')) $('#ldel').onclick = () => guard($('#ldel'), 'lm2', async () => { if (!confirm('Delete this location? Past attendance keeps its name. To just hide it from agents, untick "Show to agents".')) return; await api('api_admin_delete_location', T({ p_id: l.id })); closeModal(); toast('Deleted'); goMgr('locations'); });
  $('#lhere').onclick = () => busy($('#lhere'), async () => { const p = await getOnce(); if (!p) return msg('lm2', 'Could not get your location.'); $('#llat').value = p.lat.toFixed(6); $('#llng').value = p.lng.toFixed(6); msg('lm2', `Location set (accuracy ±${Math.round(p.acc || 0)} m).`, 'ok'); });
  $('#lgm').addEventListener('input', e => { const v = e.target.value.trim(); if (!v) return msg('lm2', ''); const c = parseMapLink(v);
    if (c) { $('#llat').value = c[0]; $('#llng').value = c[1]; msg('lm2', `Location set: ${c[0]}, ${c[1]}`, 'ok'); }
    else msg('lm2', /goo\.gl|maps\.app/.test(v) ? 'Short links cannot be read. In Google Maps, long-press the place, then copy the numbers shown at the top and paste them here.' : 'Could not find coordinates in this link.'); });
  $('#llat').addEventListener('input', e => { const m = e.target.value.match(/^\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*$/); if (m) { $('#llat').value = m[1]; $('#llng').value = m[2]; } });
  $('#lsave').onclick = () => guard($('#lsave'), 'lm2', async () => {
    const lat = $('#llat').value.trim(), lng = $('#llng').value.trim();
    await api('api_admin_save_location', T({ p_id: l.id || null, p_name: $('#lname').value, p_sales_type: $('#ltype').value, p_lat: lat === '' ? null : Number(lat), p_lng: lng === '' ? null : Number(lng), p_radius: Number($('#lrad').value) || 200, p_active: $('#lact').checked, p_city: $('#lcity').value, p_address: $('#laddr').value, p_hours: $('#lhours').value }));
    if (l.id && l.area && !$('#larea').checked) await api('api_admin_clear_area', T({ p_id: l.id }));
    closeModal(); toast('Saved ✓'); goMgr('locations');
  });
}
async function mgrSettings(render) {
  const s = await api('api_admin_settings', T({ p_updates: null }));
  const F = [['daily_target', 'Daily customer target per agent'], ['monthly_target', 'Default monthly target per agent (approved customers)'], ['late_grace_minutes', 'Late after (minutes past shift start)'], ['max_gps_accuracy_m', 'Reject GPS weaker than (meters)'], ['mall_edge_tolerance_m', 'Extra meters allowed at the mall edge (GPS error)'], ['permissions_per_month', 'Permissions allowed per month'], ['permission_max_hours', 'Max hours per permission'], ['annual_leave_days', 'Annual leave days for new agents'], ['session_days', 'Stay signed in (days)'], ['shift_hours', 'Shift length (hours)'], ['hourly_start', 'Send from (hour, 0–23)'], ['hourly_end', 'Send until (hour, 24 = 12 midnight)']];
  const on = k => s[k] !== 'false', chk = (id, k, t, d) => `<label class="sChk"><input id="${id}" data-f="${k}" type="checkbox" ${on(k) ? 'checked' : ''}><span>${t}${d ? `<small>${d}</small>` : ''}</span></label>`;
  let labels = {}; try { labels = JSON.parse(s.labels || '{}') || {}; } catch (e) {}
  const NAMES = [['Approved', 'مقبول'], ['Pending', 'قيد المراجعة'], ['Rejected', 'مرفوض'], ['Refused', 'رفض العميل'], ['Annual leave', 'إجازة سنوية'], ['Emergency leave', 'إجازة طارئة'], ['Sick leave', 'إجازة مرضية'], ['Permission (hours)', 'إذن (ساعات)']];
  const shifts = JSON.parse(s.shifts || '[]');
  const L = Object.fromEntries(F), fld = k => `<div class="sF"><label>${L[k]}</label><input data-k="${k}" type="number" inputmode="numeric" value="${esc(s[k])}"></div>`;
  const grp = (ic, t, keys, extra, sum) => sec('st_' + keys[0], ic, t, sum, `<div class="sGrid">${keys.map(fld).join('')}</div>${extra || ''}`);
  render(`<div class="rTop"><h1>Settings</h1></div><div class="sub" style="margin-top:-6px">Rules for the whole company</div><div id="xm" class="msg"></div>
  <div class="secs">${grp('star', 'Targets', ['daily_target', 'monthly_target'], '', `${esc(s.daily_target)} a day · ${esc(s.monthly_target)} a month`)}
  ${grp('pin', 'Check-in & lateness', ['late_grace_minutes', 'max_gps_accuracy_m', 'mall_edge_tolerance_m'], `<label class="sChk"><input id="xco" type="checkbox" ${s.checkout_requires_location === 'true' ? 'checked' : ''}><span>Agents must be at their location to check out</span></label>`, `Late after ${esc(s.late_grace_minutes)} min · GPS ${esc(s.max_gps_accuracy_m)} m`)}
  ${grp('leave', 'Leaves & permissions', ['annual_leave_days', 'permissions_per_month', 'permission_max_hours'], '', `${esc(s.annual_leave_days)} days a year · ${esc(s.permissions_per_month)} permissions a month`)}
  ${grp('lock', 'Sign-in', ['session_days'], '', `Stay signed in ${esc(s.session_days)} days`)}
  ${sec('st_checkout', 'check', 'Check-out & applications', `${on('checkout_photos_required') ? 'Photos on' : 'Photos off'} · ${on('feat_delivery') ? 'Hand-in on' : 'Hand-in off'}`, `
    ${chk('xf_ph', 'checkout_photos_required', 'Agents take 2 photos before check-out', 'The applications, and the applications in the Aramex envelope with the policy')}
    ${chk('xf_dl', 'feat_delivery', 'Agents hand in applications at check-out', 'They enter how many approved and rejected applications they hand in; the rest carries over')}
    <div class="sF" style="margin-top:10px"><label>Count applications to hand in from</label><input id="xds" type="date" value="${esc(s.delivery_start || '')}"></div>
    <button class="btn sm ghost" id="xdsT" style="margin-top:6px">Start counting from today</button>`)}
  ${sec('st_hourly', 'bell', 'Hourly report', on('feat_hourly') ? `On · ${esc(s.hourly_start)}:00 → ${String(s.hourly_end) === '24' ? '12 midnight' : esc(s.hourly_end) + ':00'}` : 'Off', `
    ${chk('xf_hr', 'feat_hourly', 'Send the hourly report to managers and admin')}<div class="sGrid">${['hourly_start', 'hourly_end'].map(fld).join('')}</div>`)}
  ${sec('st_feat', 'menu', 'Apps & features', 'Turn features on or off', `
    ${chk('xf_fg', 'feat_forgot', 'Forgot password', 'In the Agents, Team Leaders, Managers and Attendance apps (always on in the Admin app)')}
    ${chk('xf_s1', 'feat_signup_main', 'Create account in the Agents app')}
    ${chk('xf_s2', 'feat_signup_leaders', 'Create account in the Team Leaders app')}
    ${chk('xf_s3', 'feat_signup_managers', 'Create account in the Managers app')}`)}
  ${sec('st_names', 'edit', 'Names', 'Status and leave names in English and Arabic', `<div class="sub" style="margin:0 0 8px">Leave a box empty to keep the original name.</div>
    <div class="nmT"><div class="nmH"><span>Original</span><span>English</span><span>عربي</span></div>${NAMES.map(([k, a]) => `<div class="nmR" data-nm="${esc(k)}"><span data-notr>${esc(k)}</span><input class="nmE" dir="ltr" data-notr placeholder="${esc(k)}" value="${esc((labels[k] || {}).en || '')}"><input class="nmA" dir="rtl" placeholder="${esc(a)}" value="${esc((labels[k] || {}).ar || '')}"></div>`).join('')}</div>`)}
  ${sec('st_shifts', 'hist', 'Shifts', shifts.map(sh => `${esc(sh.name)} ${esc(sh.start)}`).join(' · ') || 'No shifts yet', `<div id="xs">${shifts.map(sh => `<div class="row shift"><div><label>Name</label><input class="sn" value="${esc(sh.name)}" placeholder="Name"></div><div><label>Starts at</label><input class="st" type="time" value="${esc(sh.start)}"></div><button class="btn sm ghost xdel" title="Remove shift" style="flex:0 0 auto;width:auto;align-self:flex-end;margin:0">✕</button></div>`).join('')}</div>
  <button class="btn sm ghost" id="xadd" style="margin-top:12px">+ Add shift</button><div class="sGrid" style="margin-top:12px">${fld('shift_hours')}</div>`)}</div>
  <button class="btn" id="xsave" style="margin-bottom:20px">Save Settings</button>`);
  $('#xadd').onclick = () => { const d = document.createElement('div'); d.className = 'row shift'; d.innerHTML = '<div><label>Name</label><input class="sn" placeholder="Name"></div><div><label>Starts at</label><input class="st" type="time"></div><button class="btn sm ghost xdel" title="Remove shift" style="flex:0 0 auto;width:auto;align-self:flex-end;margin:0">✕</button>'; $('#xs').appendChild(d); };
  $('#xdsT').onclick = () => { if (confirm(tr('Start counting from today? Applications from before today will no longer show as not handed in. Press Save Settings after this.'))) $('#xds').value = todayStr(); };
  $('#xs').addEventListener('click', ev => { const b = ev.target.closest('.xdel'); if (b) b.closest('.shift').remove(); });
  $('#xsave').onclick = () => guard($('#xsave'), 'xm', async () => {
    const up = {}; document.querySelectorAll('#app input[data-k]').forEach(i => { if (i.value === '' || Number(i.value) < 0) { const d = i.closest('details'); if (d) d.open = true; throw new Error('Please fill all numbers.'); } up[i.dataset.k] = String(i.value); });
    up.checkout_requires_location = $('#xco').checked ? 'true' : 'false';
    document.querySelectorAll('#app input[data-f]').forEach(i => { up[i.dataset.f] = i.checked ? 'true' : 'false'; });
    const hs = Number(up.hourly_start), he = Number(up.hourly_end), sh8 = Number(up.shift_hours);
    if (!(hs >= 0 && hs <= 23 && he >= 1 && he <= 24 && hs <= he)) { const dd = document.querySelector('[data-sec=st_hourly]'); if (dd) dd.open = true; throw new Error('Hourly report: “from” must be 0–23 and “until” 1–24, and from must not be after until.'); }
    if (!(sh8 >= 1 && sh8 <= 16)) throw new Error('Shift length must be between 1 and 16 hours.');
    if ($('#xds').value) up.delivery_start = $('#xds').value;
    const lb = {}; document.querySelectorAll('.nmR').forEach(r => { const en = r.querySelector('.nmE').value.trim(), ar = r.querySelector('.nmA').value.trim(); if (en || ar) lb[r.dataset.nm] = { en, ar }; });
    up.labels = JSON.stringify(lb);
    const sh = [...document.querySelectorAll('.shift')].map(r => ({ name: r.querySelector('.sn').value.trim(), start: r.querySelector('.st').value })).filter(x => x.name && x.start);
    if (!sh.length) throw new Error('Add at least one shift.');
    up.shifts = JSON.stringify(sh);
    await api('api_admin_settings', T({ p_updates: up })); S.cfg = await api('api_config', T()); await loadPub();
    msg('xm', 'Settings saved.', 'ok'); toast('Settings saved ✓'); window.scrollTo(0, 0);
  });
}

/* ============ ADMIN APP ============ */
const _go = go;
go = function (view, arg) {
  if (S.view && !/^a_(reports|locs|settings|activity|agent|backup)$/.test(S.view) && view !== S.view) S.prev = [S.view, S.cache.lastArg];
  S.cache.lastArg = arg; _go(view, arg);
};
function adminRender(withBack) {
  return inner => {
    $('#app').innerHTML = `<div class="wrap">${header(ATT_APP ? '' : `<span class="chip">${S.me.role === 'admin' ? 'Admin' : 'Team ' + esc(S.me.team || '')}</span>`)}${withBack ? '<button class="btn sm ghost" id="bk" style="margin-bottom:12px">← Back</button>' : ''}${inner}</div>`;
    if (withBack) $('#bk').onclick = () => S.prev ? go(S.prev[0], S.prev[1]) : go('a_more');
  };
}
const earlyBadge = (a, short) => a && a.early_minutes ? ` <span class="badge b-late">Left early ${a.early_minutes}${short ? 'm' : ' min'}</span>` : '';
// shift start + the shift length from Settings (9 hours by default), in the company time zone (whatever the phone's own zone is)
const shiftEnd = a => { if (!a || !a.shift_start) return null; const [h, m] = a.shift_start.split(':').map(Number);
  const u = new Date(`${a.work_date || todayStr()}T00:00:00Z`); u.setUTCHours(h, m + SHIFT_MIN(), 0, 0);
  const off = new Date(u.toLocaleString('en-US', { timeZone: TZ })) - new Date(u.toLocaleString('en-US', { timeZone: 'UTC' }));
  return new Date(u.getTime() - off); };
/* ---- shared: tile, chip filters + search + show-all for card lists ---- */
/* heading row with a short summary; tap to open the details (remembers what was open) */
const sec = (id, ic, title, sum, body, attrs = '') => `<details class="sec" data-sec="${id}" ${S.cache.open && S.cache.open[id] ? 'open' : ''} ${attrs}><summary>${ic ? `<span class="sxI">${svg(ic)}</span>` : ''}<span class="sxT"><b>${title}</b>${sum != null ? `<small>${sum}</small>` : ''}</span><span class="sxC">›</span></summary><div class="secB">${body}</div></details>`;
document.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('details[data-sec]')) { S.cache.open = S.cache.open || {}; S.cache.open[d.dataset.sec] = d.open; } }, true);
const aTile = (ic, label, val, sub) => `<div class="hT"><div class="hTi">${svg(ic)}</div><small>${label}</small><b>${val}</b>${sub ? `<span>${sub}</span>` : ''}</div>`;
const chips = (id, list) => `<div class="fChips" id="${id}">${list.map(([k, l, c], i) => `<button data-f="${k}" class="${i ? '' : 'on'}">${l}${c != null ? ` <b>${c}</b>` : ''}</button>`).join('')}</div>`;
function listFilter(listSel, chipSel, inputSel, moreSel, limit) {
  const st = { f: 'all', all: false };
  const run = () => { const q = inputSel && $(inputSel) ? $(inputSel).value.toLowerCase() : ''; let shown = 0, match = 0;
    document.querySelectorAll(listSel + ' [data-s]').forEach(r => { const ok = r.dataset.s.includes(q) && (st.f === 'all' || (r.dataset.f || '').split(' ').includes(st.f)); if (ok) match++; const vis = ok && (st.all || q || shown < limit); if (vis) shown++; r.classList.toggle('hide', !vis); });
    const mb = moreSel && $(moreSel); if (mb) { mb.classList.toggle('hide', st.all || !!q || match <= limit); mb.textContent = `Show all ${match}`; } };
  if (inputSel && $(inputSel)) $(inputSel).oninput = run;
  if (moreSel && $(moreSel)) $(moreSel).onclick = () => { st.all = true; run(); };
  document.querySelectorAll(chipSel + ' button').forEach(b => b.onclick = () => { st.f = b.dataset.f; st.all = false; document.querySelectorAll(chipSel + ' button').forEach(x => x.classList.toggle('on', x === b)); run(); });
  run();
}
function adminMore() {
  const admin = S.me.role === 'admin', m = S.me;
  const item = (k, ic, t, d) => `<button class="mItem" data-go="${k}"><span class="lIc">${svg(ic)}</span><span class="mTx"><b>${t}</b><small>${d}</small></span><span class="mGo">›</span></button>`;
  $('#app').innerHTML = `<div class="wrap">${header()}
  <div class="hHero pHero"><div class="pAv" data-notr>${esc(ini(m.full_name))}</div><div class="hHi"><div class="ey">${esc(ROLE_NAME[m.role] || m.role)}</div><h1 data-notr>${esc(m.full_name)}</h1><div class="hTags"><span class="hTag">${svg('mail')}<span data-notr>${esc(m.email)}</span></span></div></div></div>
  <h2 class="hH mH">${svg('list')}Reports & data</h2>
  <div class="mGrid">${item('a_anal', 'chart', 'Analysis', 'Overall, areas, team leaders and agents')}${item('a_reports', 'list', 'Reports', 'Performance, top 5, attendance, customers, leaves')}${admin ? item('a_backup', 'lock', 'Backup', 'Download everything to one Excel file') : ''}${admin ? item('a_activity', 'hist', 'Activity log', 'Who changed what, and when') : ''}</div>
  ${admin ? `<h2 class="hH mH">${svg('menu')}Company setup</h2><div class="mGrid">${item('a_locs', 'pin', 'Locations', 'Malls, booths and branches with GPS')}${item('a_settings', 'menu', 'Settings', 'Targets, shifts, late rule, permissions')}</div>` : ''}
  <h2 class="hH mH">${svg('user')}Account</h2>
  <div class="mGrid">${item('profile', 'user', 'My account', 'Language, password, sign out')}<a class="mItem" href="../"><span class="lIc">${svg('home')}</span><span class="mTx"><b>Agents app</b><small>Open TRU Finance (agents)</small></span><span class="mGo">›</span></a></div></div>`;
  document.querySelectorAll('[data-go]').forEach(x => x.onclick = () => go(x.dataset.go));
}
function createEmployee() {
  modal(`<h2>Add agent</h2><div class="sub">The account is active right away. Their first phone still needs your approval.</div><div id="cm2" class="msg"></div>
  <label>Full name</label><input id="nf"><label>Email</label><input id="ne" type="email" placeholder="name@example.com">
  <label>Mobile</label><input id="np" type="tel">
  <div class="row"><div><label>Team</label><input id="nt"></div><div><label>Role</label><select id="nr"><option value="agent">Agent</option><option value="leader">Team Leader</option><option value="manager">Sales Manager / Head of Sales</option><option value="admin">Admin</option></select></div></div>
  <label>Temporary password (8+)</label><input id="npw" value="${'Tru' + Math.floor(10000 + Math.random() * 89999) + '!'}">
  <button class="btn" id="nsave">Create account</button><button class="btn ghost" onclick="closeModal()">Cancel</button>`);
  $('#nsave').onclick = () => guard($('#nsave'), 'cm2', async () => {
    await api('api_admin_create_employee', T({ p_email: $('#ne').value, p_full_name: $('#nf').value, p_phone: $('#np').value, p_employee_code: null, p_team: $('#nt').value, p_role: $('#nr').value, p_password: $('#npw').value }));
    const info = `TRU Finance\nLink: ${location.origin + location.pathname.replace(/admin\/.*$/, '')}\nEmail: ${$('#ne').value.trim().toLowerCase()}\nPassword: ${$('#npw').value}`;
    modal(`<h2>Account created ✓</h2><div class="sub">Send this to the agent. Only you can change their password (Team → Edit).</div><textarea readonly style="min-height:110px">${esc(info)}</textarea><button class="btn" id="cp2">Copy</button><button class="btn ghost" id="cl2">Done</button>`);
    $('#cp2').onclick = () => { if (navigator.clipboard) navigator.clipboard.writeText(info).then(() => toast('Copied ✓'), () => toast('Select the text and copy it', 1)); };
    $('#cl2').onclick = () => { closeModal(); goMgr('team'); };
  });
}
/* ---- backup: all data to one Excel file (.xlsx built here, no extra library) ---- */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipFiles(files) {
  const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  for (const f of files) {
    const name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, 0, 2], [12, 33, 2], [14, crc, 4], [18, data.length, 4], [22, data.length, 4], [26, name.length, 2], [28, 0, 2]].forEach(([o, v, n]) => n === 4 ? h.setUint32(o, v, true) : h.setUint16(o, v, true));
    const c = new DataView(new ArrayBuffer(46));
    [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, 0, 2], [14, 33, 2], [16, crc, 4], [20, data.length, 4], [24, data.length, 4], [28, name.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, off, 4]].forEach(([o, v, n]) => n === 4 ? c.setUint32(o, v, true) : c.setUint16(o, v, true));
    parts.push(new Uint8Array(h.buffer), name, data); cen.push(new Uint8Array(c.buffer), name); off += 30 + name.length + data.length;
  }
  const cs = cen.reduce((a, x) => a + x.length, 0), e = new DataView(new ArrayBuffer(22));
  [[0, 0x06054b50, 4], [4, 0, 2], [6, 0, 2], [8, files.length, 2], [10, files.length, 2], [12, cs, 4], [16, off, 4], [20, 0, 2]].forEach(([o, v, n]) => n === 4 ? e.setUint32(o, v, true) : e.setUint16(o, v, true));
  return new Blob([...parts, ...cen, new Uint8Array(e.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
function xlsxBlob(sheets) { // [{name, rows:[{col:val}]}]
  const x = v => String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const colL = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const files = [], ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', rns = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  sheets.forEach((sh, si) => {
    const cols = sh.rows.length ? Object.keys(sh.rows[0]) : ['No data'];
    const cell = (v, r, c, st) => { const ref = colL(c) + r; if (v == null || v === '') return ''; if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${st}><v>${v}</v></c>`; if (typeof v === 'boolean') v = v ? 'Yes' : 'No'; return `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${x(v)}</t></is></c>`; };
    const w = cols.map(c => Math.min(48, Math.max(c.length, ...sh.rows.slice(0, 300).map(r => String(r[c] ?? '').length)) + 2));
    const body = [`<row r="1">${cols.map((c, i) => cell(c, 1, i, ' s="1"')).join('')}</row>`, ...sh.rows.map((r, ri) => `<row r="${ri + 2}">${cols.map((c, i) => cell(r[c], ri + 2, i, '')).join('')}</row>`)].join('');
    files.push({ name: `xl/worksheets/sheet${si + 1}.xml`, data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet ${ns}><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${w.map((v, i) => `<col min="${i + 1}" max="${i + 1}" width="${v}" customWidth="1"/>`).join('')}</cols><sheetData>${body}</sheetData>${sh.rows.length ? `<autoFilter ref="A1:${colL(cols.length - 1)}${sh.rows.length + 1}"/>` : ''}</worksheet>` });
  });
  files.unshift(
    { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` },
    { name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: 'xl/workbook.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook ${ns} ${rns}><sheets>${sheets.map((sh, i) => `<sheet name="${x(sh.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { name: 'xl/styles.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet ${ns}><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF061B3A"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFD21C"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>` });
  return zipFiles(files);
}
const GAS_BACKUP = "// TRU Finance \u2013 automatic monthly backup to Google Drive\n// Run \"setup\" once. After that it runs by itself on the 1st of every month.\nconst TRU_URL = 'https://hsxjcmoocmbubjazoosz.supabase.co/rest/v1/rpc/api_backup_auto';\nconst TRU_APIKEY = '__APIKEY__';\nconst TRU_KEY = '__KEY__';\nconst TRU_FOLDER = 'TRU Backups';\n\nfunction setup() {\n  ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'backupNow'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });\n  ScriptApp.newTrigger('backupNow').timeBased().onMonthDay(1).atHour(7).inTimezone('Africa/Cairo').create();\n  backupNow();\n}\n\nfunction truCall_(part, from, to) {\n  const r = UrlFetchApp.fetch(TRU_URL, { method: 'post', contentType: 'application/json', headers: { apikey: TRU_APIKEY },\n    payload: JSON.stringify({ p_key: TRU_KEY, p_part: part, p_from: from || null, p_to: to || null }), muteHttpExceptions: true });\n  if (r.getResponseCode() !== 200) throw new Error('TRU backup failed: ' + r.getContentText());\n  return JSON.parse(r.getContentText());\n}\n\nfunction backupNow() {\n  const info = truCall_('start');\n  const ymd = function (x) { return Utilities.formatDate(x, 'UTC', 'yyyy-MM-dd'); };\n  const att = [], cus = [], lv = [];\n  let d = new Date(info.first_date.slice(0, 7) + '-01T12:00:00Z');\n  while (ymd(d) <= info.today) {\n    const a = ymd(d), b = ymd(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 12)));\n    Array.prototype.push.apply(att, truCall_('attendance', a, b));\n    Array.prototype.push.apply(cus, truCall_('customers', a, b));\n    Array.prototype.push.apply(lv, truCall_('leaves', a, b));\n    d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1, 12));\n  }\n  const sheets = [['Employees', truCall_('employees')], ['Attendance', att], ['Customers', cus], ['Leaves', lv], ['Locations', truCall_('locations')], ['Settings', truCall_('settings')]];\n  const ss = SpreadsheetApp.create('TRU Backup ' + info.today);\n  sheets.forEach(function (s, i) {\n    const name = s[0], rows = s[1];\n    const sh = i === 0 ? ss.getSheets()[0].setName(name) : ss.insertSheet(name);\n    const cols = rows.length ? Object.keys(rows[0]) : ['No data'];\n    const values = [cols].concat(rows.map(function (r) { return cols.map(function (c) { const v = r[c]; return v === null || v === undefined ? '' : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : v; }); }));\n    if (values.length > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), values.length - sh.getMaxRows());\n    if (cols.length > sh.getMaxColumns()) sh.insertColumnsAfter(sh.getMaxColumns(), cols.length - sh.getMaxColumns());\n    cols.forEach(function (c, j) { if (/Mobile|Employee ID|Phone/.test(c)) sh.getRange(1, j + 1, values.length, 1).setNumberFormat('@'); });\n    sh.getRange(1, 1, values.length, cols.length).setValues(values);\n    sh.getRange(1, 1, 1, cols.length).setFontWeight('bold').setBackground('#FFD21C').setFontColor('#061B3A');\n    sh.setFrozenRows(1);\n    if (rows.length) sh.getRange(1, 1, values.length, cols.length).createFilter();\n  });\n  const it = DriveApp.getFoldersByName(TRU_FOLDER), folder = it.hasNext() ? it.next() : DriveApp.createFolder(TRU_FOLDER);\n  DriveApp.getFileById(ss.getId()).moveTo(folder);\n  Logger.log('Backup saved: ' + ss.getUrl());\n}\n";
function autoBackupBox(st) {
  return `<div class="card"><h2 class="hH">${svg('globe')}Automatic backup to Google Drive</h2>
  ${st.on ? `<div class="msg show info" style="margin:0 0 10px">On · set up ${dt(st.created_at)}${st.last_run_at ? ` · last backup ${dt(st.last_run_at)} ${tm(st.last_run_at)}` : ' · waiting for the first backup'}</div>` : '<div class="sub" style="margin:0 0 6px">Off. Set it up once and a full backup is saved in your Google Drive on the 1st of every month.</div>'}
  <button class="btn ${st.on ? 'ghost' : ''}" id="abNew">${st.on ? 'Set up again (new key)' : 'Set up automatic backup'}</button>${st.on ? '<button class="btn ghost" id="abOff">Turn off</button>' : ''}</div>`;
}
function bindAutoBackup(st) {
  if ($('#abOff')) $('#abOff').onclick = () => guard($('#abOff'), 'bm', async () => { if (!confirm('Turn off the automatic backup? The Google script will stop working.')) return; await api('api_admin_backup_key', T({ p_action: 'off' })); toast('Turned off'); go('a_backup'); });
  $('#abNew').onclick = () => guard($('#abNew'), 'bm', async () => {
    if (st.on && !confirm('Make a new key? The old Google script stops working until you paste the new one.')) return;
    const k = await api('api_admin_backup_key', T({ p_action: 'new' }));
    const code = GAS_BACKUP.replace('__APIKEY__', API_KEY).replace('__KEY__', k.key);
    modal(`<h2>Automatic backup – 4 steps</h2><div class="sub">Do this once, on a computer.</div>
    <div class="list">${[['1', 'Open script.google.com and sign in with the Google account that should keep the backups. Click “New project”.'], ['2', 'Delete what is there, then paste the script below (press Copy).'], ['3', 'Click Save, choose “setup” in the list at the top, then click Run.'], ['4', 'Click “Review permissions”, choose your account, then “Advanced” → “Go to project” → “Allow”.']].map(([n, t]) => `<div class="item"><div class="av sm ld" style="width:30px;height:30px;font-size:13px">${n}</div><div style="flex:1">${t}</div></div>`).join('')}</div>
    <textarea readonly data-notr style="min-height:140px;font-family:monospace;font-size:11px;direction:ltr">${esc(code)}</textarea>
    <button class="btn" id="abCopy">Copy script</button>
    <div class="sub" style="margin:10px 0 0">Done: the first backup is saved right away in the “TRU Backups” folder in Google Drive, then on the 1st of every month at 7 AM. The key is shown only now. Keep the script private.</div>
    <button class="btn ghost" id="abDone">Close</button>`);
    $('#abCopy').onclick = () => { if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => toast('Copied ✓'), () => toast('Select the text and copy it', 1)); };
    $('#abDone').onclick = () => { closeModal(); go('a_backup'); };
  });
}
async function adminBackup(render) {
  if (!isAdmin()) return go('a_more');
  const last = store('TRU_LAST_BACKUP'), ab = await api('api_admin_backup_key', T({ p_action: 'status' }));
  render(`<div class="rTop"><h1>Backup</h1></div><div class="sub" style="margin-top:-6px">Download a full copy of all your data in one Excel file.</div>
  <div class="card"><h2 class="hH">${svg('list')}What's inside</h2><div class="list">
    ${[['Employees', 'Everyone, roles, teams, targets, leave balances'], ['Attendance', 'Every check-in and check-out with location and lateness'], ['Customers', 'Every customer with mobile, status and notes'], ['Leaves', 'All leave and permission requests and decisions'], ['Locations', 'Malls, booths and branches with GPS'], ['Settings', 'Targets, shifts and rules']].map(([t, d]) => `<div class="item hC"><span class="lIc">${svg('check')}</span><div class="hCm"><div class="t">${t}</div><div class="d">${d}</div></div></div>`).join('')}
  </div><div class="sub" style="margin:12px 0 0">One sheet for each. Medical report photos stay safe in file storage and are not inside this file.</div></div>
  <div class="card"><div id="bm" class="msg"></div>${last ? `<div class="sub" style="margin:0 0 4px">Last backup on this device: <b class="y">${dt(last)}</b></div>` : ''}
  <button class="btn" id="bgo">Download backup (Excel)</button><div class="sub" id="bst" style="margin:10px 0 0;text-align:center"></div>
  <div class="sub" style="margin:10px 0 0">Tip: download a backup once a month and keep it in Google Drive.</div></div>
  ${autoBackupBox(ab)}`);
  bindAutoBackup(ab);
  $('#bgo').onclick = () => guard($('#bgo'), 'bm', async () => {
    const st = t => { const e = $('#bst'); if (e) e.textContent = t; };
    st('Preparing…');
    const info = await api('api_admin_backup', T({ p_part: 'start', p_from: null, p_to: null }));
    const part = (k, f, t) => api('api_admin_backup', T({ p_part: k, p_from: f || null, p_to: t || null }));
    const months = []; let d = new Date(info.first_date.slice(0, 7) + '-01T12:00:00'); const end = info.today;
    while (d.toLocaleDateString('en-CA') <= end) { const a = d.toLocaleDateString('en-CA'), b = new Date(d.getFullYear(), d.getMonth() + 1, 0, 12).toLocaleDateString('en-CA'); months.push([a, b]); d = new Date(d.getFullYear(), d.getMonth() + 1, 1, 12); }
    const data = { attendance: [], customers: [], leaves: [] };
    let n = 0;
    for (const [a, b] of months) {
      n++; st(`Downloading month ${n} of ${months.length}…`);
      const [x, y, z] = await Promise.all([part('attendance', a, b), part('customers', a, b), part('leaves', a, b)]);
      data.attendance.push(...x); data.customers.push(...y); data.leaves.push(...z);
    }
    st('Building Excel file…');
    const [emp, loc, set] = await Promise.all([part('employees'), part('locations'), part('settings')]);
    const blob = xlsxBlob([{ name: 'Employees', rows: emp }, { name: 'Attendance', rows: data.attendance }, { name: 'Customers', rows: data.customers }, { name: 'Leaves', rows: data.leaves }, { name: 'Locations', rows: loc }, { name: 'Settings', rows: set }]);
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `TRU-Backup-${todayStr()}.xlsx`; document.body.appendChild(a); a.click(); a.remove();
    store('TRU_LAST_BACKUP', todayStr());
    st(`Done ✓ ${emp.length} employees · ${data.attendance.length} attendance days · ${data.customers.length} customers · ${data.leaves.length} leaves`);
    toast('Backup downloaded ✓');
  });
}
// Managers choose which team leader an agent works under (the agent joins that leader's team).
async function leaderPicker(e, again) {
  const box = document.createElement('div'); box.className = 'card';
  box.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  $('#aMonth').before(box);
  try {
    const ls = await api('api_leaders', T());
    const norm = x => String(x || '').toLowerCase().trim(), cur = ls.find(l => norm(l.team) === norm(e.team));
    box.innerHTML = `<div class="pRow"><span class="lIc">${svg('user')}</span><div class="pRm"><b>Team leader</b><small>${cur ? `<span data-notr>${esc(cur.full_name)}</span> · Team <span data-notr>${esc(cur.team)}</span>` : 'No team leader yet'}</small></div></div>
      <div class="row" style="margin-top:10px;align-items:flex-end"><div style="flex:3"><label>Change team leader</label><select id="tlSel"><option value="">Choose…</option>${ls.map(l => `<option value="${l.id}" ${cur && cur.id === l.id ? 'selected' : ''} data-notr>${esc(l.full_name)} — ${esc(l.team)}</option>`).join('')}</select></div>
      <button class="btn" id="tlSave" style="flex:1">Save</button></div>`;
    $('#tlSave').onclick = () => busy($('#tlSave'), async () => {
      const v = $('#tlSel').value; if (!v) return toast('Choose a team leader.', 1);
      if (cur && v === cur.id) return toast('Already under this team leader.');
      try { const r = await api('api_set_team_leader', T({ p_agent: e.id, p_leader: v })); toast(`Now under ${r.leader} ✓`); again(); } catch (err) { if (err.message !== '__handled__') toast(err.message, 1); }
    });
  } catch (err) { box.remove(); }
}
async function adminAgent(render, id, month) {
  month = month || S.cache.agentMonth || todayStr().slice(0, 7);
  const d = await api('api_admin_agent', T({ p_id: id, p_month: month + '-01' }));
  const e = d.employee, t = d.totals, tab = (d.can_edit || ['day', 'att', 'cus', 'lv'].includes(S.cache.agentTab)) && S.cache.agentTab || 'day';
  const months = []; const now = new Date(todayStr() + 'T12:00:00'); for (let i = 0; i < 12; i++) { const m = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push(m.toLocaleDateString('en-CA').slice(0, 7)); }
  const att = d.attendance.map(a => `<tr><td>${dayName(a.work_date)} ${dt(a.work_date)}</td><td>${esc(a.shift)}</td><td>${esc(a.location_name || '—')}</td><td>${tm(a.check_in_at)}</td><td>${tm(a.check_out_at)}</td><td>${a.late_minutes ? `<span class="badge b-late">${a.late_minutes}m</span>` : a.early_minutes ? '' : '<span class="badge b-ok">On time</span>'}${earlyBadge(a, 1)}${a.work_date === todayStr() && a.check_out_at ? ` <button class="btn sm green" data-reo="${a.id}">Reopen day</button>` : ''}${a.photos ? ` <button class="btn sm ghost" data-cph="${a.id}" data-day="${a.work_date}">📷 Photos</button>` : ''}${a.deliv_approved != null ? ` <span class="badge b-ok">Handed in ${a.deliv_approved}✓ ${a.deliv_rejected}✗</span>` : ''}</td><td class="y">${a.sales}</td><td>${d.can_edit ? `<button class="btn sm ghost" data-ea="${a.id}">Edit</button>` : ''}</td></tr>`).join('');
  const cus = d.customers.map(c => `<tr><td>${dt(c.sale_date)} ${tm(c.created_at)}</td><td><b>${esc(c.customer_name)}</b></td><td>${esc(c.phone || '')}</td><td>${badge(c.status)}</td><td>${esc(c.notes || '')}</td><td>${d.can_edit ? `<button class="btn sm ghost" data-ec="${c.id}">Edit</button>` : ''}</td></tr>`).join('');
  const lv = d.leaves.map(l => `<div class="item"><div><div class="t">${esc(l.leave_type)} ${l.leave_type === 'Permission' ? `· ${hm(l.from_time)}–${hm(l.to_time)}` : `· ${l.days} days`}</div><div class="d">${dt(l.start_date)}${l.end_date !== l.start_date ? ' → ' + dt(l.end_date) : ''}${l.reason ? ' · “' + esc(l.reason) + '”' : ''}${l.has_report ? ` · <button class="link" style="width:auto;margin:0" data-rep="${l.id}">medical report</button>` : ''}</div></div><div class="row" style="flex:0 0 auto;min-width:0;gap:6px;align-items:center">${badge(l.status)}${d.can_edit ? `<button class="btn sm ghost" data-el="${l.id}">Change</button>` : ''}</div></div>`).join('');
  const dev = d.devices.map(v => `<div class="item"><div><div class="t">${esc(v.label || 'Device')}</div><div class="d">Added ${dt(v.created_at)}</div></div><div class="row" style="flex:0 0 auto;min-width:0;gap:6px;align-items:center">${badge(v.status)}${v.status !== 'approved' ? `<button class="btn sm green" data-dv="${v.id}" data-act="approve">Approve</button>` : `<button class="btn sm ghost" data-dv="${v.id}" data-act="block">Block</button>`}<button class="btn sm ghost" data-dv="${v.id}" data-act="remove">Remove</button></div></div>`).join('');
  render(`<div class="card"><div class="row" style="align-items:center"><div style="flex:3"><h1 data-notr>${esc(e.full_name)}</h1><div class="sub" style="margin:0">${esc(e.email)} · ${esc(e.phone || 'no mobile')}<br>${esc(ROLE_NAME[e.role] || e.role)} · Team ${esc(e.team || '—')} · ${e.status === 'active' ? '<span class="badge b-ok">Active</span>' : '<span class="badge b-bad">Disabled</span>'} · Leave balance ${esc(e.annual_balance)}</div></div>${d.can_edit ? '<button class="btn sm ghost" id="aEdit" style="flex:0 0 auto">Edit profile</button>' : ''}</div></div>
  <select id="aMonth" style="margin-bottom:12px">${months.map(m => `<option value="${m}" ${m === month ? 'selected' : ''}>${new Date(m + '-01T12:00:00').toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' })}</option>`).join('')}</select>
  <div class="grid"><div class="stat y"><small>Days worked</small><b>${t.days}</b></div><div class="stat"><small>Late days</small><b>${t.late_days} <span class="muted" style="font-size:14px">· ${t.late_minutes} min</span></b></div><div class="stat"><small>Applications</small><b>${t.sales}</b></div>${t.approved != null ? `<div class="stat"><small>Target · achieved</small><b>${t.approved} <span class="muted" style="font-size:14px">/ ${t.target ?? '—'}</span></b>${t.target ? `<div class="bar"><i style="width:${Math.min(100, Math.round(t.approved / t.target * 100))}%"></i></div><div class="muted" style="font-size:12px;margin-top:6px">${Math.round(t.approved / t.target * 100)}% achieved</div>` : ''}</div>` : ''}</div>
  ${t.approved != null ? statusBoxes(t, 'Customers this month') : ''}
  ${d.delivery && FEAT('delivery') ? dlCard(d.delivery) : ''}
  <div class="tabs">${(d.can_edit ? [['day', 'Day report'], ['att', 'Attendance'], ['cus', 'Customers'], ['lv', 'Leaves'], ['dev', 'Devices']] : [['day', 'Day report'], ['att', 'Attendance'], ['cus', 'Customers'], ['lv', 'Leaves']]).map(([k, l]) => `<button data-at="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div id="agDay" class="${tab === 'day' ? '' : 'hide'}"></div>
  <div class="card ${tab === 'att' ? '' : 'hide'}"><div class="row" style="align-items:center"><h2 style="flex:2;margin:0">Attendance</h2>${d.can_edit ? '<button class="btn sm" id="aAdd" style="flex:0 0 auto">+ Add day</button>' : ''}</div><div class="tbl" style="margin-top:10px"><table><thead><tr><th>Date</th><th>Shift</th><th>Location</th><th>In</th><th>Out</th><th>Status</th><th>Apps</th><th></th></tr></thead><tbody>${att || '<tr><td colspan="8" class="muted center">No attendance this month.</td></tr>'}</tbody></table></div></div>
  <div class="card ${tab === 'cus' ? '' : 'hide'}"><h2>Customers</h2><div class="tbl"><table><thead><tr><th>Date</th><th>Name</th><th>Mobile</th><th>Status</th><th>Notes</th><th></th></tr></thead><tbody>${cus || '<tr><td colspan="6" class="muted center">No customers this month.</td></tr>'}</tbody></table></div></div>
  <div class="card ${tab === 'lv' ? '' : 'hide'}"><h2>Leaves & permissions</h2><div class="list">${lv || '<div class="muted center">No requests.</div>'}</div></div>
  <div class="card ${tab === 'dev' ? '' : 'hide'}"><h2>Devices</h2><div class="list">${dev || '<div class="muted center">No devices yet.</div>'}</div></div>`);
  const again = () => S.view === 'a_agent' ? go('a_agent', id) : go('mgr', 'agent:' + id);
  $('#aMonth').onchange = ev => { S.cache.agentMonth = ev.target.value; again(); };
  if (e.role === 'agent' && ['manager', 'admin'].includes(S.me.role)) leaderPicker(e, again);
  document.querySelectorAll('[data-reo]').forEach(b => b.onclick = () => busy(b, async () => {
    if (!confirm('Reopen today for this agent? They can add customers and check out again.')) return;
    try { await api('api_reopen_day', T({ p_id: b.dataset.reo, p_approve: true })); toast('Day reopened ✓'); again(); } catch (err) { if (err.message !== '__handled__') toast(err.message, 1); }
  }));
  document.querySelectorAll('[data-cph]').forEach(b => b.onclick = () => showCheckoutPhotos(b.dataset.cph, e.full_name, b.dataset.day));
  const tdy = d.attendance.find(a => a.work_date === todayStr() && a.check_out_at && a.reopen_requested_at);
  if (tdy) { const bx = document.createElement('div'); bx.className = 'msg show info'; bx.innerHTML = `This agent checked out at ${tm(tdy.check_out_at)} and asks to reopen today. <button class="btn sm green" data-reo2="${tdy.id}" style="margin-inline-start:8px">Reopen day</button>`; $('#aMonth').before(bx);
    bx.querySelector('[data-reo2]').onclick = ev => busy(ev.target, async () => { try { await api('api_reopen_day', T({ p_id: tdy.id, p_approve: true })); toast('Day reopened ✓'); again(); } catch (err) { if (err.message !== '__handled__') toast(err.message, 1); } }); }
  document.querySelectorAll('[data-at]').forEach(b => b.onclick = () => { S.cache.agentTab = b.dataset.at; again(); });
  if (tab === 'day') dayReport('agDay', id, S.cache.dayDate);
  if ($('#aEdit')) $('#aEdit').onclick = () => editEmployee(Object.assign({}, e, { devices: d.devices.filter(v => v.status === 'approved').length }));
  if ($('#aAdd')) $('#aAdd').onclick = () => editAttendance({ employee_id: id }, again);
  document.querySelectorAll('[data-ea]').forEach(b => b.onclick = () => editAttendance(d.attendance.find(a => a.id === b.dataset.ea), again));
  document.querySelectorAll('[data-ec]').forEach(b => b.onclick = () => editCustomer(d.customers.find(c => c.id === b.dataset.ec), again));
  document.querySelectorAll('[data-el]').forEach(b => b.onclick = () => editLeave(d.leaves.find(l => l.id === b.dataset.el), again));
  document.querySelectorAll('[data-dv]').forEach(b => b.onclick = () => busy(b, async () => {
    if (b.dataset.act === 'remove' && !confirm('Remove this device? The agent will need approval again to use it.')) return;
    try { await api('api_admin_device', T({ p_id: b.dataset.dv, p_action: b.dataset.act })); toast('Done ✓'); again(); } catch (err) { if (err.message !== '__handled__') toast(err.message, 1); }
  }));
  document.querySelectorAll('[data-rep]').forEach(b => b.onclick = () => showReport(b.dataset.rep));
  if (e.role === 'leader' && e.team) {
    const box = document.createElement('div'); box.innerHTML = '<div class="loading"><span class="spin"></span></div>';
    $('.tabs').before(box);
    const f = month + '-01', last = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0, 12).toLocaleDateString('en-CA'), to = last > todayStr() ? todayStr() : last;
    api('api_people_summary', T({ p_from: f, p_to: to < f ? f : to })).then(r => { box.innerHTML = teamCard(e.team, r.people.filter(p => p.team === e.team), 'His team this month'); bindPeople(box); }).catch(() => box.remove());
  }
}
async function showReport(leaveId) {
  try {
    modal('<h2>Medical report</h2><div class="loading"><span class="spin"></span></div>');
    const f = await medFn({ action: 'view', leave_id: leaveId });
    const src = f.url || `data:${f.mime_type};base64,${f.data_base64}`;
    if (!$('.modalBg')) return;
    modal(`<h2>Medical report</h2>${(f.mime_type || '').startsWith('image/') ? `<img src="${esc(src)}" style="width:100%;border-radius:12px" alt="">` : `<a class="btn" href="${esc(src)}" target="_blank" rel="noopener" download="${esc(f.file_name || 'report.pdf')}">Open ${esc(f.file_name || 'file')}</a>`}<button class="btn ghost" onclick="closeModal()">Close</button>`);
  } catch (e) { if (e.message !== '__handled__') toast(e.message, 1); }
}
async function editAttendance(a, done) {
  const locs = await api('api_admin_locations', T());
  const local = v => v ? new Date(v).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ }) : '';
  modal(`<h2>${a.id ? 'Fix attendance' : 'Add attendance day'}</h2><div id="am2" class="msg"></div>
  <label>Date</label><input id="ad" type="date" value="${a.work_date || todayStr()}">
  <div class="row"><div><label>Shift</label><select id="as">${(S.cfg.shifts || []).map(s => `<option ${s.name === a.shift ? 'selected' : ''} value="${esc(s.name)}">${esc(s.name)} (${esc(s.start)})</option>`).join('')}</select></div>
  <div><label>Location</label><select id="al"><option value="">—</option>${locs.map(l => `<option value="${l.id}" ${l.id === a.location_id ? 'selected' : ''}>${esc(l.name)} · ${esc(l.sales_type)}</option>`).join('')}</select></div></div>
  <div class="row"><div><label>Check-in</label><input id="ai" type="time" value="${local(a.check_in_at)}"></div><div><label>Check-out</label><input id="ao" type="time" value="${local(a.check_out_at)}"></div></div>
  <label>Late minutes</label><input id="alt" type="number" min="0" value="${a.id ? a.late_minutes : ''}" placeholder="Empty = calculate from check-in time">
  <button class="btn" id="asave">Save</button>${a.id ? '<button class="btn red" id="adel">Delete this day</button>' : ''}<button class="btn ghost" onclick="closeModal()">Cancel</button>`);
  $('#asave').onclick = () => guard($('#asave'), 'am2', async () => {
    await api('api_admin_save_attendance', T({ p_id: a.id || null, p_employee_id: a.employee_id || null, p_date: $('#ad').value, p_shift: $('#as').value, p_location_id: $('#al').value || null, p_in: $('#ai').value, p_out: $('#ao').value, p_late: $('#alt').value === '' ? null : Number($('#alt').value) }));
    closeModal(); toast('Saved ✓'); done();
  });
  if ($('#adel')) $('#adel').onclick = () => guard($('#adel'), 'am2', async () => { if (!confirm('Delete this attendance day? Customers stay saved.')) return; await api('api_admin_delete_attendance', T({ p_id: a.id })); closeModal(); toast('Deleted'); done(); });
}
function editCustomer(c, done) {
  modal(`<h2>Edit customer</h2><div class="sub">${dt(c.sale_date)} ${tm(c.created_at)}${c.agent ? ' · by ' + esc(c.agent) : ''}</div><div id="xm2" class="msg"></div>
  <label>Customer name</label><input id="xn" value="${esc(c.customer_name)}">
  <label>Mobile</label><input id="xp" value="${esc(c.phone || '')}">
  <label>Status</label>${stPick('xs', c.status)}
  <label id="xxl">Notes (optional)</label><input id="xx" value="${esc(c.notes || '')}">
  <button class="btn" id="xsave">Save</button><button class="btn red" id="xdel">Delete customer</button><button class="btn ghost" onclick="closeModal()">Cancel</button>`);
  stWatch('xs', 'xxl');
  $('#xsave').onclick = () => guard($('#xsave'), 'xm2', async () => {
    await api('api_admin_save_customer', T({ p_id: c.id, p_name: $('#xn').value, p_phone: $('#xp').value, p_status: stVal('xs', 'xx'), p_notes: $('#xx').value}));
    closeModal(); toast('Saved ✓'); done();
  });
  $('#xdel').onclick = () => guard($('#xdel'), 'xm2', async () => { if (!confirm('Delete this customer?')) return; await api('api_admin_delete_customer', T({ p_id: c.id })); closeModal(); toast('Deleted'); done(); });
}
function editLeave(l, done) {
  modal(`<h2>${esc(l.leave_type)} request</h2><div class="sub">${dt(l.start_date)}${l.end_date !== l.start_date ? ' → ' + dt(l.end_date) : ''} · now ${esc(l.status)}</div><div id="lm3" class="msg"></div>
  <label>Status</label><select id="ls">${['pending', 'approved', 'rejected'].map(s => `<option ${s === l.status ? 'selected' : ''} value="${s}">${s[0].toUpperCase() + s.slice(1)}</option>`).join('')}</select>
  <label>Note to agent</label><input id="ln2" value="${esc(l.review_note || '')}">
  <div class="sub" style="margin:8px 0 0">Annual leave balance is adjusted automatically.</div>
  <button class="btn" id="lsv">Save</button><button class="btn red" id="ldl">Delete request</button><button class="btn ghost" onclick="closeModal()">Cancel</button>`);
  $('#lsv').onclick = () => guard($('#lsv'), 'lm3', async () => { await api('api_admin_set_leave', T({ p_id: l.id, p_status: $('#ls').value, p_note: $('#ln2').value })); closeModal(); toast('Saved ✓'); done(); });
  $('#ldl').onclick = () => guard($('#ldl'), 'lm3', async () => { if (!confirm('Delete this request?')) return; await api('api_admin_delete_leave', T({ p_id: l.id })); closeModal(); toast('Deleted'); done(); });
}
async function adminCustomers(render, f) {
  f = f || S.cache.custFilter || { from: todayStr(), to: todayStr(), q: '' }; S.cache.custFilter = f;
  const rows = await api('api_admin_customers', T({ p_from: f.from, p_to: f.to, p_q: f.q }));
  const c = k => rows.filter(r => r.status === k).length;
  render(`<div class="rTop"><h1>Customers</h1></div><div class="sub" style="margin-top:-6px">Search, fix or delete any customer record</div>
  <div class="card"><div class="cFlt"><div><label>From</label><input id="cf" type="date" value="${f.from}"></div><div><label>To</label><input id="ct" type="date" value="${f.to}"></div><div class="cQ"><label>Search</label><input id="cq" value="${esc(f.q)}" placeholder="Name, mobile, agent"></div><button class="btn" id="cgo">Search</button></div></div>
  <div class="hTiles">${aTile('list', 'Customers', rows.length + (rows.length === 5000 ? '+' : ''), rows.length === 5000 ? 'latest 5000 · use Reports → Excel for all' : `${dt(f.from)} → ${dt(f.to)}`)}${aTile('check', 'Approved', c('approved'), `${pctOf(c('approved'), rows.length)}%`)}${aTile('hist', 'Pending', c('pending'))}${aTile('out', 'Rejected · Refused', `${c('rejected')} · ${c('refused')}`)}</div>
  <div class="card">${chips('cfc', [['all', 'All', rows.length], ['approved', 'Approved', c('approved')], ['pending', 'Pending', c('pending')], ['rejected', 'Rejected', c('rejected')], ['refused', 'Refused', c('refused')]])}
  <input id="cq2" placeholder="Filter this list" style="margin-bottom:10px">
  <div class="list" id="cl">${rows.map(r => `<div class="item hC" data-f="${esc(r.status)}" data-s="${esc((r.customer_name + ' ' + (r.phone || '') + ' ' + (r.agent || '') + ' ' + (r.team || '') + ' ' + (r.notes || '')).toLowerCase())}"><div class="av sm" data-notr>${esc(ini(r.customer_name))}</div>
    <div class="hCm"><div class="t" data-notr>${esc(r.customer_name)}</div><div class="d"><span data-notr>${esc(r.phone || '')}</span> · ${dt(r.sale_date)} ${tm(r.created_at)}</div><div class="d">by <span data-notr>${esc(r.agent)}</span>${r.team ? ' · Team ' + esc(r.team) : ''}${r.notes ? ` · “<span data-notr>${esc(r.notes)}</span>”` : ''}</div></div>
    <div class="hCr">${badge(r.status)}<button class="btn sm ghost" data-ec="${r.id}">Edit</button></div></div>`).join('') || '<div class="empty">No customers found.</div>'}</div>
  <button class="btn ghost hide" id="cmore"></button></div>`);
  listFilter('#cl', '#cfc', '#cq2', '#cmore', 30);
  const run = () => { S.cache.custFilter = { from: $('#cf').value, to: $('#ct').value, q: $('#cq').value.trim() }; go('a_data'); };
  $('#cgo').onclick = run; $('#cq').onkeydown = e => { if (e.key === 'Enter') run(); };
  document.querySelectorAll('[data-ec]').forEach(b => b.onclick = () => editCustomer(rows.find(c => c.id === b.dataset.ec), () => go('a_data')));
}
async function adminActivity(render) {
  const rows = await api('api_admin_activity', T());
  const names = { create_employee: 'Added account', delete_employee: 'Deleted account', device_approve: 'Approved device', device_block: 'Blocked device', device_remove: 'Removed device', add_attendance: 'Added attendance', edit_attendance: 'Fixed attendance', delete_attendance: 'Deleted attendance', edit_customer: 'Edited customer', delete_customer: 'Deleted customer', leave_approved: 'Approved leave', leave_rejected: 'Rejected leave', leave_pending: 'Reset leave to pending', delete_leave: 'Deleted leave', delete_location: 'Deleted location', team_leader_changed: 'Changed team leader', day_reopened: 'Reopened day', reopen_refused: 'Refused to reopen day', account_approved: 'Approved account', account_rejected: 'Rejected account', device_approved: 'Approved device', device_rejected: 'Rejected device', email_changed: 'Changed email', test_account_changed: 'Changed test account', outline_removed: 'Removed mall outline' };
  const grp = a => /reopen/.test(a) ? 'att' : /leave/.test(a) ? 'leave' : /device/.test(a) ? 'device' : /customer/.test(a) ? 'customer' : /attendance/.test(a) ? 'att' : 'people';
  const ic = { leave: 'leave', device: 'device', customer: 'list', att: 'hist', people: 'user' };
  const days = []; rows.forEach(r => { const d = String(r.at).slice(0, 10); if (!days.length || days[days.length - 1][0] !== d) days.push([d, []]); days[days.length - 1][1].push(r); });
  render(`<div class="rTop"><h1>Activity log</h1></div><div class="sub" style="margin-top:-6px">Last 200 changes made by managers and the admin</div>
  <div class="card">${chips('acf', [['all', 'All', rows.length], ['leave', 'Leaves'], ['customer', 'Customers'], ['att', 'Attendance'], ['device', 'Devices'], ['people', 'People']])}
  <input id="aq" placeholder="Search name or action" style="margin-bottom:10px"><div id="al">
  ${days.map(([d, list]) => `<div class="aDay">${dayName(d)} ${dt(d)}</div><div class="list">${list.map(r => { const g = grp(r.action), det = r.details ? Object.entries(r.details).filter(([, v]) => v != null && v !== '').map(([k, v]) => k.replace(/_/g, ' ') + ': ' + v).join(' · ') : '';
    return `<div class="item hC" data-f="${g}" data-s="${esc(((names[r.action] || r.action) + ' ' + (r.by || '') + ' ' + det).toLowerCase())}"><span class="lIc">${svg(ic[g])}</span><div class="hCm"><div class="t">${esc(names[r.action] || r.action)}</div><div class="d">by <span data-notr>${esc(r.by || '—')}</span> · ${tm(r.at)}${det ? ` · <span data-notr>${esc(det)}</span>` : ''}</div></div></div>`; }).join('')}</div>`).join('') || '<div class="empty">No changes yet.</div>'}
  </div><button class="btn ghost hide" id="amore"></button></div>`);
  listFilter('#al', '#acf', '#aq', '#amore', 40);
  document.querySelectorAll('#al .aDay').forEach(h => { const l = h.nextElementSibling; const sync = () => h.classList.toggle('hide', ![...l.children].some(c => !c.classList.contains('hide'))); new MutationObserver(sync).observe(l, { subtree: true, attributes: true, attributeFilter: ['class'] }); sync(); });
}

/* ============ AUTO UPDATE ============ */
// When a new version is published, phones that still run an old copy refresh themselves.
async function checkUpdate() {
  try {
    const r = await fetch(BASE + 'version.json?t=' + Date.now(), { cache: 'no-store' }); const v = (await r.json()).v;
    if (v && v !== APP_VERSION && sessionStorage.getItem('TRU_UPD') !== v) {
      sessionStorage.setItem('TRU_UPD', v);
      await Promise.all(['app.js', 'i18n.js', 'app.css', ''].map(f => fetch(BASE + f, { cache: 'reload' }).catch(() => {})));
      const u = new URL(location.href); u.searchParams.set('u', v); location.replace(u.href); // new address = never the saved old page
    }
  } catch (e) {}
}
(() => { const u = new URL(location.href); if (u.searchParams.has('u')) { u.searchParams.delete('u'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } })();
checkUpdate(); document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });

/* ============ START ============ */
window.addEventListener('pageshow', e => { if (e.persisted && S.token) go(S.view || 'today'); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.token && S.view === 'a_home' && !$('.modalBg')) go('a_home'); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.token && S.view === 'mgr' && (S.cache.mgrTab || 'overview') === 'overview' && !$('.modalBg')) go('mgr', 'overview'); });
boot();
// keep approvals in step between admin, managers and leaders: refresh when the app comes back and every minute
const apprView = () => S.token && (S.view === 'a_appr' || (S.view === 'mgr' && S.cache.mgrTab === 'approvals'));
const apprBusy = () => $('.modalBg') || (document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) || document.querySelector('button[disabled]');
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && apprView() && !apprBusy()) goMgr('approvals'); });
setInterval(() => { if (!document.hidden && apprView() && !apprBusy()) goMgr('approvals'); }, 60000);

/* navy header band: ends just under the page title */
(() => {
  let q = 0;
  const fit = () => { q = 0; const t = document.querySelector('.top'); if (!t) return document.body.style.setProperty('--hb', '0px'); let h = document.querySelector('.top ~ h1, .top ~ * h1'); document.querySelectorAll('h1.onNavy').forEach(x => x !== h && x.classList.remove('onNavy'));
    if (h && h.getBoundingClientRect().top - t.getBoundingClientRect().bottom > 120) h = null; if (h) h.classList.add('onNavy'); document.querySelectorAll('.navEnd').forEach(x => x.classList.remove('navEnd'));
    const e = h && h.nextElementSibling && h.nextElementSibling.classList.contains('sub') ? h.nextElementSibling : h; if (e) e.classList.add('navEnd');
    const b = (e || t).getBoundingClientRect().bottom + scrollY + 20; document.body.style.setProperty('--hb', Math.round(b) + 'px'); };
  new MutationObserver(() => { if (!q) q = requestAnimationFrame(fit); }).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener('resize', fit);
})();

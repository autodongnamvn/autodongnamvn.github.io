// Quản lý công việc Auto Đông Nam – giao diện (bản 2: bố cục mới + Lịch)
import {
  STATUS, FREQ, ROLE, DOW, today, addDays, diffDays, fmtDM, fmtDow, weekStart, fmtTime, parse, ymd,
  isOpen, isLate, progress, dueLabel, viewersOf, nextDue, tplSchedule, dueInstance, initials, colorFor,
} from './model.js';

let store, CFG;
const S = {
  auth: null, me: null, denied: false, booting: true,
  users: new Map(), depts: [], projects: [], templates: [], notis: [],
  src: {}, tasks: new Map(),
  route: { name: 'home' }, base: '#/home',
  mineTab: 'lam', mineShowDone: false, who: '',
  cal: { month: today().slice(0, 7), day: today(), scope: 'mine' },
  deptSel: '', sheet: null, log: [], logFor: null,
};
const unsubs = [];
let routeUnsubs = [];
const isDesk = () => window.matchMedia('(min-width:1024px)').matches;

// ---------- tiện ích ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = s => document.querySelector(s);
const U = email => S.users.get(email) || { email, name: email ? email.split('@')[0] : '—', dept: '' };
const nm = email => U(email).name;
const isAdmin = () => S.me?.role === 'admin';
const isMgr = () => S.me?.role === 'manager' || isAdmin();
const myDept = () => S.me?.dept || '';
const me = () => S.me?.email;
const allTasks = () => [...S.tasks.values()];
const byDue = (a, b) => (a.due || '9999') < (b.due || '9999') ? -1 : (a.due || '9999') > (b.due || '9999') ? 1 : 0;
const deptOf = email => U(email).dept || '';
const short = d => (d || '').replace('Phòng ', '');

function av(email, cls = '') {
  const u = U(email);
  return `<span class="av ${cls}" style="background-color:${colorFor(email)}" title="${esc(u.name)}">${esc(initials(u.name))}</span>`;
}
const ICON = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
  cal: '<rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M8 3v3M16 3v3"/>',
  inbox: '<path d="M3 13h5l1.5 3h5L16 13h5"/><path d="M5 5h14l2 8v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5z"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18.5 14a6 6 0 0 1 3 6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  next: '<path d="M9 18l6-6-6-6"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  more: '<circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/>',
  tick: '<path d="M5 12l5 5 9-10"/>',
  task: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  clip: '<path d="M21 11.5l-8.6 8.6a5 5 0 0 1-7.1-7.1l8.6-8.6a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3.6-3.6a4 4 0 0 0-5.7-5.7L12 6.3M14 10a4 4 0 0 0-5.7 0l-3.6 3.6a4 4 0 0 0 5.7 5.7L12 17.7"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
};
const ic = (k, s = 20, w = 2) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;

function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
}
async function guard(fn, okMsg) {
  try { const r = await fn(); if (okMsg) toast(okMsg); return r; }
  catch (e) { console.error(e); toast('Lỗi: ' + (e.code === 'permission-denied' ? 'không có quyền thao tác này' : (e.message || e))); }
}

// ---------- định tuyến ----------
const ALIAS = { giao: ['viec', null, 'giao'], tb: ['xuly'], duyet: ['xuly'], mine: ['viec'] };
function parseHash() {
  let [name = 'home', id] = location.hash.replace(/^#\/?/, '').split('/');
  name = name || 'home';
  if (name === 'viec' && id) return { name: 't', id };
  if (ALIAS[name]) { const [n, , tab] = ALIAS[name]; if (tab) S.mineTab = tab; return { name: n }; }
  return { name, id };
}
function go(hash) { if (location.hash !== hash) location.hash = hash; else onRoute(); }
function onRoute() {
  S.route = parseHash();
  if (S.route.name !== 't') S.base = '#/' + S.route.name + (S.route.id ? '/' + S.route.id : '');
  routeUnsubs.forEach(u => u()); routeUnsubs = [];
  delete S.src.proj; delete S.src.one; delete S.src.subs; S.log = []; S.logFor = null;
  const base = S.route.name === 't' ? S.base : location.hash;
  const pm = base.match(/^#\/duan\/(.+)$/);
  if (pm && isAdmin()) routeUnsubs.push(store.watch({ col: 'tasks', where: [['projectId', '==', pm[1]]] }, d => setSrc('proj', d)));
  if (S.route.name === 't' && S.route.id) {
    const id = S.route.id;
    routeUnsubs.push(store.watch({ doc: `tasks/${id}` }, d => setSrc('one', d ? [d] : [])));
    if (isAdmin()) routeUnsubs.push(store.watch({ col: 'tasks', where: [['parentId', '==', id]] }, d => setSrc('subs', d)));
    routeUnsubs.push(store.watch({ col: `tasks/${id}/log`, order: ['at', 'asc'] }, d => { S.log = d; S.logFor = id; render(); }));
  }
  if (S.route.name === 'baocao' && isMgr()) {
    const spec = isAdmin() ? { col: 'tasks', where: [['status', '==', 'done']] } : { col: 'tasks', where: [['ownerDept', '==', myDept()]] };
    routeUnsubs.push(store.watch(spec, d => { S.rep = d; render(); }));
  }
  if (S.route.name !== 't' || !isDesk()) window.scrollTo(0, 0);
  const p = $('.panel'); if (p) p.scrollTop = 0;
  render();
}
const openTask = id => go('#/t/' + id);
function closeTask() { go(S.base || '#/home'); }

// ---------- dữ liệu ----------
function setSrc(key, docs) {
  S.src[key] = docs;
  const m = new Map();
  for (const k of Object.keys(S.src)) for (const d of S.src[k]) m.set(d.id, d);
  S.tasks = m;
  render();
}
function startData() {
  const email = me();
  unsubs.push(store.watch({ col: 'users' }, d => { S.users = new Map(d.map(u => [u.id, { ...u, email: u.id }])); render(); }));
  unsubs.push(store.watch({ doc: 'meta/config' }, d => { S.depts = d?.depts || []; render(); }));
  unsubs.push(store.watch({ col: 'projects' }, d => { S.projects = d; render(); }));
  unsubs.push(store.watch({ col: 'templates' }, d => { S.templates = d; render(); }));
  unsubs.push(store.watch({ col: 'notis', where: [['to', '==', email]] }, d => { S.notis = d.sort((a, b) => b.at - a.at); render(); }));
  unsubs.push(store.watch({ col: 'tasks', where: [['act', 'array-contains', email]] }, d => setSrc('mine', d)));
  if (isAdmin()) unsubs.push(store.watch({ col: 'tasks', where: [['arch', '==', false]] }, d => setSrc('all', d)));
  else if (myDept()) unsubs.push(store.watch({ col: 'tasks', where: [['actDept', 'array-contains', myDept()]] }, d => setSrc('dept', d)));
}
function stopData() { unsubs.splice(0).forEach(u => u()); routeUnsubs.forEach(u => u()); routeUnsubs = []; S.src = {}; S.tasks = new Map(); }

// ---------- phân loại ----------
const mine = () => allTasks().filter(t => t.owner === me());
const given = () => allTasks().filter(t => t.assigner === me() && t.owner !== me());
const watching = () => allTasks().filter(t => (t.watchers || []).includes(me()) && t.owner !== me() && t.assigner !== me());
const waitReview = () => allTasks().filter(t => t.status === 'review' && t.assigner === me() && t.owner !== me());
const waitAccept = () => allTasks().filter(t => t.owner === me() && t.accept === 'pending' && isOpen(t));
const waitDecide = () => given().filter(t => isOpen(t) && (t.accept === 'proposed' || t.accept === 'rejected'));
const inboxCount = () => waitReview().length + waitAccept().length + waitDecide().length;
const unread = () => S.notis.filter(n => !n.read).length;
const projName = id => S.projects.find(p => p.id === id)?.name || '';

// Nhóm theo mốc thời gian
function buckets(list) {
  const T = today(), T1 = addDays(T, 1), we = addDays(weekStart(T), 6);
  const B = [
    { k: 'late', t: 'Quá hạn', tone: 'bad', f: t => isLate(t) },
    { k: 'rev', t: 'Đang chờ duyệt', tone: 'warn', f: t => t.status === 'review' },
    { k: 'today', t: 'Hôm nay', tone: 'warn', f: t => t.due === T },
    { k: 'tmr', t: 'Ngày mai', tone: 'nav', f: t => t.due === T1 },
    { k: 'week', t: 'Trong tuần này', tone: 'nav', f: t => t.due > T1 && t.due <= we },
    { k: 'later', t: 'Sau đó', tone: 'mute', f: t => t.due > we },
    { k: 'none', t: 'Chưa đặt hạn', tone: 'mute', f: t => !t.due },
  ];
  const used = new Set();
  return B.map(b => {
    const items = list.filter(t => !used.has(t.id) && b.f(t)).sort(byDue);
    items.forEach(t => used.add(t.id));
    return { ...b, items };
  }).filter(b => b.items.length);
}

// ============ RENDER ============
let raf = 0;
function render() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); }

function draw() {
  const root = $('#root');
  if (S.booting) { root.innerHTML = `<div class="loading">Đang mở Quản lý công việc…</div>`; return; }
  if (!S.auth) { root.innerHTML = loginView(); return; }
  if (S.denied) { root.innerHTML = deniedView(); return; }
  if (!S.me) { root.innerHTML = `<div class="loading">Đang tải…</div>`; return; }
  const keep = {}; root.querySelectorAll('[id^="in-"]').forEach(el => { if (el.value) keep[el.id] = el.value; });
  const focusId = document.activeElement?.id;
  const y = window.scrollY, py = $('.panel')?.scrollTop || 0;
  const r = S.route.name, desk = isDesk();
  const viewName = r === 't' ? (S.base.replace(/^#\//, '').split('/')[0] || 'home') : r;
  const viewId = r === 't' ? S.base.split('/')[2] : S.route.id;
  let mainHtml;
  if (r === 't' && !desk) mainHtml = taskView(S.route.id);
  else mainHtml = pageView(viewName, viewId);
  const panel = r === 't' && desk ? `<section class="panel">${taskView(S.route.id)}</section>` : '';
  root.innerHTML = `<div class="shell ${panel ? 'has-panel' : ''}">${sideNav(viewName)}<div class="main">${mainHtml}</div>${panel}</div>`
    + (r === 't' && !desk ? '' : navBar(viewName))
    + (store.mode === 'demo' ? `<button class="demo-flag" data-a="demo-switch">BẢN DÙNG THỬ · đổi người</button>` : '');
  for (const [id, v] of Object.entries(keep)) { const el = document.getElementById(id); if (el && !el.value) el.value = v; }
  if (focusId) { const el = document.getElementById(focusId); if (el) { el.focus(); if (el.setSelectionRange && el.value) el.setSelectionRange(el.value.length, el.value.length); } }
  window.scrollTo(0, y); const p = $('.panel'); if (p) p.scrollTop = py;
}
function pageView(name, id) {
  switch (name) {
    case 'home': return homeView();
    case 'viec': return mineView();
    case 'lich': return calView();
    case 'xuly': return inboxView();
    case 'duan': return id ? projectView(id) : projectsView();
    case 'mau': return templatesView();
    case 'phong': return deptView();
    case 'baocao': return reportView();
    case 'admin': return adminView();
    default: return homeView();
  }
}

// ---------- điều hướng ----------
function sideNav(cur) {
  const it = (route, icon, label, n = 0, red = false) => `<button class="nav-i ${cur === route ? 'on' : ''}" data-a="go" data-h="#/${route}">${ic(icon, 19)}<span>${label}</span>${n ? `<span class="n ${red ? 'r' : ''}">${n}</span>` : ''}</button>`;
  const late = mine().filter(t => isLate(t)).length;
  return `<aside class="side" aria-label="Menu chính">
    <div class="brand"><img src="${CFG.ICON || '../icon-192.png'}" alt=""><b>Quản lý công việc<small>Auto Đông Nam</small></b></div>
    <button class="create" data-a="create">${ic('plus', 18, 2.6)} Tạo mới</button>
    ${it('home', 'home', 'Tổng quan')}
    ${it('viec', 'list', 'Việc của tôi', late, true)}
    ${it('lich', 'cal', 'Lịch')}
    ${it('xuly', 'inbox', 'Cần xử lý', inboxCount() + unread(), true)}
    <div class="grp">Tổ chức</div>
    ${it('duan', 'folder', 'Dự án', myProjects().filter(p => p.status !== 'closed').length)}
    ${it('mau', 'repeat', 'Việc định kỳ')}
    ${myDept() || isAdmin() ? it('phong', 'users', isAdmin() ? 'Phòng ban' : 'Phòng của tôi') : ''}
    ${isMgr() ? it('baocao', 'chart', 'Báo cáo') : ''}
    ${isAdmin() ? it('admin', 'gear', 'Quản trị') : ''}
    <button class="me" data-a="menu">${av(me(), 'lg')}<span><b>${esc(S.me.name)}</b><small>${esc(short(S.me.dept))} · ${ROLE[S.me.role]}</small></span></button>
  </aside>`;
}
function navBar(cur) {
  const b = (route, icon, label, badge = 0) => `<button data-a="go" data-h="#/${route}" class="${cur === route ? 'on' : ''}"><span class="ic">${ic(icon, 22)}</span>${label}${badge ? `<span class="badge">${badge}</span>` : ''}</button>`;
  return `<nav class="bn" aria-label="Điều hướng chính">${b('home', 'home', 'Tổng quan')}${b('viec', 'list', 'Việc tôi')}<button class="plus" aria-label="Tạo mới" data-a="create">${ic('plus', 24, 2.6)}</button>${b('lich', 'cal', 'Lịch')}${b('xuly', 'inbox', 'Cần xử lý', inboxCount() + unread())}</nav>`;
}
function pageHead({ title, sub = '', actions = '', tabs = '', back = '' }) {
  return `<header class="ph"><div class="wrap"><div class="ph-row">
    ${back ? `<button class="ibtn ghost" data-a="go" data-h="${back}" aria-label="Quay lại">${ic('back', 20, 2.4)}</button>` : `<button class="m-only av" style="background-color:${colorFor(me())};border:0;width:34px;height:34px;border-radius:17px" data-a="menu" aria-label="Tài khoản">${esc(initials(S.me.name))}</button>`}
    <div class="ph-t"><h1>${title}</h1>${sub ? `<small>${sub}</small>` : ''}</div>${actions}</div>
    ${tabs ? `<div class="tabs" role="tablist">${tabs}</div>` : '<div class="ph-pad"></div>'}</div></header>`;
}
const tabBtn = (act, val, cur, label, n = null) => `<button class="tab ${cur === val ? 'on' : ''}" role="tab" aria-selected="${cur === val}" data-a="${act}" data-v="${val}">${label}${n != null ? `<span class="n">${n}</span>` : ''}</button>`;

// ---- dòng việc ----
function dueChip(t) {
  if (t.status === 'done') return `<span class="due d-ok">Xong</span>`;
  if (t.accept === 'pending') return `<span class="due d-pink">Chờ nhận</span>`;
  if (t.accept === 'proposed') return `<span class="due d-pink">Xin dời hạn</span>`;
  if (t.accept === 'rejected') return `<span class="due d-bad">Bị từ chối</span>`;
  if (t.status === 'review') return `<span class="due d-warn">Chờ duyệt</span>`;
  const dl = dueLabel(t);
  return `<span class="due d-${dl.tone === 'bad' ? 'bad' : dl.tone === 'warn' ? 'warn' : 'mute'}">${esc(dl.text)}</span>`;
}
function stIcon(t) {
  const c = t.status === 'done' ? 'done' : t.status === 'review' ? 'rev' : isLate(t) ? 'bad' : t.status === 'doing' ? 'doing' : '';
  return `<span class="st ${c}">${t.status === 'done' ? ic('tick', 12, 3.4) : ''}</span>`;
}
function taskRow(t, opt = {}) {
  const parent = t.parentId ? S.tasks.get(t.parentId) : null;
  const sub = t.subTotal ? `${t.subDone || 0}/${t.subTotal} việc con` : t.checklist?.length ? `${t.checklist.filter(c => c.d).length}/${t.checklist.length}` : '';
  const who = opt.who === 'owner' ? t.owner : opt.who === 'assigner' ? t.assigner : null;
  const meta = [
    who ? `${av(who, 'xs')}<span>${esc(nm(who))}</span>` : '',
    parent ? `<span class="ell">↳ ${esc(parent.title)}</span>` : t.projectId ? `<span class="ell">${ic('folder', 12)} ${esc(projName(t.projectId))}</span>` : '',
    t.templateId ? `<span>${ic('repeat', 12)} Định kỳ</span>` : '',
    sub ? `<span>${sub}</span>` : '',
    opt.extra ? `<span class="ell">${esc(opt.extra)}</span>` : '',
  ].filter(Boolean).join('<span class="dot"></span>');
  const sel = S.route.name === 't' && S.route.id === t.id ? 'sel' : '';
  return `<button class="row ${sel}" data-a="open" data-id="${t.id}">${stIcon(t)}<span class="main-c"><span class="ttl ${t.status === 'done' ? 'done' : ''}">${esc(t.title)}</span>${meta ? `<span class="meta">${meta}</span>` : ''}</span><span class="side-c">${dueChip(t)}</span></button>`;
}
const listBox = (rows, empty) => rows.length ? `<div class="list">${rows.join('')}</div>` : `<div class="empty">${empty}</div>`;
function group(b, opt) {
  return `<div class="sec"><h2 class="tone-${b.tone}">${esc(b.t)}</h2><span class="cnt">${b.items.length}</span></div><div class="list">${b.items.map(t => taskRow(t, opt)).join('')}</div>`;
}

// ---------- Tổng quan ----------
function homeView() {
  const T = today(), my = mine(), open = my.filter(isOpen);
  const late = open.filter(t => isLate(t));
  const tod = open.filter(t => t.due === T && t.status !== 'review');
  const we = addDays(weekStart(T), 6);
  const week = open.filter(t => t.due && t.due > T && t.due <= we);
  const inbox = inboxCount();
  const h = new Date().getHours();
  const hello = h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  const stat = (c, n, label, sub, hash) => `<button class="stat" style="--c:${c}" data-a="go" data-h="${hash}"><span>${label}</span><b>${n}</b><small>${sub}</small></button>`;
  const focus = [...late, ...tod].sort((a, b) => (isLate(b) - isLate(a)) || byDue(a, b));
  const inboxRows = [
    ...waitAccept().map(t => taskRow(t, { who: 'assigner', extra: 'chờ bạn tiếp nhận · bấm để xem' })),
    ...waitReview().map(t => taskRow(t, { who: 'owner', extra: 'đã báo xong' })),
    ...waitDecide().map(t => taskRow(t, { who: 'owner' })),
  ].slice(0, 5);
  const projs = S.projects.filter(p => p.status !== 'closed' && (p.members || []).includes(me()));
  const upcoming = open.filter(t => t.due && t.due > T && t.due <= addDays(T, 7)).sort(byDue).slice(0, 6);
  return pageHead({ title: `${hello}, ${esc(S.me.name.split(' ').pop())}`, sub: `${['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'][new Date().getDay()]}, ${fmtDM(T)}/${T.slice(0, 4)}`, actions: `<button class="btn pri sm d-only" data-a="create">${ic('plus', 16, 2.6)} Tạo mới</button>` })
    + `<div class="wrap content">${pushTip()}
      <div class="stats">
        ${stat('#D92D20', late.length, 'Quá hạn', late.length ? 'cần xử lý ngay' : 'không có', '#/viec')}
        ${stat('#F79009', tod.length, 'Đến hạn hôm nay', `${my.filter(t => t.status === 'done' && t.doneAt && ymd(new Date(t.doneAt)) === T).length} việc đã xong`, '#/viec')}
        ${stat('#8C2F4A', inbox, 'Cần tôi xử lý', 'duyệt · nhận · đề xuất', '#/xuly')}
        ${stat('#3F3AAE', week.length, 'Còn lại trong tuần', `đến ${fmtDow(we)} ${fmtDM(we)}`, '#/lich')}
      </div>
      <div class="cols"><div>
        <div class="sec"><h2>Việc cần làm ngay</h2><span class="cnt">${focus.length}</span><span class="sp"></span><a class="lnk" href="#/viec">Tất cả việc ›</a></div>
        ${listBox(focus.map(t => taskRow(t)), '<b>Không có việc trễ hoặc đến hạn hôm nay</b>Xem các việc sắp tới bên dưới.')}
        <div class="sec"><h2>7 ngày tới</h2><span class="cnt">${upcoming.length}</span><span class="sp"></span><a class="lnk" href="#/lich">Xem lịch ›</a></div>
        ${listBox(upcoming.map(t => taskRow(t)), 'Chưa có việc nào trong 7 ngày tới.')}
      </div><div>
        <div class="sec"><h2>Cần tôi xử lý</h2><span class="cnt">${inbox}</span><span class="sp"></span><a class="lnk" href="#/xuly">Mở ›</a></div>
        ${listBox(inboxRows, 'Không có việc nào đang chờ bạn.')}
        <div class="sec"><h2>Dự án của tôi</h2><span class="sp"></span><a class="lnk" href="#/duan">Tất cả ›</a></div>
        ${projs.length ? `<div class="pgrid">${projs.map(projCard).join('')}</div>` : '<div class="empty">Bạn chưa tham gia dự án nào.</div>'}
      </div></div></div>`;
}

function projStats(p) {
  const total = p.taskTotal || 0, done = p.taskDone || 0;
  return { total, done, pct: total ? Math.round(done / total * 100) : 0, late: allTasks().filter(t => t.projectId === p.id && !t.parentId && isLate(t)).length };
}
function projCard(p) {
  const s = projStats(p);
  return `<button class="pcard" data-a="go" data-h="#/duan/${p.id}"><b>${esc(p.name)}</b>
    <span class="bar" style="height:6px"><span style="width:${s.pct}%"></span></span>
    <span class="ln"><b style="font-size:13px;color:var(--ink)">${s.pct}%</b> · ${s.done}/${s.total} việc${s.late ? ` · <span class="tone-bad" style="color:var(--red-d);font-weight:500">${s.late} trễ</span>` : ''}<span style="flex:1"></span>${p.due ? 'hạn ' + fmtDM(p.due) : ''}</span>
    <span class="avs">${(p.members || []).slice(0, 6).map(e => av(e, 'sm')).join('')}</span></button>`;
}

// ---------- Việc của tôi ----------
function mineView() {
  const tab = S.mineTab;
  const deptTasks = () => allTasks().filter(t => myDept() && (t.ownerDept === myDept() || t.assignerDept === myDept()));
  let list = tab === 'giao' ? given() : tab === 'theodoi' ? watching() : tab === 'phong' ? deptTasks() : mine();
  const owners = tab === 'giao' ? [...new Set(given().map(t => t.owner))] : [];
  if (tab === 'giao' && S.who) list = list.filter(t => t.owner === S.who);
  const open = list.filter(isOpen), done = list.filter(t => t.status === 'done').sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  const opt = tab === 'lam' ? { who: null } : { who: 'owner' };
  const tabs = tabBtn('mtab', 'lam', tab, 'Tôi phụ trách', mine().filter(isOpen).length)
    + tabBtn('mtab', 'giao', tab, 'Tôi giao', given().filter(isOpen).length)
    + tabBtn('mtab', 'theodoi', tab, 'Theo dõi', watching().filter(isOpen).length)
    + (myDept() ? tabBtn('mtab', 'phong', tab, 'Phòng tôi', deptTasks().filter(isOpen).length) : '');
  let groups;
  if (tab === 'giao') {
    const act = open.filter(t => t.status === 'review' || t.accept === 'proposed' || t.accept === 'rejected');
    const pend = open.filter(t => t.accept === 'pending');
    const rest = open.filter(t => !act.includes(t) && !pend.includes(t));
    groups = (act.length ? group({ t: 'Chờ tôi quyết định', tone: 'warn', items: act }, opt) : '')
      + (pend.length ? group({ t: 'Chưa được nhận', tone: 'pink', items: pend }, opt) : '')
      + buckets(rest).map(b => group(b, opt)).join('');
  } else groups = buckets(open).map(b => group(b, opt)).join('');
  const toolbar = `<div class="toolbar">${tab === 'giao' ? `<select class="sel-s" data-a="who" aria-label="Lọc theo người"><option value="">Tất cả người nhận</option>${owners.map(o => `<option value="${esc(o)}" ${S.who === o ? 'selected' : ''}>${esc(nm(o))}</option>`).join('')}</select>` : ''}<span style="flex:1"></span><button class="btn sm" data-a="create-task">${ic('plus', 16, 2.4)} ${tab === 'giao' ? 'Giao việc' : 'Thêm việc'}</button></div>`;
  return pageHead({ title: 'Việc của tôi', sub: `${open.length} việc đang mở · nhóm theo hạn`, tabs })
    + `<div class="wrap content">${toolbar}
      ${groups || `<div class="empty"><b>Không có việc đang mở</b>${tab === 'giao' ? 'Bấm “Giao việc” để giao cho người khác.' : 'Bấm “Thêm việc” để tạo việc mới.'}</div>`}
      ${done.length ? `<button class="more" style="border:1px solid var(--line);border-radius:12px" data-a="toggle-done">${S.mineShowDone ? 'Ẩn' : 'Hiện'} ${done.length} việc đã xong</button>${S.mineShowDone ? listBox(done.slice(0, 50).map(t => taskRow(t, opt)), '') : ''}` : ''}
    </div>`;
}

// ---------- Lịch ----------
function calTasks() {
  const sc = S.cal.scope;
  let l = sc === 'giao' ? given() : sc === 'phong' ? allTasks().filter(t => t.ownerDept === myDept() || t.assignerDept === myDept()) : sc === 'all' ? allTasks() : allTasks().filter(t => t.owner === me() || t.assigner === me());
  return l.filter(t => t.due);
}
const calClass = t => t.status === 'done' ? 'c-done' : t.status === 'review' ? 'c-rev' : isLate(t) ? 'c-late' : t.due === today() ? 'c-today' : 'c-open';
function calView() {
  const [y, m] = S.cal.month.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const start = weekStart(ymd(first));
  const lastDay = ymd(new Date(y, m, 0));
  const endWeek = addDays(weekStart(lastDay), 6);
  const days = []; for (let d = start; d <= endWeek; d = addDays(d, 1)) days.push(d);
  const tasks = calTasks();
  const byDay = {}; tasks.forEach(t => (byDay[t.due] = byDay[t.due] || []).push(t));
  const T = today();
  const cells = days.map(d => {
    const ts = (byDay[d] || []).sort((a, b) => (a.status === 'done') - (b.status === 'done') || (isLate(b) - isLate(a)));
    const dow = parse(d).getDay();
    const chips = ts.slice(0, 3).map(t => `<span class="chipt ${calClass(t)}" title="${esc(t.title)}">${esc(t.title)}</span>`).join('') + (ts.length > 3 ? `<span class="chipt more-t">+${ts.length - 3} việc</span>` : '');
    const dots = ts.slice(0, 4).map(t => `<i class="${calClass(t)}"></i>`).join('');
    return `<button class="cday ${d.slice(0, 7) !== S.cal.month ? 'out' : ''} ${d === T ? 'today' : ''} ${d === S.cal.day ? 'sel' : ''} ${dow === 0 ? 'wk' : ''}" data-a="cday" data-d="${d}" aria-label="${fmtDM(d)}: ${ts.length} việc"><span class="dn">${parse(d).getDate()}</span><span class="dots">${dots}</span><span class="chips">${chips}</span></button>`;
  }).join('');
  const sel = (byDay[S.cal.day] || []).sort((a, b) => (a.status === 'done') - (b.status === 'done') || byDue(a, b));
  const scopes = [['mine', 'Của tôi'], ['giao', 'Tôi giao']].concat(myDept() ? [['phong', 'Phòng tôi']] : []).concat(isAdmin() ? [['all', 'Tất cả']] : []);
  const monthOpen = tasks.filter(t => t.due.slice(0, 7) === S.cal.month);
  const mLate = monthOpen.filter(t => isLate(t)).length, mDone = monthOpen.filter(t => t.status === 'done').length;
  return pageHead({ title: 'Lịch công việc', sub: `Tháng ${m}/${y} · ${monthOpen.length} việc có hạn · ${mDone} xong${mLate ? ` · ${mLate} trễ` : ''}` })
    + `<div class="wrap content">
      <div class="toolbar"><div class="seg">${scopes.map(([k, l]) => `<button class="${S.cal.scope === k ? 'on' : ''}" data-a="cscope" data-v="${k}">${l}</button>`).join('')}</div></div>
      <div class="cal-head"><button class="ibtn" data-a="cmonth" data-n="-1" aria-label="Tháng trước">${ic('back', 18, 2.4)}</button><h2>Tháng ${m}, ${y}</h2>
        <button class="btn sm" data-a="ctoday">Hôm nay</button><button class="ibtn" data-a="cmonth" data-n="1" aria-label="Tháng sau">${ic('next', 18, 2.4)}</button></div>
      <div class="cal"><div class="cal-dow">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(d => `<span>${d}</span>`).join('')}</div><div class="cal-grid">${cells}</div></div>
      <div class="legend"><span><i class="c-late"></i>Quá hạn</span><span><i class="c-today"></i>Hôm nay</span><span><i class="c-open"></i>Sắp tới</span><span><i class="c-rev"></i>Chờ duyệt</span><span><i class="c-done"></i>Đã xong</span></div>
      <div class="sec"><h2>${fmtDow(S.cal.day) === 'CN' ? 'Chủ nhật' : fmtDow(S.cal.day).replace('T', 'Thứ ')}, ${fmtDM(S.cal.day)}</h2><span class="cnt">${sel.length}</span><span class="sp"></span><button class="lnk" data-a="create-task" data-due="${S.cal.day}">+ Thêm việc ngày này</button></div>
      ${listBox(sel.map(t => taskRow(t, { who: S.cal.scope === 'mine' && t.owner === me() ? null : 'owner' })), 'Không có việc nào đến hạn ngày này.')}
    </div>`;
}

// ---------- Cần xử lý ----------
function inboxView() {
  const acc = waitAccept(), rev = waitReview(), dec = waitDecide();
  const accCard = t => `<div class="card pad" style="display:flex;flex-direction:column;gap:10px">
    <div style="display:flex;gap:10px;align-items:center">${av(t.assigner)}<div style="flex:1;min-width:0"><b style="font-size:14.5px">${esc(t.title)}</b><div style="font-size:12.5px;color:var(--mute)">${esc(nm(t.assigner))} · ${esc(short(t.assignerDept))} · hạn đề xuất ${fmtDM(t.due) || '—'}</div></div></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm pri" data-a="accept" data-id="${t.id}">Nhận việc</button><button class="btn sm" data-a="propose" data-id="${t.id}">Đề xuất hạn khác</button><button class="btn sm bad" data-a="reject" data-id="${t.id}">Từ chối</button><span style="flex:1"></span><button class="btn sm" data-a="open" data-id="${t.id}">Chi tiết</button></div></div>`;
  const revCard = t => `<div class="card pad" style="display:flex;flex-direction:column;gap:10px">
    <div style="display:flex;gap:10px;align-items:center">${av(t.owner)}<div style="flex:1;min-width:0"><b style="font-size:14.5px">${esc(t.title)}</b><div style="font-size:12.5px;color:var(--mute)">${esc(nm(t.owner))} báo xong ${fmtTime(t.submittedAt)}</div></div></div>
    ${t.result ? resultBox(t, true) : t.submitNote ? `<p class="note">${esc(t.submitNote)}</p>` : ''}
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm ok" data-a="approve" data-id="${t.id}">Duyệt · Xong</button><button class="btn sm bad" data-a="return" data-id="${t.id}">Trả lại</button><span style="flex:1"></span><button class="btn sm" data-a="open" data-id="${t.id}">Chi tiết</button></div></div>`;
  const decCard = t => `<div class="card pad" style="display:flex;flex-direction:column;gap:10px">
    <div style="display:flex;gap:10px;align-items:center">${av(t.owner)}<div style="flex:1;min-width:0"><b style="font-size:14.5px">${esc(t.title)}</b><div style="font-size:12.5px;color:var(--mute)">${t.accept === 'proposed' ? `${esc(nm(t.owner))} xin dời hạn ${fmtDM(t.due)} → <b>${fmtDM(t.proposedDue)}</b>` : `${esc(nm(t.owner))} từ chối`}${t.acceptNote ? ` · “${esc(t.acceptNote)}”` : ''}</div></div></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${t.accept === 'proposed' ? `<button class="btn sm pri" data-a="agree" data-id="${t.id}">Đồng ý ${fmtDM(t.proposedDue)}</button><button class="btn sm" data-a="keepdue" data-id="${t.id}">Giữ hạn ${fmtDM(t.due)}</button>` : `<button class="btn sm pri" data-a="edit-task" data-id="${t.id}">Giao người khác</button><button class="btn sm bad" data-a="del-task" data-id="${t.id}">Huỷ việc</button>`}<span style="flex:1"></span><button class="btn sm" data-a="open" data-id="${t.id}">Chi tiết</button></div></div>`;
  const notis = S.notis.slice(0, 40).map(n => `<button class="row" data-a="open-noti" data-id="${n.id}" data-t="${esc(n.taskId || '')}" style="${n.read ? '' : 'background:#F6F5FF'}">${av(n.from)}<span class="main-c"><span class="ttl" style="white-space:normal">${esc(n.title)}</span><span class="meta"><span class="ell">${esc(n.body || '')}</span></span></span><span class="side-c" style="font-size:12px;color:var(--mute)">${fmtTime(n.at)}${n.read ? '' : ' <span style="display:inline-block;width:8px;height:8px;border-radius:4px;background:var(--red)"></span>'}</span></button>`);
  const sec = (t, n, tone, body) => n ? `<div class="sec"><h2 class="tone-${tone}">${t}</h2><span class="cnt">${n}</span></div>${body}` : '';
  const total = acc.length + rev.length + dec.length;
  return pageHead({ title: 'Cần xử lý', sub: total ? `${total} việc đang chờ bạn quyết định` : 'Không có việc nào chờ bạn', actions: unread() ? `<button class="btn sm" data-a="read-all">Đọc hết thông báo</button>` : '' })
    + `<div class="wrap content">
      ${sec('Chờ tôi tiếp nhận (việc từ phòng khác)', acc.length, 'pink', acc.map(accCard).join(''))}
      ${sec('Chờ tôi nghiệm thu', rev.length, 'warn', rev.map(revCard).join(''))}
      ${sec('Chờ tôi quyết định', dec.length, 'bad', dec.map(decCard).join(''))}
      ${!total ? '<div class="empty"><b>Đã xử lý hết 🎉</b>Khi có việc cần bạn nhận, duyệt hoặc đồng ý dời hạn, việc sẽ hiện ở đây.</div>' : ''}
      <div class="sec"><h2>Thông báo</h2><span class="cnt">${unread()} mới</span></div>${listBox(notis, 'Chưa có thông báo.')}
    </div>`;
}

// ---------- Phòng ban ----------
// Phòng ban: tính theo PHÒNG CỦA NGƯỜI GIAO VIỆC
const adOf = t => t.assignerDept || U(t.assigner).dept || '';
function deptStats(D) {
  const m0 = today().slice(0, 8) + '01';
  const all = allTasks().filter(t => !t.parentId && adOf(t) === D);
  const open = all.filter(isOpen), late = open.filter(t => isLate(t)), rev = all.filter(t => t.status === 'review');
  const doneM = all.filter(t => t.status === 'done' && t.doneAt && ymd(new Date(t.doneAt)) >= m0);
  return { all, open, late, rev, doneM };
}
function deptView() {
  if (isAdmin() && !S.route.id) return deptOverview();
  const D = isAdmin() ? decodeURIComponent(S.route.id) : myDept();
  if (!D) return pageHead({ title: 'Phòng ban' }) + `<div class="wrap content"><div class="empty">Tài khoản chưa được gán phòng ban.</div></div>`;
  return deptDetail(D);
}
function deptOverview() {
  const rows = S.depts.map(D => ({ D, ...deptStats(D) }));
  const tot = rows.reduce((a, r) => (a.o += r.open.length, a.l += r.late.length, a.r += r.rev.length, a), { o: 0, l: 0, r: 0 });
  const card = r => {
    const ass = {}; r.open.forEach(t => { ass[t.assigner] = (ass[t.assigner] || 0) + 1; });
    const top = Object.entries(ass).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const okPct = r.open.length ? Math.round((r.open.length - r.late.length) / r.open.length * 100) : 100;
    return `<button class="pcard dcard" data-a="go" data-h="#/phong/${encodeURIComponent(r.D)}">
      <b>${esc(r.D)}</b>
      <span class="dnums"><span><b>${r.open.length}</b><small>đang mở</small></span><span class="${r.late.length ? 'red' : ''}"><b>${r.late.length}</b><small>quá hạn</small></span><span><b>${r.rev.length}</b><small>chờ duyệt</small></span><span><b>${r.doneM.length}</b><small>xong tháng</small></span></span>
      <span class="bar" style="height:6px"><span style="width:${okPct}%"></span><span class="r" style="width:${100 - okPct}%"></span></span>
      <span class="meta" style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--mute)">${top.length ? `<span class="avs">${top.map(([e]) => av(e, 'xs')).join('')}</span><span>${top.length} người đang giao việc</span>` : 'Chưa giao việc nào đang mở'}</span>
    </button>`;
  };
  return pageHead({ title: 'Phòng ban', sub: `${tot.o} việc đang mở · ${tot.l} quá hạn · ${tot.r} chờ duyệt — tính theo phòng của người giao` })
    + `<div class="wrap content"><div class="pgrid">${rows.map(card).join('')}</div></div>`;
}
function deptDetail(D) {
  const st = deptStats(D), tab = S.deptTab || 'giao', f = S.deptF || 'open';
  const stat = (c, n, label, sub, v) => `<button class="stat ${f === v && tab === 'giao' ? 'on' : ''}" style="--c:${c}" data-a="deptf" data-v="${v}"><span>${label}</span><b>${n}</b><small>${sub}</small></button>`;
  const tabs = tabBtn('depttab', 'giao', tab, 'Việc phòng giao', st.open.length) + tabBtn('depttab', 'ns', tab, 'Nhân sự & phối hợp');
  let body = '';
  if (tab === 'giao') {
    const src = f === 'late' ? st.late : f === 'rev' ? st.rev : f === 'done' ? st.doneM : st.open;
    const by = {}; src.forEach(t => (by[t.assigner] = by[t.assigner] || []).push(t));
    const groups = Object.entries(by).sort((a, b) => b[1].length - a[1].length);
    body = groups.length ? groups.map(([e, ts]) => `<div class="card" style="overflow:hidden"><div class="box-h">${av(e, 'sm')}<h3>${esc(nm(e))}</h3><small>giao ${ts.length} việc${ts.filter(t => isLate(t)).length ? ` · <b style="color:var(--red-d)">${ts.filter(t => isLate(t)).length} trễ</b>` : ''}</small></div>
      ${ts.sort(byDue).map(t => taskRow(t, { who: 'owner', extra: t.ownerDept && t.ownerDept !== D ? short(t.ownerDept) : '' })).join('')}</div>`).join('')
      : `<div class="empty">Không có việc nào ở mục này.</div>`;
  } else body = deptPeople(D);
  return pageHead({ title: esc(D), sub: 'Việc do người trong phòng giao', back: isAdmin() ? '#/phong' : '', tabs })
    + `<div class="wrap content">
      ${tab === 'giao' ? `<div class="stats">${stat('#3F3AAE', st.open.length, 'Đang mở', 'bấm để lọc', 'open')}${stat('#D92D20', st.late.length, 'Quá hạn', 'bấm để lọc', 'late')}${stat('#E8A900', st.rev.length, 'Chờ duyệt', 'bấm để lọc', 'rev')}${stat('#1E7D4F', st.doneM.length, 'Xong tháng này', 'bấm để lọc', 'done')}</div>` : ''}
      ${body}</div>`;
}
function deptPeople(D) {
  const tasks = allTasks(), open = tasks.filter(t => isOpen(t) && t.ownerDept === D);
  const inbound = tasks.filter(t => isOpen(t) && t.ownerDept === D && t.assignerDept && t.assignerDept !== D);
  const outbound = tasks.filter(t => isOpen(t) && t.assignerDept === D && t.ownerDept && t.ownerDept !== D);
  const members = [...S.users.values()].filter(u => u.dept === D && u.active !== false).map(u => {
    const o = open.filter(t => t.owner === u.email); return { u, o: o.length, l: o.filter(t => isLate(t)).length };
  }).sort((a, b) => b.l - a.l || b.o - a.o);
  const maxO = Math.max(1, ...members.map(x => x.o));
  return `<div class="cols"><div>
        <div class="sec"><h2>Thành viên</h2><span class="sp"></span><small style="font-size:12px;color:var(--mute)">việc đang làm · xếp theo việc trễ</small></div>
        ${listBox(members.map(x => `<button class="row" data-a="member" data-e="${esc(x.u.email)}">${av(x.u.email)}<span class="main-c"><span class="ttl">${esc(x.u.name)}</span><span class="meta"><span class="ell">${esc(x.u.title || ROLE[x.u.role] || '')}</span></span><span class="bar"><span style="width:${(x.o - x.l) / maxO * 100}%"></span><span class="r" style="width:${x.l / maxO * 100}%"></span></span></span><span class="side-c" style="flex-direction:column;align-items:flex-end;gap:2px;font-size:12px"><b>${x.o} việc</b><span style="color:${x.l ? 'var(--red-d)' : 'var(--grn)'}">${x.l ? x.l + ' trễ' : 'đúng hạn'}</span></span></button>`), 'Phòng chưa có thành viên.')}
      </div><div>
        <div class="sec"><h2>Việc nhận từ phòng khác</h2><span class="cnt">${inbound.length}</span></div>${listBox(inbound.sort(byDue).map(t => taskRow(t, { who: 'owner', extra: 'từ ' + short(t.assignerDept) })), 'Không có.')}
        <div class="sec"><h2>Việc giao cho phòng khác</h2><span class="cnt">${outbound.length}</span></div>${listBox(outbound.sort(byDue).map(t => taskRow(t, { who: 'owner', extra: short(t.ownerDept) })), 'Không có.')}
      </div></div>`;
}

// ---------- Báo cáo ----------
function repRange(p) {
  const T = today(), d = parse(T);
  if (p === 'today') return [T, T, 'Hôm nay'];
  if (p === '7d') return [addDays(T, -6), T, '7 ngày qua'];
  if (p === 'prev') { const a = ymd(new Date(d.getFullYear(), d.getMonth() - 1, 1)), b = ymd(new Date(d.getFullYear(), d.getMonth(), 0)); return [a, b, 'Tháng trước']; }
  return [T.slice(0, 8) + '01', T, 'Tháng này'];
}
function reportView() {
  if (!isMgr()) return pageHead({ title: 'Báo cáo' }) + `<div class="wrap content"><div class="empty">Chỉ quản lý phòng và quản trị xem được báo cáo.</div></div>`;
  const P = S.repP || 'month', [from, to, plabel] = repRange(P);
  const odept = t => t.ownerDept || deptOf(t.owner) || 'Chưa có phòng';
  const pool = new Map(); (S.rep || []).forEach(t => pool.set(t.id, t)); allTasks().forEach(t => pool.set(t.id, t));
  const scope = t => isAdmin() || odept(t) === myDept();
  const all = [...pool.values()].filter(scope);
  const doneDay = t => t.doneAt ? ymd(new Date(t.doneAt)) : '';
  const done = all.filter(t => t.status === 'done' && doneDay(t) >= from && doneDay(t) <= to);
  const onTime = t => !t.due || doneDay(t) <= t.due;
  const open = all.filter(t => isOpen(t) && !t.arch), late = open.filter(t => isLate(t));
  const agg = list => { const d = list.filter(t => done.includes(t)), ok = d.filter(onTime).length, o = list.filter(t => open.includes(t)); return { d: d.length, ok, lt: d.length - ok, pct: d.length ? Math.round(ok / d.length * 100) : null, o: o.length, ov: o.filter(t => isLate(t)).length }; };
  const tot = agg(all);
  // theo ngày
  const days = []; for (let x = from; x <= to; x = addDays(x, 1)) days.push(x);
  const per = days.map(x => { const l = done.filter(t => doneDay(t) === x); return { x, ok: l.filter(onTime).length, lt: l.filter(t => !onTime(t)).length }; });
  const maxD = Math.max(1, ...per.map(p => p.ok + p.lt));
  const chart = days.length > 1 ? `<div class="card pad"><div class="sec" style="margin:0 0 8px"><h2>Hoàn thành theo ngày</h2><span class="sp"></span><span class="lg"><i class="ok"></i>Đúng hạn <i class="lt"></i>Trễ hạn</span></div>
    <div class="rbars">${per.map(p => `<div class="rb" title="${fmtDM(p.x)}: ${p.ok + p.lt} việc (${p.lt} trễ)"><span class="n">${p.ok + p.lt || ''}</span><span class="col"><span class="lt" style="height:${p.lt / maxD * 100}%"></span><span class="ok" style="height:${p.ok / maxD * 100}%"></span></span><span class="d ${parse(p.x).getDay() === 0 ? 'sun' : ''}">${days.length > 10 ? parse(p.x).getDate() : fmtDM(p.x)}</span></div>`).join('')}</div></div>` : '';
  // theo phòng
  const depts = isAdmin() ? [...new Set([...S.depts, ...all.map(odept)])] : [myDept()];
  const cells = a => `<td>${a.d}</td><td>${a.pct == null ? '–' : a.pct + '%'}</td><td class="${a.lt ? 'red' : ''}">${a.lt}</td><td>${a.o}</td><td class="${a.ov ? 'red' : ''}">${a.ov}</td>`;
  const open1 = S.repDept ?? (isAdmin() ? '' : myDept());
  const rows = depts.map(D => {
    const inD = all.filter(t => odept(t) === D), a = agg(inD);
    if (!a.d && !a.o && !S.users.size) return '';
    const isOpenD = open1 === D;
    const people = isOpenD ? [...new Set([...[...S.users.values()].filter(u => u.dept === D && u.active !== false).map(u => u.email), ...inD.map(t => t.owner)])]
      .map(e => ({ e, a: agg(inD.filter(t => t.owner === e)) })).sort((x, y) => y.a.d - x.a.d || y.a.ov - x.a.ov) : [];
    return `<tr class="dr ${isOpenD ? 'on' : ''}" data-a="rep-dept" data-v="${esc(D)}"><th><span class="car">${isOpenD ? '▾' : '▸'}</span>${esc(D)}</th>${cells(a)}</tr>`
      + people.map(p => `<tr class="pr ${S.repUser === p.e ? 'on' : ''}" data-a="rep-user" data-e="${esc(p.e)}"><th>${av(p.e, 'xs')}<span>${esc(nm(p.e))}</span></th>${cells(p.a)}</tr>`).join('');
  }).join('');
  const table = `<div class="card" style="overflow:auto"><table class="rtab"><thead><tr><th>${isAdmin() ? 'Phòng ban / nhân sự' : 'Nhân sự'}</th><th>Hoàn thành</th><th>Đúng hạn</th><th>Trễ hạn</th><th>Đang mở</th><th>Quá hạn</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  // chi tiết nhân sự
  let detail = '';
  if (S.repUser) {
    const e = S.repUser, mineD = done.filter(t => t.owner === e).sort((a, b) => b.doneAt - a.doneAt), mineO = open.filter(t => t.owner === e).sort(byDue);
    detail = `<div class="card" id="repdetail" style="overflow:hidden"><div class="box-h">${av(e, 'sm')}<h3>${esc(nm(e))}</h3><small>${esc(short(deptOf(e)))} · ${plabel.toLowerCase()}</small><button class="ibtn ghost" data-a="rep-user" data-e="" aria-label="Đóng">${ic('x', 16)}</button></div>
      <div class="sec" style="margin:10px 14px 4px"><h2>Đã hoàn thành</h2><span class="cnt">${mineD.length}</span></div>
      ${mineD.length ? mineD.map(t => taskRow(t, { extra: `xong ${fmtDM(doneDay(t))}${onTime(t) ? '' : ' · trễ ' + diffDays(doneDay(t), t.due) + ' ngày'}` })).join('') : '<div style="padding:4px 14px 12px;font-size:13px;color:var(--mute)">Chưa có việc hoàn thành trong kỳ.</div>'}
      <div class="sec" style="margin:10px 14px 4px"><h2>Đang mở</h2><span class="cnt">${mineO.length}</span></div>
      ${mineO.length ? mineO.map(t => taskRow(t, { who: 'assigner' })).join('') : '<div style="padding:4px 14px 12px;font-size:13px;color:var(--mute)">Không có việc đang mở.</div>'}</div>`;
  }
  const chips = [['today', 'Hôm nay'], ['7d', '7 ngày'], ['month', 'Tháng này'], ['prev', 'Tháng trước']].map(([v, l]) => `<button class="${P === v ? 'on' : ''}" data-a="rep-p" data-v="${v}">${l}</button>`).join('');
  const stat = (c, n, label, sub) => `<div class="stat" style="--c:${c}"><span>${label}</span><b>${n}</b><small>${sub}</small></div>`;
  return pageHead({ title: 'Báo cáo', sub: `${plabel} · ${fmtDM(from)}${from !== to ? ' – ' + fmtDM(to) : ''} · tính theo người thực hiện` })
    + `<div class="wrap content">
      <div class="qd" style="margin:0">${chips}</div>
      <div class="stats">${stat('#1E7D4F', tot.d, 'Hoàn thành', plabel.toLowerCase())}${stat('#3F3AAE', tot.pct == null ? '–' : tot.pct + '%', 'Đúng hạn', `${tot.ok}/${tot.d} việc`)}${stat('#E8A900', tot.lt, 'Xong nhưng trễ', 'hoàn thành sau hạn')}${stat('#D92D20', late.length, 'Đang quá hạn', 'tính đến hôm nay')}</div>
      ${chart}
      <div class="sec"><h2>${isAdmin() ? 'Theo phòng ban' : 'Theo nhân sự'}</h2><span class="sp"></span><small style="font-size:12px;color:var(--mute)">${isAdmin() ? 'bấm phòng để xem từng người, bấm người để xem chi tiết' : 'bấm vào từng người để xem chi tiết'}</small></div>
      ${table}${detail}</div>`;
}

// ---------- Dự án ----------
const myProjects = () => isAdmin() ? S.projects : S.projects.filter(p => p.owner === me() || p.createdBy === me() || (p.members || []).includes(me()) || (p.dept && p.dept === myDept()));
function projectsView() {
  const act = myProjects().filter(p => p.status !== 'closed').sort((a, b) => (a.due || '9') < (b.due || '9') ? -1 : 1);
  const closed = myProjects().filter(p => p.status === 'closed');
  return pageHead({ title: 'Dự án', sub: `${act.length} dự án đang chạy`, actions: `<button class="btn sm pri" data-a="new-project">${ic('plus', 16, 2.6)} Dự án mới</button>` })
    + `<div class="wrap content">
      ${act.length ? `<div class="pgrid">${act.map(projCard).join('')}</div>` : '<div class="empty"><b>Chưa có dự án</b>Tạo dự án cho việc phát sinh như mở chi nhánh, ra mắt xe…</div>'}
      ${closed.length ? `<div class="sec"><h2>Đã đóng</h2><span class="cnt">${closed.length}</span></div><div class="pgrid">${closed.map(projCard).join('')}</div>` : ''}</div>`;
}
function projectView(id) {
  const p = myProjects().find(x => x.id === id);
  if (!p) return pageHead({ title: 'Dự án', back: '#/duan' }) + `<div class="wrap content"><div class="empty">Không tìm thấy dự án.</div></div>`;
  const tasks = allTasks().filter(t => t.projectId === id && !t.parentId);
  const s = projStats(p);
  const canEdit = isAdmin() || p.owner === me();
  const phases = [...(p.phases || []), ''];
  const sections = phases.map((ph, i) => {
    const ts = tasks.filter(t => (t.phase || '') === ph || (!ph && !(p.phases || []).includes(t.phase || ''))).filter((t, j, a) => a.indexOf(t) === j)
      .sort((a, b) => (a.status === 'done') - (b.status === 'done') || byDue(a, b));
    if (!ph && !ts.length) return '';
    const dn = ts.filter(t => t.status === 'done').length;
    const pct = ts.length ? Math.round(dn / ts.length * 100) : 0;
    return `<div class="card" style="overflow:hidden"><div class="box-h"><span class="tag t-nav">${ph ? 'GĐ ' + (i + 1) : '—'}</span><h3>${esc(ph || 'Chưa xếp giai đoạn')}</h3><small>${dn}/${ts.length} · ${pct}%</small><button class="btn sm" data-a="create-task" data-p="${id}" data-ph="${esc(ph)}">${ic('plus', 14, 2.6)} Việc</button></div>
      ${ts.length ? ts.map(t => taskRow(t, { who: 'owner' })).join('') : '<div style="padding:14px;font-size:13px;color:var(--mute)">Chưa có việc trong giai đoạn này.</div>'}</div>`;
  }).join('');
  return pageHead({ title: esc(p.name), sub: `${esc(p.dept || '')} · phụ trách ${esc(nm(p.owner))}${p.due ? ' · hạn ' + fmtDM(p.due) : ''}`, back: '#/duan', actions: canEdit ? `<button class="btn sm" data-a="edit-project" data-id="${id}">Sửa</button>` : '' })
    + `<div class="wrap content">
      <div class="card pad" style="display:flex;flex-direction:column;gap:10px">
        <div style="display:flex;align-items:baseline;gap:10px"><b style="font-size:26px">${s.pct}%</b><span style="color:var(--mute);font-size:13px">${s.done}/${s.total} việc xong${s.late ? ` · <b style="color:var(--red-d)">${s.late} trễ</b>` : ''}</span><span style="flex:1"></span><span class="avs">${(p.members || []).map(e => av(e, 'sm')).join('')}</span></div>
        <span class="bar" style="height:8px;border-radius:4px"><span style="width:${s.pct}%"></span></span>
        ${p.note ? `<p class="note">${esc(p.note)}</p>` : ''}</div>
      ${sections}</div>`;
}

// ---------- Chi tiết việc ----------
function taskView(id) {
  const t = S.tasks.get(id);
  const closeBtn = `<button class="ibtn ghost" data-a="close-task" aria-label="Đóng">${ic(isDesk() ? 'x' : 'back', 20, 2.4)}</button>`;
  if (!t) return `<div class="dt"><div class="dt-top">${closeBtn}</div><div class="empty">${S.src.one ? 'Việc này không còn hoặc bạn không có quyền xem.' : 'Đang tải…'}</div></div>`;
  const parent = t.parentId ? S.tasks.get(t.parentId) : null;
  const subs = allTasks().filter(x => x.parentId === id).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const amOwner = t.owner === me(), amAssigner = t.assigner === me();
  const canManage = amAssigner || amOwner || isAdmin() || (isMgr() && (t.ownerDept === myDept() || t.assignerDept === myDept()));
  const cross = t.ownerDept && t.assignerDept && t.ownerDept !== t.assignerDept;

  // Thanh tiến trình các bước
  const stepNames = ['Giao', ...(cross ? ['Nhận việc'] : []), 'Đang làm', ...(t.review ? ['Nghiệm thu'] : []), 'Xong'];
  let cur;
  if (t.status === 'done') cur = stepNames.length;
  else if (t.status === 'review') cur = stepNames.indexOf('Nghiệm thu');
  else if (cross && t.accept !== 'accepted' && t.accept !== 'none') cur = 1;
  else cur = stepNames.indexOf('Đang làm');
  const steps = `<div class="steps">${stepNames.map((s, i) => `<div class="s ${i < cur ? 'ok' : i === cur ? 'cur' : ''}"><i>${i < cur ? '✓' : i + 1}</i>${s}</div>`).join('')}</div>`;

  let banner = '';
  if (isOpen(t) && t.accept === 'pending') {
    if (amOwner) {
      const h = 24 - Math.floor((Date.now() - (t.acceptAskedAt || Date.now())) / 3600e3);
      banner = `<div class="banner b-pink"><span><b>${esc(nm(t.assigner))}</b> (${esc(short(t.assignerDept))}) giao bạn việc này, hạn đề xuất <b>${fmtDM(t.due) || 'chưa đặt'}</b>. ${h > 0 ? `Còn ${h} giờ để trả lời.` : 'Đã quá 24 giờ.'}</span>
        <div class="btns"><button class="btn sm pri" data-a="accept" data-id="${id}">Nhận việc</button><button class="btn sm" data-a="propose" data-id="${id}">Đề xuất hạn khác</button><button class="btn sm bad" data-a="reject" data-id="${id}">Từ chối</button></div></div>`;
    } else banner = `<div class="banner b-pink">Đang chờ <b>${esc(nm(t.owner))}</b> bấm nhận việc.</div>`;
  }
  if (isOpen(t) && t.accept === 'proposed') banner = amAssigner || isAdmin()
    ? `<div class="banner b-pink"><span><b>${esc(nm(t.owner))}</b> xin dời hạn <b>${fmtDM(t.due)} → ${fmtDM(t.proposedDue)}</b>${t.acceptNote ? `. Lý do: ${esc(t.acceptNote)}` : ''}</span><div class="btns"><button class="btn sm pri" data-a="agree" data-id="${id}">Đồng ý ${fmtDM(t.proposedDue)}</button><button class="btn sm" data-a="keepdue" data-id="${id}">Giữ hạn ${fmtDM(t.due)}</button></div></div>`
    : `<div class="banner b-pink">Bạn đã xin dời hạn sang ${fmtDM(t.proposedDue)}, chờ ${esc(nm(t.assigner))} trả lời.</div>`;
  if (isOpen(t) && t.accept === 'rejected') banner = `<div class="banner b-bad"><span><b>${esc(nm(t.owner))}</b> đã từ chối${t.acceptNote ? `: ${esc(t.acceptNote)}` : ''}.</span>${amAssigner || isAdmin() ? `<div class="btns"><button class="btn sm pri" data-a="edit-task" data-id="${id}">Giao người khác</button><button class="btn sm bad" data-a="del-task" data-id="${id}">Huỷ việc</button></div>` : ''}</div>`;
  if (t.status === 'review') banner += amAssigner || (isAdmin() && !amOwner)
    ? `<div class="banner b-warn"><span><b>${esc(nm(t.owner))}</b> đã báo xong${t.submittedAt ? ' lúc ' + fmtTime(t.submittedAt) : ''}${t.submitNote ? `: “${esc(t.submitNote)}”` : ''}. Bạn kiểm tra và nghiệm thu.</span></div>`
    : `<div class="banner b-warn">Đã gửi duyệt, chờ <b>${esc(nm(t.assigner))}</b> nghiệm thu.</div>`;
  if (t.returnNote && t.status === 'doing') banner += `<div class="banner b-bad"><span><b>Bị trả lại</b>${t.returnedAt ? ' lúc ' + fmtTime(t.returnedAt) : ''}: ${esc(t.returnNote)}</span></div>`;

  const person = e => `<span class="person">${av(e, 'sm')}<span>${esc(nm(e))}${deptOf(e) ? ` <span style="color:var(--mute)">· ${esc(short(deptOf(e)))}</span>` : ''}</span></span>`;
  const crumbs = [
    t.projectId ? `<a class="tag t-nav" href="#/duan/${t.projectId}">${ic('folder', 12)} ${esc(projName(t.projectId))}${t.phase ? ' › ' + esc(t.phase) : ''}</a>` : '',
    parent ? `<button class="tag t-mute" data-a="open" data-id="${parent.id}">↳ ${esc(parent.title)}</button>` : '',
    t.templateId ? `<span class="tag t-mute">${ic('repeat', 12)} Định kỳ</span>` : '',
    cross ? '<span class="tag t-pink">Liên phòng</span>' : '',
  ].join('');
  const meta = `<div class="meta-g">
    <span>Người giao</span>${person(t.assigner)}
    <span>Phụ trách</span>${person(t.owner)}
    <span>Hạn</span><span><b style="font-weight:500" class="${isLate(t) ? 'tone-bad' : ''}">${t.due ? `${fmtDow(t.due)}, ${fmtDM(t.due)}/${t.due.slice(0, 4)}` : 'Không đặt hạn'}</b> ${isOpen(t) && t.due ? dueChip(t) : ''}</span>
    <span>Nghiệm thu</span><span>${t.review ? 'Có · người giao duyệt' : 'Không · báo xong là xong'}</span>
    ${t.watchers?.length ? `<span>Theo dõi</span><span class="avs">${t.watchers.map(e => av(e, 'sm')).join('')}</span>` : ''}
  </div>`;

  const canAddSub = !t.parentId && canManage && isOpen(t);
  const subBox = !t.parentId ? `<div class="card" style="overflow:hidden"><div class="box-h"><h3>Việc con</h3><small>${t.subDone || 0}/${t.subTotal || 0} xong</small>${canAddSub ? `<button class="btn sm" data-a="create-task" data-parent="${id}">${ic('plus', 14, 2.6)} Thêm</button>` : ''}</div>
    ${t.subTotal ? `<div style="padding:10px 14px 0"><span class="bar" style="height:6px"><span style="width:${progress(t)}%"></span></span></div>` : ''}
    ${subs.length ? subs.map(x => taskRow(x, { who: 'owner' })).join('') : `<div style="padding:12px 14px;font-size:13px;color:var(--mute)">Chia việc lớn thành phần nhỏ, giao cho từng người – kể cả người phòng khác.</div>`}</div>` : '';
  const canTick = (amOwner || amAssigner || isAdmin()) && isOpen(t);
  const chk = `<div class="card" style="overflow:hidden"><div class="box-h"><h3>Checklist</h3><small>${(t.checklist || []).filter(c => c.d).length}/${(t.checklist || []).length}</small></div>
    ${(t.checklist || []).map((c, i) => `<label class="chk ${c.d ? 'd' : ''}"><input type="checkbox" ${c.d ? 'checked' : ''} ${canTick ? '' : 'disabled'} data-a="tick" data-id="${id}" data-i="${i}"><span>${esc(c.t)}</span>${canTick ? `<button class="x" data-a="untick" data-id="${id}" data-i="${i}" aria-label="Xoá dòng">×</button>` : ''}</label>`).join('')}
    ${canTick ? `<form class="addline" data-a="addchk" data-id="${id}"><input id="in-chk-${id}" name="t" placeholder="Thêm bước nhỏ…" autocomplete="off"><button class="btn sm">Thêm</button></form>` : ''}</div>`;
  const log = S.logFor === id ? S.log : [];
  const logBox = `<div class="card" style="overflow:hidden"><div class="box-h"><h3>Trao đổi & lịch sử</h3></div>
    <div class="log">${log.map(l => l.kind === 'comment'
      ? `<div class="it">${av(l.by, 'sm')}<div class="bd"><b>${esc(nm(l.by))}</b> <small>${fmtTime(l.at)}</small><div>${esc(l.text)}</div></div></div>`
      : `<div class="ev">• ${esc(nm(l.by))} ${esc(l.text)} · ${fmtTime(l.at)}</div>`).join('') || '<div class="ev">Chưa có trao đổi.</div>'}</div>
    <form class="addline" data-a="comment" data-id="${id}"><input id="in-cmt-${id}" name="t" placeholder="Viết trao đổi…" autocomplete="off"><button class="btn sm pri">Gửi</button></form></div>`;

  let acts = [];
  if (t.status === 'review' && (amAssigner || (isAdmin() && !amOwner))) acts = [`<button class="btn bad" data-a="return" data-id="${id}">Trả lại</button>`, `<button class="btn ok" data-a="approve" data-id="${id}">Duyệt · Xong</button>`];
  else if (t.status === 'review' && amOwner) acts = [`<button class="btn" data-a="unsubmit" data-id="${id}">Rút lại để sửa</button>`];
  else if (t.status === 'done' && canManage) acts = [`<button class="btn" data-a="reopen" data-id="${id}">Mở lại việc</button>`];
  else if (isOpen(t) && (amOwner || isAdmin()) && t.accept !== 'pending' && t.accept !== 'rejected') {
    if (t.status === 'todo') acts.push(`<button class="btn" data-a="start" data-id="${id}">Bắt đầu làm</button>`);
    acts.push(`<button class="btn pri" data-a="finish" data-id="${id}">${t.review && !amAssigner ? 'Báo xong · Gửi duyệt' : 'Hoàn thành'}</button>`);
  }
  const actbar = acts.length ? `<div class="actbar ${isDesk() ? '' : 'fix'}">${acts.join('')}</div>` : '';
  return `<div class="dt" style="${!isDesk() && acts.length ? 'padding-bottom:90px' : ''}">
    <div class="dt-top">${closeBtn}<span style="flex:1"></span>${canManage ? `<button class="btn sm" data-a="edit-task" data-id="${id}">Sửa</button><button class="ibtn" data-a="task-menu" data-id="${id}" aria-label="Thêm thao tác">${ic('more', 18)}</button>` : ''}</div>
    ${crumbs ? `<div class="crumbs">${crumbs}</div>` : ''}
    <h1>${esc(t.title)}</h1>
    ${steps}${isDesk() ? actbar : ''}${banner}
    <div class="card pad" style="display:flex;flex-direction:column;gap:12px">${meta}${t.note ? `<p class="note">${esc(t.note)}</p>` : ''}</div>
    ${resultBox(t)}${subBox}${chk}${logBox}</div>${isDesk() ? '' : actbar}`;
}

// ---------- Định kỳ ----------
function templatesView() {
  const list = [...S.templates].sort((a, b) => (b.active - a.active) || a.title.localeCompare(b.title));
  const can = tp => isAdmin() || tp.assigner === me() || tp.owner === me() || (isMgr() && deptOf(tp.owner) === myDept());
  return pageHead({ title: 'Việc định kỳ', sub: 'Mỗi mẫu tự tạo việc trước hạn vài ngày', actions: `<button class="btn sm pri" data-a="new-tpl">${ic('plus', 16, 2.6)} Mẫu mới</button>` })
    + `<div class="wrap content">
      ${listBox(list.map(tp => `<button class="row" ${can(tp) ? `data-a="edit-tpl" data-id="${tp.id}"` : ''}>${av(tp.owner)}<span class="main-c"><span class="ttl">${esc(tp.title)}</span><span class="meta"><span>${ic('repeat', 12)} ${esc(tplSchedule(tp))}</span><span class="dot"></span><span>${esc(nm(tp.owner))}</span>${tp.subs?.length ? `<span class="dot"></span><span>${tp.subs.length} việc con</span>` : ''}</span></span><span class="side-c">${tp.active ? `<span class="due d-nav">Kỳ tới ${fmtDM(nextDue(tp)) || ''}</span>` : '<span class="due d-mute">Tạm dừng</span>'}</span></button>`), '<b>Chưa có mẫu</b>Ví dụ: Báo cáo doanh số tuần (thứ 2), Báo cáo KQKD tháng (ngày 5).')}
    </div>`;
}

// ---------- Quản trị ----------
function adminView() {
  if (!isAdmin()) return pageHead({ title: 'Quản trị' }) + `<div class="wrap content"><div class="empty">Chỉ quản trị viên.</div></div>`;
  const users = [...S.users.values()].sort((a, b) => (a.dept || '').localeCompare(b.dept || '') || a.name.localeCompare(b.name));
  const groups = [...new Set(users.map(u => u.dept || 'Chưa có phòng'))];
  return pageHead({ title: 'Người dùng & phòng ban', sub: `${users.filter(u => u.active !== false).length} người đang dùng · ${S.depts.length} phòng ban`, actions: `<button class="btn sm" data-a="edit-depts">Phòng ban</button><button class="btn sm pri" data-a="edit-user">${ic('plus', 16, 2.6)} Người dùng</button>` })
    + `<div class="wrap content">${groups.map(g => `<div class="sec"><h2>${esc(g)}</h2><span class="cnt">${users.filter(u => (u.dept || 'Chưa có phòng') === g).length}</span></div>${listBox(users.filter(u => (u.dept || 'Chưa có phòng') === g).map(u => `<button class="row" data-a="edit-user" data-e="${esc(u.email)}" style="${u.active === false ? 'opacity:.5' : ''}">${av(u.email)}<span class="main-c"><span class="ttl">${esc(u.name)}</span><span class="meta"><span class="ell">${esc(u.email)}${u.title ? ' · ' + esc(u.title) : ''}</span></span></span><span class="side-c"><span class="due ${u.role === 'admin' ? 'd-nav' : u.role === 'manager' ? 'd-warn' : 'd-mute'}">${u.active === false ? 'Đã khoá' : ROLE[u.role] || ''}</span></span></button>`), '')}`).join('')}</div>`;
}

// ---------- Đăng nhập ----------
function loginView() {
  const icon = CFG.ICON || '../icon-192.png';
  if (store.mode === 'demo') {
    const us = store.users();
    return `<div class="login"><img src="${icon}" alt=""><h1>Bản dùng thử</h1><p>Dữ liệu mẫu, không lưu lại. Chọn một người để xem app dưới góc nhìn của họ.</p>
      <div class="demo-list">${us.map(u => `<button data-a="demo-login" data-e="${u.email}">${av(u.email)}<span>${esc(u.name)}</span><small>${esc(ROLE[u.role])}</small></button>`).join('')}</div></div>`;
  }
  return `<div class="login"><img src="${icon}" alt=""><h1>Quản lý công việc</h1><p>Auto Đông Nam · Ô tô miền Bắc<br>Đăng nhập bằng Gmail công ty đã được cấp quyền.</p>
    <button class="gbtn" data-a="signin"><svg width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3A12 12 0 1 1 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7A20 20 0 1 0 44 24c0-1.2-.1-2.3-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8A12 12 0 0 1 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7A20 20 0 0 0 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2A12 12 0 0 1 12.7 28l-6.5 5A20 20 0 0 0 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.3-.4-3.5z"/></svg>Đăng nhập với Google</button></div>`;
}
function deniedView() {
  return `<div class="login"><h1>Chưa được cấp quyền</h1><p>Tài khoản <b>${esc(S.auth.email)}</b> chưa có trong danh sách người dùng. Nhờ quản trị viên thêm email này trong mục Quản trị, rồi mở lại app.</p><button class="gbtn" data-a="signout">Đăng nhập tài khoản khác</button></div>`;
}
function pushTip() {
  const P = window.__push;
  if (!P || store.mode === 'demo') return '';
  if (P.iosNeedsInstall) return `<div class="tip">📲<span>Để nhận thông báo trên iPhone: bấm <b>Chia sẻ</b> → <b>Thêm vào MH chính</b>, rồi mở app từ biểu tượng.</span></div>`;
  if (P.state === 'default') return `<div class="tip">🔔<span>Bật thông báo để biết ngay khi được giao việc, được duyệt hay bị trả lại.</span><button class="btn sm pri" data-a="push-on">Bật</button></div>`;
  return '';
}

// ============ SHEETS ============
function openSheet(sh) { S.sheet = sh; drawSheet(); }
function closeSheet() { S.sheet = null; drawSheet(); }
function drawSheet() {
  const host = $('#sheet');
  if (!S.sheet) { host.innerHTML = ''; document.body.style.overflow = ''; return; }
  document.body.style.overflow = 'hidden';
  const f = SHEETS[S.sheet.kind](S.sheet);
  host.innerHTML = `<div class="scrim" data-a="scrim"><form class="sheet" data-a="submit-sheet" role="dialog" aria-label="${esc(f.title)}" novalidate>
    <div class="sheet-hd"><h3>${esc(f.title)}</h3><button type="button" class="x" data-a="close" aria-label="Đóng">×</button></div>
    <div class="sheet-bd">${f.body}</div>${f.foot ? `<div class="sheet-ft">${f.foot}</div>` : ''}</form></div>`;
  const first = host.querySelector('[autofocus]'); if (first && isDesk()) setTimeout(() => first.focus(), 50);
}
function peopleOptions(sel) {
  const us = [...S.users.values()].filter(u => u.active !== false);
  const ds = [...new Set(us.map(u => u.dept || 'Khác'))];
  return ds.map(d => `<optgroup label="${esc(d)}">${us.filter(u => (u.dept || 'Khác') === d).sort((a, b) => a.name.localeCompare(b.name)).map(u => `<option value="${esc(u.email)}" ${u.email === sel ? 'selected' : ''}>${esc(u.name)}${u.email === me() ? ' (tôi)' : ''}</option>`).join('')}</optgroup>`).join('');
}
function peopleChecks(name, selected = []) {
  return `<div class="pick">${[...S.users.values()].filter(u => u.active !== false && u.email !== me()).sort((a, b) => (a.dept || '').localeCompare(b.dept || '') || a.name.localeCompare(b.name)).map(u => `<label><input type="checkbox" name="${name}" value="${esc(u.email)}" ${selected.includes(u.email) ? 'checked' : ''}>${esc(u.name)}</label>`).join('')}</div>`;
}
const fsize = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
function resultBox(t, compact) {
  const r = t.result; if (!r || (!r.text && !(r.links || []).length && !(r.files || []).length)) return '';
  const links = (r.links || []).map(u => `<a class="rlink" href="${esc(u)}" target="_blank" rel="noopener">${ic('link', 14)}<span>${esc(u.replace(/^https?:\/\/(www\.)?/, ''))}</span></a>`).join('');
  const files = (r.files || []).map(f => `<a class="rfile" href="${esc(f.url)}" target="_blank" rel="noopener">${ic('clip', 14)}<span>${esc(f.name)}</span><small>${fsize(f.size || 0)}</small></a>`).join('');
  if (compact) return `${r.text ? `<p class="note">${esc(r.text)}</p>` : ''}${links || files ? `<div class="rres">${links}${files}</div>` : ''}`;
  return `<div class="card pad rbox"><div class="sec" style="margin:0"><h2>Kết quả bàn giao</h2><span class="sp"></span><small style="font-size:12px;color:var(--mute)">${esc(nm(r.by || t.owner))} · ${fmtTime(r.at)}</small></div>
    ${r.text ? `<p class="note" style="white-space:pre-wrap">${esc(r.text)}</p>` : ''}${links || files ? `<div class="rres">${links}${files}</div>` : ''}</div>`;
}
function renderFiles() {
  const box = $('#flist'); if (!box) return;
  box.innerHTML = (S.sheet.files || []).map((f, i) => `<div class="fitem">${ic('clip', 14)}<span>${esc(f.name)}</span><small>${fsize(f.size)}</small><button type="button" class="ibtn ghost" data-a="file-del" data-i="${i}" aria-label="Bỏ file">✕</button></div>`).join('');
}
async function uploadFile(file, taskId) {
  if (store.mode === 'demo') return { name: file.name, size: file.size, mime: file.type, url: URL.createObjectURL(file) };
  const url = window.CV_CONFIG?.UPLOAD_URL; if (!url) throw new Error('Chưa cấu hình nơi lưu file');
  const data = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.onerror = no; fr.readAsDataURL(file); });
  const res = await fetch(url, { method: 'POST', body: JSON.stringify({ idToken: await store.idToken(), taskId, name: file.name, mime: file.type, data }) }).then(r => r.json());
  if (!res.ok) throw new Error(res.error || 'Tải file lỗi');
  return { name: res.name, size: res.size, mime: res.mime, url: res.url, id: res.id };
}
function subRow(r = {}, withDue = true) {
  return `<div class="subrow"><input name="sub_t" value="${esc(r.title || '')}" placeholder="Tên phần việc (bỏ trống = giống việc chính)" aria-label="Tên phần việc">
    <select name="sub_o" aria-label="Người làm"><option value="">— Chọn người làm —</option>${peopleOptions(r.owner || '')}</select>
    ${withDue ? `<input type="date" name="sub_d" value="${esc(r.due || '')}" aria-label="Hạn riêng" title="Hạn riêng (bỏ trống = theo hạn việc chính)">` : ''}
    <button type="button" class="ibtn ghost" data-a="sub-del" aria-label="Xoá dòng">✕</button></div>`;
}
function subRows(rows, withDue) {
  return `<div class="subrows" data-due="${withDue ? 1 : 0}">${(rows.length ? rows : []).map(r => subRow(r, withDue)).join('')}</div>
    <button type="button" class="btn sm" data-a="sub-add">${ic('plus', 14, 2.6)} Thêm người / phần việc</button>`;
}
function readSubs(fd, mainTitle) {
  const t = fd.getAll('sub_t'), o = fd.getAll('sub_o'), d = fd.getAll('sub_d');
  return o.map((ow, i) => ({ title: (t[i] || '').trim() || `${mainTitle} – ${nm(ow)}`, owner: ow, due: d[i] || '' })).filter(x => x.owner);
}
function quickDates(cur) {
  const T = today(), d = parse(T).getDay();
  const fri = addDays(T, (5 - d + 7) % 7 || 7), eom = ymd(new Date(parse(T).getFullYear(), parse(T).getMonth() + 1, 0));
  const opts = [['Hôm nay', T], ['Ngày mai', addDays(T, 1)], ['Thứ 6', fri], ['1 tuần', addDays(T, 7)], ['Cuối tháng', eom]];
  return `<div class="qd">${opts.map(([l, v]) => `<button type="button" class="${cur === v ? 'on' : ''}" data-a="qdate" data-v="${v}">${l}</button>`).join('')}</div>`;
}
const xhint = owner => owner && deptOf(owner) && deptOf(owner) !== myDept() ? `<div class="xhint">⚠️ ${esc(nm(owner))} thuộc <b>${esc(deptOf(owner))}</b> – họ sẽ phải bấm <b>Nhận việc</b> (hoặc đề xuất hạn khác) trước khi làm.</div>` : '';

const SHEETS = {
  create() {
    const c = (kind, color, bg, icon, title, desc) => `<button type="button" data-a="pick-create" data-k="${kind}"><span class="ci" style="background:${bg};color:${color}">${ic(icon, 22)}</span><span><b>${title}</b><small>${desc}</small></span></button>`;
    return {
      title: 'Tạo mới',
      body: `<div class="choose">
        ${c('task', '#25216D', '#ECEBF7', 'task', 'Việc', 'Làm một lần, có hạn cụ thể. Một người chịu trách nhiệm chính, có thể chia phần cho nhiều người.')}
        ${c('project', '#1E7D4F', '#E6F4EC', 'folder', 'Dự án', 'Việc lớn phát sinh, chia theo giai đoạn, nhiều người cùng làm (VD: mở chi nhánh).')}
        ${c('tpl', '#8A4B00', '#FFF1DC', 'repeat', 'Việc định kỳ', 'Việc lặp lại (báo cáo tuần, chốt số tháng…). Thiết lập 1 lần, app tự giao lại mỗi kỳ.')}</div>`,
    };
  },
  task(sh) {
    const t = sh.task || {};
    const parent = sh.parentId ? S.tasks.get(sh.parentId) : null;
    const pid = t.projectId ?? sh.projectId ?? parent?.projectId ?? '';
    const proj = S.projects.find(p => p.id === pid);
    const owner = t.owner || me();
    const review = t.id ? t.review : owner !== me();
    const due = t.due ?? sh.due ?? '';
    return {
      title: t.id ? 'Sửa việc' : parent ? 'Thêm việc con' : 'Việc mới',
      body: `${parent ? `<div class="tip">↳ Việc con của: <b>${esc(parent.title)}</b></div>` : ''}
        <fieldset class="fs"><legend><i>1</i>Nội dung</legend>
          <label class="fld">Tên việc *<input name="title" required value="${esc(t.title || '')}" placeholder="VD: Gửi báo giá cho khách dự án" autofocus></label>
          <label class="fld">Yêu cầu / kết quả cần có<textarea name="note" rows="2" placeholder="Mô tả ngắn để người làm hiểu đúng việc…">${esc(t.note || '')}</textarea></label>
          ${t.id ? '' : `<label class="fld">Các bước cần làm <span class="hint">(checklist – người phụ trách tự tick; mỗi dòng một bước, không bắt buộc)</span><textarea name="checklist" rows="2"></textarea></label>`}
        </fieldset>
        <fieldset class="fs"><legend><i>2</i>Giao cho</legend>
          <label class="fld">Người chịu trách nhiệm chính<select name="owner" data-a="owner-change">${peopleOptions(owner)}</select><span class="hint">Người tổng hợp và báo kết quả cuối cùng.</span></label>
          <div id="xhint">${xhint(owner)}</div>
          ${t.id || parent ? '' : `<div class="fld"><b class="lbl">Nhiều người cùng làm? Chia phần cho từng người</b><span class="hint">Mỗi dòng thành một việc con có người làm và hạn riêng. Bỏ trống tên nếu mọi người làm cùng nội dung (VD: mỗi chi nhánh nộp số liệu).</span>${subRows([], true)}</div>`}
          <details ${t.watchers?.length ? 'open' : ''}><summary class="lnk" style="cursor:pointer">+ Người cần nắm thông tin <span class="hint">(không phải làm, chỉ nhận thông báo – VD: sếp, phòng liên quan)</span></summary><div style="margin-top:8px">${peopleChecks('watchers', t.watchers || [])}</div></details>
        </fieldset>
        <fieldset class="fs"><legend><i>3</i>Thời hạn & nghiệm thu</legend>
          <label class="fld">Hạn hoàn thành<input type="date" name="due" value="${esc(due)}"></label>
          ${quickDates(due)}
          <label class="sw"><input type="checkbox" name="review" ${review ? 'checked' : ''}><span>Cần nghiệm thu<small>Báo xong → chờ người giao duyệt mới tính là xong</small></span></label>
        </fieldset>
        ${!parent ? `<fieldset class="fs"><legend><i>4</i>Thuộc dự án <span class="hint" style="text-transform:none;letter-spacing:0">(không bắt buộc)</span></legend>
          <div class="two"><label class="fld">Dự án<select name="projectId" data-a="proj-change"><option value="">Không thuộc dự án</option>${myProjects().filter(p => p.status !== 'closed').map(p => `<option value="${p.id}" ${p.id === pid ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
          <label class="fld">Giai đoạn<select name="phase">${(proj?.phases || []).map(ph => `<option ${ph === (t.phase ?? sh.phase) ? 'selected' : ''}>${esc(ph)}</option>`).join('') || '<option value="">—</option>'}</select></label></div></fieldset>` : ''}`,
      foot: `<button type="button" class="btn" data-a="close">Huỷ</button><button class="btn pri">${t.id ? 'Lưu thay đổi' : owner === me() ? 'Tạo việc' : 'Giao việc'}</button>`,
    };
  },
  propose(sh) {
    const t = S.tasks.get(sh.id);
    return {
      title: 'Đề xuất hạn khác',
      body: `<div class="tip">${esc(t.title)} · hạn đề nghị <b>${fmtDM(t.due) || '—'}</b></div>
        <label class="fld">Hạn bạn đề xuất<input type="date" name="due" required value="${esc(addDays(t.due || today(), 3))}"></label>
        <label class="fld">Lý do<input name="note" required placeholder="VD: cuối tháng đang khoá sổ" autofocus></label>
        <div class="hint">Người giao đồng ý thì hạn đổi theo đề xuất; không đồng ý thì giữ hạn cũ.</div>`,
      foot: `<button type="button" class="btn" data-a="close">Huỷ</button><button class="btn pri">Gửi đề xuất</button>`,
    };
  },
  reject: () => ({ title: 'Từ chối việc', body: `<label class="fld">Lý do từ chối<textarea name="note" required rows="3" autofocus placeholder="VD: việc này thuộc phòng khác / thiếu thông tin…"></textarea></label>`, foot: `<button type="button" class="btn" data-a="close">Huỷ</button><button class="btn bad">Từ chối</button>` }),
  ret: () => ({ title: 'Trả lại để làm tiếp', body: `<label class="fld">Cần sửa gì?<textarea name="note" required rows="4" autofocus placeholder="Nhận xét cụ thể để người làm sửa…"></textarea></label>`, foot: `<button type="button" class="btn" data-a="close">Huỷ</button><button class="btn bad">Trả lại</button>` }),
  finish(sh) {
    const t = S.tasks.get(sh.id), openSubs = (t.subTotal || 0) - (t.subDone || 0), toReview = t.review && t.assigner !== me();
    return {
      title: toReview ? 'Báo xong · Gửi duyệt' : 'Hoàn thành việc',
      body: `${openSubs > 0 ? `<div class="banner b-warn">Còn ${openSubs} việc con chưa xong. Nếu vẫn đóng, hãy ghi lý do.</div>` : ''}
        <label class="fld">${openSubs > 0 ? 'Lý do đóng *' : 'Nội dung kết quả'}<textarea name="note" rows="3" ${openSubs > 0 ? 'required' : ''} autofocus placeholder="Mô tả ngắn đã làm được gì, số liệu chính…"></textarea></label>
        <div class="fld"><b class="lbl">Link kết quả</b><div class="links"><input name="link" type="text" inputmode="url" autocomplete="off" placeholder="Dán link (Google Drive, Facebook, TikTok…)"></div><button type="button" class="btn sm" data-a="link-add">${ic('plus', 14, 2.6)} Thêm link</button></div>
        <div class="fld"><b class="lbl">File đính kèm</b><span class="hint">Ảnh, PDF, Word, Excel, video ngắn… tối đa 25MB mỗi file.</span>
          <div id="flist" class="flist"></div>
          <label class="btn sm fpick">${ic('clip', 14)} Chọn file<input type="file" multiple data-a="pick-files" class="fhide"></label></div>`,
      foot: `<button type="button" class="btn" data-a="close">Huỷ</button><button class="btn pri">${toReview ? 'Gửi duyệt' : 'Hoàn thành'}</button>`,
    };
  },
  project(sh) {
    const p = sh.project || { members: [me()], phases: [] };
    return {
      title: p.id ? 'Sửa dự án' : 'Dự án mới',
      body: `<fieldset class="fs"><legend><i>1</i>Thông tin</legend>
          <label class="fld">Tên dự án *<input name="name" required value="${esc(p.name || '')}" placeholder="VD: Mở CN Thái Bình" autofocus></label>
          <div class="two"><label class="fld">Phụ trách<select name="owner">${peopleOptions(p.owner || me())}</select></label><label class="fld">Hạn dự án<input type="date" name="due" value="${esc(p.due || '')}"></label></div>
          <label class="fld">Mục tiêu<textarea name="note" rows="2">${esc(p.note || '')}</textarea></label></fieldset>
        <fieldset class="fs"><legend><i>2</i>Giai đoạn</legend>
          <label class="fld">Mỗi dòng một giai đoạn, theo thứ tự<textarea name="phases" rows="4" placeholder="Khảo sát&#10;Chuẩn bị&#10;Triển khai&#10;Tổng kết">${esc((p.phases || []).join('\n'))}</textarea></label></fieldset>
        <fieldset class="fs"><legend><i>3</i>Thành viên</legend>${peopleChecks('members', p.members || [])}</fieldset>
        ${p.id ? `<label class="sw"><input type="checkbox" name="closed" ${p.status === 'closed' ? 'checked' : ''}><span>Đóng dự án<small>Ẩn khỏi danh sách đang chạy</small></span></label>` : ''}`,
      foot: `<button type="button" class="btn" data-a="close">Huỷ</button><button class="btn pri">${p.id ? 'Lưu' : 'Tạo dự án'}</button>`,
    };
  },
  tpl(sh) {
    const t = sh.tpl || { freq: 'weekly', dow: 1, day: 1, month: 1, lead: 3, owner: me(), review: false, active: true, subs: [], checklist: [] };
    const fq = sh.freq || t.freq;
    const sched = fq === 'weekly'
      ? `<label class="fld">Hạn vào<select name="dow">${[1, 2, 3, 4, 5, 6, 7].map(d => `<option value="${d}" ${Number(t.dow) === d ? 'selected' : ''}>${d === 7 ? 'Chủ nhật' : 'Thứ ' + (d + 1)}</option>`).join('')}</select></label>`
      : `<div class="two">${fq !== 'monthly' ? `<label class="fld">${fq === 'quarterly' ? 'Tháng thứ mấy của quý' : 'Tháng'}<select name="month">${Array.from({ length: fq === 'quarterly' ? 3 : 12 }, (_, i) => `<option ${Number(t.month) === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>` : ''}<label class="fld">Ngày<input type="number" name="day" min="1" max="31" value="${esc(t.day || 1)}"><span class="hint">31 = ngày cuối tháng</span></label></div>`;
    return {
      title: t.id ? 'Sửa việc định kỳ' : 'Việc định kỳ mới',
      body: `<fieldset class="fs"><legend><i>1</i>Nội dung</legend>
          <label class="fld">Tên việc *<input name="title" required value="${esc(t.title || '')}" placeholder="VD: Báo cáo doanh số tuần" autofocus></label>
          <label class="fld">Người chịu trách nhiệm chính<select name="owner">${peopleOptions(t.owner)}</select><span class="hint">Mỗi kỳ người này nhận việc và báo kết quả cuối cùng.</span></label>
          <label class="sw"><input type="checkbox" name="review" ${t.review ? 'checked' : ''}><span>Cần nghiệm thu</span></label></fieldset>
        <fieldset class="fs"><legend><i>2</i>Lịch lặp</legend>
          <div class="two"><label class="fld">Lặp lại<select name="freq" data-a="freq-change">${Object.entries(FREQ).map(([k, v]) => `<option value="${k}" ${k === fq ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
          <label class="fld">Tạo việc trước<select name="lead">${[1, 2, 3, 5, 7, 10, 14].map(n => `<option value="${n}" ${Number(t.lead) === n ? 'selected' : ''}>${n} ngày</option>`).join('')}</select></label></div>
          ${sched}</fieldset>
        <fieldset class="fs"><legend><i>3</i>Mỗi kỳ gồm <span class="hint" style="text-transform:none;letter-spacing:0">(không bắt buộc)</span></legend>
          <label class="fld">Các bước cần làm <span class="hint">(checklist – người phụ trách tự tick; mỗi dòng một bước)</span><textarea name="checklist" rows="3" placeholder="VD: Lấy số từ CRM&#10;Đối chiếu kho xe&#10;Gửi nhóm Zalo">${esc((t.checklist || []).join('\n'))}</textarea></label>
          <div class="fld"><b class="lbl">Phần việc giao cho người khác</b><span class="hint">Mỗi kỳ, mỗi dòng tự thành một việc con giao cho người đó, hạn theo hạn kỳ. VD: 4 TCN mỗi người nộp số liệu chi nhánh, người phụ trách chính tổng hợp.</span>${subRows(t.subs || [], false)}</div></fieldset>
        <label class="sw"><input type="checkbox" name="active" ${t.active !== false ? 'checked' : ''}><span>Đang chạy</span></label>`,
      foot: `${t.id ? `<button type="button" class="btn bad" data-a="del-tpl" data-id="${t.id}">Xoá</button>` : `<button type="button" class="btn" data-a="close">Huỷ</button>`}<button class="btn pri">${t.id ? 'Lưu' : 'Tạo mẫu'}</button>`,
    };
  },
  user(sh) {
    const u = sh.user || { role: 'member', active: true, dept: S.depts[0] };
    return {
      title: u.email ? 'Sửa người dùng' : 'Thêm người dùng',
      body: `<label class="fld">Gmail<input type="email" name="email" required value="${esc(u.email || '')}" ${u.email ? 'readonly' : 'autofocus'} placeholder="ten@gmail.com"></label>
        <label class="fld">Tên hiển thị<input name="name" required value="${esc(u.name || '')}"></label>
        <div class="two"><label class="fld">Phòng ban<select name="dept">${S.depts.map(d => `<option ${d === u.dept ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></label>
        <label class="fld">Vai trò<select name="role">${Object.entries(ROLE).map(([k, v]) => `<option value="${k}" ${k === u.role ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
        <label class="fld">Chức danh<input name="title" value="${esc(u.title || '')}" placeholder="VD: Trưởng CN Mê Linh"></label>
        ${u.email ? `<label class="sw"><input type="checkbox" name="active" ${u.active !== false ? 'checked' : ''}><span>Đang hoạt động<small>Bỏ chọn để khoá (người nghỉ việc)</small></span></label>` : ''}`,
      foot: `<button type="button" class="btn" data-a="close">Huỷ</button><button class="btn pri">Lưu</button>`,
    };
  },
  depts: () => ({ title: 'Phòng ban', body: `<label class="fld">Danh sách phòng ban <span class="hint">mỗi dòng một phòng</span><textarea name="depts" rows="8">${esc(S.depts.join('\n'))}</textarea></label>`, foot: `<button type="button" class="btn" data-a="close">Huỷ</button><button class="btn pri">Lưu</button>` }),
  menu() {
    const P = window.__push;
    const r = (h, icon, l) => `<button type="button" class="row" data-a="go" data-h="${h}">${ic(icon, 20)} ${l}</button>`;
    return {
      title: S.me.name,
      body: `<div style="font-size:13px;color:var(--mute);margin-top:-4px">${esc(me())} · ${esc(S.me.dept || '')} · ${ROLE[S.me.role]}</div>
        <div class="list menu">${isMgr() ? r('#/baocao', 'chart', 'Báo cáo') : ''}${r('#/duan', 'folder', 'Dự án')}${r('#/mau', 'repeat', 'Việc định kỳ')}${myDept() || isAdmin() ? r('#/phong', 'users', isAdmin() ? 'Phòng ban' : 'Phòng của tôi') : ''}${isAdmin() ? r('#/admin', 'gear', 'Quản trị người dùng') : ''}
          ${P && P.state === 'default' ? `<button type="button" class="row" data-a="push-on">${ic('bell', 20)} Bật thông báo</button>` : ''}
          <button type="button" class="row" data-a="signout" style="color:var(--red-d)">Đăng xuất</button></div>`,
    };
  },
  member(sh) {
    const list = allTasks().filter(t => t.owner === sh.email && isOpen(t)).sort((a, b) => (isLate(b) - isLate(a)) || byDue(a, b));
    return { title: nm(sh.email), body: listBox(list.map(t => taskRow(t, { who: 'assigner' })), 'Không có việc đang mở.') + `<button type="button" class="btn pri" data-a="create-task" data-owner="${esc(sh.email)}">+ Giao việc cho ${esc(nm(sh.email))}</button>` };
  },
  taskmenu(sh) {
    const t = S.tasks.get(sh.id);
    return {
      title: 'Thao tác',
      body: `<div class="list menu">
        <button type="button" class="row" data-a="edit-task" data-id="${t.id}">Sửa việc (tên, người, hạn…)</button>
        ${!t.parentId && isOpen(t) ? `<button type="button" class="row" data-a="create-task" data-parent="${t.id}">Thêm việc con</button>` : ''}
        ${t.assigner === me() || isAdmin() ? `<button type="button" class="row" data-a="del-task" data-id="${t.id}" style="color:var(--red-d)">Xoá việc</button>` : ''}</div>`,
    };
  },
  demo() {
    const us = store.users();
    return { title: 'Xem dưới góc nhìn của…', body: `<div class="list menu">${us.map(u => `<button type="button" class="row" data-a="demo-login" data-e="${u.email}">${av(u.email)}<span class="main-c"><span class="ttl">${esc(u.name)}</span><span class="meta"><span>${esc(u.dept)} · ${ROLE[u.role]}</span></span></span></button>`).join('')}</div>` };
  },
};

// ============ NGHIỆP VỤ ============
const now = () => Date.now();
const logOp = (taskId, text, kind = 'event') => ({ op: 'set', path: `tasks/${taskId}/log/${store.newId(`tasks/${taskId}/log`)}`, data: { by: me(), text, kind, at: now() }, merge: false });
const notiOp = (to, title, body, taskId) => (to && to !== me()) ? { op: 'set', path: `notis/${store.newId('notis')}`, data: { to, from: me(), title, body: body || '', taskId: taskId || '', at: now(), read: false, pushed: false }, merge: false } : null;
const clean = ops => ops.filter(Boolean);
function access(t, parent) {
  const viewers = viewersOf(t, parent);
  return { viewers, act: t.arch ? [] : viewers, actDept: t.arch ? [] : [...new Set([t.ownerDept, t.assignerDept].filter(Boolean))] };
}

async function saveTask(form, sh) {
  const fd = new FormData(form);
  const title = (fd.get('title') || '').trim();
  if (!title) { toast('Nhập tên việc'); form.title.focus(); return; }
  const old = sh.task?.id ? sh.task : null;
  const parentId = old?.parentId ?? sh.parentId ?? null;
  const parent = parentId ? (S.tasks.get(parentId) || await store.get(`tasks/${parentId}`)) : null;
  const owner = fd.get('owner');
  const base = {
    title, owner, due: fd.get('due') || '', note: (fd.get('note') || '').trim(),
    review: fd.get('review') === 'on', watchers: fd.getAll('watchers'),
    projectId: parent ? (parent.projectId || '') : (fd.get('projectId') || ''),
    phase: parent ? (parent.phase || '') : (fd.get('projectId') ? (fd.get('phase') || '') : ''),
    ownerDept: deptOf(owner), updatedAt: now(),
  };
  if (old) {
    const t = { ...old, ...base };
    const ownerChanged = old.owner !== owner;
    if (ownerChanged) {
      Object.assign(base, { accept: t.ownerDept !== t.assignerDept ? 'pending' : 'none', acceptAskedAt: now(), acceptNote: '', acceptReminded: false });
      if (old.status === 'review') base.status = 'doing';
    }
    Object.assign(base, access({ ...t, ...base }, parent));
    const ops = [{ op: 'update', path: `tasks/${old.id}`, data: base }, logOp(old.id, ownerChanged ? `đã chuyển việc sang ${nm(owner)}` : 'đã sửa việc')];
    if (ownerChanged) ops.push(notiOp(owner, base.accept === 'pending' ? `${short(t.assignerDept)} giao bạn 1 việc, cần tiếp nhận` : `${nm(me())} giao bạn 1 việc`, t.title, old.id));
    if (old.projectId !== base.projectId && !parentId) {
      if (old.projectId) ops.push({ op: 'update', path: `projects/${old.projectId}`, data: { taskTotal: store.inc(-1), ...(old.status === 'done' ? { taskDone: store.inc(-1) } : {}) } });
      if (base.projectId) ops.push({ op: 'update', path: `projects/${base.projectId}`, data: { taskTotal: store.inc(1), ...(old.status === 'done' ? { taskDone: store.inc(1) } : {}) } });
    }
    await store.batch(clean(ops));
    closeSheet(); toast('Đã lưu');
    return;
  }
  const id = store.newId('tasks');
  const cross = base.ownerDept && deptOf(me()) && base.ownerDept !== deptOf(me());
  const t = {
    ...base, parentId, assigner: me(), assignerDept: deptOf(me()), status: 'todo',
    accept: cross ? 'pending' : 'none', acceptAskedAt: cross ? now() : null,
    checklist: (fd.get('checklist') || '').split('\n').map(s => s.trim()).filter(Boolean).map(s => ({ t: s, d: false })),
    subTotal: 0, subDone: 0, createdAt: now(), arch: false,
  };
  const subs = parent ? [] : readSubs(fd, title);
  if (subs.length) { t.subTotal = subs.length; t.status = 'doing'; }
  Object.assign(t, access(t, parent));
  if (subs.length) { t.viewers = [...new Set([...t.viewers, ...subs.map(x => x.owner)])]; t.act = t.viewers; }
  const ops = [{ op: 'set', path: `tasks/${id}`, data: t, merge: false }, logOp(id, subs.length ? `đã tạo việc, chia ${subs.length} phần` : 'đã tạo việc')];
  subs.forEach((x, i) => {
    const sid = store.newId('tasks'), sc = deptOf(x.owner) && deptOf(me()) && deptOf(x.owner) !== deptOf(me());
    const st = { title: x.title, owner: x.owner, ownerDept: deptOf(x.owner), assigner: me(), assignerDept: deptOf(me()), due: x.due || t.due, note: '', review: t.review, watchers: [],
      projectId: t.projectId, phase: t.phase, parentId: id, status: 'todo', accept: sc ? 'pending' : 'none', acceptAskedAt: sc ? now() : null,
      checklist: [], subTotal: 0, subDone: 0, createdAt: now() + i + 1, updatedAt: now(), arch: false };
    Object.assign(st, access(st, t));
    ops.push({ op: 'set', path: `tasks/${sid}`, data: st, merge: false }, logOp(sid, 'đã tạo việc'));
    if (x.owner !== owner) ops.push(notiOp(x.owner, sc ? `${short(st.assignerDept)} giao bạn 1 việc, cần tiếp nhận` : `${nm(me())} giao bạn 1 việc`, `${st.title}${st.due ? ' · hạn ' + fmtDM(st.due) : ''}`, sid));
  });
  if (parent) {
    const pd = { subTotal: store.inc(1), updatedAt: now() };
    if (parent.status === 'done' || parent.status === 'todo') pd.status = 'doing';
    ops.push({ op: 'update', path: `tasks/${parent.id}`, data: pd });
  } else if (t.projectId) ops.push({ op: 'update', path: `projects/${t.projectId}`, data: { taskTotal: store.inc(1) } });
  ops.push(notiOp(owner, cross ? `${short(t.assignerDept)} giao bạn 1 việc, cần tiếp nhận` : `${nm(me())} giao bạn 1 việc`, `${t.title}${t.due ? ' · hạn ' + fmtDM(t.due) : ''}`, id));
  for (const w of t.watchers) ops.push(notiOp(w, 'Bạn được thêm theo dõi việc', t.title, id));
  await store.batch(clean(ops));
  closeSheet();
  toast(cross ? `Đã giao – chờ ${nm(owner)} bấm nhận việc` : owner === me() ? 'Đã tạo việc' : 'Đã giao việc');
  if (!parent) openTask(id);
}

async function setDone(t, note) {
  const parent = t.parentId ? S.tasks.get(t.parentId) : null;
  const ops = [{ op: 'update', path: `tasks/${t.id}`, data: { status: 'done', doneAt: now(), updatedAt: now(), doneNote: note || '', returnNote: '' } }];
  if (t.parentId) ops.push({ op: 'update', path: `tasks/${t.parentId}`, data: { subDone: store.inc(1), updatedAt: now() } });
  else if (t.projectId) ops.push({ op: 'update', path: `projects/${t.projectId}`, data: { taskDone: store.inc(1) } });
  if (parent && parent.owner !== t.owner && (parent.subDone || 0) + 1 >= (parent.subTotal || 0)) ops.push(notiOp(parent.owner, 'Các việc con đã xong hết', parent.title, parent.id));
  return ops;
}

const ACT = {
  async accept(id) {
    const t = S.tasks.get(id);
    await store.batch(clean([{ op: 'update', path: `tasks/${id}`, data: { accept: 'accepted', acceptedAt: now(), updatedAt: now() } }, logOp(id, 'đã nhận việc'), notiOp(t.assigner, `${nm(me())} đã nhận việc`, t.title, id)]));
    toast('Đã nhận việc');
  },
  async agree(id) {
    const t = S.tasks.get(id);
    await store.batch(clean([{ op: 'update', path: `tasks/${id}`, data: { accept: 'accepted', due: t.proposedDue, updatedAt: now() } }, logOp(id, `đồng ý dời hạn sang ${fmtDM(t.proposedDue)}`), notiOp(t.owner, `Đồng ý dời hạn sang ${fmtDM(t.proposedDue)}`, t.title, id)]));
  },
  async keepdue(id) {
    const t = S.tasks.get(id);
    await store.batch(clean([{ op: 'update', path: `tasks/${id}`, data: { accept: 'accepted', updatedAt: now() } }, logOp(id, `giữ hạn ${fmtDM(t.due)}`), notiOp(t.owner, `Giữ nguyên hạn ${fmtDM(t.due)}`, t.title, id)]));
  },
  async start(id) { await store.batch([{ op: 'update', path: `tasks/${id}`, data: { status: 'doing', startedAt: now(), updatedAt: now() } }, logOp(id, 'bắt đầu làm')]); },
  async unsubmit(id) { await store.batch([{ op: 'update', path: `tasks/${id}`, data: { status: 'doing', updatedAt: now() } }, logOp(id, 'rút lại để sửa')]); },
  async approve(id) {
    const t = S.tasks.get(id);
    const ops = await setDone(t, t.submitNote);
    ops.push(logOp(id, 'đã duyệt · xong'), notiOp(t.owner, 'Việc đã được duyệt ✓', t.title, id));
    await store.batch(clean(ops)); toast('Đã duyệt');
  },
  async reopen(id) {
    const t = S.tasks.get(id);
    const ops = [{ op: 'update', path: `tasks/${id}`, data: { status: 'doing', doneAt: null, updatedAt: now(), arch: false, ...access({ ...t, arch: false }, t.parentId ? S.tasks.get(t.parentId) : null) } }, logOp(id, 'mở lại việc')];
    if (t.parentId) ops.push({ op: 'update', path: `tasks/${t.parentId}`, data: { subDone: store.inc(-1), status: 'doing' } });
    else if (t.projectId) ops.push({ op: 'update', path: `projects/${t.projectId}`, data: { taskDone: store.inc(-1) } });
    ops.push(notiOp(t.owner, 'Việc được mở lại', t.title, id));
    await store.batch(clean(ops));
  },
  async del(id) {
    const t = S.tasks.get(id);
    if (!confirm(`Xoá việc “${t.title}”${t.subTotal ? ` và ${t.subTotal} việc con` : ''}? Không khôi phục được.`)) return;
    const ops = [{ op: 'delete', path: `tasks/${id}` }];
    for (const s of allTasks().filter(x => x.parentId === id)) ops.push({ op: 'delete', path: `tasks/${s.id}` });
    if (t.parentId) ops.push({ op: 'update', path: `tasks/${t.parentId}`, data: { subTotal: store.inc(-1), ...(t.status === 'done' ? { subDone: store.inc(-1) } : {}) } });
    else if (t.projectId) ops.push({ op: 'update', path: `projects/${t.projectId}`, data: { taskTotal: store.inc(-1), ...(t.status === 'done' ? { taskDone: store.inc(-1) } : {}) } });
    if (t.owner !== me()) ops.push(notiOp(t.owner, 'Việc đã bị huỷ', t.title, ''));
    await store.batch(clean(ops));
    closeSheet(); toast('Đã xoá');
    if (t.parentId) openTask(t.parentId); else closeTask();
  },
};

async function submitSheet(form) {
  const sh = S.sheet, fd = new FormData(form);
  for (const el of form.querySelectorAll('[required]')) if (!String(el.value || '').trim()) { toast('Vui lòng điền đủ thông tin bắt buộc'); el.focus(); return; }
  if (sh.kind === 'task') return saveTask(form, sh);
  const t = sh.id ? S.tasks.get(sh.id) : null;
  if (sh.kind === 'propose') {
    await store.batch(clean([{ op: 'update', path: `tasks/${t.id}`, data: { accept: 'proposed', proposedDue: fd.get('due'), acceptNote: fd.get('note'), updatedAt: now() } }, logOp(t.id, `xin dời hạn sang ${fmtDM(fd.get('due'))}: ${fd.get('note')}`), notiOp(t.assigner, `${nm(me())} xin dời hạn`, `${t.title} → ${fmtDM(fd.get('due'))}`, t.id)]));
    closeSheet(); return toast('Đã gửi đề xuất');
  }
  if (sh.kind === 'reject') {
    await store.batch(clean([{ op: 'update', path: `tasks/${t.id}`, data: { accept: 'rejected', acceptNote: fd.get('note'), updatedAt: now() } }, logOp(t.id, `từ chối: ${fd.get('note')}`), notiOp(t.assigner, `${nm(me())} từ chối việc`, `${t.title}: ${fd.get('note')}`, t.id)]));
    closeSheet(); return toast('Đã từ chối');
  }
  if (sh.kind === 'ret') {
    await store.batch(clean([{ op: 'update', path: `tasks/${t.id}`, data: { status: 'doing', returnNote: fd.get('note'), returnedAt: now(), updatedAt: now() } }, logOp(t.id, `trả lại: ${fd.get('note')}`), notiOp(t.owner, 'Việc bị trả lại', `${t.title}: ${fd.get('note')}`, t.id)]));
    closeSheet(); return toast('Đã trả lại');
  }
  if (sh.kind === 'finish') {
    const note = (fd.get('note') || '').trim();
    const links = fd.getAll('link').map(x => String(x).trim()).filter(Boolean).map(x => /^https?:\/\//i.test(x) ? x : 'https://' + x);
    const pend = S.sheet.files || [], files = [], btn = form.querySelector('.sheet-ft .btn.pri'), label = btn?.textContent;
    for (let i = 0; i < pend.length; i++) {
      if (btn) btn.textContent = `Đang tải file ${i + 1}/${pend.length}…`;
      try { files.push(await uploadFile(pend[i], t.id)); }
      catch (err) { if (btn) btn.textContent = label; throw new Error(`File “${pend[i].name}”: ${err.message || err}`); }
    }
    const result = (note || links.length || files.length) ? { text: note, links, files, by: me(), at: now() } : null;
    const extra = [links.length ? `${links.length} link` : '', files.length ? `${files.length} file` : ''].filter(Boolean).join(', ');
    const logTxt = (note ? `: ${note}` : '') + (extra ? ` (kèm ${extra})` : '');
    if (t.review && t.assigner !== me()) {
      await store.batch(clean([{ op: 'update', path: `tasks/${t.id}`, data: { status: 'review', submittedAt: now(), submitNote: note, result, updatedAt: now() } }, logOp(t.id, 'báo xong · gửi duyệt' + logTxt), notiOp(t.assigner, `${t.title} chờ bạn duyệt`, `${nm(me())} đã báo xong${extra ? ' · kèm ' + extra : ''}`, t.id)]));
      closeSheet(); return toast('Đã gửi duyệt');
    }
    const ops = await setDone(t, note);
    if (result) ops[0].data.result = result;
    ops.push(logOp(t.id, 'đã hoàn thành' + logTxt), notiOp(t.assigner, `${nm(me())} đã hoàn thành`, t.title, t.id));
    await store.batch(clean(ops)); closeSheet(); celebrate(); return;
  }
  if (sh.kind === 'project') {
    const p = sh.project;
    const data = {
      name: fd.get('name').trim(), owner: fd.get('owner'), due: fd.get('due') || '', note: (fd.get('note') || '').trim(),
      phases: (fd.get('phases') || '').split('\n').map(s => s.trim()).filter(Boolean),
      members: [...new Set([fd.get('owner'), me(), ...fd.getAll('members')])], dept: deptOf(fd.get('owner')), updatedAt: now(),
    };
    if (p?.id) { data.status = fd.get('closed') === 'on' ? 'closed' : 'active'; await store.update(`projects/${p.id}`, data); closeSheet(); return toast('Đã lưu dự án'); }
    const id = store.newId('projects');
    await store.set(`projects/${id}`, { ...data, status: 'active', taskTotal: 0, taskDone: 0, createdAt: now(), createdBy: me() }, false);
    closeSheet(); return go(`#/duan/${id}`);
  }
  if (sh.kind === 'tpl') {
    const old = sh.tpl?.id ? sh.tpl : null;
    const data = {
      title: fd.get('title').trim(), freq: fd.get('freq'), dow: Number(fd.get('dow') || 1), day: Number(fd.get('day') || 1), month: Number(fd.get('month') || 1),
      lead: Number(fd.get('lead') || 3), owner: fd.get('owner'), review: fd.get('review') === 'on', active: fd.get('active') === 'on',
      checklist: (fd.get('checklist') || '').split('\n').map(s => s.trim()).filter(Boolean),
      subs: readSubs(fd, fd.get('title').trim()).map(x => ({ title: x.title, owner: x.owner })),
      updatedAt: now(),
    };
    const id = old?.id || store.newId('templates');
    if (!old) Object.assign(data, { assigner: me(), createdAt: now() });
    await store.set(`templates/${id}`, data, true);
    closeSheet(); toast('Đã lưu việc định kỳ');
    const made = await genInstance({ ...old, ...data, id, assigner: old?.assigner || me() });
    if (made) toast(`Đã tạo việc kỳ ${fmtDM(made)}`);
    return;
  }
  if (sh.kind === 'user') {
    const email = fd.get('email').trim().toLowerCase();
    await store.set(`users/${email}`, { name: fd.get('name').trim(), dept: fd.get('dept'), role: fd.get('role'), title: (fd.get('title') || '').trim(), active: sh.user?.email ? fd.get('active') === 'on' : true, updatedAt: now() }, true);
    closeSheet(); return toast('Đã lưu');
  }
  if (sh.kind === 'depts') {
    await store.set('meta/config', { depts: (fd.get('depts') || '').split('\n').map(s => s.trim()).filter(Boolean) }, true);
    closeSheet(); return toast('Đã lưu');
  }
}

async function genInstance(tpl) {
  const inst = dueInstance(tpl);
  if (!inst) return null;
  const assigner = tpl.assigner || me();
  const t = {
    title: tpl.title, owner: tpl.owner, assigner, ownerDept: deptOf(tpl.owner), assignerDept: deptOf(assigner),
    due: inst.due, note: '', review: !!tpl.review, watchers: [], projectId: '', phase: '', parentId: null,
    status: 'todo', accept: 'none', checklist: (tpl.checklist || []).map(s => ({ t: s, d: false })),
    subTotal: (tpl.subs || []).length, subDone: 0, templateId: tpl.id, createdAt: now(), updatedAt: now(), arch: false,
  };
  Object.assign(t, access(t));
  const ops = [{ path: `tasks/${inst.id}`, data: t }];
  (tpl.subs || []).forEach((s, i) => {
    const so = s.owner || tpl.owner;
    const st = { title: s.title, owner: so, assigner: tpl.owner, ownerDept: deptOf(so), assignerDept: deptOf(tpl.owner), due: inst.due, note: '', review: false, watchers: [], projectId: '', phase: '', parentId: inst.id, status: 'todo', accept: deptOf(so) !== deptOf(tpl.owner) ? 'pending' : 'none', acceptAskedAt: now(), checklist: [], subTotal: 0, subDone: 0, templateId: tpl.id, createdAt: now() + i, updatedAt: now(), arch: false };
    Object.assign(st, access(st, t));
    ops.push({ path: `tasks/${inst.id}_${i + 1}`, data: st });
  });
  const ok = await store.createIfMissing(ops).catch(e => { console.warn(e); return false; });
  return ok ? inst.due : null;
}

function celebrate() {
  toast('Hoàn thành ✓');
  const c = document.createElement('div');
  c.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:80';
  c.innerHTML = Array.from({ length: 18 }, (_, i) => `<span style="position:absolute;left:${50 + (Math.random() * 40 - 20)}%;top:60%;width:8px;height:8px;border-radius:2px;background:${['#F8D25A', '#25216D', '#1E7D4F', '#DB2777'][i % 4]};transition:transform .9s cubic-bezier(.2,.7,.3,1),opacity .9s;"></span>`).join('');
  document.body.appendChild(c);
  requestAnimationFrame(() => c.querySelectorAll('span').forEach(s => { s.style.transform = `translate(${Math.random() * 300 - 150}px,${-200 - Math.random() * 200}px) rotate(${Math.random() * 360}deg)`; s.style.opacity = '0'; }));
  setTimeout(() => c.remove(), 1000);
}

// ============ SỰ KIỆN ============
function onClick(e) {
  const el = e.target.closest('[data-a]');
  if (!el) return;
  const a = el.dataset.a, d = el.dataset;
  if (['submit-sheet', 'addchk', 'comment', 'owner-change', 'proj-change', 'freq-change', 'who', 'deptsel', 'pick-files'].includes(a)) return;
  if (a === 'scrim') { if (e.target === el) closeSheet(); return; }
  if (a === 'tick' || a === 'untick') return onTick(e, el);
  e.preventDefault();
  const inSheet = !!el.closest('#sheet');
  switch (a) {
    case 'go': if (inSheet) closeSheet(); return go(d.h);
    case 'open': if (inSheet) closeSheet(); return openTask(d.id);
    case 'close-task': return closeTask();
    case 'close': return closeSheet();
    case 'sub-add': { const box = el.parentElement.querySelector('.subrows'); box.insertAdjacentHTML('beforeend', subRow({}, box.dataset.due === '1')); box.lastElementChild.querySelector('select').focus(); return; }
    case 'sub-del': return el.closest('.subrow').remove();
    case 'mtab': S.mineTab = d.v; S.who = ''; return render();
    case 'depttab': S.deptTab = d.v; return render();
    case 'rep-p': S.repP = d.v; return render();
    case 'link-add': { const box = el.parentElement.querySelector('.links'); box.insertAdjacentHTML('beforeend', '<input name="link" type="text" inputmode="url" autocomplete="off" placeholder="Dán link khác…">'); box.lastElementChild.focus(); return; }
    case 'file-del': S.sheet.files.splice(+d.i, 1); return renderFiles();
    case 'rep-dept': S.repDept = S.repDept === d.v ? '__none' : d.v; S.repUser = ''; return render();
    case 'rep-user': S.repUser = d.e === S.repUser ? '' : d.e; render(); if (S.repUser) setTimeout(() => $('#repdetail')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30); return;
    case 'deptf': S.deptF = d.v; S.deptTab = 'giao'; return render();
    case 'toggle-done': S.mineShowDone = !S.mineShowDone; return render();
    case 'cday': S.cal.day = d.d; if (d.d.slice(0, 7) !== S.cal.month) S.cal.month = d.d.slice(0, 7); return render();
    case 'cmonth': { const [y, m] = S.cal.month.split('-').map(Number); const nd = new Date(y, m - 1 + Number(d.n), 1); S.cal.month = ymd(nd).slice(0, 7); S.cal.day = ymd(nd); return render(); }
    case 'ctoday': S.cal.month = today().slice(0, 7); S.cal.day = today(); return render();
    case 'cscope': S.cal.scope = d.v; return render();
    case 'create': return openSheet({ kind: 'create' });
    case 'pick-create': return d.k === 'task' ? openSheet({ kind: 'task', due: S.route.name === 'lich' ? S.cal.day : '' }) : d.k === 'project' ? openSheet({ kind: 'project' }) : openSheet({ kind: 'tpl' });
    case 'create-task': return openSheet({ kind: 'task', parentId: d.parent || null, projectId: d.p || '', phase: d.ph || '', task: d.owner ? { owner: d.owner } : null, due: d.due || '' });
    case 'qdate': { const f = el.form; f.due.value = d.v; f.querySelectorAll('.qd button').forEach(b => b.classList.toggle('on', b === el)); return; }
    case 'edit-task': return openSheet({ kind: 'task', task: S.tasks.get(d.id) });
    case 'del-task': return guard(() => ACT.del(d.id));
    case 'task-menu': return openSheet({ kind: 'taskmenu', id: d.id });
    case 'accept': case 'agree': case 'keepdue': case 'start': case 'unsubmit': case 'approve': case 'reopen': return guard(() => ACT[a](d.id));
    case 'propose': return openSheet({ kind: 'propose', id: d.id });
    case 'reject': return openSheet({ kind: 'reject', id: d.id });
    case 'return': return openSheet({ kind: 'ret', id: d.id });
    case 'finish': return openSheet({ kind: 'finish', id: d.id });
    case 'new-project': return openSheet({ kind: 'project' });
    case 'edit-project': return openSheet({ kind: 'project', project: S.projects.find(p => p.id === d.id) });
    case 'new-tpl': return openSheet({ kind: 'tpl' });
    case 'edit-tpl': return openSheet({ kind: 'tpl', tpl: S.templates.find(x => x.id === d.id) });
    case 'del-tpl': if (confirm('Xoá mẫu này? Các việc đã tạo vẫn giữ nguyên.')) guard(async () => { await store.remove(`templates/${d.id}`); closeSheet(); }, 'Đã xoá mẫu'); return;
    case 'edit-user': return openSheet({ kind: 'user', user: d.e ? S.users.get(d.e) : null });
    case 'edit-depts': return openSheet({ kind: 'depts' });
    case 'menu': return openSheet({ kind: 'menu' });
    case 'member': return openSheet({ kind: 'member', email: d.e });
    case 'open-noti': guard(() => store.update(`notis/${d.id}`, { read: true })); if (d.t) openTask(d.t); return;
    case 'read-all': return guard(() => store.batch(S.notis.filter(n => !n.read).map(n => ({ op: 'update', path: `notis/${n.id}`, data: { read: true } }))));
    case 'signin': return guard(() => store.signIn());
    case 'signout': closeSheet(); window.__push?.logout?.(); return store.signOut();
    case 'push-on': closeSheet(); return window.__push?.enable?.();
    case 'demo-login': closeSheet(); stopData(); S.me = null; store.loginAs(d.e); location.hash = '#/home'; return;
    case 'demo-switch': return openSheet({ kind: 'demo' });
  }
}
async function onTick(e, el) {
  const t = S.tasks.get(el.dataset.id), i = Number(el.dataset.i);
  if (!t) return;
  e.preventDefault();
  const cl = (t.checklist || []).map(c => ({ ...c }));
  if (el.dataset.a === 'untick') cl.splice(i, 1); else cl[i].d = !cl[i].d;
  const patch = { checklist: cl, updatedAt: now() };
  if (t.status === 'todo' && el.dataset.a === 'tick') patch.status = 'doing';
  await guard(() => store.update(`tasks/${t.id}`, patch));
}
async function onSubmit(e) {
  const f = e.target.closest('form'); if (!f) return;
  e.preventDefault();
  const a = f.dataset.a;
  const btn = f.querySelector('button:not([type=button])'); if (btn) btn.disabled = true;
  try {
    if (a === 'submit-sheet') await guard(() => submitSheet(f));
    else if (a === 'addchk') {
      const v = f.t.value.trim(); if (!v) return;
      const t = S.tasks.get(f.dataset.id); f.t.value = '';
      await guard(() => store.update(`tasks/${t.id}`, { checklist: [...(t.checklist || []), { t: v, d: false }], updatedAt: now() }));
    } else if (a === 'comment') {
      const v = f.t.value.trim(); if (!v) return;
      const t = S.tasks.get(f.dataset.id); f.t.value = '';
      const to = [...new Set([t.owner, t.assigner, ...(t.watchers || [])])].filter(x => x !== me());
      await guard(() => store.batch(clean([logOp(t.id, v, 'comment'), { op: 'update', path: `tasks/${t.id}`, data: { updatedAt: now() } }, ...to.map(x => notiOp(x, `${nm(me())} trao đổi`, `${t.title}: ${v}`, t.id))])));
    }
  } finally { if (btn) btn.disabled = false; }
}
function onChange(e) {
  const el = e.target, a = el.dataset.a;
  if (a === 'who') { S.who = el.value; return render(); }
  if (a === 'pick-files') {
    const big = [...el.files].filter(f => f.size > 25 * 1048576);
    S.sheet.files = [...(S.sheet.files || []), ...[...el.files].filter(f => f.size <= 25 * 1048576)]; el.value = '';
    if (big.length) toast(`Bỏ qua ${big.length} file quá 25MB`);
    return renderFiles();
  }
  if (a === 'deptsel') { S.deptSel = el.value; return render(); }
  if (a === 'owner-change') {
    const h = $('#xhint'); if (h) h.innerHTML = xhint(el.value);
    const rv = el.form.review; if (rv && !S.sheet.task?.id) rv.checked = el.value !== me();
    const sb = el.form.querySelector('.sheet-ft .btn.pri'); if (sb && !S.sheet.task?.id) sb.textContent = el.value === me() ? 'Tạo việc' : 'Giao việc';
  }
  if (el.name === 'due' && el.form?.querySelector('.qd')) el.form.querySelectorAll('.qd button').forEach(b => b.classList.toggle('on', b.dataset.v === el.value));
  if (a === 'proj-change') {
    const p = S.projects.find(x => x.id === el.value);
    el.form.phase.innerHTML = (p?.phases || []).map(ph => `<option>${esc(ph)}</option>`).join('') || '<option value="">—</option>';
  }
  if (a === 'freq-change') {
    const keep = Object.fromEntries(new FormData(el.form));
    S.sheet = { ...S.sheet, freq: el.value, tpl: { ...(S.sheet.tpl || {}), ...keep, freq: el.value, checklist: (keep.checklist || '').split('\n').filter(Boolean), subs: (() => { const f = new FormData(el.form), tt = f.getAll('sub_t'); return f.getAll('sub_o').map((o, i) => ({ title: tt[i] || '', owner: o })); })(), active: keep.active === 'on', review: keep.review === 'on', id: S.sheet.tpl?.id } };
    if (!S.sheet.tpl.id) delete S.sheet.tpl.id;
    drawSheet();
  }
}

// ============ KHỞI ĐỘNG ============
export function start(st, cfg) {
  store = st; CFG = cfg || {};
  document.addEventListener('click', onClick);
  document.addEventListener('submit', onSubmit);
  document.addEventListener('change', onChange);
  window.addEventListener('hashchange', onRoute);
  window.matchMedia('(min-width:1024px)').addEventListener('change', render);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (S.sheet) closeSheet(); else if (S.route.name === 't') closeTask(); } });
  S.route = parseHash();
  render();
  store.onAuth(async a => {
    S.booting = false; S.auth = a; S.me = null; S.denied = false; stopData();
    if (!a) { render(); return; }
    render();
    try {
      let u = await store.get(`users/${a.email}`);
      if (!u && CFG.OWNER_EMAIL && a.email === CFG.OWNER_EMAIL.toLowerCase()) {
        await store.set(`users/${a.email}`, { name: a.name || 'Quản trị', dept: 'Phòng Kinh doanh', role: 'admin', title: '', active: true, createdAt: now() }, true);
        if (!(await store.get('meta/config'))) await store.set('meta/config', { depts: ['Phòng Kinh doanh', 'Phòng Marketing', 'Phòng Kế toán', 'Phòng HCNS', 'Phòng Dịch vụ'] }, true);
        u = await store.get(`users/${a.email}`);
      }
      if (!u || u.active === false) { S.denied = true; render(); return; }
      S.me = { ...u, email: a.email };
      startData();
      window.__push?.login?.(a.email, render);
      onRoute();
      setTimeout(() => S.templates.filter(tp => tp.active && (tp.owner === me() || tp.assigner === me())).forEach(tp => genInstance(tp)), 2500);
    } catch (e) { console.error(e); S.denied = true; render(); }
  });
}

// Quy ước dữ liệu & hàm dùng chung (app + Apps Script dùng cùng logic)

export const STATUS = {
  todo: { label: 'Chưa làm', cls: 'st-todo' },
  doing: { label: 'Đang làm', cls: 'st-doing' },
  review: { label: 'Chờ duyệt', cls: 'st-review' },
  done: { label: 'Xong', cls: 'st-done' },
};

export const FREQ = {
  weekly: 'Hàng tuần',
  monthly: 'Hàng tháng',
  quarterly: 'Hàng quý',
  yearly: 'Hàng năm',
};

export const ROLE = { admin: 'Quản trị', manager: 'Quản lý phòng', member: 'Nhân viên' };

export const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export const COLORS = ['#4F46E5', '#0891B2', '#15803D', '#B45309', '#DB2777', '#7C3AED', '#2563EB', '#475569'];

// ---------- Ngày tháng (chuỗi YYYY-MM-DD theo giờ máy) ----------
const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const today = () => ymd(new Date());
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
export const diffDays = (a, b) => Math.round((parse(a) - parse(b)) / 86400000); // a - b
export const fmtDM = s => { if (!s) return ''; const d = parse(s); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`; };
export const fmtDow = s => DOW[parse(s).getDay()];
export const weekStart = s => { const d = parse(s); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return ymd(d); };
export const fmtTime = ms => {
  if (!ms) return '';
  const d = new Date(ms), now = new Date();
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (ymd(d) === ymd(now)) return hm;
  if (ymd(d) === addDays(ymd(now), -1)) return `${hm} hôm qua`;
  return `${hm} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
};

// ---------- Việc ----------
export const isOpen = t => t.status !== 'done';
export const isLate = (t, ref = today()) => isOpen(t) && t.status !== 'review' && t.due && t.due < ref;
export const lateDays = (t, ref = today()) => (t.due ? diffDays(ref, t.due) : 0);
export const needsAccept = t => t.accept === 'pending' || t.accept === 'proposed';
export const progress = t => {
  if (t.status === 'done') return 100;
  const st = t.subTotal || 0, cl = (t.checklist || []).length;
  if (st) return Math.round(((t.subDone || 0) / st) * 100);
  if (cl) return Math.round(((t.checklist || []).filter(c => c.d).length / cl) * 100);
  return t.status === 'review' ? 90 : t.status === 'doing' ? 30 : 0;
};

export function dueLabel(t, ref = today()) {
  if (t.status === 'done') return { text: 'Xong', tone: 'ok' };
  if (t.status === 'review') return { text: 'Chờ duyệt', tone: 'warn' };
  if (!t.due) return { text: 'Không hạn', tone: 'mute' };
  const d = diffDays(t.due, ref);
  if (d < 0) return { text: `Trễ ${-d} ngày`, tone: 'bad' };
  if (d === 0) return { text: 'Hôm nay', tone: 'warn' };
  if (d === 1) return { text: 'Ngày mai', tone: 'mute' };
  return { text: fmtDM(t.due), tone: 'mute' };
}

export function viewersOf(t, parent) {
  const s = new Set([t.assigner, t.owner, ...(t.watchers || [])]);
  if (parent) { s.add(parent.owner); s.add(parent.assigner); }
  s.delete(undefined); s.delete(null); s.delete('');
  return [...s];
}

// ---------- Việc định kỳ ----------
function lastDay(y, m) { return new Date(y, m + 1, 0).getDate(); }
function mk(y, m, d) { return ymd(new Date(y, m, Math.min(d, lastDay(y, m)))); }

// Hạn gần nhất >= from cho một mẫu định kỳ
export function nextDue(tpl, from = today()) {
  const f = parse(from);
  if (tpl.freq === 'weekly') {
    const want = Number(tpl.dow || 1) % 7; // 1=T2 ... 7=CN -> 0
    const k = (want - f.getDay() + 7) % 7;
    return addDays(from, k);
  }
  const day = Number(tpl.day || 1);
  if (tpl.freq === 'monthly') {
    for (let i = 0; i < 2; i++) {
      const s = mk(f.getFullYear(), f.getMonth() + i, day);
      if (s >= from) return s;
    }
  }
  if (tpl.freq === 'quarterly') {
    const mq = Number(tpl.month || 1) - 1; // tháng thứ mấy trong quý (0-2)
    const q0 = Math.floor(f.getMonth() / 3) * 3;
    for (let i = 0; i < 3; i++) {
      const s = mk(f.getFullYear(), q0 + i * 3 + mq, day);
      if (s >= from) return s;
    }
  }
  if (tpl.freq === 'yearly') {
    const m = Number(tpl.month || 1) - 1;
    for (let i = 0; i < 2; i++) {
      const s = mk(f.getFullYear() + i, m, day);
      if (s >= from) return s;
    }
  }
  return null;
}

export function tplSchedule(tpl) {
  if (tpl.freq === 'weekly') return `${FREQ.weekly} · ${DOW[Number(tpl.dow || 1) % 7]}`;
  if (tpl.freq === 'monthly') return `${FREQ.monthly} · ngày ${tpl.day}`;
  if (tpl.freq === 'quarterly') return `${FREQ.quarterly} · ngày ${tpl.day} tháng thứ ${tpl.month || 1}`;
  if (tpl.freq === 'yearly') return `${FREQ.yearly} · ${tpl.day}/${tpl.month}`;
  return '';
}

// Lần thực hiện cần tạo (nếu tới kỳ): trả về {id, due} hoặc null
export function dueInstance(tpl, ref = today()) {
  if (!tpl.active) return null;
  const due = nextDue(tpl, ref);
  if (!due) return null;
  const lead = Number(tpl.lead ?? 3);
  if (diffDays(due, ref) > lead) return null;
  return { id: `r_${tpl.id}_${due}`, due };
}

export const initials = name => {
  const p = String(name || '?').trim().split(/\s+/);
  const a = p.length > 1 ? p[p.length - 2][0] + p[p.length - 1][0] : p[0].slice(0, 2);
  return a.toUpperCase();
};
export const colorFor = key => {
  let h = 0; for (const ch of String(key || '')) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return COLORS[h % COLORS.length];
};

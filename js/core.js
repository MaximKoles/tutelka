'use strict';

/* ==========================================================================
   Тютелька — ядро: константы, утилиты, состояние, расчёты
   ========================================================================== */

const APP_VERSION = '1.6.0';
const BUILD_DATE = '2026-12-23';
const KEY = 'tyutelka_v1';
const KEY_AT = 'tyutelka_v1_at';
const IDB_NAME = 'tyutelka_db';
const IDB_STORE = 'kv';
const IDB_KEY = 'state';
const DONATE_PHONE = '89001223308';
const DONATE_PHONE_FMT = '8 900 122-33-08';
const DEFAULT_PERIOD = '6';

const MONTHS_NOM = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const MONTHS_PREP = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];
const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const WEEKDAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];

const STARTER_CATS = [
  { type: 'expense', name: 'Питание и быт' },
  { type: 'expense', name: 'Жильё' },
  { type: 'expense', name: 'Транспорт' },
  { type: 'expense', name: 'Здоровье' },
  { type: 'expense', name: 'Одежда' },
  { type: 'expense', name: 'Подарки' },
  { type: 'expense', name: 'Развлечения' },
  { type: 'expense', name: 'Обучение' },
  { type: 'expense', name: 'Подписки' },
  { type: 'expense', name: 'Кредиты и долги' },
  { type: 'income', name: 'Зарплата' },
  { type: 'income', name: 'Подработка' },
  { type: 'income', name: 'Подарки и помощь' },
  { type: 'income', name: 'Прочее' }
];

const CAT_COLORS = ['#FF6B5E', '#E8A416', '#3A63A8', '#6E4AB0', '#0E7A55', '#C23636', '#B85C9E', '#D9772E', '#4C7A5A', '#7A8B99', '#C9A227', '#8A6FDF'];
const UNCAT_COLOR = '#AEB5BE';

/* ── Иконки (инлайн-SVG, без эмодзи) ────────────────────────────────────── */
const ICON = {
  gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.7a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6Z" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M19 13.2a7 7 0 0 0 0-2.4l1.7-1.3-1.8-3.1-2 .8a7.2 7.2 0 0 0-2.1-1.2L14.5 4h-5l-.3 2a7.2 7.2 0 0 0-2.1 1.2l-2-.8-1.8 3.1 1.7 1.3a7 7 0 0 0 0 2.4l-1.7 1.3 1.8 3.1 2-.8c.6.5 1.3.9 2.1 1.2l.3 2h5l.3-2c.8-.3 1.5-.7 2.1-1.2l2 .8 1.8-3.1L19 13.2Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chevLeft: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chevRight: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chevDown: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5 12 15l6-5.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  minus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="m15.5 15.5 4.2 4.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 19.5h4l10-10a2.1 2.1 0 0 0-3-3l-10 10v3Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m13.5 7.5 3 3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  archive: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="4.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5.5 9v9a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V9M10 13.2h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  restore: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 8.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 4.5v4.3h4.3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M9.5 7V4.8h5V7M7 7l.9 11.2A1.5 1.5 0 0 0 9.4 19.5h5.2a1.5 1.5 0 0 0 1.5-1.3L17 7M10 10.8v5M14 10.8v5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.5 14.5 5.5-5.5 5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.5 9.5 5.5 5.5 5.5-5.5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 11 12 15.5 16.5 11M5 19.5h14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  upload: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15.5v-11M7.5 8.5 12 4l4.5 4.5M5 19.5h14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  install: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2.8" width="12" height="18.4" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7.5v6M9.5 11 12 13.5 14.5 11M10 18.2h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  refresh: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3l2.2 2.1" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M19.5 4.5v4.3h-4.3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M15.5 8.5V6.7a2.2 2.2 0 0 0-2.2-2.2H6.7a2.2 2.2 0 0 0-2.2 2.2v6.6a2.2 2.2 0 0 0 2.2 2.2h1.8" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 10.8v5M12 7.6v.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.8" y="5.2" width="16.4" height="15" rx="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.8 9.6h16.4M8.2 3.4v3.2M15.8 3.4v3.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  target: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4.3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/></svg>',
  shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 5 6v5.4c0 4.2 2.9 7.4 7 9.1 4.1-1.7 7-4.9 7-9.1V6l-7-2.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m9 12 2.2 2.2 4-4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  beads: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 12h17" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="8" cy="12" r="3.4" fill="currentColor"/><circle cx="16" cy="12" r="3.4" fill="currentColor"/></svg>'
};

const LOGO_SVG = '<svg viewBox="0 0 26 24" fill="none" aria-hidden="true"><path d="M16.1 6.9A7.2 7.2 0 1 0 16.1 17.1" fill="none" stroke="#FF6B5E" stroke-width="3.4" stroke-linecap="round"/><circle cx="17.6" cy="12" r="2.8" fill="var(--logo-coin,#E95244)"/></svg>';

const EMPTY_ART = '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="var(--track)"/><g transform="translate(15 12) scale(4)"><path d="M16.1 6.9A7.2 7.2 0 1 0 16.1 17.1" fill="none" stroke="#FF6B5E" stroke-width="3.4" stroke-linecap="round"/><circle cx="17.6" cy="12" r="2.8" fill="#E95244"/></g></svg>';

/* ── Утилиты ────────────────────────────────────────────────────────────── */
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function uid(prefix) {
  return (prefix || 'id') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
function pad2(n) { return String(n).padStart(2, '0'); }
function round2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }
function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
function plural(n, one, few, many) {
  const a = Math.abs(Math.round(n)) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}
function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function todayStr() { return ymd(new Date()); }
function monthKeyNow() { return todayStr().slice(0, 7); }
function parseMonthKey(k) { const p = String(k).split('-'); return { y: +p[0], m: +p[1] }; }
function addMonths(k, n) {
  const p = parseMonthKey(k);
  const d = new Date(p.y, p.m - 1 + n, 1);
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
}
function monthDiff(a, b) {
  const A = parseMonthKey(a), B = parseMonthKey(b);
  return (B.y - A.y) * 12 + (B.m - A.m);
}
function daysInMonth(k) { const p = parseMonthKey(k); return new Date(p.y, p.m, 0).getDate(); }
function monthName(k, opts) {
  opts = opts || {};
  const p = parseMonthKey(k);
  const arr = opts.short ? MONTHS_SHORT : (opts.gen ? MONTHS_GEN : MONTHS_NOM);
  return arr[p.m - 1];
}
function monthTitle(k, opts) {
  opts = opts || {};
  let s = cap(monthName(k, { short: !!opts.short }));
  if (opts.year !== false) s += ' ' + parseMonthKey(k).y;
  return s;
}
function monthGen(k) { return monthName(k, { gen: true }); }
function monthPrep(k) { return MONTHS_PREP[parseMonthKey(k).m - 1]; }
function parseDateStr(s) {
  const p = String(s).split('-').map(Number);
  return new Date(p[0], (p[1] || 1) - 1, p[2] || 1);
}
function formatDateRu(s) {
  const d = parseDateStr(s);
  return d.getDate() + ' ' + MONTHS_GEN[d.getMonth()] + ' ' + d.getFullYear();
}
function formatDateShort(s) {
  const d = parseDateStr(s);
  return d.getDate() + ' ' + MONTHS_GEN[d.getMonth()];
}
function dateToInput(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function roundMoney(n) { return Math.round((Number(n) || 0) * 100) / 100; }

function fmtNumber(n, opts) {
  opts = opts || {};
  const num = Number(n) || 0;
  const abs = Math.abs(num);
  const hasCents = Math.abs(Math.round(abs * 100) % 100) > 0.0001;
  const frac = hasCents ? 2 : 0;
  const s = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: frac, maximumFractionDigits: 2 }).format(abs);
  if (num < 0) return '−' + s;
  if (opts.plus && num > 0) return '+' + s;
  return s;
}
function money(n, opts) { return fmtNumber(n, opts) + ' ₽'; }
function moneyAbs(n) { return fmtNumber(Math.abs(n)) + ' ₽'; }
function moneySigned(n) {
  if (n > 0) return '+' + fmtNumber(n) + ' ₽';
  if (n < 0) return '−' + fmtNumber(Math.abs(n)) + ' ₽';
  return '0 ₽';
}
function formatInputNumber(n) {
  const num = round2(n);
  if (!num) return '';
  return Number.isInteger(num) ? String(num) : String(num).replace('.', ',');
}
function compactMoney(n) {
  const num = Number(n) || 0;
  const a = Math.abs(num);
  let out;
  if (a >= 1000000) {
    const v = a / 1000000;
    out = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(v) + 'М';
  } else if (a >= 1000) {
    const v = a / 1000;
    out = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(v) + 'к';
  } else {
    out = String(Math.round(a));
  }
  return (num < 0 ? '−' : '') + out;
}
function percentText(ratio) {
  if (!isFinite(ratio)) return '—';
  const p = ratio * 100;
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: Math.abs(p) < 10 ? 1 : 0 }).format(p) + '%';
}

/* Разбор суммы: «15.000» и «15,000» → 15000; «15,5» → 15,5; «1.500.000» → 1500000 */
function cleanAmount(v) {
  v = String(v == null ? '' : v).replace(/[^\d.,]/g, '');
  if (!v) return '';
  const hasDot = v.indexOf('.') >= 0, hasCom = v.indexOf(',') >= 0;
  if (hasDot && hasCom) {
    const dec = v.lastIndexOf('.') > v.lastIndexOf(',') ? '.' : ',';
    const idx = v.lastIndexOf(dec);
    const intPart = v.slice(0, idx).replace(/[.,]/g, '');
    const frac = v.slice(idx + 1).replace(/[.,]/g, '').slice(0, 2);
    return (intPart || '0') + (frac ? ',' + frac : '');
  }
  if (hasDot || hasCom) {
    const sep = hasDot ? '.' : ',';
    const parts = v.split(sep);
    if (parts.length > 1) {
      const thousands = /^[1-9]\d{0,2}$/.test(parts[0]) && parts.slice(1).every(function (p) { return /^\d{3}$/.test(p); });
      if (thousands) return parts.join('');
      const idx = v.lastIndexOf(sep);
      const intPart = v.slice(0, idx).replace(/[.,]/g, '');
      const frac = v.slice(idx + 1).replace(/[.,]/g, '').slice(0, 2);
      return (intPart || '0') + (frac ? ',' + frac : '');
    }
  }
  return v;
}
function parseAmount(v) {
  const raw = cleanAmount(v).replace(',', '.');
  const n = Math.round((Number(raw) || 0) * 100) / 100;
  return isFinite(n) ? n : 0;
}
function isMonthKey(k) { return /^\d{4}-\d{2}$/.test(String(k || '')); }
function isDateStr(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }

/* ── Состояние ──────────────────────────────────────────────────────────── */
function freshState() {
  return {
    v: 1,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    settings: { theme: 'light' },
    started: false,
    startMonth: null,
    initialBalance: 0,
    categories: [],
    members: [],
    months: {},
    operations: [],
    goal: null,
    backup: { lastAt: 0, dismissed: false },
    installDismissedUntil: 0,
    lastCat: { expense: null, income: null }
  };
}

function normalizeState(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const s = freshState();
  s.createdAt = +raw.createdAt || Date.now();
  s.updatedAt = +raw.updatedAt || Date.now();
  s.settings = Object.assign({ theme: 'light' }, raw.settings || {});
  if (['auto', 'light', 'dark'].indexOf(s.settings.theme) < 0) s.settings.theme = 'light';
  s.started = !!raw.started;
  s.startMonth = isMonthKey(raw.startMonth) ? raw.startMonth : null;
  s.initialBalance = Number.isFinite(+raw.initialBalance) ? round2(+raw.initialBalance) : 0;

  s.categories = Array.isArray(raw.categories) ? raw.categories.filter(function (c) {
    return c && c.id && c.name && (c.type === 'expense' || c.type === 'income');
  }).map(function (c, i) {
    return {
      id: String(c.id),
      type: c.type,
      name: String(c.name).trim().slice(0, 40) || 'Статья',
      archived: !!c.archived,
      order: Number.isFinite(+c.order) ? +c.order : i
    };
  }) : [];

  s.members = Array.isArray(raw.members) ? raw.members.filter(function (m) {
    return m && m.id && m.name;
  }).map(function (m) {
    return { id: String(m.id), name: String(m.name).trim().slice(0, 30) || 'Без имени' };
  }) : [];

  s.months = {};
  if (raw.months && typeof raw.months === 'object') {
    Object.keys(raw.months).forEach(function (k) {
      if (!isMonthKey(k)) return;
      const m = raw.months[k] || {};
      const plan = {};
      if (m.plan && typeof m.plan === 'object') {
        Object.keys(m.plan).forEach(function (cid) {
          const n = round2(+m.plan[cid] || 0);
          if (n > 0) plan[String(cid)] = n;
        });
      }
      s.months[k] = {
        plan: plan,
        savingsGoal: Number.isFinite(+m.savingsGoal) && +m.savingsGoal > 0 ? round2(+m.savingsGoal) : null,
        started: true
      };
    });
  }

  s.operations = Array.isArray(raw.operations) ? raw.operations.filter(function (o) {
    return o && o.id && isDateStr(o.date) && Number.isFinite(+o.amount) && +o.amount > 0;
  }).map(function (o) {
    return {
      id: String(o.id),
      date: o.date,
      type: o.type === 'income' ? 'income' : 'expense',
      amount: round2(+o.amount),
      categoryId: o.categoryId ? String(o.categoryId) : null,
      comment: String(o.comment == null ? '' : o.comment).slice(0, 200),
      memberId: o.memberId ? String(o.memberId) : null,
      createdAt: +o.createdAt || Date.now(),
      updatedAt: +o.updatedAt || Date.now()
    };
  }) : [];

  const catIds = new Set(s.categories.map(function (c) { return c.id; }));
  s.operations.forEach(function (o) { if (o.categoryId && !catIds.has(o.categoryId)) o.categoryId = null; });
  const memIds = new Set(s.members.map(function (m) { return m.id; }));
  s.operations.forEach(function (o) { if (o.memberId && !memIds.has(o.memberId)) o.memberId = null; });

  s.goal = raw.goal && Number.isFinite(+raw.goal.target) && +raw.goal.target > 0 ? {
    name: String(raw.goal.name || 'Цель').trim().slice(0, 60) || 'Цель',
    target: round2(+raw.goal.target),
    deadline: isDateStr(raw.goal.deadline) ? raw.goal.deadline : ''
  } : null;

  s.backup = {
    lastAt: Number.isFinite(+((raw.backup || {}).lastAt)) ? +raw.backup.lastAt : 0,
    dismissed: !!((raw.backup || {}).dismissed)
  };
  s.installDismissedUntil = +raw.installDismissedUntil || 0;
  s.lastCat = {
    expense: (raw.lastCat && raw.lastCat.expense) || null,
    income: (raw.lastCat && raw.lastCat.income) || null
  };
  if (s.lastCat.expense && !catIds.has(s.lastCat.expense)) s.lastCat.expense = null;
  if (s.lastCat.income && !catIds.has(s.lastCat.income)) s.lastCat.income = null;

  if (s.started && !s.startMonth) {
    const opMonths = s.operations.map(function (o) { return o.date.slice(0, 7); }).sort();
    const monthKeys = Object.keys(s.months).sort();
    s.startMonth = opMonths[0] || monthKeys[0] || monthKeyNow();
  }
  if (!s.started) {
    s.startMonth = null;
    s.initialBalance = 0;
    s.categories = [];
    s.members = [];
    s.months = {};
    s.operations = [];
    s.goal = null;
    s.lastCat = { expense: null, income: null };
  }
  return s;
}

let S = freshState();
let idbReady = null;
let localSavedAt = 0;

function openDB() {
  return new Promise(function (resolve) {
    if (!window.indexedDB) { resolve(null); return; }
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = function () {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { resolve(null); };
    } catch (e) { resolve(null); }
  });
}
function idbGet(db) {
  return new Promise(function (resolve) {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = function () { resolve(req.result || null); };
      req.onerror = function () { resolve(null); };
    } catch (e) { resolve(null); }
  });
}
function idbPut(db, value) {
  return new Promise(function (resolve) {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(value, IDB_KEY);
      tx.oncomplete = function () { resolve(true); };
      tx.onerror = function () { resolve(false); };
    } catch (e) { resolve(false); }
  });
}
function idbDelete(db) {
  return new Promise(function (resolve) {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(IDB_KEY);
      tx.oncomplete = function () { resolve(true); };
      tx.onerror = function () { resolve(false); };
    } catch (e) { resolve(false); }
  });
}
function loadLocalState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    localSavedAt = Number(localStorage.getItem(KEY_AT) || 0);
    return normalizeState(JSON.parse(raw));
  } catch (e) { return null; }
}
function persist() {
  S.updatedAt = Date.now();
  const now = S.updatedAt;
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    localStorage.setItem(KEY_AT, String(now));
    localSavedAt = now;
  } catch (e) {}
  if (idbReady) {
    idbReady.then(function (db) {
      if (db) idbPut(db, { state: JSON.parse(JSON.stringify(S)), savedAt: now });
    }).catch(function () {});
  }
}

/* ── Тема ───────────────────────────────────────────────────────────────── */
const mqDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : { matches: false, addEventListener: function () {} };
function applyTheme() {
  const t = S.settings.theme === 'auto' ? (mqDark.matches ? 'dark' : 'light') : S.settings.theme;
  document.documentElement.dataset.theme = t === 'dark' ? 'dark' : 'light';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t === 'dark' ? '#12161D' : '#F1F2F6');
}
if (mqDark.addEventListener) mqDark.addEventListener('change', function () { if (S.settings.theme === 'auto') applyTheme(); });

/* ── Справочники и выборки ──────────────────────────────────────────────── */
function catById(id) {
  if (!id) return null;
  return S.categories.find(function (c) { return c.id === id; }) || null;
}
function memberById(id) {
  if (!id) return null;
  return S.members.find(function (m) { return m.id === id; }) || null;
}
function sortedCats(type, includeArchived) {
  return S.categories.filter(function (c) {
    return c.type === type && (includeArchived || !c.archived);
  }).sort(function (a, b) {
    if (a.archived !== b.archived) return a.archived ? 1 : -1;
    return (a.order - b.order) || a.name.localeCompare(b.name, 'ru');
  });
}
function allActiveCats() {
  return sortedCats('expense', false).concat(sortedCats('income', false));
}
function nextOrder(type) {
  const list = S.categories.filter(function (c) { return c.type === type; });
  return list.reduce(function (mx, c) { return Math.max(mx, +c.order || 0); }, -1) + 1;
}
function catColor(catId, type) {
  const list = sortedCats(type, true);
  const idx = list.findIndex(function (c) { return c.id === catId; });
  return idx < 0 ? UNCAT_COLOR : CAT_COLORS[idx % CAT_COLORS.length];
}
function opsUsedCount(catId) {
  return S.operations.reduce(function (n, o) { return n + (o.categoryId === catId ? 1 : 0); }, 0);
}
function memberUsedCount(memberId) {
  return S.operations.reduce(function (n, o) { return n + (o.memberId === memberId ? 1 : 0); }, 0);
}

/* ── Расчёты по месяцам ─────────────────────────────────────────────────── */
function opsOfMonth(k) {
  return S.operations.filter(function (o) { return o.date.slice(0, 7) === k; });
}
function ensureMonth(k) {
  if (!S.months[k]) S.months[k] = { plan: {}, savingsGoal: null, started: true };
  return S.months[k];
}
function openingBalance(k) {
  let sum = Number(S.initialBalance) || 0;
  for (let i = 0; i < S.operations.length; i++) {
    const o = S.operations[i];
    if (o.date.slice(0, 7) < k) sum += (o.type === 'income' ? o.amount : -o.amount);
  }
  return round2(sum);
}
function closingBalance(k) {
  const st = monthStats(k);
  return st.closing;
}
function monthStats(k) {
  const info = S.months[k];
  const plan = (info && info.plan) || {};
  const catInc = new Map(), catExp = new Map();
  let income = 0, expense = 0, uncatInc = 0, uncatExp = 0, count = 0;
  for (let i = 0; i < S.operations.length; i++) {
    const o = S.operations[i];
    if (o.date.slice(0, 7) !== k) continue;
    count++;
    if (o.type === 'income') {
      income += o.amount;
      if (o.categoryId && catById(o.categoryId)) catInc.set(o.categoryId, (catInc.get(o.categoryId) || 0) + o.amount);
      else uncatInc += o.amount;
    } else {
      expense += o.amount;
      if (o.categoryId && catById(o.categoryId)) catExp.set(o.categoryId, (catExp.get(o.categoryId) || 0) + o.amount);
      else uncatExp += o.amount;
    }
  }
  let planExpense = 0, planIncome = 0;
  Object.keys(plan).forEach(function (cid) {
    const c = catById(cid);
    if (!c) return;
    const v = Number(plan[cid]) || 0;
    if (c.type === 'income') planIncome += v; else planExpense += v;
  });
  const opening = openingBalance(k);
  income = round2(income); expense = round2(expense);
  planExpense = round2(planExpense); planIncome = round2(planIncome);
  const closing = round2(opening + income - expense);
  const saved = round2(income - expense);
  return {
    key: k, opening: opening, closing: closing,
    income: income, expense: expense, saved: saved,
    planIncome: planIncome, planExpense: planExpense,
    catInc: catInc, catExp: catExp,
    uncatInc: round2(uncatInc), uncatExp: round2(uncatExp),
    count: count, info: info || null,
    savingsGoal: info && info.savingsGoal ? info.savingsGoal : null
  };
}
function latestDataMonth() {
  let mx = S.startMonth || monthKeyNow();
  for (let i = 0; i < S.operations.length; i++) {
    const m = S.operations[i].date.slice(0, 7);
    if (m > mx) mx = m;
  }
  Object.keys(S.months).forEach(function (k) { if (k > mx) mx = k; });
  return mx;
}
function maxNavMonth() {
  if (!S.startMonth) return monthKeyNow();
  const cur = monthKeyNow();
  const base = cur > S.startMonth ? cur : S.startMonth;
  const latest = latestDataMonth();
  const extra = Math.max(12, monthDiff(base, latest) + 1);
  return addMonths(base, extra);
}
function minNavMonth() { return S.startMonth || monthKeyNow(); }
function monthsRange(start, end) {
  const out = [];
  if (start > end) return out;
  let k = start, guard = 0;
  while (k <= end && guard < 600) { out.push(k); k = addMonths(k, 1); guard++; }
  return out;
}
function uncatOpsOfMonth(k, type) {
  return S.operations.filter(function (o) {
    return o.date.slice(0, 7) === k && !o.categoryId && (!type || o.type === type);
  });
}
function hasPlan(k) {
  const info = S.months[k];
  if (!info) return false;
  return Object.keys(info.plan || {}).some(function (cid) { return (info.plan[cid] || 0) > 0; }) || !!(info.savingsGoal);
}
function goalStats() {
  if (!S.goal) return null;
  const cur = monthKeyNow();
  const bal = closingBalance(cur);
  const pctRaw = S.goal.target > 0 ? (bal / S.goal.target) * 100 : 0;
  const pct = clamp(pctRaw, 0, 100);
  const remaining = Math.max(0, S.goal.target - Math.max(0, bal));
  let deadlineText = '';
  if (S.goal.deadline) {
    const d = parseDateStr(S.goal.deadline);
    const today = parseDateStr(todayStr());
    const days = Math.round((d - today) / 86400000);
    if (days < 0) deadlineText = 'срок прошёл';
    else if (days === 0) deadlineText = 'срок сегодня';
    else deadlineText = 'осталось ' + days + ' ' + plural(days, 'день', 'дня', 'дней');
  }
  return { bal: bal, target: S.goal.target, pct: pct, pctRaw: pctRaw, remaining: remaining, done: bal >= S.goal.target, deadlineText: deadlineText };
}

/* Копирование плана / подстановка факта прошлого месяца */
function applyPlanFromPrev(k, mode) {
  ensureMonth(k);
  const prev = addMonths(k, -1);
  const plan = {};
  if (mode === 'copy') {
    const prevPlan = (S.months[prev] && S.months[prev].plan) || {};
    allActiveCats().forEach(function (c) {
      const v = round2(prevPlan[c.id] || 0);
      if (v > 0) plan[c.id] = v;
    });
    S.months[k].plan = plan;
    S.months[k].savingsGoal = (S.months[prev] && S.months[prev].savingsGoal) || null;
  } else if (mode === 'fact') {
    const st = monthStats(prev);
    allActiveCats().forEach(function (c) {
      const v = round2(c.type === 'expense' ? (st.catExp.get(c.id) || 0) : (st.catInc.get(c.id) || 0));
      if (v > 0) plan[c.id] = v;
    });
    S.months[k].plan = plan;
  } else if (mode === 'empty') {
    S.months[k].plan = {};
    S.months[k].savingsGoal = null;
  }
}

/* Напоминание о резервной копии */
function backupReminderNeeded() {
  if (!S.started || S.backup.lastAt || S.backup.dismissed) return false;
  const days = (Date.now() - S.createdAt) / 86400000;
  return S.operations.length >= 3 || days >= 3;
}
function isStandalone() {
  try {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  } catch (e) { return false; }
}

/* ── Анонимный счётчик активности ─────────────────────────────────────────
   При открытии приложения (раз в день, а также сразу после завершения
   онбординга или обновления версии) шлём на воркер tutelka-ping: случайный
   ID установки, дни активности (включая офлайн-дни), версию, платформу,
   режим (приложение или браузер) и признак, что бюджет настроен.
   Суммы, операции, статьи, комментарии и члены семьи не отправляются.
   Ошибки сети игнорируются — офлайн-работа приложения не меняется. */
const PING_URL = 'https://tutelka-ping.maximkoles.workers.dev/ping';
const PING_ID_KEY = 'tyutelka_install_id';
const PING_DAYS_KEY = 'tyutelka_ping_days';
const PING_SENT_KEY = 'tyutelka_ping_sent';
const PING_SIG_KEY = 'tyutelka_ping_sig';

function pingAllowed() {
  return location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
}
function pingId() {
  let id = '';
  try { id = localStorage.getItem(PING_ID_KEY) || ''; } catch (e) {}
  if (/^[a-z0-9]{16,40}$/.test(id)) return id;
  id = '';
  try { if (window.crypto && crypto.randomUUID) id = crypto.randomUUID().replace(/-/g, ''); } catch (e) {}
  if (!id) {
    const a = new Uint8Array(16);
    try {
      crypto.getRandomValues(a);
      id = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    } catch (e) {}
  }
  if (!id) id = (Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) + '00000000').slice(0, 32).replace(/[^a-z0-9]/g, '');
  try { localStorage.setItem(PING_ID_KEY, id); } catch (e) {}
  return id;
}
function pingToday() {
  const d = new Date();
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}
function pingLoadDays() {
  let a = [];
  try { a = JSON.parse(localStorage.getItem(PING_DAYS_KEY) || '[]'); } catch (e) {}
  if (!Array.isArray(a)) return [];
  return a.filter(function (d) { return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d); }).sort();
}
function pingPlatform() {
  try {
    const ua = navigator.userAgent || '';
    if (/iP(hone|od|ad)/.test(ua) || (ua.indexOf('Mac') >= 0 && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'desktop';
  } catch (e) { return 'other'; }
}
function pingSetup() { return S && S.started ? 1 : 0; }
let pingBusy = false, pingAgain = false;
function pingActivity() {
  if (!PING_URL || !pingAllowed()) return;
  const today = pingToday();
  const sig = [APP_VERSION, pingPlatform(), isStandalone() ? 'standalone' : 'browser', pingSetup()].join('|');
  let sent = '', lastSig = '';
  try { sent = localStorage.getItem(PING_SENT_KEY) || ''; lastSig = localStorage.getItem(PING_SIG_KEY) || ''; } catch (e) {}
  let days = pingLoadDays();
  /* Всё уже отправлено сегодня с теми же флагами — сеть не дёргаем. */
  if (sent === today && lastSig === sig && !days.length) return;
  if (days.indexOf(today) < 0) days.push(today);
  days = days.filter(function (d, i, arr) { return arr.indexOf(d) === i; }).sort();
  if (days.length > 31) days = days.slice(-31);
  try { localStorage.setItem(PING_DAYS_KEY, JSON.stringify(days)); } catch (e) {}
  if (navigator.onLine === false) return;
  if (pingBusy) { pingAgain = true; return; }
  pingBusy = true;
  const payload = { id: pingId(), days: days, v: APP_VERSION, plat: pingPlatform(), mode: isStandalone() ? 'standalone' : 'browser', setup: pingSetup() };
  const finish = function (status) {
    pingBusy = false;
    const ok = status >= 200 && status < 300;
    /* 4xx (кроме 408/429) — ошибка запроса, повторять бессмысленно; сеть/5xx — оставляем дни до следующей попытки */
    const rejected = status >= 400 && status < 500 && status !== 408 && status !== 429;
    if (!ok && !rejected) return;
    const left = pingLoadDays().filter(function (d) { return days.indexOf(d) < 0; });
    try {
      if (days.length) localStorage.setItem(PING_SENT_KEY, days[days.length - 1]);
      localStorage.setItem(PING_SIG_KEY, sig);
      localStorage.setItem(PING_DAYS_KEY, JSON.stringify(left));
    } catch (e) {}
    if (ok && left.length) setTimeout(pingActivity, 1500);
    else if (pingAgain) { pingAgain = false; setTimeout(pingActivity, 300); }
  };
  try {
    /* text/plain — «простой» CORS-запрос без preflight: воркер всё равно читает тело как JSON */
    fetch(PING_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(payload), keepalive: true }).then(function (r) { finish(r ? r.status : 0); }).catch(function () { finish(0); });
  } catch (e) { finish(0); }
}
function initActivityPing() {
  if (!PING_URL || !pingAllowed()) return;
  pingId();
  pingActivity();
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') pingActivity(); });
  window.addEventListener('online', pingActivity);
  window.addEventListener('pageshow', function (e) { if (e.persisted) pingActivity(); });
  setInterval(function () { if (document.visibilityState === 'visible') pingActivity(); }, 15 * 60 * 1000);
}

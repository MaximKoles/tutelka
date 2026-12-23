'use strict';

/* ==========================================================================
   Тютелька — действия, шторка операции, модалки, данные, запуск
   ========================================================================== */

let deferredPrompt = null;
let updateBusy = false;
let updateAvailable = null;
let toastTimer = null;
let modalDismiss = null;
let entry = { mode: 'new', id: null, type: 'expense', categoryId: null, keepArchivedId: null };

const $ = function (id) { return document.getElementById(id); };

/* ── Тост ───────────────────────────────────────────────────────────────── */
function toast(msg, action) {
  const t = $('toast');
  if (!t) return;
  t.innerHTML = '<span class="tmsg">' + esc(msg) + '</span>' + (action ? '<button type="button" class="tact">' + esc(action.label) + '</button>' : '');
  t.classList.add('show');
  clearTimeout(toastTimer);
  if (action) {
    const btn = t.querySelector('.tact');
    if (btn) btn.onclick = function () {
      clearTimeout(toastTimer);
      t.classList.remove('show');
      t.innerHTML = '';
      action.fn();
    };
  }
  toastTimer = setTimeout(function () {
    t.classList.remove('show');
    t.innerHTML = '';
  }, action ? 6000 : 2800);
}

/* ── Справки «i»: одновременно открыта только одна ─────────────────────── */
function closeInfos() {
  document.querySelectorAll('.infopop').forEach(function (p) { p.hidden = true; });
  document.querySelectorAll('.infobtn').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
  document.querySelectorAll('.card.info-open').forEach(function (c) { c.classList.remove('info-open'); });
}
function toggleInfo(id, btn) {
  const pop = document.getElementById(id);
  if (!pop) return;
  const open = pop.hidden;
  closeInfos();
  if (open) {
    pop.hidden = false;
    if (btn) btn.setAttribute('aria-expanded', 'true');
    const card = pop.closest('.card');
    if (card) card.classList.add('info-open');
  }
}

/* ── Модальные окна ─────────────────────────────────────────────────────── */
function updateModalOpen() {
  const eo = $('entry-overlay'), mo = $('modal-overlay');
  document.body.classList.toggle('modal-open', (eo && !eo.hidden) || (mo && !mo.hidden));
}
function modalHead(title) {
  return '<div class="modal-head"><h2>' + esc(title) + '</h2><button type="button" class="icon-btn" data-action="close-modal" aria-label="Закрыть">' + ICON.close + '</button></div>';
}
function openModal(html, opts) {
  opts = opts || {};
  closeInfos();
  const overlay = $('modal-overlay'), card = $('modal-card');
  overlay.classList.toggle('center', opts.center !== false);
  card.className = 'modal-card' + (opts.sheet ? ' sheet' : '') + (opts.className ? ' ' + opts.className : '');
  card.innerHTML = html;
  modalDismiss = opts.onDismiss || null;
  overlay.hidden = false;
  updateModalOpen();
  requestAnimationFrame(function () {
    const f = card.querySelector('[autofocus],input:not([type=hidden]),select,button');
    if (f) { try { f.focus({ preventScroll: true }); } catch (e) {} }
  });
  if (opts.onOpen) opts.onOpen(card);
}
function closeModal(dismissed) {
  const overlay = $('modal-overlay'), card = $('modal-card');
  if (!overlay || overlay.hidden) return;
  const d = modalDismiss;
  modalDismiss = null;
  overlay.hidden = true;
  card.innerHTML = '';
  updateModalOpen();
  if (dismissed !== false && d) { try { d(); } catch (e) {} }
}
function confirmDialog(opts) {
  return new Promise(function (resolve) {
    let answered = false;
    const finish = function (val) { if (answered) return; answered = true; resolve(val); };
    openModal(
      '<div class="modal-head"><h2>' + esc(opts.title || 'Подтвердите действие') + '</h2></div>' +
      '<div class="modal-body"><p class="about-text" style="font-size:13.5px;color:var(--ink-2)">' + esc(opts.text || '') + '</p></div>' +
      '<div class="modal-actions"><button type="button" class="btn ghost" id="confirm-cancel">' + esc(opts.cancelLabel || 'Отмена') + '</button><button type="button" class="btn ' + (opts.danger ? 'danger-fill' : 'primary') + '" id="confirm-ok">' + esc(opts.okLabel || 'ОК') + '</button></div>',
      { center: true, onDismiss: function () { finish(false); }, onOpen: function (card) {
        card.querySelector('#confirm-ok').onclick = function () { closeModal(false); finish(true); };
        card.querySelector('#confirm-cancel').onclick = function () { closeModal(false); finish(false); };
      } }
    );
  });
}

/* ── Шторка операции ────────────────────────────────────────────────────── */
function defaultEntryDate() {
  const k = ui.month;
  if (k === monthKeyNow()) return todayStr();
  const d = Math.min(new Date().getDate(), daysInMonth(k));
  return k + '-' + pad2(d);
}
function setEntryTypeUI() {
  const isInc = entry.type === 'income';
  document.querySelectorAll('#entry-type .seg').forEach(function (b) {
    const on = b.dataset.entryType === entry.type;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  const af = document.querySelector('.amount-field');
  if (af) { af.classList.toggle('inc', isInc); af.classList.toggle('exp', !isInc); }
}
function renderEntryCats() {
  const wrap = $('entry-cats');
  if (!wrap) return;
  const cats = sortedCats(entry.type, false).slice();
  if (entry.keepArchivedId) {
    const c = catById(entry.keepArchivedId);
    if (c && c.type === entry.type && c.archived && !cats.some(function (x) { return x.id === c.id; })) cats.push(c);
  }
  if (entry.categoryId) {
    const cur = catById(entry.categoryId);
    if (!cur || cur.type !== entry.type || (cur.archived && cur.id !== entry.keepArchivedId)) entry.categoryId = null;
  }
  if (!cats.length) {
    wrap.innerHTML = '<span class="field-hint">Статей пока нет — добавьте свою.</span>';
  } else {
    wrap.innerHTML = cats.map(function (c) {
      const on = entry.categoryId === c.id;
      return '<button type="button" class="chip ' + (entry.type === 'expense' ? 'exp' : 'inc') + (on ? ' on' : '') + '" data-entry-cat="' + esc(c.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(c.name) + (c.archived ? ' <span class="chip-tag">архив</span>' : '') + '</button>';
    }).join('');
  }
  const uncatOn = !entry.categoryId;
  wrap.innerHTML += '<button type="button" class="chip ghost' + (uncatOn ? ' on' : '') + '" data-entry-cat="" aria-pressed="' + (uncatOn ? 'true' : 'false') + '">Без категории</button>';
}
function setEntryType(type) {
  if (entry.type === type) return;
  entry.type = type;
  const cur = catById(entry.categoryId);
  if (!cur || cur.type !== type) {
    const lc = S.lastCat[type];
    const l = catById(lc);
    entry.categoryId = (l && !l.archived && l.type === type) ? lc : null;
    entry.keepArchivedId = null;
  }
  setEntryTypeUI();
  renderEntryCats();
}
function openEntry(opts) {
  opts = opts || {};
  if (!S.started) return;
  closeInfos();
  const mode = opts.mode === 'edit' ? 'edit' : 'new';
  let src = null;
  if (mode === 'edit') {
    src = S.operations.find(function (o) { return o.id === opts.id; });
    if (!src) return;
  }
  const prefill = opts.prefill || null;
  const type = src ? src.type : (prefill ? prefill.type : (opts.type === 'income' ? 'income' : 'expense'));
  let catId = src ? src.categoryId : (prefill ? prefill.categoryId : (opts.categoryId !== undefined ? opts.categoryId : null));
  if (!src && !prefill && catId === null) {
    const lc = S.lastCat[type];
    const l = catById(lc);
    if (l && !l.archived && l.type === type) catId = lc;
  }
  entry = { mode: mode, id: src ? src.id : null, type: type, categoryId: catId || null, keepArchivedId: null };
  if (type && catId) {
    const c0 = catById(catId);
    if (c0 && c0.archived && c0.type === type) entry.keepArchivedId = c0.id;
  }
  $('entry-title').textContent = src ? 'Изменить операцию' : 'Новая операция';
  $('entry-amount').value = src ? formatInputNumber(src.amount) : (prefill ? formatInputNumber(prefill.amount) : '');
  $('entry-comment').value = src ? src.comment : (prefill ? (prefill.comment || '') : '');
  const dateEl = $('entry-date');
  dateEl.min = S.startMonth + '-01';
  dateEl.value = src ? src.date : (prefill && prefill.date ? prefill.date : defaultEntryDate());
  const memberField = $('entry-member-field'), memSel = $('entry-member');
  const formGrid = document.querySelector('#entry-overlay .form-grid');
  if (formGrid) formGrid.classList.toggle('one', !S.members.length);
  if (S.members.length) {
    memberField.hidden = false;
    memSel.innerHTML = '<option value="">Не указано</option>' + S.members.map(function (m) { return '<option value="' + esc(m.id) + '">' + esc(m.name) + '</option>'; }).join('');
    const wantMem = (src && src.memberId) || (prefill && prefill.memberId) || '';
    memSel.value = (wantMem && memberById(wantMem)) ? wantMem : '';
  } else {
    memberField.hidden = true;
    memSel.innerHTML = '<option value="">Не указано</option>';
  }
  $('entry-delete').hidden = !src;
  $('entry-duplicate').hidden = !src;
  const err = $('entry-error');
  err.hidden = true; err.textContent = '';
  $('entry-newcat-row').hidden = true;
  $('entry-newcat-input').value = '';
  const scrollBox = document.querySelector('.entry-sheet .entry-scroll');
  if (scrollBox) scrollBox.scrollTop = 0;
  setEntryTypeUI();
  renderEntryCats();
  $('entry-overlay').hidden = false;
  updateModalOpen();
  requestAnimationFrame(function () {
    const a = $('entry-amount');
    if (a) { try { a.focus({ preventScroll: true }); } catch (e) {} }
  });
}
function closeEntry(refresh) {
  $('entry-overlay').hidden = true;
  updateModalOpen();
  if (refresh) render();
}
function showEntryError(msg) {
  const e = $('entry-error');
  e.textContent = msg;
  e.hidden = false;
}
function addCategoryInline() {
  const inp = $('entry-newcat-input');
  const res = addCategory(entry.type, inp.value);
  if (!res.ok) {
    if (res.reason === 'empty') { toast('Введите название статьи'); inp.focus(); }
    else if (res.reason === 'exists' && res.cat) {
      entry.categoryId = res.cat.id; entry.keepArchivedId = res.cat.archived ? res.cat.id : null;
      renderEntryCats();
      toast('Такая статья уже есть — выбрана');
      inp.value = ''; $('entry-newcat-row').hidden = true;
    }
    return;
  }
  entry.categoryId = res.cat.id;
  entry.keepArchivedId = res.cat.archived ? res.cat.id : null;
  persist();
  renderEntryCats();
  inp.value = '';
  $('entry-newcat-row').hidden = true;
  toast(res.restored ? 'Статья возвращена из архива' : 'Статья добавлена');
}
function addCategory(type, rawName) {
  const name = String(rawName == null ? '' : rawName).trim().replace(/\s+/g, ' ').slice(0, 40);
  if (!name) return { ok: false, reason: 'empty' };
  const lower = name.toLowerCase();
  const ex = S.categories.find(function (c) { return c.type === type && c.name.trim().toLowerCase() === lower; });
  if (ex) {
    if (ex.archived) { ex.archived = false; ex.order = nextOrder(type); return { ok: true, cat: ex, restored: true }; }
    return { ok: false, reason: 'exists', cat: ex };
  }
  const c = { id: uid('cat'), type: type, name: name, archived: false, order: nextOrder(type) };
  S.categories.push(c);
  return { ok: true, cat: c, created: true };
}
function saveEntry() {
  const amount = parseAmount($('entry-amount').value);
  if (!(amount > 0)) {
    showEntryError('Введите сумму больше нуля');
    try { $('entry-amount').focus(); } catch (e) {}
    return;
  }
  const date = $('entry-date').value;
  if (!isDateStr(date)) { showEntryError('Укажите дату'); return; }
  if (date.slice(0, 7) < S.startMonth) {
    showEntryError('Дата раньше начала учёта — выберите месяц не раньше ' + monthGen(S.startMonth));
    return;
  }
  const type = entry.type;
  let categoryId = entry.categoryId || null;
  if (categoryId) {
    const c = catById(categoryId);
    if (!c || c.type !== type) categoryId = null;
  }
  const memSel = $('entry-member');
  let memberId = (S.members.length && memSel) ? (memSel.value || null) : null;
  if (memberId && !memberById(memberId)) memberId = null;
  const comment = $('entry-comment').value.trim().slice(0, 200);
  const now = Date.now();
  const month = date.slice(0, 7);

  if (entry.mode === 'edit') {
    const o = S.operations.find(function (x) { return x.id === entry.id; });
    if (!o) { closeEntry(true); return; }
    o.date = date; o.type = type; o.amount = round2(amount); o.categoryId = categoryId;
    o.comment = comment; o.memberId = memberId; o.updatedAt = now;
    ensureMonth(month);
    persist();
    closeEntry(false);
    ui.month = month;
    render();
    toast('Операция изменена');
  } else {
    const op = { id: uid('op'), date: date, type: type, amount: round2(amount), categoryId: categoryId, comment: comment, memberId: memberId, createdAt: now, updatedAt: now };
    S.operations.push(op);
    ensureMonth(month);
    if (categoryId && catById(categoryId)) S.lastCat[type] = categoryId;
    persist();
    closeEntry(false);
    ui.month = month;
    render();
    if (categoryId) toast((type === 'income' ? 'Доход +' : 'Расход −') + money(op.amount) + ' — записано');
    else toast('Записано без статьи — разнесите в «Без категории»');
  }
}
function deleteEntryOp() {
  if (entry.mode !== 'edit' || !entry.id) return;
  const idx = S.operations.findIndex(function (o) { return o.id === entry.id; });
  if (idx < 0) { closeEntry(true); return; }
  const op = S.operations.splice(idx, 1)[0];
  persist();
  closeEntry(false);
  render();
  toast('Операция удалена', { label: 'Вернуть', fn: function () {
    S.operations.push(op);
    ensureMonth(op.date.slice(0, 7));
    persist();
    render();
    toast('Операция возвращена');
  } });
}
function duplicateEntryOp() {
  if (entry.mode !== 'edit' || !entry.id) return;
  const src = S.operations.find(function (o) { return o.id === entry.id; });
  if (!src) return;
  openEntry({ prefill: { type: src.type, categoryId: src.categoryId, amount: src.amount, comment: src.comment, memberId: src.memberId, date: src.date } });
}

/* ── Мелкие модалки ─────────────────────────────────────────────────────── */
function openMonthPicker() {
  const end = [monthKeyNow(), latestDataMonth(), ui.month].sort().slice(-1)[0];
  const keys = monthsRange(S.startMonth, end).reverse();
  const rows = keys.map(function (k) {
    const st = monthStats(k);
    return '<button type="button" class="pick-row' + (k === ui.month ? ' on' : '') + '" data-action="pick-month" data-month="' + k + '"><span class="pick-name">' + esc(monthTitle(k)) + '</span><span class="pick-meta">остаток ' + money(st.closing) + '</span></button>';
  }).join('');
  openModal('<div class="sheet-grab"></div><div class="sheet-head"><h2>Выбрать месяц</h2><button type="button" class="icon-btn" data-action="close-modal" aria-label="Закрыть">' + ICON.close + '</button></div><div class="modal-body"><div class="pick-list">' + rows + '</div></div>', { sheet: true, center: false });
}
function openGoalModal() {
  const g = S.goal;
  openModal(
    modalHead(g ? 'Цель накоплений' : 'Новая цель накоплений') +
    '<div class="modal-body">' +
      '<label class="field"><span>Название</span><input id="goal-name" type="text" maxlength="60" placeholder="Например, Отпуск" value="' + esc(g ? g.name : '') + '"></label>' +
      '<div class="field" style="margin-top:10px"><span>Сумма цели</span><div class="money-input" style="margin-top:4px;width:100%"><input id="goal-target" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="' + (g ? esc(formatInputNumber(g.target)) : '') + '" aria-label="Сумма цели"><span>₽</span></div></div>' +
      '<label class="field" style="margin-top:10px"><span>Срок (необязательно)</span><input id="goal-deadline" type="date" value="' + (g && g.deadline ? g.deadline : '') + '"></label>' +
      '<div class="field-hint">Прогресс считается от текущего остатка: ' + money(closingBalance(monthKeyNow())) + '.</div>' +
    '</div>' +
    '<div class="modal-actions">' + (g ? '<button type="button" class="btn ghost danger" id="goal-remove">Убрать</button>' : '') + '<button type="button" class="btn primary" id="goal-save">Сохранить</button></div>',
    { onOpen: function (card) {
      card.querySelector('#goal-save').onclick = function () {
        const target = parseAmount(card.querySelector('#goal-target').value);
        if (!(target > 0)) { toast('Укажите сумму цели больше нуля'); const el = card.querySelector('#goal-target'); try { el.focus(); } catch (e) {} return; }
        const name = card.querySelector('#goal-name').value.trim().slice(0, 60) || 'Цель';
        const dl = card.querySelector('#goal-deadline').value;
        S.goal = { name: name, target: round2(target), deadline: isDateStr(dl) ? dl : '' };
        persist();
        closeModal(false);
        render();
        toast('Цель сохранена');
      };
      const rm = card.querySelector('#goal-remove');
      if (rm) rm.onclick = function () {
        const old = S.goal;
        S.goal = null;
        persist();
        closeModal(false);
        render();
        toast('Цель убрана', { label: 'Вернуть', fn: function () { S.goal = old; persist(); render(); toast('Цель возвращена'); } });
      };
    } }
  );
}
function openSavingsGoalModal() {
  const k = ui.month;
  const info = S.months[k];
  const cur = info && info.savingsGoal ? info.savingsGoal : null;
  openModal(
    modalHead('Цель по сбережениям') +
    '<div class="modal-body"><p class="about-text" style="margin-bottom:10px">Сколько хотите отложить в ' + esc(monthPrep(k)) + '? Цель считается от разницы «доходы − расходы».</p>' +
      '<div class="money-input" style="width:100%"><input id="sg-amount" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="' + (cur ? esc(formatInputNumber(cur)) : '') + '" aria-label="Сумма цели на месяц"><span>₽</span></div></div>' +
    '<div class="modal-actions">' + (cur ? '<button type="button" class="btn ghost danger" id="sg-remove">Убрать</button>' : '') + '<button type="button" class="btn primary" id="sg-save">Сохранить</button></div>',
    { onOpen: function (card) {
      card.querySelector('#sg-save').onclick = function () {
        const v = parseAmount(card.querySelector('#sg-amount').value);
        const m = ensureMonth(k);
        m.savingsGoal = v > 0 ? round2(v) : null;
        persist();
        closeModal(false);
        render();
        toast(m.savingsGoal ? 'Цель месяца сохранена' : 'Цель месяца убрана');
      };
      const rm = card.querySelector('#sg-remove');
      if (rm) rm.onclick = function () {
        const m = ensureMonth(k);
        m.savingsGoal = null;
        persist();
        closeModal(false);
        render();
        toast('Цель месяца убрана');
      };
    } }
  );
}
function openUncatModal(type) {
  const list = uncatOpsOfMonth(ui.month, type).sort(function (a, b) { return b.date.localeCompare(a.date) || b.createdAt - a.createdAt; });
  let body;
  if (!list.length) body = '<div class="chart-empty">Все операции разобраны — без категории ничего не осталось.</div>';
  else {
    body = '<p class="about-text" style="margin-bottom:6px">Выберите операцию, чтобы назначить статью.</p><div class="uncat-list">' + list.map(function (o) {
      const subParts = [];
      if (o.comment) subParts.push(o.comment);
      subParts.push(formatDateShort(o.date));
      return '<button type="button" class="uncat-item" data-action="edit-uncat" data-id="' + esc(o.id) + '"><span><span class="u-name">' + (o.type === 'income' ? 'Доход' : 'Расход') + (o.comment ? '' : ' без комментария') + '</span><span class="u-sub" style="display:block">' + esc(subParts.join(' · ')) + '</span></span><span class="u-sum ' + (o.type === 'income' ? 'inc-text' : 'exp-text') + '">' + (o.type === 'income' ? '+' : '−') + money(o.amount) + '</span></button>';
    }).join('') + '</div>';
  }
  openModal('<div class="sheet-grab"></div><div class="sheet-head"><h2>Без категории</h2><button type="button" class="icon-btn" data-action="close-modal" aria-label="Закрыть">' + ICON.close + '</button></div><div class="modal-body">' + body + '</div>', { sheet: true, center: false });
}
function promptTextModal(opts) {
  openModal(
    modalHead(opts.title) +
    '<div class="modal-body"><label class="field"><span>' + esc(opts.label || 'Название') + '</span><input id="prompt-input" type="text" maxlength="' + (opts.maxlength || 60) + '" autocomplete="off" value="' + esc(opts.value || '') + '" placeholder="' + esc(opts.placeholder || '') + '"></label></div>' +
    '<div class="modal-actions"><button type="button" class="btn ghost" data-action="close-modal">Отмена</button><button type="button" class="btn primary" id="prompt-save">' + esc(opts.okLabel || 'Сохранить') + '</button></div>',
    { onOpen: function (card) {
      const inp = card.querySelector('#prompt-input'), save = card.querySelector('#prompt-save');
      const doSave = function () {
        const v = inp.value.trim();
        if (!v) { toast('Введите название'); try { inp.focus(); } catch (e) {} return; }
        if (opts.onSave(v) === false) return;
        closeModal(false);
      };
      save.onclick = doSave;
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); doSave(); } });
    } }
  );
}

/* ── Установка PWA ──────────────────────────────────────────────────────── */
function detectEnv() {
  const ua = navigator.userAgent || '';
  const ios = /iP(hone|od|ad)/.test(ua) || (ua.indexOf('Mac') >= 0 && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  let inapp = null;
  if (/Telegram|TelegramBot/i.test(ua) || window.TelegramWebviewProxy) inapp = 'telegram';
  else if (/WhatsApp/i.test(ua)) inapp = 'whatsapp';
  else if (/Instagram/i.test(ua)) inapp = 'instagram';
  else if (/FBAN|FBAV|FB_IAB/i.test(ua)) inapp = 'facebook';
  else if (/VKAndroidApp|VKApp|VKShare|vk\.com/i.test(ua)) inapp = 'vk';
  else if (/OKAndroid|OKApp|OdklApp/i.test(ua)) inapp = 'ok';
  let browser = 'other';
  if (/Edg\//i.test(ua) || /EdgiOS|EdgA/i.test(ua)) browser = 'edge';
  else if (/OPR\/|Opera|OPiOS/i.test(ua)) browser = 'opera';
  else if (/SamsungBrowser/i.test(ua)) browser = 'samsung';
  else if (/YaBrowser/i.test(ua)) browser = 'yandex';
  else if (/Firefox\/|FxiOS/i.test(ua)) browser = 'firefox';
  else if (/CriOS/i.test(ua)) browser = 'chrome-ios';
  else if (/Chrome\//i.test(ua)) browser = 'chrome';
  else if (/Safari\//i.test(ua)) browser = 'safari';
  return { ios: ios, android: android, inapp: inapp, browser: browser };
}
function openInstallModal() {
  if (isStandalone()) {
    openModal(modalHead('Всё готово') + '<div class="modal-body"><p class="about-text" style="font-size:13.5px;color:var(--ink-2)">Тютелька уже открыта как приложение на этом устройстве. Она работает с иконки на экране «Домой» и без интернета.</p></div><div class="modal-actions"><button type="button" class="btn primary" data-action="close-modal">Понятно</button></div>');
    return;
  }
  const env = detectEnv();
  let title = 'Установить Тютельку';
  let steps = [];
  if (env.inapp) {
    title = 'Сначала откройте в браузере';
    steps = ['Нажмите меню в правом верхнем углу (в Telegram — три точки, в WhatsApp — ⋮).', 'Выберите «Открыть в браузере» (на iPhone — «Открыть в Safari»).', 'В браузере установите Тютельку по инструкции.'];
  } else if (env.ios) {
    if (env.browser === 'safari') {
      steps = ['Нажмите «Поделиться» (квадрат со стрелкой вверх).', 'Выберите «На экран „Домой“».', 'Нажмите «Добавить» — иконка Тютельки появится на экране.'];
    } else {
      title = 'Откройте в Safari';
      steps = ['Нажмите «Поделиться» и выберите «Открыть в Safari».', 'В Safari нажмите «Поделиться» → «На экран „Домой“».', 'Нажмите «Добавить».'];
    }
  } else if (env.android) {
    steps = ['Нажмите «Установить приложение» (или меню ⋮ → «Установить приложение» / «Добавить на главный экран»).', 'Подтвердите установку — иконка Тютельки появится на экране.'];
  } else {
    steps = ['В адресной строке Chrome или Edge нажмите значок установки.', 'Или откройте меню ⋮ → «Установить Тютельку…» и подтвердите.'];
  }
  const canPrompt = !!deferredPrompt && !env.inapp;
  const html = modalHead(title) +
    '<div class="modal-body"><div class="install-steps">' + steps.map(function (s, i) { return '<div class="install-step"><span class="step-n">' + (i + 1) + '</span><span>' + esc(s) + '</span></div>'; }).join('') + '</div><p class="muted" style="font-size:12px;line-height:1.45">После установки Тютелька откроется с иконки и будет работать без интернета. Данные останутся на устройстве.</p></div>' +
    '<div class="modal-actions">' + (canPrompt ? '<button type="button" class="btn primary" id="install-now">Установить приложение</button>' : '') + '<button type="button" class="btn ghost" data-action="close-modal">Понятно</button></div>';
  openModal(html, { onOpen: function (card) {
    const b = card.querySelector('#install-now');
    if (b) b.onclick = function () {
      const p = deferredPrompt;
      deferredPrompt = null;
      if (p) {
        try {
          p.prompt();
          p.userChoice.then(function (ch) { if (ch && ch.outcome === 'accepted') toast('Устанавливаем…'); }).catch(function () {});
        } catch (e) {}
      }
      closeModal(false);
    };
  } });
}

/* ── Данные: экспорт, импорт, сброс ─────────────────────────────────────── */
function downloadBlob(filename, content, mime) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(function () { try { a.remove(); URL.revokeObjectURL(url); } catch (e) {} }, 600);
}
function exportBackup() {
  const data = { app: 'tyutelka', version: APP_VERSION, exportedAt: new Date().toISOString(), state: S };
  downloadBlob('tyutelka-backup-' + todayStr() + '.json', JSON.stringify(data, null, 2), 'application/json');
  S.backup.lastAt = Date.now();
  S.backup.dismissed = false;
  persist();
  if (S.started) render();
  toast('Резервная копия сохранена');
}
function csvCell(v) {
  const s = String(v == null ? '' : v);
  return /[";\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function exportCSV() {
  const rows = [['Дата', 'Тип', 'Статья', 'Сумма', 'Комментарий', 'Кто']];
  S.operations.slice().sort(function (a, b) { return a.date.localeCompare(b.date) || a.createdAt - b.createdAt; }).forEach(function (o) {
    const c = catById(o.categoryId), m = memberById(o.memberId);
    rows.push([
      o.date,
      o.type === 'income' ? 'Доход' : 'Расход',
      c ? c.name : 'Без категории',
      String(o.amount).replace('.', ','),
      o.comment || '',
      m ? m.name : ''
    ]);
  });
  const content = '\uFEFF' + rows.map(function (r) { return r.map(csvCell).join(';'); }).join('\r\n');
  downloadBlob('tyutelka-operations-' + todayStr() + '.csv', content, 'text/csv;charset=utf-8');
  toast('Операции выгружены в CSV');
}
function handleImportFile(file) {
  if (!file) return;
  const input = $('import-file');
  const reader = new FileReader();
  reader.onload = async function () {
    try {
      const parsed = JSON.parse(String(reader.result));
      const raw = parsed && parsed.state ? parsed.state : parsed;
      if (!raw || typeof raw !== 'object' || !('operations' in raw) || !('categories' in raw)) throw new Error('bad');
      const ns = normalizeState(raw);
      if (!ns) throw new Error('bad');
      const ok = await confirmDialog({ title: 'Восстановить из копии?', text: 'Текущие данные будут заменены данными из файла. Это действие нельзя отменить.', okLabel: 'Восстановить', danger: true });
      if (!ok) { input.value = ''; return; }
      S = ns;
      S.backup.lastAt = Date.now();
      S.backup.dismissed = false;
      ui.tab = 'month';
      ui.onboard = null;
      ui.filters = { q: '', type: 'all', cat: 'all', member: 'all' };
      ui.analytics = { period: DEFAULT_PERIOD, structType: 'expense' };
      if (!S.started) initOnboard();
      else ui.month = monthKeyNow() >= S.startMonth ? monthKeyNow() : S.startMonth;
      ensureUiMonth();
      applyTheme();
      persist();
      render();
      window.scrollTo(0, 0);
      toast(S.started ? 'Данные восстановлены из копии' : 'Копия загружена');
      try { pingActivity(); } catch (e) {}
    } catch (e) {
      toast('Не удалось прочитать копию — проверьте файл');
    } finally {
      input.value = '';
    }
  };
  reader.onerror = function () { toast('Не удалось открыть файл'); input.value = ''; };
  reader.readAsText(file);
}
async function resetAllData() {
  const ok = await confirmDialog({
    title: 'Сбросить все данные?',
    text: 'Все операции, статьи, планы, цели и настройки исчезнут без возможности восстановления. Если резервная копия не сохранена, вернуть данные не получится.',
    okLabel: 'Сбросить всё',
    danger: true
  });
  if (!ok) return;
  S = freshState();
  try { localStorage.removeItem(KEY); localStorage.removeItem(KEY_AT); } catch (e) {}
  if (idbReady) idbReady.then(function (db) { if (db) idbDelete(db); }).catch(function () {});
  ui.tab = 'month';
  ui.month = monthKeyNow();
  ui.filters = { q: '', type: 'all', cat: 'all', member: 'all' };
  ui.analytics = { period: DEFAULT_PERIOD, structType: 'expense' };
  initOnboard();
  applyTheme();
  render();
  window.scrollTo(0, 0);
  toast('Все данные очищены');
  try { pingActivity(); } catch (e) {}
}
async function copyPhone() {
  let ok = false;
  try {
    if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(DONATE_PHONE); ok = true; }
  } catch (e) {}
  if (!ok) {
    try {
      const ta = document.createElement('textarea');
      ta.value = DONATE_PHONE;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      ok = document.execCommand('copy');
      ta.remove();
    } catch (e) {}
  }
  toast(ok ? 'Номер скопирован: ' + DONATE_PHONE_FMT : 'Скопируйте номер вручную: ' + DONATE_PHONE_FMT);
}

/* ── Обновления ─────────────────────────────────────────────────────────── */
function cmpVer(a, b) {
  const A = String(a).replace(/^v/, '').split('.').map(function (n) { return parseInt(n, 10) || 0; });
  const B = String(b).replace(/^v/, '').split('.').map(function (n) { return parseInt(n, 10) || 0; });
  for (let i = 0; i < Math.max(A.length, B.length); i++) {
    const x = A[i] || 0, y = B[i] || 0;
    if (x !== y) return x > y ? 1 : -1;
  }
  return 0;
}
function applyUpdate() {
  (async function () {
    try { if ('caches' in window) { const keys = await caches.keys(); await Promise.all(keys.map(function (k) { return caches.delete(k); })); } } catch (e) {}
    try { const reg = await navigator.serviceWorker.getRegistration(); if (reg) await reg.update(); } catch (e) {}
    const u = new URL(location.href);
    u.searchParams.set('_u', Date.now().toString(36));
    location.replace(u.toString());
  })();
}
async function checkUpdates() {
  if (updateBusy) return;
  if (updateAvailable) { applyUpdate(); return; }
  const btn = $('update-btn'), st = $('update-status');
  updateBusy = true;
  if (btn) { btn.disabled = true; btn.textContent = 'Проверяю…'; }
  if (st) { st.textContent = ''; st.className = 'update-status'; }
  try {
    const res = await fetch('version.json?_u=' + Date.now().toString(36), { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const remote = String(data.version || '');
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg && reg.update) reg.update().catch(function () {});
      }
    } catch (e) {}
    if (remote && cmpVer(remote, APP_VERSION) > 0) {
      updateAvailable = remote;
      if (st) { st.textContent = 'Доступна версия v' + remote + '. Нажмите «Обновить до v' + remote + '» — данные сохранятся.'; st.className = 'update-status ok'; }
      if (btn) { btn.disabled = false; btn.textContent = 'Обновить до v' + remote; }
    } else {
      if (st) { st.textContent = 'У вас последняя версия — v' + APP_VERSION + '.'; st.className = 'update-status ok'; }
      if (btn) { btn.disabled = false; btn.textContent = 'Проверить обновления'; }
      toast('У вас последняя версия — v' + APP_VERSION);
    }
  } catch (e) {
    if (st) { st.textContent = 'Не удалось проверить: нет соединения или сайт недоступен.'; st.className = 'update-status err'; }
    if (btn) { btn.disabled = false; btn.textContent = 'Проверить обновления'; }
    toast('Не удалось проверить обновления');
  }
  updateBusy = false;
}

/* ── Онбординг ──────────────────────────────────────────────────────────── */
function obNext() {
  const o = ui.onboard;
  if (!o) return;
  const bal = $('ob-balance');
  if (bal) o.balance = bal.value;
  if (o.step < 3) { o.step++; render(); window.scrollTo(0, 0); }
  else if (o.step === 3) { o.step++; render(); window.scrollTo(0, 0); }
}
function obBack() {
  const o = ui.onboard;
  if (!o) return;
  if (o.step > 1) { o.step--; render(); window.scrollTo(0, 0); }
}
function finishOnboarding() {
  const o = ui.onboard;
  if (!o) return;
  const goalEl = $('ob-savings-goal');
  if (goalEl) o.savingsGoal = goalEl.value;
  const planInputs = {};
  document.querySelectorAll('[data-ob-plan]').forEach(function (inp) { planInputs[inp.dataset.obPlan] = inp.value; });
  const counts = { expense: 0, income: 0 };
  const keyToId = {};
  const cats = [];
  STARTER_CATS.forEach(function (c) {
    const key = c.type + ':' + c.name;
    if (!o.selected.has(key)) return;
    const cat = { id: uid('cat'), type: c.type, name: c.name, archived: false, order: counts[c.type]++ };
    cats.push(cat);
    keyToId[key] = cat.id;
  });
  const oldCreated = S.createdAt;
  S = freshState();
  S.createdAt = Date.now();
  S.started = true;
  S.startMonth = monthKeyNow();
  S.initialBalance = round2(parseAmount(o.balance));
  S.categories = cats;
  const plan = {};
  Object.keys(planInputs).forEach(function (key) {
    const v = parseAmount(planInputs[key]);
    if (v > 0 && keyToId[key]) plan[keyToId[key]] = round2(v);
  });
  const sg = parseAmount(o.savingsGoal);
  S.months = {};
  S.months[S.startMonth] = { plan: plan, savingsGoal: sg > 0 ? round2(sg) : null, started: true };
  const firstExp = sortedCats('expense', false)[0], firstInc = sortedCats('income', false)[0];
  S.lastCat = { expense: firstExp ? firstExp.id : null, income: firstInc ? firstInc.id : null };
  persist();
  ui.onboard = null;
  ui.month = S.startMonth;
  ui.tab = 'month';
  ui.filters = { q: '', type: 'all', cat: 'all', member: 'all' };
  ui.analytics = { period: DEFAULT_PERIOD, structType: 'expense' };
  applyTheme();
  render();
  window.scrollTo(0, 0);
  toast('Готово! Заполните план или добавьте первую операцию');
  try { pingActivity(); } catch (e) {}
}

/* ── План: точечные обновления без перерисовки ──────────────────────────── */
function setPlanValue(catId, raw, inputEl) {
  const c = catById(catId);
  if (!c || !S.started) return;
  const v = parseAmount(raw);
  const k = ui.month;
  const info = ensureMonth(k);
  if (v > 0) info.plan[catId] = round2(v); else delete info.plan[catId];
  persist();
  if (inputEl) inputEl.value = v > 0 ? formatInputNumber(round2(v)) : '';
  const st = monthStats(k);
  document.querySelectorAll('[data-plan-total]').forEach(function (el) {
    const type = el.dataset.planTotal;
    el.textContent = 'Итого: ' + money(type === 'expense' ? st.planExpense : st.planIncome);
  });
}
function setSavingsGoalFromInput(inputEl) {
  if (!S.started) return;
  const v = parseAmount(inputEl.value);
  const m = ensureMonth(ui.month);
  m.savingsGoal = v > 0 ? round2(v) : null;
  inputEl.value = v > 0 ? formatInputNumber(round2(v)) : '';
  persist();
}
function setInitialBalanceFromInput(inputEl) {
  if (!S.started) return;
  const v = parseAmount(inputEl.value);
  S.initialBalance = round2(v);
  inputEl.value = formatInputNumber(S.initialBalance);
  persist();
  toast('Начальный остаток обновлён');
}
function addPlanCategory(type) {
  const inp = document.querySelector('[data-add-cat-input="' + type + '"]');
  if (!inp) return;
  const res = addCategory(type, inp.value);
  if (!res.ok) {
    if (res.reason === 'empty') toast('Введите название статьи');
    else if (res.reason === 'exists') { toast('Такая статья уже есть'); inp.select(); }
    return;
  }
  ensureMonth(ui.month);
  persist();
  render();
  const next = document.querySelector('[data-add-cat-input="' + type + '"]');
  if (next) { try { next.focus({ preventScroll: true }); } catch (e) {} }
  toast(res.restored ? 'Статья возвращена из архива' : 'Статья добавлена');
}
function addSettingCategory(type) {
  const inp = $('set-add-' + type);
  if (!inp) return;
  const res = addCategory(type, inp.value);
  if (!res.ok) {
    if (res.reason === 'empty') toast('Введите название статьи');
    else if (res.reason === 'exists') { toast('Такая статья уже есть'); inp.select(); }
    return;
  }
  persist();
  render();
  toast(res.restored ? 'Статья возвращена из архива' : 'Статья добавлена');
}
function addMemberFromInput() {
  const inp = $('set-add-member');
  if (!inp) return;
  const name = inp.value.trim().replace(/\s+/g, ' ').slice(0, 30);
  if (!name) { toast('Введите имя'); inp.focus(); return; }
  if (S.members.some(function (m) { return m.name.trim().toLowerCase() === name.toLowerCase(); })) { toast('Такой человек уже есть'); inp.select(); return; }
  S.members.push({ id: uid('mem'), name: name });
  persist();
  render();
  toast('Добавлено');
}
function refreshOpsResultsOnly() {
  const box = $('ops-results');
  if (!box) return;
  box.innerHTML = renderOpsResults();
  const cl = $('ops-search-clear');
  if (cl) cl.hidden = !(ui.filters.q || '');
}

/* ── Действия по кликам ─────────────────────────────────────────────────── */
function switchTab(tab) {
  if (!S.started) return;
  if (tab === 'settings') {
    if (ui.tab !== 'settings') ui.settingsReturn = ui.tab;
    ui.tab = 'settings';
  } else if (tab === 'month' || tab === 'plan' || tab === 'ops' || tab === 'analytics') {
    ui.tab = tab;
  } else return;
  render();
  window.scrollTo(0, 0);
}
function closeSettings() {
  ui.tab = (ui.settingsReturn && ui.settingsReturn !== 'settings') ? ui.settingsReturn : 'month';
  render();
  window.scrollTo(0, 0);
}

async function handleAction(action, el, e) {
  switch (action) {
    case 'close-entry': closeEntry(true); break;
    case 'close-modal': closeModal(); break;
    case 'toggle-info': toggleInfo(el.dataset.info, el); break;
    case 'tab': switchTab(el.dataset.tab); break;
    case 'open-settings': switchTab('settings'); break;
    case 'close-settings': closeSettings(); break;

    /* онбординг */
    case 'ob-next': obNext(); break;
    case 'ob-back': obBack(); break;
    case 'ob-toggle-cat': {
      const o = ui.onboard; if (!o) break;
      const key = el.dataset.key;
      if (o.selected.has(key)) o.selected.delete(key); else o.selected.add(key);
      el.classList.toggle('on', o.selected.has(key));
      el.setAttribute('aria-pressed', o.selected.has(key) ? 'true' : 'false');
      break;
    }
    case 'ob-finish': finishOnboarding(); break;

    /* месяц */
    case 'month-prev':
      if (ui.month > minNavMonth()) { ui.month = addMonths(ui.month, -1); ui.filters.q = ''; render(); window.scrollTo(0, 0); }
      break;
    case 'month-next':
      if (ui.month < maxNavMonth()) { ui.month = addMonths(ui.month, 1); ui.filters.q = ''; render(); window.scrollTo(0, 0); }
      break;
    case 'open-month-picker': openMonthPicker(); break;
    case 'pick-month': {
      const k = el.dataset.month;
      if (isMonthKey(k) && (k >= minNavMonth()) && (k <= maxNavMonth())) { ui.month = k; closeModal(false); render(); window.scrollTo(0, 0); }
      break;
    }
    case 'add-op': openEntry({ type: el.dataset.type === 'income' ? 'income' : 'expense' }); break;
    case 'edit-op': closeModal(false); openEntry({ mode: 'edit', id: el.dataset.id }); break;
    case 'edit-uncat': closeModal(false); openEntry({ mode: 'edit', id: el.dataset.id }); break;
    case 'open-uncat': openUncatModal(el.dataset.type === 'income' ? 'income' : 'expense'); break;
    case 'dismiss-install-banner':
      S.installDismissedUntil = Date.now() + 7 * 86400000;
      persist(); render();
      break;
    case 'open-install': openInstallModal(); break;
    case 'dismiss-backup':
      S.backup.dismissed = true; persist(); render();
      break;
    case 'export-json': exportBackup(); break;
    case 'import-json': { const f = $('import-file'); if (f) f.click(); break; }
    case 'export-csv': exportCSV(); break;
    case 'reset-data': resetAllData(); break;
    case 'copy-phone': copyPhone(); break;

    /* новый месяц */
    case 'start-month-copy': {
      const k = ui.month;
      applyPlanFromPrev(k, 'copy');
      persist(); render();
      toast('План скопирован из ' + monthGen(addMonths(k, -1)));
      break;
    }
    case 'start-month-empty': {
      const k = ui.month;
      applyPlanFromPrev(k, 'empty');
      persist(); render();
      toast('Месяц начат с чистого листа');
      break;
    }

    /* план */
    case 'plan-copy-prev': {
      const k = ui.month, prev = addMonths(k, -1);
      if (k <= S.startMonth) { toast('Это первый месяц учёта'); break; }
      if (hasPlan(k)) {
        const ok = await confirmDialog({ title: 'Заменить план?', text: 'Плановые суммы и цель по сбережениям этого месяца будут заменены планом из ' + monthGen(prev) + '. Операции не изменятся.', okLabel: 'Заменить' });
        if (!ok) break;
      }
      applyPlanFromPrev(k, 'copy');
      persist(); render();
      toast('План скопирован из ' + monthGen(prev));
      break;
    }
    case 'plan-fact-prev': {
      const k = ui.month, prev = addMonths(k, -1);
      if (k <= S.startMonth) { toast('Это первый месяц учёта'); break; }
      const pst = monthStats(prev);
      if (!pst.count) { toast('В прошлом месяце нет операций'); break; }
      if (hasPlan(k)) {
        const ok = await confirmDialog({ title: 'Заменить план?', text: 'Плановые суммы по статьям будут заменены фактическими расходами и доходами за ' + monthGen(prev) + '. Цель месяца сохранится.', okLabel: 'Заменить' });
        if (!ok) break;
      }
      applyPlanFromPrev(k, 'fact');
      persist(); render();
      toast('План заполнен по факту ' + monthGen(prev));
      break;
    }
    case 'plan-clear': {
      const k = ui.month;
      const info = S.months[k];
      if (!info || !Object.keys(info.plan || {}).length) { toast('План уже пуст'); break; }
      const ok = await confirmDialog({ title: 'Очистить план?', text: 'Плановые суммы по статьям будут удалены. Операции и цель месяца останутся.', okLabel: 'Очистить', danger: true });
      if (!ok) break;
      info.plan = {};
      persist(); render();
      toast('План очищен');
      break;
    }
    case 'add-cat-plan': addPlanCategory(el.dataset.type === 'income' ? 'income' : 'expense'); break;

    /* операции */
    case 'set-ops-type':
      ui.filters.type = ['all', 'expense', 'income'].indexOf(el.dataset.type) >= 0 ? el.dataset.type : 'all';
      render();
      break;
    case 'clear-search':
      ui.filters.q = '';
      render();
      break;
    case 'reset-filters':
      ui.filters = { q: '', type: 'all', cat: 'all', member: 'all' };
      render();
      break;

    /* аналитика */
    case 'set-period':
      if (['3', '6', '12', 'year', 'all'].indexOf(el.dataset.period) >= 0) { ui.analytics.period = el.dataset.period; render(); }
      break;
    case 'set-struct':
      if (el.dataset.type === 'expense' || el.dataset.type === 'income') { ui.analytics.structType = el.dataset.type; render(); }
      break;
    case 'go-month':
      if (isMonthKey(el.dataset.month)) { ui.month = el.dataset.month; ui.tab = 'month'; render(); window.scrollTo(0, 0); }
      break;

    /* цели */
    case 'edit-savings-goal': openSavingsGoalModal(); break;

    /* настройки */
    case 'set-theme': {
      const th = el.dataset.theme === 'dark' ? 'dark' : (el.dataset.theme === 'light' ? 'light' : 'auto');
      S.settings.theme = th; applyTheme(); persist(); render();
      toast(th === 'auto' ? 'Тема — как в системе' : th === 'dark' ? 'Тёмная тема' : 'Светлая тема');
      break;
    }
    case 'open-goal': case 'open-goal-settings': openGoalModal(); break;
    case 'cat-move': {
      const c = catById(el.dataset.id); if (!c) break;
      const list = sortedCats(c.type, false);
      const idx = list.findIndex(function (x) { return x.id === c.id; });
      const other = list[idx + (el.dataset.dir === '1' ? 1 : -1)];
      if (!other) break;
      const tmp = c.order; c.order = other.order; other.order = tmp;
      if (c.order === other.order) {
        list.forEach(function (x, i) { x.order = i; });
        const tmp2 = c.order; c.order = other.order; other.order = tmp2;
      }
      persist(); render();
      break;
    }
    case 'cat-rename': {
      const c = catById(el.dataset.id); if (!c) break;
      promptTextModal({ title: 'Переименовать статью', label: 'Название', value: c.name, maxlength: 40, okLabel: 'Сохранить', onSave: function (v) {
        const lower = v.toLowerCase();
        if (S.categories.some(function (x) { return x.id !== c.id && x.type === c.type && x.name.trim().toLowerCase() === lower; })) { toast('Такая статья уже есть'); return false; }
        c.name = v.replace(/\s+/g, ' ').slice(0, 40);
        persist(); render();
        toast('Статья переименована');
        return true;
      } });
      break;
    }
    case 'cat-archive': {
      const c = catById(el.dataset.id); if (!c) break;
      c.archived = true;
      persist(); render();
      toast('Статья «' + c.name + '» в архиве');
      break;
    }
    case 'cat-restore': {
      const c = catById(el.dataset.id); if (!c) break;
      c.archived = false;
      c.order = nextOrder(c.type);
      persist(); render();
      toast('Статья возвращена');
      break;
    }
    case 'cat-delete': {
      const c = catById(el.dataset.id); if (!c) break;
      const used = opsUsedCount(c.id);
      if (used > 0) {
        const ok = await confirmDialog({ title: 'Архивировать статью?', text: 'По статье «' + c.name + '» есть операции (' + used + ' ' + plural(used, 'запись', 'записи', 'записей') + '). Удалить её без потери истории нельзя — можно убрать в архив: она скроется из выбора, а прошлые записи останутся.', okLabel: 'В архив' });
        if (!ok) break;
        c.archived = true;
        persist(); render();
        toast('Статья «' + c.name + '» в архиве');
      } else {
        const ok = await confirmDialog({ title: 'Удалить статью?', text: 'Статья «' + c.name + '» будет удалена. Это действие нельзя отменить.', okLabel: 'Удалить', danger: true });
        if (!ok) break;
        S.categories = S.categories.filter(function (x) { return x.id !== c.id; });
        Object.keys(S.months).forEach(function (k) { if (S.months[k] && S.months[k].plan) delete S.months[k].plan[c.id]; });
        if (S.lastCat.expense === c.id) S.lastCat.expense = null;
        if (S.lastCat.income === c.id) S.lastCat.income = null;
        if (ui.filters.cat === c.id) ui.filters.cat = 'all';
        persist(); render();
        toast('Статья удалена');
      }
      break;
    }
    case 'add-cat-setting': addSettingCategory(el.dataset.type === 'income' ? 'income' : 'expense'); break;
    case 'member-add': addMemberFromInput(); break;
    case 'member-rename': {
      const m = memberById(el.dataset.id); if (!m) break;
      promptTextModal({ title: 'Переименовать', label: 'Имя', value: m.name, maxlength: 30, okLabel: 'Сохранить', onSave: function (v) {
        if (S.members.some(function (x) { return x.id !== m.id && x.name.trim().toLowerCase() === v.toLowerCase(); })) { toast('Такое имя уже есть'); return false; }
        m.name = v.replace(/\s+/g, ' ').slice(0, 30);
        persist(); render();
        toast('Имя изменено');
        return true;
      } });
      break;
    }
    case 'member-delete': {
      const m = memberById(el.dataset.id); if (!m) break;
      const used = memberUsedCount(m.id);
      const ok = await confirmDialog({
        title: 'Удалить из членов семьи?',
        text: used > 0 ? 'В ' + used + ' ' + plural(used, 'операции', 'операциях', 'операциях') + ' этот человек будет отмечен как «Не указано». Сами операции сохранятся.' : '«' + m.name + '» будет удалён из списка.',
        okLabel: 'Удалить', danger: true
      });
      if (!ok) break;
      S.operations.forEach(function (o) { if (o.memberId === m.id) o.memberId = null; });
      S.members = S.members.filter(function (x) { return x.id !== m.id; });
      if (ui.filters.member === m.id) ui.filters.member = 'all';
      persist(); render();
      toast('Удалено');
      break;
    }
    case 'check-update': checkUpdates(); break;
    default: break;
  }
}

document.addEventListener('click', function (e) {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  if (el.disabled || el.getAttribute('aria-disabled') === 'true') return;
  const action = el.dataset.action;
  if (!action) return;
  handleAction(action, el, e);
});

/* ── Статические слушатели ──────────────────────────────────────────────── */
function bindStaticEvents() {
  /* нижнее меню */
  $('bottom-nav').addEventListener('click', function (e) {
    const b = e.target.closest('.nav-btn');
    if (b && b.dataset.tab && S.started) switchTab(b.dataset.tab);
  });

  /* шторка операции */
  $('entry-overlay').addEventListener('click', function (e) { if (e.target === $('entry-overlay')) closeEntry(true); });
  $('modal-overlay').addEventListener('click', function (e) { if (e.target === $('modal-overlay')) closeModal(); });
  $('entry-type').addEventListener('click', function (e) {
    const b = e.target.closest('[data-entry-type]');
    if (b) setEntryType(b.dataset.entryType === 'income' ? 'income' : 'expense');
  });
  $('entry-cats').addEventListener('click', function (e) {
    const b = e.target.closest('[data-entry-cat]');
    if (!b) return;
    entry.categoryId = b.dataset.entryCat || null;
    renderEntryCats();
  });
  $('entry-add-cat-btn').addEventListener('click', function () {
    const row = $('entry-newcat-row');
    row.hidden = !row.hidden;
    if (!row.hidden) { $('entry-newcat-input').value = ''; try { $('entry-newcat-input').focus(); } catch (e) {} }
  });
  $('entry-newcat-save').addEventListener('click', addCategoryInline);
  $('entry-save').addEventListener('click', saveEntry);
  $('entry-delete').addEventListener('click', deleteEntryOp);
  $('entry-duplicate').addEventListener('click', duplicateEntryOp);
  $('entry-amount').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); saveEntry(); } });
  $('entry-comment').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); saveEntry(); } });
  $('entry-newcat-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addCategoryInline(); } });

  /* импорт файла */
  $('import-file').addEventListener('change', function (e) {
    const f = e.target.files && e.target.files[0];
    handleImportFile(f);
  });

  /* ввод и изменения */
  document.addEventListener('input', function (e) {
    const t = e.target;
    if (!t || !t.id && !t.dataset) return;
    if (t.id === 'ops-search') {
      ui.filters.q = t.value;
      refreshOpsResultsOnly();
    } else if (t.id === 'ob-balance') {
      if (ui.onboard) ui.onboard.balance = t.value;
    } else if (t.dataset && t.dataset.obPlan) {
      if (ui.onboard) ui.onboard.plan[t.dataset.obPlan] = t.value;
    } else if (t.id === 'ob-savings-goal') {
      if (ui.onboard) ui.onboard.savingsGoal = t.value;
    }
  });
  document.addEventListener('change', function (e) {
    const t = e.target;
    if (!t) return;
    if (t.id === 'ops-cat-filter') { ui.filters.cat = t.value; render(); }
    else if (t.id === 'ops-member-filter') { ui.filters.member = t.value; render(); }
    else if (t.dataset && t.dataset.planCat) { setPlanValue(t.dataset.planCat, t.value, t); }
    else if (t.dataset && t.dataset.savingsGoal !== undefined) { setSavingsGoalFromInput(t); }
    else if (t.dataset && t.dataset.setting === 'initialBalance') { setInitialBalanceFromInput(t); }
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.infobtn') && !e.target.closest('.infopop')) closeInfos();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!$('modal-overlay').hidden) { closeModal(); e.preventDefault(); return; }
      if (!$('entry-overlay').hidden) { closeEntry(true); e.preventDefault(); return; }
      if (document.querySelector('.infopop:not([hidden])')) { closeInfos(); e.preventDefault(); return; }
      return;
    }
    if (e.key === 'Enter') {
      const t = e.target;
      if (!t) return;
      if (t.dataset && t.dataset.addCatInput) { e.preventDefault(); addPlanCategory(t.dataset.addCatInput === 'income' ? 'income' : 'expense'); }
      else if (t.id === 'set-add-expense') { e.preventDefault(); addSettingCategory('expense'); }
      else if (t.id === 'set-add-income') { e.preventDefault(); addSettingCategory('income'); }
      else if (t.id === 'set-add-member') { e.preventDefault(); addMemberFromInput(); }
    }
  });

  /* прокрутка — тонкая линия под шапкой */
  window.addEventListener('scroll', function () {
    const tb = $('topbar');
    if (tb) tb.classList.toggle('scrolled', window.scrollY > 4);
  }, { passive: true });

  /* установка PWA */
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredPrompt = e; });
  window.addEventListener('appinstalled', function () { deferredPrompt = null; if (S.started) render(); });
}

/* ── Синхронизация высоты нижнего меню (урок «Дзынь») ──────────────────── */
function syncBottomNav() {
  const nav = $('bottom-nav');
  if (!nav) return;
  const h = nav.getBoundingClientRect().height;
  if (h > 0) document.documentElement.style.setProperty('--nav-h', h.toFixed(2) + 'px');
}
function initBottomNavSync() {
  const nav = $('bottom-nav');
  if (!nav) return;
  syncBottomNav();
  if ('ResizeObserver' in window) { try { new ResizeObserver(syncBottomNav).observe(nav); } catch (e) {} }
  window.addEventListener('resize', syncBottomNav);
  window.addEventListener('orientationchange', function () { setTimeout(syncBottomNav, 150); });
  if (window.visualViewport) { try { window.visualViewport.addEventListener('resize', syncBottomNav); } catch (e) {} }
}

/* ── Запуск ─────────────────────────────────────────────────────────────── */
async function boot() {
  try {
    const u = new URL(location.href);
    if (u.searchParams.has('_u')) { u.searchParams.delete('_u'); history.replaceState(null, '', u.pathname + u.search + u.hash); }
  } catch (e) {}

  const local = loadLocalState();
  S = local || freshState();
  idbReady = openDB();
  try {
    const db = await idbReady;
    if (db) {
      const rec = await idbGet(db);
      if (rec && rec.state) {
        const remoteAt = +rec.savedAt || 0;
        const hasLocal = !!local;
        if (!hasLocal || remoteAt > localSavedAt + 5) {
          const ns = normalizeState(rec.state);
          if (ns) S = ns;
        }
      }
    }
  } catch (e) {}

  applyTheme();
  if (!S.started) initOnboard();
  else {
    ui.month = monthKeyNow() >= S.startMonth ? monthKeyNow() : S.startMonth;
    ensureUiMonth();
  }
  bindStaticEvents();
  initBottomNavSync();
  render();

  try {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }
  } catch (e) {}
  try { initActivityPing(); } catch (e) {}
}

boot();

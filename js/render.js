'use strict';

/* ==========================================================================
   Тютелька — отрисовка экранов
   ========================================================================== */

const ui = {
  tab: 'month',
  month: monthKeyNow(),
  settingsReturn: 'month',
  onboard: null,
  filters: { q: '', type: 'all', cat: 'all', member: 'all' },
  analytics: { period: DEFAULT_PERIOD, structType: 'expense' }
};

function ensureUiMonth() {
  if (!S.started) return;
  const min = minNavMonth();
  const max = maxNavMonth();
  if (!ui.month || ui.month < min) ui.month = monthKeyNow() >= min ? monthKeyNow() : min;
  if (ui.month > max) ui.month = max;
  if (ui.month < min) ui.month = min;
}

function initOnboard() {
  ui.onboard = {
    step: 1,
    balance: '',
    selected: new Set(STARTER_CATS.map(function (c) { return c.type + ':' + c.name; })),
    plan: {},
    savingsGoal: ''
  };
}

/* ── Справки «i» в стиле «Дзынь» ───────────────────────────────────────── */
function infoBtn(id, label) {
  return '<button type="button" class="infobtn" data-action="toggle-info" data-info="' + esc(id) + '" aria-label="' + esc(label) + '" aria-expanded="false">' + ICON.info + '</button>';
}
function infoPop(id, title, rows, note) {
  return '<div class="infopop" id="' + esc(id) + '" hidden>' +
    '<div class="ipt">' + esc(title) + '</div>' +
    (rows || []).map(function (r) { return '<div class="ipr">' + r + '</div>'; }).join('') +
    (note ? '<div class="ipn">' + note + '</div>' : '') +
    '</div>';
}

/* ── Каркас ─────────────────────────────────────────────────────────────── */
function render() {
  const started = !!S.started;
  const isSettings = ui.tab === 'settings';
  document.body.classList.toggle('onboarding', !started);
  document.body.classList.toggle('no-nav', !started || isSettings);
  const nav = document.getElementById('bottom-nav');
  const fab = document.getElementById('fab-dock');
  nav.hidden = !started || isSettings;
  fab.hidden = !started || isSettings;
  if (started && !isSettings) {
    nav.querySelectorAll('.nav-btn').forEach(function (b) {
      const on = b.dataset.tab === ui.tab;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  }
  renderTopbar();
  const view = document.getElementById('view');
  if (!started) view.innerHTML = renderOnboarding();
  else if (ui.tab === 'month') view.innerHTML = renderMonth();
  else if (ui.tab === 'plan') view.innerHTML = renderPlan();
  else if (ui.tab === 'ops') view.innerHTML = renderOps();
  else if (ui.tab === 'analytics') view.innerHTML = renderAnalytics();
  else if (ui.tab === 'settings') view.innerHTML = renderSettings();
  else { ui.tab = 'month'; view.innerHTML = renderMonth(); }
  requestAnimationFrame(function () { if (typeof syncBottomNav === 'function') syncBottomNav(); });
}

function renderTopbar() {
  const tb = document.getElementById('topbar');
  if (!S.started) { tb.innerHTML = ''; return; }
  if (ui.tab === 'settings') {
    tb.innerHTML = '<div class="topbar-inner"><button type="button" class="icon-btn" data-action="close-settings" aria-label="Назад">' + ICON.back + '</button><div class="topbar-title">Настройки</div><span class="topbar-spacer"></span></div>';
    return;
  }
  tb.innerHTML = '<div class="topbar-inner">' +
    '<button type="button" class="brand" data-action="tab" data-tab="month" aria-label="Тютелька — на главную">' +
      '<span class="brand-mark">' + LOGO_SVG + '</span>' +
      '<span class="brandcol"><span class="brand-word">Тютелька</span><span class="brand-tag">чтобы всё сходилось</span></span>' +
    '</button>' +
    '<button type="button" class="icon-btn" data-action="open-settings" aria-label="Настройки">' + ICON.gear + '</button>' +
    '</div>';
}

function monthBar() {
  const k = ui.month;
  const prevDis = k <= minNavMonth();
  const nextDis = k >= maxNavMonth();
  return '<div class="month-bar">' +
    '<button type="button" class="month-arrow" data-action="month-prev" aria-label="Предыдущий месяц"' + (prevDis ? ' disabled' : '') + '>' + ICON.chevLeft + '</button>' +
    '<button type="button" class="month-btn" data-action="open-month-picker" aria-label="Выбрать месяц"><span class="month-name">' + esc(cap(monthName(k))) + '</span><span class="month-year">' + parseMonthKey(k).y + '</span>' + ICON.chevDown + '</button>' +
    '<button type="button" class="month-arrow" data-action="month-next" aria-label="Следующий месяц"' + (nextDis ? ' disabled' : '') + '>' + ICON.chevRight + '</button>' +
    '</div>';
}

/* ── Онбординг ──────────────────────────────────────────────────────────── */
function renderOnboarding() {
  if (!ui.onboard) initOnboard();
  const o = ui.onboard;
  const step = o.step;
  const dots = '<div class="onboard-steps" aria-hidden="true">' + [1, 2, 3, 4].map(function (n) { return '<i class="' + (n === step ? 'on' : '') + '"></i>'; }).join('') + '</div>';
  let card = '';

  if (step === 1) {
    card = dots +
      '<h1>Бюджет, который сходится</h1>' +
      '<p class="lead">Планируйте месяц, записывайте траты в пару касаний, а остаток и сбережения Тютелька посчитает сама.</p>' +
      '<div class="onboard-feats">' +
        '<div class="onboard-feat"><span class="feat-ico">' + ICON.beads + '</span><span><b>План и факт по статьям.</b> Видно, где уложились, а где перерасход.</span></div>' +
        '<div class="onboard-feat"><span class="feat-ico">' + ICON.calendar + '</span><span><b>Остаток переносится сам.</b> Не нужно копировать таблицу каждый месяц.</span></div>' +
        '<div class="onboard-feat"><span class="feat-ico">' + ICON.shield + '</span><span><b>Только на вашем устройстве.</b> Без регистрации, рекламы и облака.</span></div>' +
      '</div>' +
      '<div class="onboard-actions"><button type="button" class="btn primary" data-action="ob-next">Начать</button></div>';
  } else if (step === 2) {
    const cur = monthKeyNow();
    card = dots +
      '<h1>С чего начинаем?</h1>' +
      '<p class="lead">Укажите остаток на начало месяца — сумма, которая есть сейчас на общие расходы и накопления. Дальше остаток будет переноситься сам.</p>' +
      '<label class="big-money"><input id="ob-balance" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="' + esc(o.balance) + '" aria-label="Остаток на начало месяца"><span>₽</span></label>' +
      '<div class="field-hint">Начало учёта: ' + esc(monthTitle(cur)) + '. Если сейчас 0 — так и оставьте.</div>' +
      '<div class="onboard-actions"><button type="button" class="btn ghost" data-action="ob-back">Назад</button><button type="button" class="btn primary" data-action="ob-next">Дальше</button></div>';
  } else if (step === 3) {
    const group = function (type, label) {
      const items = STARTER_CATS.filter(function (c) { return c.type === type; });
      return '<div class="onboard-cat-group"><h3>' + label + '</h3><div class="chips-wrap">' +
        items.map(function (c) {
          const key = c.type + ':' + c.name;
          const on = o.selected.has(key);
          return '<button type="button" class="chip ' + (c.type === 'expense' ? 'exp' : 'inc') + (on ? ' on' : '') + '" data-action="ob-toggle-cat" data-key="' + esc(key) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(c.name) + '</button>';
        }).join('') + '</div></div>';
    };
    card = dots +
      '<h1>Базовые статьи</h1>' +
      '<p class="lead">Отметьте, что вам подходит. Всё можно переименовать, убрать или добавить своё позже в настройках.</p>' +
      group('expense', 'Расходы') + group('income', 'Доходы') +
      '<div class="onboard-actions"><button type="button" class="btn ghost" data-action="ob-back">Назад</button><button type="button" class="btn primary" data-action="ob-next">Дальше</button></div>';
  } else {
    const chosen = STARTER_CATS.filter(function (c) { return o.selected.has(c.type + ':' + c.name); });
    const listFor = function (type, label) {
      const items = chosen.filter(function (c) { return c.type === type; });
      if (!items.length) return '';
      return '<div class="onboard-cat-group"><h3>' + label + '</h3><div class="onboard-plan-list">' +
        items.map(function (c) {
          const key = c.type + ':' + c.name;
          const val = o.plan[key] || '';
          return '<div class="onboard-plan-row"><span>' + esc(c.name) + '</span><div class="money-input"><input type="text" inputmode="decimal" autocomplete="off" placeholder="0" data-ob-plan="' + esc(key) + '" value="' + esc(val) + '" aria-label="План: ' + esc(c.name) + '"><span>₽</span></div></div>';
        }).join('') + '</div></div>';
    };
    card = dots +
      '<h1>План на первый месяц</h1>' +
      '<p class="lead">Впишите плановые суммы по статьям. Можно пропустить и заполнить позже — план легко изменить.</p>' +
      (chosen.length ? listFor('expense', 'Расходы') + listFor('income', 'Доходы') : '<p class="lead">Статьи не выбраны — их можно добавить позже в разделе «План».</p>') +
      '<div class="onboard-cat-group"><h3>Цель по сбережениям на месяц — необязательно</h3><div class="onboard-plan-row"><span>Хочу отложить</span><div class="money-input"><input type="text" inputmode="decimal" autocomplete="off" placeholder="0" id="ob-savings-goal" value="' + esc(o.savingsGoal) + '" aria-label="Цель по сбережениям на месяц"><span>₽</span></div></div></div>' +
      '<div class="onboard-actions"><button type="button" class="btn ghost" data-action="ob-back">Назад</button><button type="button" class="btn primary" data-action="ob-finish">Начать вести бюджет</button></div>';
  }

  return '<div class="onboard"><div class="onboard-inner">' +
    '<div class="onboard-brand"><div class="onboard-logo">' + LOGO_SVG + '</div><div class="onboard-word">Тютелька</div><div class="onboard-tag">чтобы всё сходилось</div></div>' +
    '<div class="onboard-card">' + card + '</div>' +
    '<div class="onboard-foot-copy">Бесплатно, без рекламы и регистрации.<br>Данные хранятся только на этом устройстве.</div>' +
    '</div></div>';
}

/* ── Месяц ──────────────────────────────────────────────────────────────── */
function ledgerRowsHtml(type, st) {
  const info = st.info;
  const plan = (info && info.plan) || {};
  const factMap = type === 'expense' ? st.catExp : st.catInc;
  const cats = sortedCats(type, true).filter(function (c) {
    return (plan[c.id] || 0) > 0 || (factMap.get(c.id) || 0) > 0;
  });
  let html = '';
  cats.forEach(function (c) {
    const p = round2(plan[c.id] || 0);
    const f = round2(factMap.get(c.id) || 0);
    let pct = 0, sub = '', over = false;
    if (p > 0) {
      pct = clamp((f / p) * 100, 0, 100);
      if (type === 'expense') {
        const left = round2(p - f);
        if (left < 0) { over = true; sub = 'план ' + money(p) + ' · <span class="cat-left over">перерасход ' + money(-left) + '</span>'; }
        else sub = 'план ' + money(p) + ' · осталось ' + money(left);
      } else {
        const left = round2(p - f);
        if (left > 0) sub = 'план ' + money(p) + ' · осталось получить ' + money(left);
        else if (left < 0) sub = 'план ' + money(p) + ' · <span class="cat-left good">перевыполнено на ' + money(-left) + '</span>';
        else sub = 'план ' + money(p) + ' · выполнено';
      }
    } else {
      pct = f > 0 ? 100 : 0;
      sub = 'без плана';
      over = type === 'expense' && f > 0;
    }
    html += '<div class="cat-row' + (over ? ' over' : '') + (c.archived ? ' archived' : '') + '">' +
      '<div class="cat-line"><span class="cat-name">' + esc(c.name) + (c.archived ? '<span class="cat-tag">архив</span>' : '') + '</span><span class="cat-fact">' + money(f) + '</span></div>' +
      '<div class="cat-line small"><span>' + sub + '</span></div>' +
      '<div class="bar ' + (type === 'income' ? 'inc' : 'exp') + (over ? ' over' : '') + '"><i style="width:' + pct.toFixed(1) + '%"></i></div>' +
      '</div>';
  });
  const uncat = type === 'expense' ? st.uncatExp : st.uncatInc;
  if (uncat > 0) {
    html += '<button type="button" class="uncat-row" data-action="open-uncat" data-type="' + type + '"><span>Без категории</span><span class="uncat-sum">' + money(uncat) + '</span><span class="uncat-act">Разнести →</span></button>';
  }
  return { html: html, hasCats: cats.length > 0, uncat: uncat };
}

function ledgerBlock(type, st) {
  const isExp = type === 'expense';
  const data = ledgerRowsHtml(type, st);
  const plan = isExp ? st.planExpense : st.planIncome;
  const fact = isExp ? st.expense : st.income;
  let sub = '';
  if (plan > 0) {
    if (isExp) {
      const d = round2(fact - plan);
      sub = d > 0
        ? 'план ' + money(plan) + ' · <span class="exp-text">перерасход ' + money(d) + '</span>'
        : 'план ' + money(plan) + ' · осталось ' + money(plan - fact);
    } else {
      const d = round2(plan - fact);
      sub = d > 0
        ? 'план ' + money(plan) + ' · <span class="muted">не хватает ' + money(d) + '</span>'
        : (d < 0 ? 'план ' + money(plan) + ' · <span class="inc-text">перевыполнено на ' + money(-d) + '</span>' : 'план ' + money(plan) + ' · выполнено');
    }
  } else sub = 'план не задан';
  const empty = !data.hasCats && !(data.uncat > 0);
  const infoId = isExp ? 'info-ledger-exp' : 'info-ledger-inc';
  const infoTitle = isExp ? 'Расходы по статьям' : 'Доходы по статьям';
  const infoRows = isExp ? [
    'Справа в строке — <b>факт</b>: все расходы месяца по статье, включая архивные.',
    'Полоса показывает, сколько плана уже израсходовано: <b>факт / план</b>. Перерасход подсвечивается красным.',
    'Если план не задан, факт всё равно учитывается в остатке.'
  ] : [
    'Справа в строке — <b>факт</b>: все поступления месяца по статье.',
    'Полоса показывает выполнение плана: <b>факт / план</b>. Перевыполнение отмечается зелёным.',
    'Если план не задан, доходы всё равно увеличивают остаток.'
  ];
  return '<section class="card ledger">' +
    '<div class="cardhead ledger-head"><h2>' + infoTitle + '</h2>' +
      '<div class="ledger-head-right"><span class="ledger-total">' + money(fact) + '</span>' + infoBtn(infoId, 'Как читать: ' + infoTitle.toLowerCase()) + '</div>' +
      infoPop(infoId, infoTitle, infoRows, 'Операции без статьи не теряются: они собираются в блоке «Без категории» и ждут разнесения.') +
    '</div>' +
    '<div class="ledger-sub">' + sub + '</div>' +
    (empty
      ? '<div class="ledger-empty">За этот месяц пока нет ни плана, ни операций.<div><button type="button" class="btn small soft" data-action="tab" data-tab="plan">Заполнить план</button></div></div>'
      : data.html) +
    '</section>';
}

function renderMonth() {
  ensureUiMonth();
  const k = ui.month;
  const st = monthStats(k);
  const info = st.info;
  const isCurrent = k === monthKeyNow();

  /* баннеры */
  let banners = '';
  if (!info && k > S.startMonth) {
    const prev = addMonths(k, -1);
    banners += '<div class="banner warm"><div class="banner-ico">' + ICON.calendar + '</div><div class="banner-text"><b>' + esc(cap(monthName(k))) + ' ещё не распланирован.</b> Скопировать план из ' + esc(monthGen(prev)) + ' или начать с чистого листа?' +
      '<div class="banner-actions"><button type="button" class="btn small" data-action="start-month-copy">Скопировать план</button><button type="button" class="btn small light" data-action="start-month-empty">С нуля</button></div></div></div>';
  }
  if (backupReminderNeeded()) {
    banners += '<div class="banner"><div class="banner-ico">' + ICON.shield + '</div><div class="banner-text"><b>Сохраните резервную копию.</b> Данные живут только в этом браузере: очистка или смена устройства без копии их удалит.' +
      '<div class="banner-actions"><button type="button" class="btn small" data-action="export-json">Скачать копию</button><button type="button" class="btn small light" data-action="dismiss-backup">Позже</button></div></div></div>';
  }

  /* сводка месяца — карточка в стиле «Дзынь» */
  const savedPct = st.income > 0 ? st.saved / st.income : null;
  let deltaHtml = '';
  if (st.count === 0) {
    deltaHtml = '<span class="delta flat">Операций за месяц пока нет</span>';
  } else if (st.saved >= 0) {
    deltaHtml = '<span class="delta up">Сэкономлено ' + money(st.saved) + (st.income > 0 ? ' · ' + percentText(savedPct) + ' от дохода' : '') + '</span>';
  } else {
    deltaHtml = '<span class="delta down">Перерасход ' + money(-st.saved) + (st.income > 0 ? ' · ' + percentText(savedPct) + ' от дохода' : '') + '</span>';
  }
  const summary = '<section class="card month-summary">' +
    '<div class="cardhead"><div class="h2row"><div class="bigcap">' + (isCurrent ? 'Остаток на конец месяца' : 'Остаток на конец ' + esc(monthGen(k))) + '</div></div>' +
      infoBtn('info-summary', 'Как считается остаток') +
      infoPop('info-summary', 'Как считается остаток', [
        'Остаток на конец месяца = <b>старт + доходы − расходы</b>.',
        'Старт следующего месяца автоматически берётся из остатка прошлого — вся цепочка пересчитывается от начального остатка.',
        'Сэкономлено за месяц = доходы − расходы. Процент считается от дохода, а не от остатка.'
      ], 'Начальный остаток можно поправить в настройках; прошлые месяцы пересчитаются автоматически.') +
    '</div>' +
    '<div class="sumbig"><span class="big' + (st.closing < 0 ? ' neg' : '') + '">' + money(st.closing) + '</span>' + deltaHtml + '</div>' +
    '<div class="lrow"><span class="lico start">' + ICON.calendar + '</span><span>Старт</span><b>' + money(st.opening) + '</b></div>' +
    '<div class="lrow"><span class="lico in">+</span><span>Доходы</span><b class="inc-text">' + (st.income > 0 ? '+' + money(st.income) : '0 ₽') + '</b></div>' +
    '<div class="lrow"><span class="lico exp">−</span><span>Расходы</span><b class="exp-text">' + (st.expense > 0 ? '−' + money(st.expense) : '0 ₽') + '</b></div>' +
    '</section>';

  /* план/факт */
  const incPct = st.planIncome > 0 ? st.income / st.planIncome * 100 : null;
  const expPct = st.planExpense > 0 ? st.expense / st.planExpense * 100 : null;
  const incW = st.planIncome > 0 ? clamp(incPct, 0, 100) : (st.income > 0 ? 100 : 0);
  const expW = st.planExpense > 0 ? clamp(expPct, 0, 100) : (st.expense > 0 ? 100 : 0);
  const stats = '<section class="card planfact">' +
    '<div class="cardhead"><h2>План и факт</h2>' + infoBtn('info-planfact', 'О плане и факте') +
      infoPop('info-planfact', 'План и факт', [
        '<b>План</b> — суммы из раздела «План» на этот месяц.',
        '<b>Факт</b> — все операции месяца по статье, включая архивные.',
        'Процент — исполнение плана: факт / план. Если план не задан, проценты и полоса не строятся.'
      ], 'Заполнить или поправить план можно на вкладке «План».') +
    '</div>' +
    '<div class="stat-grid">' +
      '<div class="stat-card inc"><div class="stat-top"><span class="stat-dot"></span>Доходы</div><div class="stat-val">' + money(st.income) + '</div><div class="stat-sub">' + (st.planIncome > 0 ? 'план ' + money(st.planIncome) + ' · <b>' + percentText(incPct / 100) + '</b>' : 'план не задан') + '</div><div class="bar inc"><i style="width:' + incW.toFixed(1) + '%"></i></div></div>' +
      '<div class="stat-card exp"><div class="stat-top"><span class="stat-dot"></span>Расходы</div><div class="stat-val">' + money(st.expense) + '</div><div class="stat-sub">' + (st.planExpense > 0 ? 'план ' + money(st.planExpense) + ' · <b>' + percentText(expPct / 100) + '</b>' : 'план не задан') + '</div><div class="bar exp"><i style="width:' + expW.toFixed(1) + '%"></i></div></div>' +
    '</div>' +
    '</section>';

  /* подсказка на день */
  let daily = '';
  const curK = monthKeyNow();
  if (k >= curK && st.planExpense > 0) {
    if (k === curK) {
      const remaining = round2(st.planExpense - st.expense);
      const d = new Date();
      const daysLeft = Math.max(1, daysInMonth(k) - d.getDate() + 1);
      if (remaining > 0) {
        daily = '<div class="daily-hint">' + ICON.calendar + '<span>До конца месяца' + (daysLeft > 1 ? ' (' + daysLeft + ' ' + plural(daysLeft, 'день', 'дня', 'дней') + ')' : '') + ' можно тратить примерно <b>' + money(Math.floor(remaining / daysLeft)) + ' в день</b>.</span></div>';
      } else {
        daily = '<div class="daily-hint">' + ICON.calendar + '<span>План расходов уже израсходован: перерасход <b>' + money(-remaining) + '</b>.</span></div>';
      }
    } else {
      const dim = daysInMonth(k);
      daily = '<div class="daily-hint">' + ICON.calendar + '<span>В плане расходов ' + money(st.planExpense) + ' — примерно <b>' + money(Math.floor(st.planExpense / dim)) + ' в день</b>.</span></div>';
    }
  }

  /* цели */
  let goals = '';
  if (st.savingsGoal > 0) {
    const g = st.savingsGoal;
    const gp = clamp((st.saved / g) * 100, 0, 100);
    const done = st.saved >= g;
    goals += '<div class="card goal-card">' +
      '<div class="cardhead goal-head"><div class="h2row"><h2>Цель месяца' + (done ? ' · выполнена' : '') + '</h2><div class="goal-title">Отложить ' + money(g) + '</div></div>' +
      '<div class="goal-actions">' + infoBtn('info-goal-month', 'О цели месяца') + '<button type="button" class="icon-btn small" data-action="edit-savings-goal" aria-label="Изменить цель месяца">' + ICON.edit + '</button></div>' +
      infoPop('info-goal-month', 'Цель месяца', [
        'Сколько вы хотите отложить за этот месяц из дохода.',
        'Прогресс считается от факта: <b>доходы − расходы</b>. Если операции ещё не внесены, прогресс нулевой.',
        'Цель можно изменить или убрать на вкладке «План» или по кнопке с карандашом.'
      ]) +
      '</div>' +
      '<div class="bar goal"><i style="width:' + gp.toFixed(1) + '%"></i></div>' +
      '<div class="goal-meta"><span>Отложено <b>' + money(Math.max(0, st.saved)) + '</b> из ' + money(g) + '</span><span><b>' + percentText(gp / 100) + '</b></span></div></div>';
  }
  if (isCurrent) {
    if (S.goal) {
      const gs = goalStats();
      goals += '<div class="card goal-card">' +
        '<div class="cardhead goal-head"><div class="h2row"><h2>Цель накоплений</h2><div class="goal-title">' + esc(S.goal.name) + '</div></div>' +
        '<div class="goal-actions">' + infoBtn('info-goal-big', 'О цели накоплений') + '<button type="button" class="icon-btn small" data-action="open-goal" aria-label="Изменить цель накоплений">' + ICON.edit + '</button></div>' +
        infoPop('info-goal-big', 'Цель накоплений', [
          'Прогресс — это текущий остаток на конец месяца, делённый на сумму цели.',
          'Цель и срок справочные: приложение не ограничивает траты и не откладывает деньги автоматически.',
          'Изменить цель можно по карандашу или в настройках.'
        ]) +
        '</div>' +
        '<div class="bar goal"><i style="width:' + gs.pct.toFixed(1) + '%"></i></div>' +
        '<div class="goal-meta"><span>Накоплено <b>' + money(Math.max(0, gs.bal)) + '</b> из ' + money(gs.target) + '</span><span><b>' + percentText(gs.pct / 100) + '</b>' + (gs.done ? ' · готово' : '') + '</span></div>' +
        (gs.deadlineText ? '<div class="goal-note">Срок: ' + esc(gs.deadlineText) + '</div>' : '') +
        '</div>';
    } else {
      goals += '<button type="button" class="goal-add" data-action="open-goal">' + ICON.target + '<span>Поставить цель накоплений</span></button>';
    }
  }

  /* установка */
  let installBanner = '';
  if (!isStandalone() && Date.now() > (+S.installDismissedUntil || 0)) {
    installBanner = '<div class="banner"><div class="banner-ico">' + ICON.install + '</div><div class="banner-text"><b>Установить Тютельку на телефон.</b> Быстрый доступ с экрана «Домой» и работа без интернета.<div class="banner-actions"><button type="button" class="btn small light" data-action="open-install">Как установить</button></div></div><button type="button" class="banner-close" data-action="dismiss-install-banner" aria-label="Скрыть">' + ICON.close + '</button></div>';
  }

  return '<div class="screen month-screen">' + monthBar() + banners + summary + stats + daily + goals +
    ledgerBlock('expense', st) + ledgerBlock('income', st) + installBanner + '</div>';
}

/* ── План ───────────────────────────────────────────────────────────────── */
function renderPlan() {
  ensureUiMonth();
  const k = ui.month;
  const st = monthStats(k);
  const info = S.months[k];
  const plan = (info && info.plan) || {};
  const canPrev = k > S.startMonth;

  function planCard(type) {
    const isExp = type === 'expense';
    const active = sortedCats(type, false);
    const archWithPlan = sortedCats(type, true).filter(function (c) { return c.archived && (plan[c.id] || 0) > 0; });
    const list = active.concat(archWithPlan);
    const total = isExp ? st.planExpense : st.planIncome;
    let rows = '';
    if (!list.length) {
      rows = '<div class="ledger-empty">Статей пока нет — добавьте первую ниже.</div>';
    } else {
      rows = list.map(function (c) {
        const v = plan[c.id] || 0;
        return '<div class="plan-row"><label class="plan-name" for="plan_' + esc(c.id) + '">' + esc(c.name) + (c.archived ? '<span class="cat-tag">архив</span>' : '') + '</label>' +
          '<div class="money-input"><input id="plan_' + esc(c.id) + '" class="plan-inp" data-plan-cat="' + esc(c.id) + '" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="' + esc(formatInputNumber(v)) + '" aria-label="План: ' + esc(c.name) + '"><span>₽</span></div></div>';
      }).join('');
    }
    const infoId = 'info-plan-' + type;
    const infoTitle = isExp ? 'План расходов' : 'План доходов';
    const infoRows = isExp ? [
      'Введите <b>плановые суммы</b> на месяц. Пустое поле или 0 — статья без плана.',
      'Если по статье есть фактические траты, на вкладке «Месяц» появится прогресс и перерасход.',
      'Суммы можно менять в любой момент — итог и остаток пересчитаются сразу.'
    ] : [
      'Введите <b>ожидаемые доходы</b> на месяц. Пустое поле или 0 — статья без плана.',
      'На вкладке «Месяц» видно, сколько плана уже получено и сколько ещё осталось.',
      'Суммы можно менять в любой момент — итог и остаток пересчитаются сразу.'
    ];
    return '<section class="card plan-card card-pad">' +
      '<div class="cardhead"><h2>' + (isExp ? 'Расходы' : 'Доходы') + '</h2>' +
        '<div class="plan-head-right"><span class="plan-total" data-plan-total="' + type + '">Итого: ' + money(total) + '</span>' + infoBtn(infoId, 'О плане: ' + (isExp ? 'расходы' : 'доходы')) + '</div>' +
        infoPop(infoId, infoTitle, infoRows, 'Кнопки сверху помогают скопировать план прошлого месяца или заполнить его по факту.') +
      '</div>' +
      '<div class="plan-list">' + rows + '</div>' +
      '<div class="inline-add"><input type="text" maxlength="40" autocomplete="off" placeholder="Новая статья" data-add-cat-input="' + type + '" aria-label="Название новой статьи"><button type="button" class="btn small light" data-action="add-cat-plan" data-type="' + type + '">Добавить</button></div>' +
      '</section>';
  }

  const goalVal = info && info.savingsGoal ? formatInputNumber(info.savingsGoal) : '';
  const goalCard = '<div class="card card-pad goal-edit-card">' +
    '<div class="cardhead"><h2>Цель по сбережениям на месяц</h2>' + infoBtn('info-goal-plan', 'О цели по сбережениям') +
      infoPop('info-goal-plan', 'Цель по сбережениям', [
        'Сколько вы хотите отложить в ' + esc(monthPrep(k)) + '.',
        'Считается от факта «доходы − расходы» за месяц.',
        'Пустое поле или 0 — цель не задана.'
      ]) +
    '</div>' +
    '<div class="goal-edit-row"><div class="set-desc">Сколько хотите отложить в ' + esc(monthPrep(k)) + '</div>' +
    '<div class="money-input"><input type="text" inputmode="decimal" autocomplete="off" placeholder="0" data-savings-goal value="' + esc(goalVal) + '" aria-label="Цель по сбережениям на месяц"><span>₽</span></div></div></div>';

  return '<div class="screen plan-screen">' + monthBar() +
    '<div class="toolbar">' +
      '<button type="button" class="btn ghost small" data-action="plan-copy-prev"' + (canPrev ? '' : ' disabled') + '>Скопировать план</button>' +
      '<button type="button" class="btn ghost small" data-action="plan-fact-prev"' + (canPrev ? '' : ' disabled') + '>По факту прошлого</button>' +
      '<button type="button" class="btn ghost small" data-action="plan-clear">Очистить</button>' +
    '</div>' +
    planCard('expense') + planCard('income') + goalCard +
    '</div>';
}

/* ── Операции ───────────────────────────────────────────────────────────── */
function dateHuman(s) {
  const today = todayStr();
  const yest = ymd(new Date(Date.now() - 86400000));
  if (s === today) return 'Сегодня, ' + formatDateShort(s);
  if (s === yest) return 'Вчера, ' + formatDateShort(s);
  const d = parseDateStr(s);
  const yr = d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '';
  return d.getDate() + ' ' + MONTHS_GEN[d.getMonth()] + yr + ', ' + WEEKDAYS[d.getDay()];
}

function filteredOps() {
  const f = ui.filters;
  const q = (f.q || '').trim().toLowerCase();
  const list = opsOfMonth(ui.month).filter(function (o) {
    if (f.type !== 'all' && o.type !== f.type) return false;
    if (f.cat !== 'all') {
      if (f.cat === '__none__') { if (o.categoryId) return false; }
      else if (o.categoryId !== f.cat) return false;
    }
    if (f.member !== 'all' && ufMember(o) !== f.member) return false;
    if (q) {
      const c = catById(o.categoryId);
      const m = memberById(o.memberId);
      const hay = ((c ? c.name : 'без категории') + ' ' + o.comment + ' ' + (m ? m.name : '')).toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  });
  return list.sort(function (a, b) { return b.date.localeCompare(a.date) || (b.createdAt - a.createdAt); });
}
function ufMember(o) { return o.memberId || 'none'; }

function renderOpsResults() {
  const all = opsOfMonth(ui.month);
  const list = filteredOps();
  let inc = 0, exp = 0;
  list.forEach(function (o) { if (o.type === 'income') inc += o.amount; else exp += o.amount; });
  if (!all.length) {
    return '<div class="card empty"><div class="empty-art">' + EMPTY_ART + '</div><h3>Пока ни одной операции</h3><p>Запишите первый расход или доход — это займёт пару секунд.</p>' +
      '<div class="empty-actions"><button type="button" class="btn small soft" data-action="add-op" data-type="expense">− Расход</button><button type="button" class="btn small soft" data-action="add-op" data-type="income">+ Доход</button></div></div>';
  }
  if (!list.length) {
    return '<div class="card empty"><div class="empty-art">' + EMPTY_ART + '</div><h3>Ничего не найдено</h3><p>Попробуйте изменить запрос или сбросить фильтры.</p><div class="empty-actions"><button type="button" class="btn small ghost" data-action="reset-filters">Сбросить фильтры</button></div></div>';
  }
  const byDate = new Map();
  list.forEach(function (o) {
    if (!byDate.has(o.date)) byDate.set(o.date, []);
    byDate.get(o.date).push(o);
  });
  const dates = Array.from(byDate.keys()).sort().reverse();
  let groups = '';
  dates.forEach(function (date) {
    const ops = byDate.get(date);
    let dInc = 0, dExp = 0;
    ops.forEach(function (o) { if (o.type === 'income') dInc += o.amount; else dExp += o.amount; });
    let tot = '';
    if (dInc > 0) tot += '<span class="inc-text">+' + money(dInc) + '</span>';
    if (dExp > 0) tot += '<span class="exp-text">−' + money(dExp) + '</span>';
    let rows = '';
    ops.forEach(function (o) {
      const c = catById(o.categoryId);
      const m = memberById(o.memberId);
      const title = c ? c.name : 'Без категории';
      const subParts = [];
      if (o.comment) subParts.push(o.comment);
      if (m) subParts.push(m.name);
      const sub = subParts.join(' · ');
      rows += '<button type="button" class="op-row" data-action="edit-op" data-id="' + esc(o.id) + '">' +
        '<span class="op-ico ' + (o.type === 'income' ? 'inc' : 'exp') + '">' + (o.type === 'income' ? ICON.plus : ICON.minus) + '</span>' +
        '<span class="op-main"><span class="op-title' + (c ? '' : ' uncat') + '">' + esc(title) + '</span>' + (sub ? '<span class="op-sub">' + esc(sub) + '</span>' : '') + '</span>' +
        '<span class="op-amt ' + (o.type === 'income' ? 'inc' : 'exp') + '">' + (o.type === 'income' ? '+' : '−') + money(o.amount) + '</span>' +
        '</button>';
    });
    groups += '<div class="day-group"><div class="day-head"><span>' + dateHuman(date) + '</span><span class="day-tot">' + tot + '</span></div><div class="card ops-card">' + rows + '</div></div>';
  });
  const meta = '<div class="ops-meta"><span>Показано ' + list.length + ' из ' + all.length + '</span><span>Расходы <b>−' + money(exp) + '</b> · Доходы <b>+' + money(inc) + '</b></span></div>';
  return meta + groups;
}

function renderOps() {
  ensureUiMonth();
  const f = ui.filters;
  const cats = sortedCats('expense', true).concat(sortedCats('income', true));
  const hasMemberFilter = S.members.length > 0;
  const catOpts = '<option value="all"' + (f.cat === 'all' ? ' selected' : '') + '>Все статьи</option>' +
    '<option value="__none__"' + (f.cat === '__none__' ? ' selected' : '') + '>Без категории</option>' +
    '<optgroup label="Расходы">' + sortedCats('expense', true).map(function (c) { return '<option value="' + esc(c.id) + '"' + (f.cat === c.id ? ' selected' : '') + '>' + esc(c.name) + (c.archived ? ' (архив)' : '') + '</option>'; }).join('') + '</optgroup>' +
    '<optgroup label="Доходы">' + sortedCats('income', true).map(function (c) { return '<option value="' + esc(c.id) + '"' + (f.cat === c.id ? ' selected' : '') + '>' + esc(c.name) + (c.archived ? ' (архив)' : '') + '</option>'; }).join('') + '</optgroup>';
  const memOpts = '<option value="all"' + (f.member === 'all' ? ' selected' : '') + '>Все люди</option>' +
    S.members.map(function (m) { return '<option value="' + esc(m.id) + '"' + (f.member === m.id ? ' selected' : '') + '>' + esc(m.name) + '</option>'; }).join('') +
    '<option value="none"' + (f.member === 'none' ? ' selected' : '') + '>Без «Кто»</option>';
  const filters = '<div class="card filters">' +
    '<div class="cardhead"><h2>Поиск и фильтры</h2>' + infoBtn('info-ops-filter', 'О поиске и фильтрах') +
      infoPop('info-ops-filter', 'Поиск и фильтры', [
        'Фильтры работают внутри выбранного месяца и не меняют операции.',
        'Поиск ищет по названию статьи, комментарию и имени из поля «Кто».',
        'Тип операции — расходы или доходы; статья — конкретная категория; «Кто» — член семьи.'
      ], 'Крестик в поле поиска очищает запрос. Если ничего не найдено, появится кнопка «Сбросить фильтры».') +
    '</div>' +
    '<div class="search-box">' + ICON.search + '<input id="ops-search" type="search" autocomplete="off" placeholder="Поиск по операциям" value="' + esc(f.q) + '" aria-label="Поиск по статьям и комментариям"><button type="button" class="search-clear" id="ops-search-clear" data-action="clear-search" aria-label="Очистить поиск"' + (f.q ? '' : ' hidden') + '>' + ICON.close + '</button></div>' +
    '<div class="chips-scroll" role="group" aria-label="Тип операций">' +
      '<button type="button" class="chip' + (f.type === 'all' ? ' on' : '') + '" data-action="set-ops-type" data-type="all">Все</button>' +
      '<button type="button" class="chip exp' + (f.type === 'expense' ? ' on' : '') + '" data-action="set-ops-type" data-type="expense">Расходы</button>' +
      '<button type="button" class="chip inc' + (f.type === 'income' ? ' on' : '') + '" data-action="set-ops-type" data-type="income">Доходы</button>' +
    '</div>' +
    '<div class="filter-selects' + (hasMemberFilter ? '' : ' one') + '"><select id="ops-cat-filter" aria-label="Фильтр по статье">' + catOpts + '</select>' +
      (hasMemberFilter ? '<select id="ops-member-filter" aria-label="Фильтр по члену семьи">' + memOpts + '</select>' : '') +
    '</div></div>';
  return '<div class="screen ops-screen">' + monthBar() + filters + '<div id="ops-results">' + renderOpsResults() + '</div></div>';
}

/* ── Аналитика ──────────────────────────────────────────────────────────── */
function analyticsMonths() {
  const cur = monthKeyNow();
  const start = S.startMonth && S.startMonth <= cur ? S.startMonth : cur;
  const p = ui.analytics.period;
  let from = start;
  if (p === '3' || p === '6' || p === '12') {
    from = addMonths(cur, -(Number(p) - 1));
    if (from < start) from = start;
  } else if (p === 'year') {
    from = cur.slice(0, 4) + '-01';
    if (from < start) from = start;
  }
  return monthsRange(from, cur);
}

function niceMax(v) {
  if (!(v > 0)) return 10;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const f = v / pow;
  const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return nf * pow;
}

function chartBars(stats) {
  const n = stats.length;
  const cw = Math.max(320, 54 * n + 42);
  const h = 188, padL = 38, padR = 8, padT = 14, padB = 28;
  const plotW = cw - padL - padR, plotH = h - padT - padB;
  let maxVal = 1;
  stats.forEach(function (s) { maxVal = Math.max(maxVal, s.income, s.expense); });
  maxVal = niceMax(maxVal);
  let svg = '<svg class="chart-svg" viewBox="0 0 ' + cw + ' ' + h + '" style="min-width:' + cw + 'px" role="img" aria-label="Доходы и расходы по месяцам">';
  for (let g = 0; g <= 2; g++) {
    const val = maxVal * g / 2;
    const y = padT + plotH - (val / maxVal) * plotH;
    svg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (cw - padR) + '" y2="' + y.toFixed(1) + '" stroke="var(--line)" stroke-width="1"' + (g === 0 ? '' : ' stroke-dasharray="3 4"') + '/>' +
      '<text x="' + (padL - 6) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-size="10" fill="var(--muted)">' + esc(compactMoney(val)) + '</text>';
  }
  const groupW = plotW / n;
  const barW = Math.min(15, Math.max(5, groupW * 0.24));
  const gap = Math.min(5, Math.max(2, groupW * 0.08));
  const baseY = padT + plotH;
  stats.forEach(function (s, i) {
    const cx = padL + groupW * i + groupW / 2;
    const xInc = cx - gap / 2 - barW;
    const xExp = cx + gap / 2;
    const hInc = s.income > 0 ? Math.max(2, (s.income / maxVal) * plotH) : 0;
    const hExp = s.expense > 0 ? Math.max(2, (s.expense / maxVal) * plotH) : 0;
    const rx = Math.min(4, barW / 2).toFixed(1);
    svg += '<g><title>' + esc(cap(monthTitle(s.key))) + ': доходы ' + money(s.income) + ', расходы ' + money(s.expense) + '</title>';
    if (hInc > 0) svg += '<rect x="' + xInc.toFixed(1) + '" y="' + (baseY - hInc).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + hInc.toFixed(1) + '" rx="' + rx + '" fill="var(--income)"/>';
    if (hExp > 0) svg += '<rect x="' + xExp.toFixed(1) + '" y="' + (baseY - hExp).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + hExp.toFixed(1) + '" rx="' + rx + '" fill="var(--expense)"/>';
    svg += '<text x="' + cx.toFixed(1) + '" y="' + (h - 9) + '" text-anchor="middle" font-size="10" fill="var(--muted)">' + esc(monthName(s.key, { short: true })) + '</text></g>';
  });
  svg += '</svg>';
  return svg;
}

function chartBalance(stats) {
  const n = stats.length;
  const vals = stats.map(function (s) { return s.closing; });
  let lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
  if (!isFinite(lo) || !isFinite(hi)) { lo = 0; hi = 1; }
  if (lo === hi) {
    const pad = Math.max(1000, Math.abs(lo) * 0.2);
    lo -= pad; hi += pad;
  } else {
    const pad = (hi - lo) * 0.16;
    lo -= pad; hi += pad;
  }
  const cw = Math.max(320, 54 * n + 42);
  const h = 174, padL = 38, padR = 10, padT = 14, padB = 28;
  const plotW = cw - padL - padR, plotH = h - padT - padB;
  const baseY = padT + plotH;
  const xFor = function (i) { return n === 1 ? padL + plotW / 2 : padL + 12 + (plotW - 24) * (i / (n - 1)); };
  const yFor = function (v) { return padT + plotH - ((v - lo) / (hi - lo)) * plotH; };
  let svg = '<svg class="chart-svg" viewBox="0 0 ' + cw + ' ' + h + '" style="min-width:' + cw + 'px" role="img" aria-label="Остаток на конец месяца">';
  for (let g = 0; g <= 2; g++) {
    const val = hi - (hi - lo) * g / 2;
    const y = yFor(val);
    svg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (cw - padR) + '" y2="' + y.toFixed(1) + '" stroke="var(--line)" stroke-width="1"' + (g === 2 ? '' : ' stroke-dasharray="3 4"') + '/>' +
      '<text x="' + (padL - 6) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-size="10" fill="var(--muted)">' + esc(compactMoney(val)) + '</text>';
  }
  const pts = vals.map(function (v, i) { return [xFor(i), yFor(v)]; });
  if (n > 1) {
    let area = 'M ' + pts[0][0].toFixed(1) + ' ' + baseY.toFixed(1) + ' ' + pts.map(function (p) { return 'L ' + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ') + ' L ' + pts[pts.length - 1][0].toFixed(1) + ' ' + baseY.toFixed(1) + ' Z';
    svg += '<path d="' + area + '" fill="var(--accent)" opacity=".16"/>';
    svg += '<path d="' + pts.map(function (p, i) { return (i ? 'L' : 'M') + ' ' + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ') + '" fill="none" stroke="var(--accent)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>';
  }
  pts.forEach(function (p, i) {
    svg += '<g><title>' + esc(cap(monthTitle(stats[i].key))) + ': остаток ' + money(vals[i]) + '</title>';
    svg += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4.2" fill="var(--surface)" stroke="var(--accent)" stroke-width="2.4"/></g>';
    if (n <= 12 || i % 2 === 0) svg += '<text x="' + p[0].toFixed(1) + '" y="' + (h - 9) + '" text-anchor="middle" font-size="10" fill="var(--muted)">' + esc(monthName(stats[i].key, { short: true })) + '</text>';
  });
  svg += '</svg>';
  return svg;
}

function structureData(months, type) {
  const map = new Map();
  months.forEach(function (k) {
    for (let i = 0; i < S.operations.length; i++) {
      const o = S.operations[i];
      if (o.date.slice(0, 7) !== k || o.type !== type) continue;
      const id = (o.categoryId && catById(o.categoryId)) ? o.categoryId : '__none__';
      map.set(id, (map.get(id) || 0) + o.amount);
    }
  });
  let total = 0;
  map.forEach(function (v) { total += v; });
  const items = Array.from(map.entries()).map(function (e) {
    const id = e[0];
    const c = id === '__none__' ? null : catById(id);
    return { id: id, name: c ? c.name : 'Без категории', color: c ? catColor(c.id, type) : UNCAT_COLOR, amount: round2(e[1]), share: total > 0 ? e[1] / total : 0 };
  }).filter(function (x) { return x.amount > 0; }).sort(function (a, b) { return b.amount - a.amount; });
  return { total: round2(total), items: items };
}

function renderStructureCard(months) {
  const type = ui.analytics.structType;
  const data = structureData(months, type);
  let body;
  if (!data.items.length) {
    body = '<div class="chart-empty">За выбранный период нет ' + (type === 'expense' ? 'расходов' : 'доходов') + '.</div>';
  } else {
    const r = 46, circ = 2 * Math.PI * r;
    let off = 0, circles = '';
    data.items.forEach(function (it) {
      const len = it.share * circ;
      const gap = data.items.length > 1 ? Math.min(1.6, len * 0.12) : 0;
      const dash = Math.max(0.1, len - gap);
      circles += '<circle cx="60" cy="60" r="' + r + '" fill="none" stroke="' + it.color + '" stroke-width="18" stroke-dasharray="' + dash.toFixed(2) + ' ' + (circ - dash).toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '"><title>' + esc(it.name) + ': ' + money(it.amount) + ' (' + percentText(it.share) + ')</title></circle>';
      off += len;
    });
    const legend = data.items.map(function (it) {
      return '<div class="legend-item"><span class="legend-dot" style="background:' + it.color + '"></span><div class="legend-main"><div class="legend-name">' + esc(it.name) + '</div><div class="legend-meta">' + percentText(it.share) + ' от суммы</div></div><div class="legend-val">' + money(it.amount) + '</div></div>';
    }).join('');
    body = '<div class="donut-wrap"><div class="donut-box"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="' + r + '" fill="none" stroke="var(--track)" stroke-width="18" opacity=".8"/>' + circles + '</svg><div class="donut-center"><b>' + esc(compactMoney(data.total)) + ' ₽</b><small>' + (type === 'expense' ? 'расходы' : 'доходы') + '</small></div></div><div class="legend-list">' + legend + '</div></div>';
  }
  return '<section class="card an-card">' +
    '<div class="cardhead"><h2>Структура ' + (type === 'expense' ? 'расходов' : 'доходов') + '</h2>' + infoBtn('info-structure', 'О структуре расходов и доходов') +
      infoPop('info-structure', 'Структура за период', [
        'Кольцо и список показывают, из каких статей сложились расходы или доходы за выбранный период.',
        'Доли считаются от общей суммы периода. Переключатель «Расходы / Доходы» меняет разрез.',
        'Операции без статьи попадают в «Без категории».'
      ]) +
    '</div>' +
    '<div class="seg-toggle small" role="tablist" aria-label="Что показать">' +
      '<button type="button" class="seg' + (type === 'expense' ? ' on' : '') + '" data-action="set-struct" data-type="expense">Расходы</button>' +
      '<button type="button" class="seg' + (type === 'income' ? ' on' : '') + '" data-action="set-struct" data-type="income">Доходы</button>' +
    '</div>' +
    body + '</section>';
}

function renderAnalytics() {
  const months = analyticsMonths();
  const stats = months.map(monthStats);
  const p = ui.analytics.period;
  let periodTitle;
  if (p === 'all') periodTitle = 'За всё время';
  else if (p === 'year') periodTitle = 'За ' + monthKeyNow().slice(0, 4) + ' год';
  else periodTitle = 'За ' + p + ' ' + plural(Number(p), 'месяц', 'месяца', 'месяцев');

  let totInc = 0, totExp = 0;
  stats.forEach(function (s) { totInc += s.income; totExp += s.expense; });
  const totSaved = round2(totInc - totExp);
  const ratio = totInc > 0 ? totSaved / totInc : null;
  const avgInc = totInc / stats.length, avgExp = totExp / stats.length;
  const curK = monthKeyNow();
  const curSt = monthStats(curK);
  const prevK = addMonths(curK, -1);

  function sumsUpTo(k, dayMax) {
    let inc = 0, exp = 0;
    for (let i = 0; i < S.operations.length; i++) {
      const o = S.operations[i];
      if (o.date.slice(0, 7) !== k) continue;
      if (+o.date.slice(8, 10) > dayMax) continue;
      if (o.type === 'income') inc += o.amount; else exp += o.amount;
    }
    return { inc: inc, exp: exp };
  }
  let compareLine = '';
  if (prevK >= S.startMonth && prevK < curK) {
    const day = new Date().getDate();
    const a = sumsUpTo(curK, 999);
    const b = sumsUpTo(prevK, day);
    const parts = [];
    if (b.exp > 0) {
      const r = (a.exp - b.exp) / b.exp;
      parts.push('расходы <b class="' + (r > 0 ? 'exp-text' : 'inc-text') + '">' + (r > 0 ? '+' : '') + percentText(r) + '</b>');
    }
    if (b.inc > 0) {
      const r = (a.inc - b.inc) / b.inc;
      parts.push('доходы <b class="' + (r >= 0 ? 'inc-text' : 'exp-text') + '">' + (r > 0 ? '+' : '') + percentText(r) + '</b>');
    }
    if (parts.length) compareLine = '<div class="an-avg"><span>Этот месяц к прошлому за те же дни: ' + parts.join(' · ') + '</span></div>';
  }

  const periodChips = [['3', '3 мес'], ['6', '6 мес'], ['12', '12 мес'], ['year', 'Год'], ['all', 'Всё']];
  const chips = '<div class="chips-scroll period-wrap" role="group" aria-label="Период">' +
    periodChips.map(function (pc) { return '<button type="button" class="chip' + (p === pc[0] ? ' on' : '') + '" data-action="set-period" data-period="' + pc[0] + '">' + pc[1] + '</button>'; }).join('') + '</div>';

  const summary = '<section class="card an-summary">' +
    '<div class="cardhead an-head"><h2>' + periodTitle + '</h2>' + infoBtn('info-an-summary', 'О сводке за период') +
      infoPop('info-an-summary', 'Сводка за период', [
        'Период: 3 / 6 / 12 месяцев, год или всё время. В расчёт входят месяцы с начала учёта.',
        'В среднем в месяц — сумма за период, делённая на число месяцев.',
        'Сравнение ниже — этот месяц к прошлому <b>за те же дни</b>, чтобы не сравнивать неполный месяц с полным.',
        '% сбережений = сэкономлено / доходы за период.'
      ], 'Остаток сейчас — остаток на конец текущего месяца.') +
    '</div>' +
    '<div class="an-sub">Остаток сейчас: <b>' + money(closingBalance(curK)) + '</b></div>' +
    '<div class="an-stats">' +
      '<div class="an-stat"><div class="lbl">Доходы</div><div class="val inc">' + money(totInc) + '</div></div>' +
      '<div class="an-stat"><div class="lbl">Расходы</div><div class="val exp">' + money(totExp) + '</div></div>' +
      '<div class="an-stat"><div class="lbl">Сэкономлено</div><div class="val' + (totSaved < 0 ? ' exp' : '') + '">' + money(totSaved) + '</div></div>' +
      '<div class="an-stat"><div class="lbl">% сбережений</div><div class="val">' + (ratio === null ? '—' : percentText(ratio)) + '</div></div>' +
    '</div>' +
    '<div class="an-avg"><span>В среднем в месяц: доход <b>' + money(avgInc) + '</b> · расход <b>' + money(avgExp) + '</b></span></div>' +
    compareLine +
    '</section>';

  const barsCard = '<section class="card an-card">' +
    '<div class="cardhead"><h2>Доходы и расходы</h2>' + infoBtn('info-an-bars', 'О графике доходов и расходов') +
      infoPop('info-an-bars', 'Доходы и расходы по месяцам', [
        'Каждая пара столбиков — <b>доходы</b> (зелёный) и <b>расходы</b> (красный) за месяц.',
        'Высота столбика — фактическая сумма за месяц. На компьютере наведение показывает точные значения.',
        'Если месяцев много, график прокручивается вбок.'
      ]) +
    '</div>' +
    '<div class="legend chart-legend"><span><i style="background:var(--income)"></i>Доходы</span><span><i style="background:var(--expense)"></i>Расходы</span></div>' +
    '<div class="chart-scroll">' + chartBars(stats) + '</div></section>';
  const balCard = '<section class="card an-card">' +
    '<div class="cardhead"><h2>Остаток на конец месяца</h2>' + infoBtn('info-an-balance', 'О графике остатка') +
      infoPop('info-an-balance', 'Остаток на конец месяца', [
        'Каждая точка — остаток на конец месяца: <b>старт + доходы − расходы</b>.',
        'Линия показывает, как менялись сбережения из месяца в месяц. На компьютере наведение показывает сумму.',
        'Отрицательный остаток означает, что расходы превысили старт и доходы.'
      ]) +
    '</div>' +
    '<div class="chart-scroll">' + chartBalance(stats) + '</div></section>';

  /* история по месяцам */
  const histEnd = [curK, latestDataMonth(), ui.month].sort().slice(-1)[0];
  const histKeys = monthsRange(S.startMonth, histEnd).reverse();
  const histRows = histKeys.map(function (k) {
    const s = monthStats(k);
    return '<button type="button" class="history-row" data-action="go-month" data-month="' + k + '">' +
      '<span class="hist-left"><span class="hist-month">' + esc(monthTitle(k)) + '</span><span class="hist-bal">Остаток ' + money(s.closing) + '</span></span>' +
      '<span class="hist-nums"><span class="h-inc">' + (s.income > 0 ? '+' + money(s.income) : '0 ₽') + '</span> <span class="h-exp">' + (s.expense > 0 ? '−' + money(s.expense) : '0 ₽') + '</span><br><span class="h-saved">' + (s.saved >= 0 ? 'Сэкономлено ' + money(s.saved) : 'Перерасход ' + money(-s.saved)) + '</span></span>' +
      '</button>';
  }).join('');
  const histCard = '<section class="card an-card">' +
    '<div class="cardhead"><h2>История по месяцам</h2>' + infoBtn('info-an-history', 'Об истории по месяцам') +
      infoPop('info-an-history', 'История по месяцам', [
        'Каждая строка — итоги месяца: доходы, расходы, сэкономлено и остаток на конец.',
        'Нажмите на месяц, чтобы открыть его и посмотреть статьи и операции.'
      ]) +
    '</div><div>' + (histRows || '<div class="chart-empty">Пока нет месяцев</div>') + '</div></section>';

  return '<div class="screen analytics-screen">' +
    '<div class="screen-title">Аналитика</div>' +
    chips + summary + barsCard + balCard + renderStructureCard(months) + histCard +
    '</div>';
}

/* ── Настройки ──────────────────────────────────────────────────────────── */
function catManageRow(c, type, list) {
  const idx = list.findIndex(function (x) { return x.id === c.id; });
  return '<div class="manage-row"><span class="manage-name">' + esc(c.name) + '</span><div class="mini-actions">' +
    '<button type="button" class="mini-btn" data-action="cat-move" data-id="' + esc(c.id) + '" data-dir="-1" aria-label="Выше" title="Выше"' + (idx === 0 ? ' disabled' : '') + '>' + ICON.up + '</button>' +
    '<button type="button" class="mini-btn" data-action="cat-move" data-id="' + esc(c.id) + '" data-dir="1" aria-label="Ниже" title="Ниже"' + (idx === list.length - 1 ? ' disabled' : '') + '>' + ICON.down + '</button>' +
    '<button type="button" class="mini-btn" data-action="cat-rename" data-id="' + esc(c.id) + '" aria-label="Переименовать" title="Переименовать">' + ICON.edit + '</button>' +
    '<button type="button" class="mini-btn" data-action="cat-archive" data-id="' + esc(c.id) + '" aria-label="В архив" title="В архив">' + ICON.archive + '</button>' +
    '<button type="button" class="mini-btn danger" data-action="cat-delete" data-id="' + esc(c.id) + '" aria-label="Удалить" title="Удалить">' + ICON.trash + '</button>' +
    '</div></div>';
}

function archivedCatRow(c) {
  const used = opsUsedCount(c.id) > 0;
  return '<div class="manage-row archived"><span class="manage-name">' + esc(c.name) + '</span><div class="mini-actions">' +
    '<button type="button" class="mini-btn" data-action="cat-restore" data-id="' + esc(c.id) + '" aria-label="Вернуть из архива" title="Вернуть из архива">' + ICON.restore + '</button>' +
    '<button type="button" class="mini-btn danger" data-action="cat-delete" data-id="' + esc(c.id) + '" aria-label="Удалить" title="' + (used ? 'Нельзя удалить: по статье есть операции' : 'Удалить') + '"' + (used ? ' disabled' : '') + '>' + ICON.trash + '</button>' +
    '</div></div>';
}

function settingsCatsBlock(type) {
  const active = sortedCats(type, false);
  const archived = sortedCats(type, true).filter(function (c) { return c.archived; });
  const title = type === 'expense' ? 'Статьи расходов' : 'Статьи доходов';
  const infoId = 'info-settings-cats-' + type;
  return '<div class="set-card"><div class="cardhead"><h2>' + title + '</h2>' + infoBtn(infoId, 'Как управлять статьями') +
    infoPop(infoId, 'Как управлять статьями', [
      'Стрелки меняют порядок статей в плане и списках. Карандаш — переименовать.',
      'Корзина удаляет статью. Если по ней уже есть операции, приложение предложит убрать её в архив — история сохранится.',
      'Из архива статью можно вернуть; в плане и операциях она будет снова доступна.'
    ]) +
    '</div>' +
    (active.length ? active.map(function (c) { return catManageRow(c, type, active); }).join('') : '<div class="set-hint">Активных статей пока нет.</div>') +
    '<div class="inline-add" style="margin-top:8px"><input type="text" maxlength="40" autocomplete="off" placeholder="Новая статья" id="set-add-' + type + '" aria-label="Новая статья"><button type="button" class="btn small ghost" data-action="add-cat-setting" data-type="' + type + '">Добавить</button></div>' +
    (archived.length ? '<div class="archive-title">В архиве</div>' + archived.map(archivedCatRow).join('') : '') +
    '</div>';
}

function renderSettings() {
  const theme = S.settings.theme;
  const gs = goalStats();
  let goalBlock;
  if (S.goal && gs) {
    goalBlock = '<div class="set-hint">Цель: «' + esc(S.goal.name) + '» — ' + money(gs.target) + (S.goal.deadline ? ', к ' + esc(formatDateRu(S.goal.deadline)) : '') + '.<br>Накоплено ' + money(Math.max(0, gs.bal)) + ' (' + percentText(gs.pct / 100) + ') от текущего остатка.</div>' +
      '<div class="form-row"><button type="button" class="btn small ghost" style="flex:1" data-action="open-goal">Изменить цель</button></div>';
  } else {
    goalBlock = '<div class="set-hint">Общая цель накоплений: например, «Отпуск» или «Подушка». Прогресс считается от текущего остатка.</div>' +
      '<button type="button" class="btn small soft" data-action="open-goal">' + ICON.target + ' Поставить цель</button>';
  }

  const membersBlock = S.members.length
    ? S.members.map(function (m) {
      return '<div class="manage-row"><span class="manage-name">' + esc(m.name) + '</span><div class="mini-actions">' +
        '<button type="button" class="mini-btn" data-action="member-rename" data-id="' + esc(m.id) + '" aria-label="Переименовать" title="Переименовать">' + ICON.edit + '</button>' +
        '<button type="button" class="mini-btn danger" data-action="member-delete" data-id="' + esc(m.id) + '" aria-label="Удалить" title="Удалить">' + ICON.trash + '</button>' +
        '</div></div>';
    }).join('')
    : '<div class="set-hint">Необязательно. Если хотите отмечать, кто потратил, — добавьте членов семьи.</div>';

  const lastBackup = S.backup.lastAt ? formatDateRu(new Date(S.backup.lastAt).toISOString().slice(0, 10)) : '';
  const standalone = isStandalone();

  return '<div class="screen settings-screen">' +
    '<div class="card set-card"><h2>Основное</h2>' +
      '<div class="set-row"><div><div class="set-label">Тема</div><div class="set-desc">Оформление приложения</div></div><div class="theme-chips">' +
        [['auto', 'Системная'], ['light', 'Светлая'], ['dark', 'Тёмная']].map(function (t) { return '<button type="button" class="chip' + (theme === t[0] ? ' on' : '') + '" data-action="set-theme" data-theme="' + t[0] + '">' + t[1] + '</button>'; }).join('') +
      '</div></div>' +
      '<div class="set-row"><div><div class="set-label">Начальный остаток</div><div class="set-desc">На начало ' + esc(monthGen(S.startMonth)) + '; вся цепочка пересчитается</div></div><div class="money-input"><input type="text" inputmode="decimal" autocomplete="off" data-setting="initialBalance" value="' + esc(formatInputNumber(S.initialBalance)) + '" placeholder="0" aria-label="Начальный остаток"><span>₽</span></div></div>' +
    '</div>' +

    '<div class="card set-card"><h2>Цель накоплений</h2>' + goalBlock + '</div>' +

    '<div class="card set-card"><h2>Члены семьи</h2>' + membersBlock +
      '<div class="inline-add" style="margin-top:8px"><input type="text" maxlength="30" autocomplete="off" placeholder="Имя" id="set-add-member" aria-label="Имя члена семьи"><button type="button" class="btn small ghost" data-action="member-add">Добавить</button></div>' +
    '</div>' +

    settingsCatsBlock('expense') + settingsCatsBlock('income') +

    '<div class="card set-card">' +
      '<div class="cardhead"><h2>Данные</h2>' + infoBtn('info-settings-data', 'Где хранятся данные') +
        infoPop('info-settings-data', 'Где хранятся данные', [
          'Записи, суммы, статьи и операции лежат только в этом браузере: в IndexedDB и localStorage. В интернет они не отправляются.',
          'Единственное, что уходит на сервер, — анонимный счётчик активности: случайный ID установки, дни открытия, версия, платформа, режим (приложение или браузер) и признак, что бюджет настроен. Без сумм, операций и статей.',
          'Очистка данных браузера, режим инкогнито или смена устройства без копии удалят записи.',
          'JSON-копия сохраняет всё состояние приложения. CSV — только операции, для таблиц и Excel.'
        ]) +
      '</div>' +
      '<div class="set-hint">' + (lastBackup ? 'Последняя резервная копия: ' + lastBackup : 'Резервная копия ещё не делалась.') + '<br>Копия сохраняет все операции, статьи, планы и цели в один файл.</div>' +
      '<div class="form-row" style="flex-wrap:wrap;margin-bottom:8px"><button type="button" class="btn small primary" data-action="export-json">' + ICON.download + ' Скачать копию (JSON)</button>' +
      '<button type="button" class="btn small ghost" data-action="import-json">' + ICON.upload + ' Восстановить из копии</button></div>' +
      '<div class="form-row"><button type="button" class="btn small ghost" data-action="export-csv">Экспорт операций в CSV</button></div>' +
      '<div class="danger-zone"><button type="button" class="danger-link" data-action="reset-data">Сбросить все данные</button></div>' +
    '</div>' +

    '<div class="card set-card">' +
      '<div class="cardhead"><h2>Приложение</h2>' + infoBtn('info-settings-app', 'Об установке и обновлениях') +
        infoPop('info-settings-app', 'Установка и обновления', [
          'Установка добавляет иконку на экран «Домой» и включает офлайн-работу.',
          '«Проверить обновления» сравнивает версию с сайтом. При обновлении данные сохраняются.',
          'На компьютере приложение открывается во вкладке браузера, установка — по значку в адресной строке Chrome или Edge.'
        ]) +
      '</div>' +
      (standalone
        ? '<div class="set-hint">Тютелька установлена на устройство — всё работает офлайн.</div>'
        : '<button type="button" class="btn small soft" data-action="open-install" style="margin-bottom:10px">' + ICON.install + ' Установить на телефон</button>') +
      '<button type="button" class="btn small ghost" id="update-btn" data-action="check-update">' + ICON.refresh + ' Проверить обновления</button>' +
      '<div class="update-status" id="update-status"></div>' +
      '<div class="about-line" style="margin-top:8px"><span>Версия</span><b>v' + APP_VERSION + ' · ' + BUILD_DATE + '</b></div>' +
    '</div>' +

    '<div class="donate-card"><h2>Поддержать проект</h2>' +
      '<p>Тютелька бесплатная: без рекламы, подписок и платных функций. Если хочется отблагодарить — переведите сколько угодно по номеру:</p>' +
      '<div class="donate-phone">' + DONATE_PHONE_FMT + '</div>' +
      '<div class="donate-banks">Т-Банк · Сбербанк</div>' +
      '<button type="button" class="btn dark" data-action="copy-phone">' + ICON.copy + ' Скопировать номер</button>' +
    '</div>' +

    '<div class="card set-card"><h2>О приложении</h2>' +
      '<div class="about-text">Тютелька — личный и семейный бюджет без облака, рекламы и регистрации. Все данные бюджета хранятся только в этом браузере. Приложение отправляет лишь анонимный счётчик активности: случайный ID установки, дни открытий, версию, платформу, режим и признак, что бюджет настроен. Суммы, операции и статьи не отправляются. Очистка данных браузера или смена устройства без резервной копии удалят записи — поэтому иногда сохраняйте копию в разделе «Данные».</div>' +
    '</div>' +
    '</div>';
}

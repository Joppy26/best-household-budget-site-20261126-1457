/* main.js — RumahAnggaran
 * One job: wire up the tools the family actually touches — the budget
 * planner, the expense tracker, the savings-goal calculator, and the
 * site-wide currency and year switches. Everything updates live, and
 * the planner and tracker are saved in the browser so a refresh keeps
 * the family's numbers.
 */
'use strict';

(function () {
  var D = RumahAnggaranData;
  var C = RumahAnggaranCharts;
  var V = RumahAnggaranViews;
  var STORE_KEY = 'rumah-anggaran-v1';

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        planner: D.state.planner,
        expenses: D.state.expenses,
        nextExpenseId: D.state.nextExpenseId,
        goal: D.state.goal,
        currency: D.state.currency,
        bpsYear: D.state.bpsYear,
        compareYear: D.state.compareYear
      }));
    } catch (e) { /* private mode: the site still works, it just forgets */ }
  }

  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      var saved = JSON.parse(raw);
      if (saved.planner) D.state.planner = saved.planner;
      if (saved.expenses && saved.expenses.length) D.state.expenses = saved.expenses;
      if (saved.nextExpenseId) D.state.nextExpenseId = saved.nextExpenseId;
      if (saved.goal) D.state.goal = saved.goal;
      if (saved.currency) D.state.currency = saved.currency;
      if (saved.bpsYear) D.state.bpsYear = saved.bpsYear;
      if (saved.compareYear) D.state.compareYear = saved.compareYear;
    } catch (e) { /* corrupted save: keep the built-in defaults */ }
  }

  /* ---------- shared switches ---------- */

  function syncSwitches() {
    document.querySelectorAll('[data-currency]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-currency') === D.state.currency));
    });
    var year = document.getElementById('bps-year');
    if (year) year.value = String(D.state.bpsYear);
    var year2 = document.getElementById('bps-year-2');
    if (year2) year2.value = String(D.state.compareYear);
    var rateNote = document.getElementById('usd-note');
    if (rateNote) rateNote.textContent = D.USD_RATE_NOTE;
  }

  function bindSwitches() {
    document.querySelectorAll('[data-currency]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        D.state.currency = btn.getAttribute('data-currency');
        save();
        syncSwitches();
        refreshAll();
      });
    });
    ['bps-year', 'bps-year-2'].forEach(function (id) {
      var sel = document.getElementById(id);
      if (sel) sel.addEventListener('change', function () {
        if (id === 'bps-year-2') D.state.compareYear = parseInt(sel.value, 10);
        else D.state.bpsYear = parseInt(sel.value, 10);
        save();
        syncSwitches();
        refreshAll();
      });
    });
  }

  /* ---------- planner ---------- */

  function buildPlanner() {
    var host = document.getElementById('planner-rows');
    if (!host) return;
    host.innerHTML = '';
    D.CATEGORIES.forEach(function (cat) {
      var row = document.createElement('div');
      row.className = 'plan-row';
      row.innerHTML =
        '<label for="plan-' + cat.id + '">' + cat.label +
        ' <small>' + cat.hint + '</small></label>' +
        '<input type="range" id="plan-' + cat.id + '" min="0" max="5000000" step="50000" value="' +
        (D.state.planner.amounts[cat.id] || 0) + '" aria-label="Jumlah ' + cat.label + '">' +
        '<input type="number" id="plan-num-' + cat.id + '" min="0" step="50000" value="' +
        (D.state.planner.amounts[cat.id] || 0) + '" aria-label="Jumlah rupiah ' + cat.label + '">' +
        '<output id="plan-out-' + cat.id + '"></output>';
      host.appendChild(row);
      var slider = row.querySelector('#plan-' + cat.id);
      var num = row.querySelector('#plan-num-' + cat.id);
      slider.addEventListener('input', function () {
        D.state.planner.amounts[cat.id] = parseInt(slider.value, 10) || 0;
        num.value = slider.value;
        updatePlanner();
      });
      num.addEventListener('input', function () {
        var v = Math.max(0, parseInt(num.value, 10) || 0);
        D.state.planner.amounts[cat.id] = v;
        slider.value = Math.min(5000000, v);
        updatePlanner();
      });
    });
    var income = document.getElementById('plan-income');
    if (income) {
      income.value = D.state.planner.income;
      income.addEventListener('input', function () {
        D.state.planner.income = Math.max(0, parseInt(income.value, 10) || 0);
        updatePlanner();
      });
    }
    var apply = document.getElementById('plan-apply-503020');
    if (apply) apply.addEventListener('click', apply503020);
    var reset = document.getElementById('plan-reset');
    if (reset) reset.addEventListener('click', function () {
      D.state.planner = JSON.parse(JSON.stringify(D.PLANNER_DEFAULTS));
      document.getElementById('plan-income').value = D.state.planner.income;
      buildPlanner();
      updatePlanner();
      save();
    });
  }

  function apply503020() {
    var income = D.state.planner.income;
    var needs = Math.round(income * 0.50);
    var wants = Math.round(income * 0.30);
    var saveAmt = Math.round(income * 0.20);
    var a = D.state.planner.amounts;
    a.food = Math.round(needs * 0.55);
    a.housing = Math.round(needs * 0.28);
    a.transport = Math.round(needs * 0.12);
    a.health = needs - a.food - a.housing - a.transport;
    a.leisure = Math.round(wants * 0.55);
    a.education = wants - a.leisure;
    a.savings = saveAmt;
    var incomeEl = document.getElementById('plan-income');
    if (incomeEl) incomeEl.value = income;
    buildPlanner();
    updatePlanner();
    save();
  }

  function updatePlanner() {
    var income = D.state.planner.income;
    var total = V.plannerTotal();
    var remaining = income - total;
    var saved = D.state.planner.amounts.savings || 0;
    D.CATEGORIES.forEach(function (cat) {
      var v = D.state.planner.amounts[cat.id] || 0;
      var out = document.getElementById('plan-out-' + cat.id);
      if (out) out.textContent = D.formatMoney(v) + ' (' +
        (total > 0 ? Math.round((v / total) * 100) : 0) + '%)';
    });
    setText('plan-total', D.formatMoney(total));
    setText('plan-remaining', D.formatMoney(remaining));
    setText('plan-saved', D.formatMoney(saved));
    var remEl = document.getElementById('plan-remaining');
    if (remEl) remEl.className = remaining < 0 ? 'stat-value bad' : 'stat-value good';
    var warn = document.getElementById('plan-warning');
    if (warn) {
      warn.hidden = remaining >= 0;
      if (remaining < 0) warn.textContent = 'Rencana melebihi penghasilan ' +
        D.formatMoney(-remaining) + '. Turunkan satu pos atau naikkan penghasilan di atas.';
    }
    var bar = document.getElementById('plan-bar');
    if (bar) {
      var pct = income > 0 ? Math.min(100, Math.round((total / income) * 100)) : 0;
      bar.style.width = pct + '%';
      bar.className = 'fill' + (remaining < 0 ? ' over' : '');
      bar.textContent = pct + '% dari penghasilan';
    }
    var slices = D.CATEGORIES.map(function (cat) {
      var v = D.state.planner.amounts[cat.id] || 0;
      return {
        label: cat.label, color: cat.color, value: v,
        pct: total > 0 ? Math.round((v / total) * 100) : 0
      };
    });
    C.drawDonut('planner-donut', slices, 'Total rencana', D.formatMoney(total));
    C.renderLegend('planner-legend', slices);
    save();
  }

  /* ---------- tracker ---------- */

  function renderTracker() {
    var body = document.getElementById('expense-body');
    if (!body) return;
    body.innerHTML = '';
    var total = 0;
    var byCat = {};
    D.state.expenses.forEach(function (e) {
      total += e.amount;
      byCat[e.category] = (byCat[e.category] || 0) + e.amount;
      var tr = document.createElement('tr');
      var cat = D.categoryById(e.category);
      tr.innerHTML = '<td>' + e.date + '</td><td>' + (cat ? cat.label : e.category) +
        '</td><td>' + escapeHtml(e.note) + '</td><td>' + D.formatMoney(e.amount) + '</td>' +
        '<td><button type="button" data-del="' + e.id + '">Hapus</button></td>';
      body.appendChild(tr);
    });
    body.querySelectorAll('[data-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = parseInt(btn.getAttribute('data-del'), 10);
        D.state.expenses = D.state.expenses.filter(function (e) { return e.id !== id; });
        save();
        renderTracker();
        V.renderOverview();
      });
    });
    setText('tracker-total', D.formatMoney(total));
    var budget = V.plannerTotal();
    setText('tracker-budget', D.formatMoney(budget));
    var left = budget - total;
    var leftEl = document.getElementById('tracker-left');
    if (leftEl) {
      leftEl.textContent = D.formatMoney(left);
      leftEl.className = left < 0 ? 'stat-value bad' : 'stat-value good';
    }
    var rows = D.CATEGORIES.map(function (cat) {
      return {
        label: cat.label, color: cat.color, value: byCat[cat.id] || 0,
        short: total > 0 ? Math.round(((byCat[cat.id] || 0) / total) * 100) + '%' : '0%'
      };
    });
    C.drawBars('tracker-bars', rows);
    var empty = document.getElementById('tracker-empty');
    if (empty) empty.hidden = D.state.expenses.length > 0;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function bindTrackerForm() {
    var form = document.getElementById('expense-form');
    if (!form) return;
    var dateInput = document.getElementById('exp-date');
    if (dateInput && !dateInput.value) dateInput.value = '2026-11-27';
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var amount = parseInt(document.getElementById('exp-amount').value, 10);
      var note = document.getElementById('exp-note').value.trim();
      var date = document.getElementById('exp-date').value;
      var category = document.getElementById('exp-category').value;
      var msg = document.getElementById('expense-msg');
      if (!amount || amount <= 0 || !note || !date) {
        if (msg) msg.textContent = 'Isi tanggal, keterangan, dan jumlah di atas Rp0.';
        return;
      }
      D.state.expenses.push({
        id: D.state.nextExpenseId++, date: date, category: category, note: note, amount: amount
      });
      D.state.expenses.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      form.reset();
      if (dateInput) dateInput.value = '2026-11-27';
      if (msg) msg.textContent = 'Pengeluaran ditambahkan: ' + note + ' ' + D.formatMoney(amount) + '.';
      save();
      renderTracker();
      V.renderOverview();
    });
  }

  /* ---------- goals ---------- */

  function monthsToGoal(target, saved, monthly, annualRate) {
    var start = Math.max(0, saved);
    if (target <= start) return 0;
    if (monthly <= 0) return Infinity;
    var monthlyRate = annualRate / 100 / 12;
    var balance = start;
    var months = 0;
    while (balance < target && months < 1200) {
      balance = balance * (1 + monthlyRate) + monthly;
      months++;
    }
    return months;
  }

  function updateGoal() {
    var target = Math.max(0, parseInt(document.getElementById('goal-target').value, 10) || 0);
    var savedAmt = Math.max(0, parseInt(document.getElementById('goal-saved').value, 10) || 0);
    var monthly = Math.max(0, parseInt(document.getElementById('goal-monthly').value, 10) || 0);
    var rate = Math.max(0, parseFloat(document.getElementById('goal-rate').value) || 0);
    D.state.goal = { target: target, saved: savedAmt, monthly: monthly, rate: rate };
    var months = monthsToGoal(target, savedAmt, monthly, rate);
    var pct = target > 0 ? Math.min(100, Math.round((savedAmt / target) * 100)) : 0;
    setText('goal-pct', pct + '% terkumpul');
    setText('goal-left', D.formatMoney(Math.max(0, target - savedAmt)));
    var fill = document.getElementById('goal-fill');
    if (fill) fill.style.width = pct + '%';
    var out = document.getElementById('goal-result');
    if (out) {
      if (target <= savedAmt) {
        out.textContent = 'Tujuan sudah tercapai. Selamat, tabungan ' + D.formatMoney(savedAmt) +
          ' sudah melewati target ' + D.formatMoney(target) + '.';
      } else if (!isFinite(months)) {
        out.textContent = 'Isi setoran bulanan di atas Rp0 untuk menghitung waktu menuju target.';
      } else {
        var years = Math.floor(months / 12);
        var rem = months % 12;
        var when = years > 0
          ? years + ' tahun ' + rem + ' bulan (' + months + ' bulan)'
          : months + ' bulan';
        out.textContent = 'Dengan setoran ' + D.formatMoney(monthly) + ' per bulan dan bunga ' +
          rate.toString().replace('.', ',') + '% per tahun, target ' + D.formatMoney(target) +
          ' tercapai dalam ' + when + '.';
      }
    }
    save();
  }

  function buildGoalPresets() {
    var host = document.getElementById('goal-presets');
    if (!host) return;
    D.GOAL_PRESETS.forEach(function (p) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = p.name + ' — ' + D.formatMoney(p.target);
      btn.addEventListener('click', function () {
        document.getElementById('goal-target').value = p.target;
        document.getElementById('goal-monthly').value = p.monthly;
        updateGoal();
      });
      host.appendChild(btn);
    });
    ['goal-target', 'goal-saved', 'goal-monthly', 'goal-rate'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('input', updateGoal);
    });
    document.getElementById('goal-target').value = D.state.goal.target;
    document.getElementById('goal-saved').value = D.state.goal.saved;
    document.getElementById('goal-monthly').value = D.state.goal.monthly;
    document.getElementById('goal-rate').value = D.state.goal.rate;
  }

  /* ---------- boot ---------- */

  function setText(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  function refreshAll() {
    V.renderOverview();
    V.renderCategories();
    updatePlanner();
    renderTracker();
    updateGoal();
  }

  function redrawCharts() {
    if (V.currentRoute() === 'overview') V.renderOverview();
    if (V.currentRoute() === 'categories') V.renderCategories();
    updatePlanner();
    renderTracker();
  }

  load();
  buildPlanner();
  buildGoalPresets();
  bindSwitches();
  bindTrackerForm();
  syncSwitches();
  updatePlanner();
  renderTracker();
  updateGoal();
  V.init();
  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(redrawCharts, 150);
  });
})();

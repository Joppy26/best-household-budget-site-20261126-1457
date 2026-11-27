/* views.js — RumahAnggaran
 * One job: hash routing and the read-only views (Overview and Categories).
 * Routes: #/overview, #/planner, #/tracker, #/categories, #/goals.
 * The planner, tracker and goals tools live in main.js; this file only
 * shows the right section, keeps the nav honest, and renders the
 * Overview dashboard and the sortable BPS category table.
 */
'use strict';

var RumahAnggaranViews = (function () {
  var D = RumahAnggaranData;
  var C = RumahAnggaranCharts;

  var ROUTES = ['overview', 'planner', 'tracker', 'categories', 'goals'];
  var TITLES = {
    overview: 'Ringkasan Anggaran Keluarga',
    planner: 'Perencana Anggaran Bulanan',
    tracker: 'Pelacak Pengeluaran',
    categories: 'Rincian Kategori Pengeluaran',
    goals: 'Kalkulator Tujuan Menabung'
  };

  var sortKey = 'share';
  var sortDir = -1;

  function currentRoute() {
    var hash = (window.location.hash || '#/overview').replace(/^#\/?/, '');
    return ROUTES.indexOf(hash) === -1 ? 'overview' : hash;
  }

  function showRoute() {
    var route = currentRoute();
    ROUTES.forEach(function (r) {
      var section = document.getElementById('view-' + r);
      if (section) section.hidden = (r !== route);
      var link = document.querySelector('a[data-route="' + r + '"]');
      if (link) {
        if (r === route) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      }
    });
    var title = document.getElementById('page-title');
    if (title) title.textContent = TITLES[route];
    if (route === 'overview') renderOverview();
    if (route === 'categories') renderCategories();
    window.scrollTo(0, 0);
  }

  function plannerTotal() {
    var total = 0;
    D.CATEGORIES.forEach(function (cat) {
      total += D.state.planner.amounts[cat.id] || 0;
    });
    return total;
  }

  function renderOverview() {
    var income = D.state.planner.income;
    var planned = plannerTotal();
    var saved = D.state.planner.amounts.savings || 0;
    var spent = 0;
    D.state.expenses.forEach(function (e) { spent += e.amount; });
    setText('stat-income', D.formatMoney(income));
    setText('stat-planned', D.formatMoney(planned));
    setText('stat-spent', D.formatMoney(spent));
    setText('stat-saved', D.formatMoney(saved));
    var rate = income > 0 ? Math.round((saved / income) * 100) : 0;
    setText('stat-rate', rate + '%');
    var remaining = income - planned;
    var remEl = document.getElementById('stat-remaining');
    if (remEl) {
      remEl.textContent = D.formatMoney(remaining);
      remEl.className = remaining < 0 ? 'stat-value bad' : 'stat-value good';
    }
    var slices = D.CATEGORIES.map(function (cat) {
      var v = D.state.planner.amounts[cat.id] || 0;
      return {
        label: cat.label, color: cat.color, value: v,
        pct: planned > 0 ? Math.round((v / planned) * 100) : 0
      };
    });
    C.drawDonut('overview-donut', slices, 'Rencana belanja', D.formatMoney(planned));
    C.renderLegend('overview-legend', slices);
    C.drawBars('overview-bars', slices.map(function (s) {
      return { label: s.label, color: s.color, value: s.value, short: s.pct + '%' };
    }));
    renderBPSStrip();
    renderTips();
  }

  function renderBPSStrip() {
    var body = document.getElementById('bps-strip');
    if (!body) return;
    body.innerHTML = '';
    var year = D.state.bpsYear;
    D.CATEGORIES.forEach(function (cat) {
      var row = document.createElement('tr');
      row.innerHTML = '<td>' + cat.label + '</td><td>' +
        D.bpsShare(year, cat.id).toFixed(1).replace('.', ',') +
        '%</td><td>' + D.formatMoney(D.bpsRupiah(year, cat.id)) + '</td>';
      body.appendChild(row);
    });
    var src = document.getElementById('bps-strip-source');
    if (src) src.textContent = D.BPS_YEARS[year].source + '. Rupiah ilustratif untuk ' +
      D.EXAMPLE_FAMILY.description + ' (belanja Rp7.650.000/bulan).';
  }

  function renderTips() {
    var list = document.getElementById('tips-list');
    if (!list || list.children.length) return;
    var tips = [
      'Bayar tabungan dulu begitu gajian masuk, sebelum belanja. Otomatis lebih mudah daripada menyisakan sisa.',
      'Makanan adalah pos terbesar rumah tangga Indonesia, hampir separuh pengeluaran menurut BPS Susenas. Masak di rumah tiga kali seminggu sudah terasa di akhir bulan.',
      'Dana darurat idealnya 3 sampai 6 kali pengeluaran bulanan keluarga, disimpan terpisah dari rekening belanja.',
      'Cek langganan setiap tiga bulan: satu langganan yang tidak dipakai adalah Rp65.000 yang bisa pindah ke tabungan.',
      'Aturan 50/30/20 dari materi literasi keuangan OJK: 50% kebutuhan, 30% keinginan, 20% tabungan dan bayar utang.'
    ];
    tips.forEach(function (t) {
      var li = document.createElement('li');
      li.textContent = t;
      list.appendChild(li);
    });
  }

  function renderCategories() {
    var year = D.state.bpsYear;
    var other = D.state.compareYear === year ? (year === 2024 ? 2023 : 2024) : D.state.compareYear;
    var rows = D.CATEGORIES.map(function (cat) {
      var share = D.bpsShare(year, cat.id);
      var rupiah = D.bpsRupiah(year, cat.id);
      var plan = D.state.planner.amounts[cat.id] || 0;
      return { id: cat.id, label: cat.label, color: cat.color, share: share, rupiah: rupiah, plan: plan, hint: cat.hint, otherShare: D.bpsShare(other, cat.id) };
    });
    rows.sort(function (a, b) {
      var av = a[sortKey];
      var bv = b[sortKey];
      if (typeof av === 'string') return sortDir * av.localeCompare(bv);
      return sortDir * (av - bv);
    });
    var body = document.getElementById('category-table-body');
    if (!body) return;
    body.innerHTML = '';
    rows.forEach(function (r) {
      var tr = document.createElement('tr');
      var dot = '<span class="dot" style="background:' + r.color + '"></span>';
      tr.innerHTML = '<td>' + dot + r.label + '<br><small>' + r.hint + '</small></td>' +
        '<td>' + r.share.toFixed(1).replace('.', ',') + '%</td>' +
        '<td>' + r.otherShare.toFixed(1).replace('.', ',') + '%</td>' +
        '<td>' + D.formatMoney(r.rupiah) + '</td>' +
        '<td>' + D.formatMoney(r.plan) + '</td>';
      body.appendChild(tr);
    });
    var note = document.getElementById('category-note');
    if (note) {
      note.textContent = 'Tahun ' + year + ' dibandingkan dengan ' + other + ' — ' + D.BPS_YEARS[year].source +
        '. Kolom BPS adalah pangsa pengeluaran dan rupiah ilustratif untuk keluarga contoh (belanja Rp7.650.000/bulan); kolom Rencana Anda diambil dari Perencana. Klik judul kolom untuk mengurutkan.';
    }
    C.drawBars('category-bars', rows.map(function (r) {
      return { label: r.label, color: r.color, value: r.rupiah, short: r.share.toFixed(1).replace('.', ',') + '%' };
    }));
  }

  function setText(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  function bindSorting() {
    var heads = document.querySelectorAll('#category-table th[data-sort]');
    heads.forEach(function (th) {
      th.addEventListener('click', function () {
        var key = th.getAttribute('data-sort');
        if (sortKey === key) sortDir = -sortDir;
        else { sortKey = key; sortDir = key === 'label' ? 1 : -1; }
        renderCategories();
      });
    });
  }

  function init() {
    window.addEventListener('hashchange', showRoute);
    bindSorting();
    showRoute();
  }

  return {
    init: init,
    showRoute: showRoute,
    renderOverview: renderOverview,
    renderCategories: renderCategories,
    currentRoute: currentRoute,
    plannerTotal: plannerTotal
  };
})();

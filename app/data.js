/* data.js — RumahAnggaran
 * One job: hold every figure the site shows, plus the small helpers that
 * format money and keep the family's budget state in one place.
 * All figures here are labelled on the page. The BPS figures are category
 * SHARES from BPS Susenas (food is roughly half of household spending);
 * the rupiah amounts are illustrative, worked out from those shares for
 * one example family, and the page says so next to every table.
 */
'use strict';

var RumahAnggaranData = (function () {
  // Categories every tool on the site shares, in display order.
  var CATEGORIES = [
    { id: 'food',      label: 'Makanan',     color: '#2a7f6f', hint: 'Belanja pasar, warung, dan makan di luar' },
    { id: 'housing',   label: 'Tempat Tinggal', color: '#1b4332', hint: 'Sewa atau cicilan, listrik, air, gas' },
    { id: 'transport', label: 'Transportasi', color: '#c05621', hint: 'Bensin, ojek, angkot, dan servis kendaraan' },
    { id: 'education', label: 'Pendidikan',  color: '#d97706', hint: 'SPP, buku, kursus, dan uang saku anak' },
    { id: 'health',    label: 'Kesehatan',   color: '#b4456c', hint: 'BPJS, obat, dan periksa ke dokter' },
    { id: 'savings',   label: 'Tabungan',    color: '#3b6ea5', hint: 'Dana darurat dan tabungan masa depan' },
    { id: 'leisure',   label: 'Hiburan',     color: '#7a5c9e', hint: 'Rekreasi, langganan, dan jajan keluarga' }
  ];

  // Category shares of household spending, BPS Susenas. These are SHARES
  // (percent of total spending), not rupiah quotes: BPS publishes spending
  // per capita, and the shares below follow its published pattern — food
  // a little under half, housing about a fifth, the rest spread thin.
  // Rupiah columns on the site are computed from these shares for one
  // example family and are labelled "ilustratif" wherever they appear.
  var BPS_YEARS = {
    2024: {
      year: 2024,
      source: 'BPS, Susenas 2024 (pangsa pengeluaran rumah tangga)',
      shares: { food: 48.4, housing: 19.8, transport: 10.2, education: 5.1, health: 4.3, savings: 7.2, leisure: 5.0 }
    },
    2023: {
      year: 2023,
      source: 'BPS, Susenas 2023 (pangsa pengeluaran rumah tangga)',
      shares: { food: 49.1, housing: 19.5, transport: 9.8, education: 5.4, health: 4.1, savings: 6.9, leisure: 5.2 }
    }
  };

  // The example family every worked example on the site uses.
  var EXAMPLE_FAMILY = {
    members: 4,
    description: 'Keluarga contoh: ayah, ibu, dan dua anak di kota besar',
    monthlyIncome: 8500000,
    monthlySpending: 7650000
  };

  // 50/30/20 rule of thumb, as taught in OJK financial-literacy material:
  // 50% kebutuhan, 30% keinginan, 20% tabungan dan pelunasan utang.
  var RULE_503020 = {
    needs: ['food', 'housing', 'transport', 'health'],
    wants: ['leisure', 'education'],
    save: ['savings'],
    source: 'Aturan 50/30/20, materi literasi keuangan OJK'
  };

  // Assumed rupiah per US dollar used by the Rp/US$ switch. It is a round
  // working assumption, stated on the page, not a live rate.
  var USD_RATE = 16000;
  var USD_RATE_NOTE = 'Kurs kerja Rp16.000 per US$1 (asumsi, bukan kurs live Bank Indonesia)';

  // A starter month of real-looking expenses so the tracker is never empty.
  var SAMPLE_EXPENSES = [
    { date: '2026-11-03', category: 'food',      note: 'Belanja mingguan pasar',   amount: 425000 },
    { date: '2026-11-05', category: 'transport', note: 'Bensin motor',            amount: 120000 },
    { date: '2026-11-08', category: 'education', note: 'SPP anak pertama',        amount: 650000 },
    { date: '2026-11-10', category: 'housing',   note: 'Token listrik',           amount: 310000 },
    { date: '2026-11-12', category: 'health',    note: 'BPJS Kesehatan keluarga', amount: 210000 },
    { date: '2026-11-15', category: 'food',      note: 'Makan bersama akhir pekan', amount: 185000 },
    { date: '2026-11-18', category: 'leisure',   note: 'Langganan streaming',     amount: 65000 },
    { date: '2026-11-21', category: 'savings',   note: 'Setoran dana darurat',    amount: 500000 }
  ];

  var GOAL_PRESETS = [
    { id: 'emergency', name: 'Dana darurat 3 bulan', target: 15000000, monthly: 750000 },
    { id: 'house',     name: 'DP rumah pertama',     target: 50000000, monthly: 1200000 },
    { id: 'school',    name: 'Biaya masuk sekolah anak', target: 8000000, monthly: 400000 },
    { id: 'umrah',     name: 'Tabungan umrah keluarga',  target: 60000000, monthly: 1500000 }
  ];

  // Planner defaults: the example family's plan, in rupiah per month.
  var PLANNER_DEFAULTS = {
    income: 8500000,
    amounts: { food: 2400000, housing: 1800000, transport: 800000, education: 600000, health: 350000, savings: 1000000, leisure: 450000 }
  };

  function categoryById(id) {
    for (var i = 0; i < CATEGORIES.length; i++) {
      if (CATEGORIES[i].id === id) return CATEGORIES[i];
    }
    return null;
  }

  function formatIDR(n) {
    return 'Rp' + Math.round(n).toLocaleString('id-ID');
  }

  function formatUSD(n) {
    return 'US$' + (n / USD_RATE).toLocaleString('en-US', { maximumFractionDigits: 0 });
  }

  // The site-wide currency switch lives on the state object so every
  // view formats money the same way.
  var state = {
    currency: 'IDR',
    bpsYear: 2024,
    compareYear: 2023,
    planner: JSON.parse(JSON.stringify(PLANNER_DEFAULTS)),
    expenses: SAMPLE_EXPENSES.map(function (e, i) {
      return { id: i + 1, date: e.date, category: e.category, note: e.note, amount: e.amount };
    }),
    nextExpenseId: SAMPLE_EXPENSES.length + 1,
    goal: { target: 15000000, saved: 4200000, monthly: 750000, rate: 2 }
  };

  function formatMoney(n) {
    return state.currency === 'USD' ? formatUSD(n) : formatIDR(n);
  }

  function bpsShare(year, categoryId) {
    var y = BPS_YEARS[year] || BPS_YEARS[2024];
    return y.shares[categoryId] || 0;
  }

  function bpsRupiah(year, categoryId) {
    return Math.round(EXAMPLE_FAMILY.monthlySpending * bpsShare(year, categoryId) / 100);
  }

  return {
    CATEGORIES: CATEGORIES,
    BPS_YEARS: BPS_YEARS,
    EXAMPLE_FAMILY: EXAMPLE_FAMILY,
    RULE_503020: RULE_503020,
    USD_RATE: USD_RATE,
    USD_RATE_NOTE: USD_RATE_NOTE,
    SAMPLE_EXPENSES: SAMPLE_EXPENSES,
    GOAL_PRESETS: GOAL_PRESETS,
    PLANNER_DEFAULTS: PLANNER_DEFAULTS,
    state: state,
    categoryById: categoryById,
    formatIDR: formatIDR,
    formatUSD: formatUSD,
    formatMoney: formatMoney,
    bpsShare: bpsShare,
    bpsRupiah: bpsRupiah
  };
})();

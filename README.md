# RumahAnggaran — Anggaran Rumah Tangga Indonesia

[![make.fun](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/Joppy26/best-household-budget-site-20261126-1457/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/Joppy26/best-household-budget-site-20261126-1457/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

Competition: [Best Household Budget Site — make.fun](https://make.fun/bounty/best-household-budget-site-20261126-1457)

RumahAnggaran is a household budget site for an Indonesian family, built as
plain static files under `app/` — no build step, no network requests, it
opens offline in desktop Chrome and on a phone.

## What it does

- **Ringkasan (Overview)** — monthly income, planned spending, remaining
  balance, savings rate, a donut and bar chart of the plan, the BPS picture
  of Indonesian household spending, and five practical money habits.
- **Perencana (Planner)** — monthly income input plus sliders and number
  inputs for seven categories (food, housing, transport, education, health,
  savings, leisure). Totals, remaining balance and charts update live, with
  an over-budget warning and a one-click 50/30/20 preset from OJK financial
  literacy material.
- **Pelacak (Tracker)** — add and remove expense rows; totals, remaining
  budget and per-category bars update live. Starts with a sample month so
  the table is never empty.
- **Kategori (Categories)** — a sortable table of BPS Susenas category
  shares for 2023 and 2024 with a year selector, an Rp/US$ switch, and a
  bar chart, plus plain-language advice for each situation.
- **Tujuan (Goals)** — a savings-goal calculator with presets (emergency
  fund, house down payment, school fees, umrah), compound-interest maths,
  and a progress bar.

## Figures and sources

Category shares follow BPS Susenas (food a little under half of household
spending, housing about a fifth). Rupiah amounts are illustrative, worked
out from those shares for one example family of four, and every table says
so next to the figures. The 50/30/20 rule and the 3–6 month emergency fund
come from OJK financial-literacy material. The Rp/US$ switch uses a stated
working assumption of Rp16.000 per US$1, not a live rate. Full source notes
are in the footer of every page.

## Run it

```sh
node main.ts            # writes /output (or MAKEFUN_OUTPUT_DIR)
```

Serve `app/` with any static server to browse it locally. Planner and
tracker data are saved in the browser only.

## License

MIT — see [LICENSE](LICENSE).

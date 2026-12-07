# ArcLab — Modular 3-Point Practice Tracker

A modular basketball practice tracker designed around improving your 3-point shot by composing workouts out of reusable **mini-sets**.

## Quick Start

- **Option 1 (Direct open):** Double-click `index.html` in your browser.
- **Option 2 (Local server):** Run `node serve.mjs` and open `http://127.0.0.1:3456`.

## Modular Architecture

- `src/data/defaultMiniSets.js` — Built-in reusable mini-sets (including **Spot-Up 3s**, **Shooting + Counters** `[3× stationary self-toss + 1× relocation 3 + 1× closeout drive]`, **Free Throw Mini-Set**, **Layup Mini-Set**, **Floater Mini-Set**, **Off-the-Dribble Pull-Up 3s**, etc.) and Workout Templates.
- `src/data/sampleSessions.js` — Sample practice week so the 5-zone heatmap and charts work immediately (1-click clear).
- `src/state/store.js` — Persistent `localStorage` state, workout queue composer, auto-advancing live session state machine, 3PT analytics engine, and JSON/CSV export/import.
- `src/components/courtSvg.js` — Interactive SVG half-court 5-zone 3PT heatmap & live spot indicator.
- `src/components/charts.js` — SVG 3PT% progression trend chart with customizable goal threshold.
- `src/components/dashboardView.js` — 3PT Dashboard (KPIs, 5-Zone Heatmap, Weakest-Zone Spotlight, Trends, Mechanics Cue correlation, Shot-Type & Counter Splits).
- `src/components/builderView.js` — Modular Workout Composer, Mini-Set Library, and Custom Multi-Step Mini-Set Builder modal.
- `src/components/runnerView.js` — Gym-friendly Live Court Runner (Shot-by-Shot with `M`/`X`/`Z` shortcuts + Quick Batch Log + mid-workout mini-set additions).
- `src/components/historyView.js` — Session History drilldown by mini-set & step, Goals editor, and JSON/CSV backup.

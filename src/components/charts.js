/**
 * Lightweight SVG Charts for 3PT Progression Trend & Shot-Type Splits
 */
(function (global) {
  const App = (global.ArcLab = global.ArcLab || {});

  function shortDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  App.renderTrendChartSvg = function (trend, goalPct = 45) {
    if (!trend || !trend.length) {
      return `
        <div class="empty-chart">
          <p>Log a practice session with 3-point shots to see your 3PT% progression curve.</p>
        </div>
      `;
    }

    const w = 520;
    const h = 205;
    const padL = 38;
    const padR = 20;
    const padT = 18;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const maxPct = Math.max(80, goalPct + 15, ...trend.map((t) => Math.ceil(t.threePct / 10) * 10));
    const minPct = 0;

    const xFor = (i) => (trend.length === 1 ? padL + plotW / 2 : padL + (i / (trend.length - 1)) * plotW);
    const yFor = (pct) => padT + plotH - ((pct - minPct) / (maxPct - minPct)) * plotH;

    // Horizontal grid lines
    const gridSteps = [0, 25, 50, 75, 100].filter((v) => v <= maxPct);
    const gridHtml = gridSteps
      .map((v) => {
        const y = yFor(v);
        return `
          <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="rgba(148,163,184,0.14)" stroke-width="1" />
          <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#64748b" font-size="10">${v}%</text>
        `;
      })
      .join('');

    // Goal line
    const goalY = yFor(Math.min(maxPct, goalPct));
    const goalHtml = `
      <line x1="${padL}" y1="${goalY}" x2="${w - padR}" y2="${goalY}" stroke="#22c55e" stroke-width="1.4" stroke-dasharray="5 4" opacity="0.8" />
      <text x="${w - padR}" y="${goalY - 5}" text-anchor="end" fill="#4ade80" font-size="10" font-weight="600">Goal ${goalPct}%</text>
    `;

    // Line & Area path
    const pts = trend.map((t, i) => ({ x: xFor(i), y: yFor(t.threePct), ...t }));
    const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const areaPath =
      pts.length > 1
        ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`
        : '';

    const dotsHtml = pts
      .map(
        (p) => `
        <g class="trend-pt">
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="#0f172a" stroke="#f97316" stroke-width="2.5">
            <title>${shortDate(p.date)} — ${p.title}: ${p.threeMakes}/${p.threeAttempts} (${Math.round(p.threePct)}%)</title>
          </circle>
          <text x="${p.x.toFixed(1)}" y="${(p.y - 10).toFixed(1)}" text-anchor="middle" fill="#fdba74" font-size="10.5" font-weight="700">${Math.round(p.threePct)}%</text>
          <text x="${p.x.toFixed(1)}" y="${h - 10}" text-anchor="middle" fill="#94a3b8" font-size="10">${shortDate(p.date)}</text>
        </g>
      `
      )
      .join('');

    return `
      <svg viewBox="0 0 ${w} ${h}" class="trend-svg" role="img" aria-label="3-point percentage trend chart">
        <defs>
          <linearGradient id="trendAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f97316" stop-opacity="0.32" />
            <stop offset="100%" stop-color="#f97316" stop-opacity="0.01" />
          </linearGradient>
        </defs>
        ${gridHtml}
        ${goalHtml}
        ${areaPath ? `<path d="${areaPath}" fill="url(#trendAreaGrad)" />` : ''}
        ${pts.length > 1 ? `<path d="${linePath}" fill="none" stroke="#f97316" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />` : ''}
        ${dotsHtml}
      </svg>
    `;
  };
})(window);

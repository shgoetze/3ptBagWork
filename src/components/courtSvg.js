/**
 * Interactive SVG Half-Court Component
 * Supports two modes:
 *  - 'heatmap': Displays 5-zone 3PT FG% with heat colors & hover/click selection
 *  - 'live': Highlights active spot during a workout (including FT, Lane/Floater, Rim) and allows zone override
 */
(function (global) {
  const App = (global.ArcLab = global.ArcLab || {});

  function heatColors(pct, goalPct = 45) {
    if (pct === null || pct === undefined) {
      return { fill: 'rgba(148, 163, 184, 0.14)', stroke: 'rgba(148, 163, 184, 0.45)', text: '#cbd5e1' };
    }
    if (pct >= goalPct + 8) {
      return { fill: 'rgba(34, 197, 94, 0.34)', stroke: '#22c55e', text: '#86efac' };
    }
    if (pct >= goalPct) {
      return { fill: 'rgba(16, 185, 129, 0.26)', stroke: '#10b981', text: '#6ee7b7' };
    }
    if (pct >= goalPct - 10) {
      return { fill: 'rgba(249, 115, 22, 0.28)', stroke: '#f97316', text: '#fdba74' };
    }
    return { fill: 'rgba(239, 68, 68, 0.28)', stroke: '#ef4444', text: '#fca5a5' };
  }

  // Coordinates in a 500x360 half-court viewBox (hoop near top center y=48, baseline y=20)
  const ZONE_SHAPES = {
    'left-corner': {
      path: 'M 22,20 L 82,20 L 82,132 L 22,132 Z',
      cx: 52,
      cy: 76
    },
    'left-wing': {
      path: 'M 22,138 L 86,138 C 102,188 134,225 182,246 L 146,336 L 22,336 Z',
      cx: 96,
      cy: 242
    },
    'top-key': {
      path: 'M 188,249 C 228,263 272,263 312,249 L 348,336 L 152,336 Z',
      cx: 250,
      cy: 294
    },
    'right-wing': {
      path: 'M 478,138 L 414,138 C 398,188 366,225 318,246 L 354,336 L 478,336 Z',
      cx: 404,
      cy: 242
    },
    'right-corner': {
      path: 'M 418,20 L 478,20 L 478,132 L 418,132 Z',
      cx: 448,
      cy: 76
    }
  };

  const EXTRA_LIVE_SPOTS = {
    'paint-rim': { cx: 250, cy: 78, label: 'RIM' },
    'mid-lane': { cx: 250, cy: 130, label: 'LANE' },
    'ft-line': { cx: 250, cy: 186, label: 'FT' }
  };

  App.renderCourtSvg = function ({
    mode = 'heatmap',
    zones = {},
    goalPct = 45,
    activeZone = null,
    selectedZone = null,
    clickable = false
  } = {}) {
    const zonePathsHtml = Object.entries(ZONE_SHAPES)
      .map(([id, geo]) => {
        const stat = zones[id] || { makes: 0, attempts: 0, pct: null, short: App.getZoneShort(id) };
        const isActive = activeZone === id;
        const isSelected = selectedZone === id;

        let fill, stroke, textColor;
        if (mode === 'live') {
          fill = isActive ? 'rgba(249, 115, 22, 0.34)' : 'rgba(148, 163, 184, 0.08)';
          stroke = isActive ? '#f97316' : 'rgba(148, 163, 184, 0.25)';
          textColor = isActive ? '#fff7ed' : '#94a3b8';
        } else {
          const c = heatColors(stat.pct, goalPct);
          fill = c.fill;
          stroke = isSelected ? '#ffffff' : c.stroke;
          textColor = c.text;
        }

        const pctText = stat.pct !== null && stat.pct !== undefined ? `${Math.round(stat.pct)}%` : '—';
        const fracText = stat.attempts > 0 ? `${stat.makes}/${stat.attempts}` : mode === 'live' ? stat.short : 'No shots';

        return `
          <g class="court-zone ${clickable ? 'is-clickable' : ''} ${isActive ? 'is-active' : ''}" data-zone="${id}">
            <path d="${geo.path}" fill="${fill}" stroke="${stroke}" stroke-width="${isActive || isSelected ? 2.5 : 1.4}" stroke-linejoin="round" />
            ${
              mode === 'heatmap'
                ? `
              <text x="${geo.cx}" y="${geo.cy - 10}" text-anchor="middle" class="court-zone-short" fill="#e2e8f0">${stat.short}</text>
              <text x="${geo.cx}" y="${geo.cy + 10}" text-anchor="middle" class="court-zone-pct" fill="${textColor}">${pctText}</text>
              <text x="${geo.cx}" y="${geo.cy + 25}" text-anchor="middle" class="court-zone-frac" fill="#94a3b8">${fracText}</text>
            `
                : `
              <circle cx="${geo.cx}" cy="${geo.cy}" r="${isActive ? 20 : 15}" fill="${isActive ? '#f97316' : 'rgba(15,23,42,0.75)'}" stroke="${isActive ? '#ffedd5' : 'rgba(148,163,184,0.35)'}" stroke-width="1.8" />
              <text x="${geo.cx}" y="${geo.cy + 4}" text-anchor="middle" class="court-live-label" fill="${isActive ? '#0f172a' : '#cbd5e1'}">${stat.short}</text>
            `
            }
          </g>
        `;
      })
      .join('');

    const extraSpotsHtml =
      mode === 'live'
        ? Object.entries(EXTRA_LIVE_SPOTS)
            .map(([id, pt]) => {
              const isActive = activeZone === id;
              return `
              <g class="court-zone ${clickable ? 'is-clickable' : ''} ${isActive ? 'is-active' : ''}" data-zone="${id}">
                <circle cx="${pt.cx}" cy="${pt.cy}" r="${isActive ? 19 : 14}" fill="${isActive ? '#38bdf8' : 'rgba(15,23,42,0.78)'}" stroke="${isActive ? '#e0f2fe' : 'rgba(148,163,184,0.35)'}" stroke-width="1.8" />
                <text x="${pt.cx}" y="${pt.cy + 4}" text-anchor="middle" class="court-live-label" fill="${isActive ? '#0f172a' : '#cbd5e1'}">${pt.label}</text>
              </g>
            `;
            })
            .join('')
        : '';

    return `
      <svg viewBox="0 0 500 355" class="court-svg" role="img" aria-label="Half court 3-point shooting chart">
        <defs>
          <linearGradient id="courtBgGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#172033" />
            <stop offset="100%" stop-color="#0f172a" />
          </linearGradient>
        </defs>

        <!-- Court surface -->
        <rect x="16" y="14" width="468" height="328" rx="12" fill="url(#courtBgGrad)" stroke="#334155" stroke-width="2" />

        <!-- Subtle wood plank lines -->
        <g stroke="rgba(148,163,184,0.05)" stroke-width="1">
          <line x1="16" y1="70" x2="484" y2="70" />
          <line x1="16" y1="126" x2="484" y2="126" />
          <line x1="16" y1="182" x2="484" y2="182" />
          <line x1="16" y1="238" x2="484" y2="238" />
          <line x1="16" y1="294" x2="484" y2="294" />
        </g>

        <!-- 5-Zone 3PT Regions -->
        ${zonePathsHtml}

        <!-- Paint / Key -->
        <rect x="180" y="20" width="140" height="166" fill="rgba(15, 23, 42, 0.45)" stroke="#475569" stroke-width="2" />
        <!-- Free throw circle -->
        <circle cx="250" cy="186" r="50" fill="none" stroke="#475569" stroke-width="1.8" stroke-dasharray="5 4" />
        <path d="M 200,186 A 50,50 0 0,0 300,186" fill="none" stroke="#64748b" stroke-width="2" />

        <!-- Restricted area arc -->
        <path d="M 218,48 A 32,32 0 0,0 282,48" fill="none" stroke="#64748b" stroke-width="1.8" />

        <!-- 3-Point Arc (crisp white-orange highlight) -->
        <path d="M 82,20 L 82,132 A 188,188 0 0,0 418,132 L 418,20" fill="none" stroke="#f97316" stroke-width="3" stroke-linecap="round" />

        <!-- Backboard & Rim -->
        <line x1="224" y1="36" x2="276" y2="36" stroke="#e2e8f0" stroke-width="3" stroke-linecap="round" />
        <circle cx="250" cy="48" r="9" fill="none" stroke="#fb923c" stroke-width="2.5" />

        <!-- Extra non-3PT markers in Live mode -->
        ${extraSpotsHtml}
      </svg>
    `;
  };
})(window);

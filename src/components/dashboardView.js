/**
 * 3-Point Focus Dashboard View
 * Displays overall 3PT KPIs, 5-Zone Court Heatmap, Weakest-Zone Spotlight (with 1-click drill builder),
 * 3PT% Progression Trend, Shot-Type Splits (3PT + Counters/FT/Floaters/Layups), and Mechanics Cue Insights.
 */
(function (global) {
  const App = (global.ArcLab = global.ArcLab || {});

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  App.DashboardView = {
    filters: {
      days: 'all',
      shotType: 'all',
      selectedZone: null
    },

    render(state) {
      const { days, shotType, selectedZone } = this.filters;
      const stats = App.Analytics.computeDashboard(state.sessions, { days, shotType });
      const hasSamples = state.sessions.some((s) => s.isSample);
      const weeklyPct = Math.min(100, Math.round((stats.weeklyThreeAttempts / (state.weeklyThreeTarget || 200)) * 100));

      const selectedZoneObj = selectedZone ? stats.zones[selectedZone] : null;

      return `
        <div class="view-container">
          ${
            hasSamples
              ? `
            <div class="sample-banner">
              <div>
                <strong>Demo Practice Data Active</strong>
                <span>Explore the 5-zone heatmap, Shooting + Counters splits, and 3PT trends — clear anytime to track only your own sessions.</span>
              </div>
              <button class="btn btn-sm btn-ghost" data-action="clear-samples">Clear Sample Data</button>
            </div>
          `
              : ''
          }

          <div class="view-header">
            <div>
              <h1>3-Point Shot Dashboard</h1>
              <p class="subtitle">Every 3PT rep across all your modular mini-sets rolls up here automatically.</p>
            </div>
            <div class="header-actions">
              <div class="filter-group">
                <select class="select-input" data-action="dash-filter-days" aria-label="Time range">
                  <option value="all" ${days === 'all' ? 'selected' : ''}>All Time</option>
                  <option value="7" ${days === '7' ? 'selected' : ''}>Last 7 Days</option>
                  <option value="30" ${days === '30' ? 'selected' : ''}>Last 30 Days</option>
                </select>
                <select class="select-input" data-action="dash-filter-type" aria-label="3PT Shot Type">
                  <option value="all" ${shotType === 'all' ? 'selected' : ''}>All 3PT Types</option>
                  ${stats.availableThreeTypes
                    .map(
                      (t) => `<option value="${escapeHtml(t)}" ${shotType === t ? 'selected' : ''}>${escapeHtml(t)}</option>`
                    )
                    .join('')}
                </select>
              </div>
              <button class="btn btn-primary" data-action="go-builder">+ Build Workout</button>
            </div>
          </div>

          <!-- Top KPI Cards -->
          <div class="kpi-grid">
            <div class="kpi-card kpi-accent">
              <div class="kpi-label">3PT Percentage</div>
              <div class="kpi-value">${stats.threePct !== null ? `${stats.threePct.toFixed(1)}%` : '—'}</div>
              <div class="kpi-sub">
                ${stats.threeMakes} / ${stats.threeAttempts} made · Goal ${state.goalThreePct}%
              </div>
            </div>

            <div class="kpi-card">
              <div class="kpi-label">7-Day 3PT Volume</div>
              <div class="kpi-value">${stats.weeklyThreeAttempts} <span class="kpi-unit">/ ${state.weeklyThreeTarget}</span></div>
              <div class="progress-bar-mini">
                <div class="progress-fill" style="width:${weeklyPct}%"></div>
              </div>
              <div class="kpi-sub">${stats.weeklyThreeMakes} makes in the last 7 days (${weeklyPct}%)</div>
            </div>

            <div class="kpi-card">
              <div class="kpi-label">Best 3PT Make Streak</div>
              <div class="kpi-value">${stats.bestStreak}</div>
              <div class="kpi-sub">Consecutive 3s in a single workout</div>
            </div>

            <div class="kpi-card">
              <div class="kpi-label">Total Practice Reps</div>
              <div class="kpi-value">${stats.totalShots}</div>
              <div class="kpi-sub">Across ${stats.sessionsCount} logged workout${stats.sessionsCount === 1 ? '' : 's'}</div>
            </div>
          </div>

          <!-- Main Two-Column Section: Court Heatmap + Weak Zone / Trend -->
          <div class="dashboard-grid">
            <section class="card court-card">
              <div class="card-header">
                <div>
                  <h2>5-Zone 3PT Heatmap</h2>
                  <p class="card-sub">Tap any spot on the arc to inspect or target it in your next workout.</p>
                </div>
                <div class="heat-legend">
                  <span class="leg hot">Hot (&ge;${state.goalThreePct}%)</span>
                  <span class="leg warm">Mid</span>
                  <span class="leg cold">Focus</span>
                </div>
              </div>

              <div class="court-wrap">
                ${App.renderCourtSvg({
                  mode: 'heatmap',
                  zones: stats.zones,
                  goalPct: state.goalThreePct,
                  selectedZone,
                  clickable: true
                })}
              </div>

              ${
                selectedZoneObj
                  ? `
                <div class="zone-detail-strip">
                  <div>
                    <strong>${escapeHtml(selectedZoneObj.label)}</strong>
                    <span>
                      ${
                        selectedZoneObj.attempts > 0
                          ? `${selectedZoneObj.makes}/${selectedZoneObj.attempts} (${selectedZoneObj.pct.toFixed(1)}%)`
                          : 'No 3PT attempts logged here yet'
                      }
                    </span>
                  </div>
                  <button class="btn btn-sm btn-accent" data-action="add-weak-zone" data-zone="${selectedZoneObj.id}">
                    + Add ${escapeHtml(selectedZoneObj.short)} Focus Mini-Set
                  </button>
                </div>
              `
                  : stats.weakestZone
                  ? `
                <div class="zone-detail-strip is-focus">
                  <div>
                    <span class="pill-warn">Weakest 3PT Spot</span>
                    <strong>${escapeHtml(stats.weakestZone.label)}</strong>
                    <span>${stats.weakestZone.makes}/${stats.weakestZone.attempts} (${stats.weakestZone.pct.toFixed(1)}%) — Best: ${escapeHtml(stats.strongestZone.label)} (${stats.strongestZone.pct.toFixed(1)}%)</span>
                  </div>
                  <button class="btn btn-sm btn-accent" data-action="add-weak-zone" data-zone="${stats.weakestZone.id}">
                    + Train ${escapeHtml(stats.weakestZone.short)}
                  </button>
                </div>
              `
                  : ''
              }
            </section>

            <div class="dashboard-right-col">
              <section class="card">
                <div class="card-header">
                  <div>
                    <h2>3PT% Session Trend</h2>
                    <p class="card-sub">Track consistency against your ${state.goalThreePct}% practice target.</p>
                  </div>
                  <button class="btn btn-xs btn-ghost" data-action="open-goals-modal">Edit Goals</button>
                </div>
                ${App.renderTrendChartSvg(stats.trend, state.goalThreePct)}
              </section>

              <section class="card">
                <div class="card-header">
                  <div>
                    <h2>Mechanics Cue Impact</h2>
                    <p class="card-sub">Which shooting cues correlate with your hottest 3PT workouts?</p>
                  </div>
                </div>
                ${
                  stats.cueInsights.length
                    ? `
                  <div class="cue-bars">
                    ${stats.cueInsights
                      .slice(0, 5)
                      .map(
                        (c) => `
                      <div class="cue-bar-row">
                        <div class="cue-bar-meta">
                          <span class="cue-name">${escapeHtml(c.cue)}</span>
                          <span class="cue-stat">${c.pct.toFixed(1)}% <small>(${c.makes}/${c.attempts} · ${c.sessions}x)</small></span>
                        </div>
                        <div class="bar-track">
                          <div class="bar-fill ${c.pct >= state.goalThreePct ? 'is-hot' : 'is-mid'}" style="width:${Math.min(100, c.pct)}%"></div>
                        </div>
                      </div>
                    `
                      )
                      .join('')}
                  </div>
                `
                    : `<p class="muted-empty">Tag mechanics cues during a live session (e.g. <em>High Arc</em>, <em>Hold Follow-Through</em>) to see what unlocks your shot.</p>`
                }
              </section>
            </div>
          </div>

          <!-- Shot Type & Supporting Skills Splits -->
          <section class="card">
            <div class="card-header">
              <div>
                <h2>Shot-Type & Counter Splits</h2>
                <p class="card-sub">Compare stationary self-toss 3s, relocation 3s, off-dribble 3s, and supporting mini-sets (closeout drives, floaters, layups, free throws).</p>
              </div>
            </div>
            ${
              stats.shotTypeSplits.length
                ? `
              <div class="splits-grid">
                ${stats.shotTypeSplits
                  .map((sp) => {
                    const cat = App.SHOT_CATEGORIES[sp.shotCategory] || App.SHOT_CATEGORIES['3pt'];
                    return `
                      <div class="split-item">
                        <div class="split-top">
                          <span class="cat-badge" style="--cat-color:${cat.color}">${cat.badge}</span>
                          <span class="split-title">${escapeHtml(sp.shotType)}</span>
                          <strong class="split-pct">${sp.pct.toFixed(1)}%</strong>
                        </div>
                        <div class="bar-track">
                          <div class="bar-fill" style="width:${Math.min(100, sp.pct)}%; background:${cat.color}"></div>
                        </div>
                        <div class="split-sub">${sp.makes} made / ${sp.attempts} attempted</div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            `
                : `<p class="muted-empty">No shots logged for this filter yet. Build a workout with modular mini-sets to start tracking!</p>`
            }
          </section>
        </div>
      `;
    }
  };
})(window);

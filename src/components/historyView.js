/**
 * Workout History, Session Detail Drilldown, Goals & Data Export/Import View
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

  function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  }

  App.HistoryView = {
    expandedId: null,

    render(state) {
      const hasSamples = state.sessions.some((s) => s.isSample);

      return `
        <div class="view-container">
          <div class="view-header">
            <div>
              <h1>Practice History & Data</h1>
              <p class="subtitle">Review past workouts by mini-set and 3PT zone, or back up your training data.</p>
            </div>
            <div class="header-actions">
              <button class="btn btn-secondary btn-sm" data-action="export-csv">Export CSV</button>
              <button class="btn btn-secondary btn-sm" data-action="export-json">Export JSON</button>
              <label class="btn btn-ghost btn-sm file-btn">
                Import JSON
                <input type="file" accept="application/json,.json" data-action="import-json" hidden />
              </label>
            </div>
          </div>

          <!-- Goals & Sample Data Controls -->
          <div class="card settings-strip">
            <div class="settings-item">
              <span class="settings-label">3PT% Target Goal</span>
              <strong>${state.goalThreePct}%</strong>
            </div>
            <div class="settings-item">
              <span class="settings-label">Weekly 3PT Volume Target</span>
              <strong>${state.weeklyThreeTarget} shots / wk</strong>
            </div>
            <div class="settings-actions">
              <button class="btn btn-xs btn-secondary" data-action="open-goals-modal">Edit Goals</button>
              ${
                hasSamples
                  ? `<button class="btn btn-xs btn-ghost" data-action="clear-samples">Clear Sample Data</button>`
                  : `<button class="btn btn-xs btn-ghost" data-action="restore-samples">Load Demo Week</button>`
              }
            </div>
          </div>

          <!-- Session List -->
          <div class="history-list">
            ${
              state.sessions.length
                ? state.sessions
                    .map((sess) => {
                      const sum = App.Analytics.computeSessionSummary(sess);
                      const isExpanded = this.expandedId === sess.id;
                      return `
                    <article class="card session-card ${isExpanded ? 'is-expanded' : ''}">
                      <div class="session-head" data-action="toggle-session-detail" data-id="${sess.id}">
                        <div class="session-title-col">
                          <div class="session-date">
                            ${formatDate(sess.date)} · ${sess.durationMin || 15} min
                            ${sess.isSample ? '<span class="sample-pill">Sample</span>' : ''}
                          </div>
                          <h3>${escapeHtml(sess.title)}</h3>
                          <div class="session-blocks-preview">
                            ${(sess.blocks || []).map((b) => `<span class="mini-tag">${escapeHtml(b.name)}</span>`).join('')}
                          </div>
                        </div>

                        <div class="session-metrics">
                          <div class="s-metric">
                            <span>3PT%</span>
                            <strong class="text-orange">${sum.threeAttempts ? `${sum.threePct.toFixed(1)}%` : '—'}</strong>
                            <small>${sum.threeMakes}/${sum.threeAttempts}</small>
                          </div>
                          <div class="s-metric">
                            <span>All Shots</span>
                            <strong>${sum.totalMakes}/${sum.totalAttempts}</strong>
                            <small>${sum.totalPct.toFixed(0)}%</small>
                          </div>
                          <div class="s-metric">
                            <span>Streak</span>
                            <strong>${sum.bestThreeStreak}</strong>
                            <small>3PT max</small>
                          </div>
                          <span class="expand-chevron">${isExpanded ? '▴' : '▾'}</span>
                        </div>
                      </div>

                      ${
                        isExpanded
                          ? `
                        <div class="session-detail">
                          ${
                            sess.cues && sess.cues.length
                              ? `
                            <div class="detail-row">
                              <span class="detail-label">Mechanics Cues:</span>
                              <div class="cue-chips readonly">
                                ${sess.cues.map((c) => `<span class="cue-chip is-active">${escapeHtml(c)}</span>`).join('')}
                              </div>
                            </div>
                          `
                              : ''
                          }
                          ${
                            sess.notes
                              ? `<div class="detail-notes"><strong>Notes:</strong> ${escapeHtml(sess.notes)}</div>`
                              : ''
                          }

                          <div class="detail-blocks">
                            ${(sess.blocks || [])
                              .map((blk) => {
                                const bm = blk.shots.filter((s) => s.made).length;
                                const ba = blk.shots.length;
                                // Group by stepLabel inside block
                                const stepGroups = {};
                                blk.shots.forEach((sh) => {
                                  const key = `${sh.shotCategory}::${sh.stepLabel}`;
                                  if (!stepGroups[key]) {
                                    stepGroups[key] = { label: sh.stepLabel, cat: sh.shotCategory, makes: 0, attempts: 0 };
                                  }
                                  stepGroups[key].attempts++;
                                  if (sh.made) stepGroups[key].makes++;
                                });
                                return `
                                <div class="detail-block-card">
                                  <div class="db-head">
                                    <strong>${escapeHtml(blk.name)}</strong>
                                    <span>${bm}/${ba} (${ba ? Math.round((bm / ba) * 100) : 0}%)</span>
                                  </div>
                                  <div class="db-steps">
                                    ${Object.values(stepGroups)
                                      .map((g) => {
                                        const sc = App.SHOT_CATEGORIES[g.cat] || App.SHOT_CATEGORIES['3pt'];
                                        return `
                                        <div class="db-step-line">
                                          <span class="cat-badge" style="--cat-color:${sc.color}">${sc.badge}</span>
                                          <span>${escapeHtml(g.label)}</span>
                                          <strong>${g.makes}/${g.attempts} (${Math.round((g.makes / g.attempts) * 100)}%)</strong>
                                        </div>
                                      `;
                                      })
                                      .join('')}
                                  </div>
                                </div>
                              `;
                              })
                              .join('')}
                          </div>

                          <div class="detail-footer">
                            <button class="btn btn-xs btn-danger-ghost" data-action="delete-session" data-id="${sess.id}">Delete Session</button>
                          </div>
                        </div>
                      `
                          : ''
                      }
                    </article>
                  `;
                    })
                    .join('')
                : `
              <div class="card empty-history">
                <p>No workouts logged yet. Build a modular workout and start shooting!</p>
                <button class="btn btn-primary" data-action="go-builder">Open Workout Builder</button>
              </div>
            `
            }
          </div>
        </div>
      `;
    },

    renderGoalsModal(state) {
      return `
        <div class="modal-backdrop" data-action="close-modal">
          <div class="modal-card" role="dialog" aria-modal="true" aria-label="Edit 3PT Practice Goals">
            <div class="modal-header">
              <h2>3-Point Practice Goals</h2>
              <button class="icon-btn" data-action="close-modal">✕</button>
            </div>
            <form id="goalsForm" class="modal-body">
              <div class="form-field">
                <label>Target 3PT Practice Percentage (%)</label>
                <input type="number" name="goalThreePct" min="15" max="90" class="text-input" value="${state.goalThreePct}" required />
                <p class="field-hint">Used for the green goal line on your trend chart and hot-zone threshold on the court heatmap.</p>
              </div>
              <div class="form-field">
                <label>Weekly 3PT Shot Volume Goal</label>
                <input type="number" name="weeklyThreeTarget" min="25" max="2000" step="25" class="text-input" value="${state.weeklyThreeTarget}" required />
                <p class="field-hint">Tracked over a rolling 7-day window on your dashboard.</p>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
                <button type="submit" class="btn btn-primary">Save Goals</button>
              </div>
            </form>
          </div>
        </div>
      `;
    }
  };
})(window);

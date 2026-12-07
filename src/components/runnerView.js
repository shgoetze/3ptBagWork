/**
 * Live Practice Runner ("Court Mode")
 * Auto-advances through each mini-set's spots and multi-step sequences (e.g., 3 self-toss + 1 relocation + 1 drive).
 * Supports both Shot-by-Shot tapping (with M/X/Z keyboard shortcuts) AND Quick Batch Logging (e.g. 7/10).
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

  App.RunnerView = {
    inputMode: 'tap', // 'tap' | 'batch'

    render(state) {
      const sess = state.activeSession;
      if (!sess) {
        return `
          <div class="view-container">
            <div class="empty-runner card">
              <div class="empty-runner-icon">🏀</div>
              <h2>No Active Workout Running</h2>
              <p>Compose a workout with your modular mini-sets in the Builder, then hit Start Practice.</p>
              <div class="empty-runner-actions">
                <button class="btn btn-primary btn-lg" data-action="go-builder">Go to Workout Builder</button>
                ${
                  state.workoutQueue.length
                    ? `<button class="btn btn-secondary btn-lg" data-action="start-workout">Quick-Start Current Queue (${state.workoutQueue.length} mini-sets)</button>`
                    : ''
                }
              </div>
            </div>
          </div>
        `;
      }

      const info = App.Store.getCurrentPlannedSlot(sess);
      const { slot, isExtra, block } = info;
      const activeZone = sess.overrideZone || slot.zone;
      const cat = App.SHOT_CATEGORIES[slot.shotCategory] || App.SHOT_CATEGORIES['3pt'];

      // Live session rollups
      let totalMakes = 0;
      let totalAttempts = 0;
      let threeMakes = 0;
      let threeAttempts = 0;
      let curThreeStreak = 0;
      sess.blocks.forEach((b) => {
        b.shots.forEach((sh) => {
          totalAttempts++;
          if (sh.made) totalMakes++;
          if (sh.shotCategory === '3pt') {
            threeAttempts++;
            if (sh.made) curThreeStreak++;
            else curThreeStreak = 0;
          }
        });
      });

      const blockMakes = block.shots.filter((s) => s.made).length;
      const blockAttempts = block.shots.length;
      const blockPlanned = block.plan.length;
      const blockPct = blockAttempts ? Math.round((blockMakes / blockAttempts) * 100) : null;
      const blockProgressPct = Math.min(100, Math.round((blockAttempts / Math.max(1, blockPlanned)) * 100));

      const remainingInBlock = Math.max(1, blockPlanned - blockAttempts);
      const recentShots = block.shots.slice(-10);

      return `
        <div class="view-container runner-container">
          <!-- Top Session Header -->
          <div class="runner-topbar">
            <div>
              <span class="live-pill">● LIVE SESSION</span>
              <h1>${escapeHtml(sess.title)}</h1>
            </div>
            <div class="runner-top-stats">
              <div class="mini-stat">
                <span>Session 3PT</span>
                <strong class="text-orange">${threeAttempts ? `${Math.round((threeMakes / threeAttempts) * 100)}%` : '—'}</strong>
                <small>${threeMakes}/${threeAttempts}</small>
              </div>
              <div class="mini-stat">
                <span>3PT Streak</span>
                <strong>${curThreeStreak} 🔥</strong>
                <small>current</small>
              </div>
              <div class="mini-stat">
                <span>All Shots</span>
                <strong>${totalMakes}/${totalAttempts}</strong>
                <small>${totalAttempts ? `${Math.round((totalMakes / totalAttempts) * 100)}%` : '0%'}</small>
              </div>
            </div>
            <div class="runner-top-actions">
              <button class="btn btn-ghost btn-sm" data-action="discard-session">Discard</button>
              <button class="btn btn-success" data-action="finish-session" ${totalAttempts ? '' : 'disabled'}>Finish & Save Workout</button>
            </div>
          </div>

          <div class="runner-grid">
            <!-- LEFT: Mini-Set Queue Progress & Add-on-the-fly -->
            <aside class="card runner-blocks-col">
              <div class="card-header">
                <h3>Workout Mini-Sets</h3>
                <button class="btn btn-xs btn-secondary" data-action="open-add-block-modal">+ Add Mini-Set</button>
              </div>

              <div class="runner-block-list">
                ${sess.blocks
                  .map((b, idx) => {
                    const isCurrent = idx === sess.currentBlockIndex;
                    const done = b.shots.length >= b.plan.length;
                    const bm = b.shots.filter((s) => s.made).length;
                    const bcat = App.SHOT_CATEGORIES[b.category] || App.SHOT_CATEGORIES['3pt'];
                    return `
                    <button class="runner-block-item ${isCurrent ? 'is-current' : ''} ${done ? 'is-done' : ''}" data-action="select-block" data-index="${idx}">
                      <div class="rb-left">
                        <span class="rb-status">${done ? '✓' : idx + 1}</span>
                        <div>
                          <div class="rb-name">${escapeHtml(b.name)}</div>
                          <div class="rb-sub">
                            <span class="dot" style="background:${bcat.color}"></span>
                            ${b.shots.length}/${b.plan.length} reps · ${b.rounds} rd${b.rounds > 1 ? 's' : ''}
                          </div>
                        </div>
                      </div>
                      <div class="rb-right">
                        ${b.shots.length ? `<strong>${bm}/${b.shots.length}</strong>` : '<span class="muted">Pending</span>'}
                      </div>
                    </button>
                  `;
                  })
                  .join('')}
              </div>

              <!-- Mechanics Cues -->
              <div class="runner-cues-box">
                <h4>Focus Cues Today</h4>
                <div class="cue-chips">
                  ${App.MECHANICS_CUES.map((cue) => {
                    const active = sess.cues.includes(cue);
                    return `<button class="cue-chip ${active ? 'is-active' : ''}" data-action="toggle-cue" data-cue="${escapeHtml(cue)}">${escapeHtml(cue)}</button>`;
                  }).join('')}
                </div>
              </div>

              <!-- Session Notes -->
              <div class="runner-notes-box">
                <label for="sessionNotesInput">Quick Gym Notes</label>
                <textarea
                  id="sessionNotesInput"
                  class="textarea-input"
                  rows="3"
                  placeholder="How did your release, legs, or closeout counters feel?"
                  data-action="session-notes"
                >${escapeHtml(sess.notes || '')}</textarea>
              </div>
            </aside>

            <!-- CENTER: Active Shot Logger -->
            <section class="card runner-main-col">
              <div class="active-block-banner">
                <div>
                  <div class="block-eyebrow">
                    MINI-SET ${sess.currentBlockIndex + 1} OF ${sess.blocks.length}
                    · ROUND ${slot.round}/${slot.totalRounds}
                  </div>
                  <h2>${escapeHtml(block.name)}</h2>
                </div>
                <div class="block-score-pill">
                  <strong>${blockMakes}/${blockAttempts}</strong>
                  <span>${blockPct !== null ? `${blockPct}%` : '—'}</span>
                </div>
              </div>

              <div class="progress-bar-lg">
                <div class="progress-fill" style="width:${blockProgressPct}%"></div>
              </div>

              <!-- Multi-Step Sequence Ribbon (e.g. 3x Self-Toss -> 1x Relocation -> 1x Drive) -->
              <div class="sequence-ribbon">
                ${(block.steps || [])
                  .map((st, sIdx) => {
                    const isCurStep = !isExtra && slot.stepIndex === sIdx;
                    const sc = App.SHOT_CATEGORIES[st.shotCategory] || cat;
                    return `
                    <div class="ribbon-step ${isCurStep ? 'is-current' : ''}" style="--cat-color:${sc.color}">
                      <span class="ribbon-badge">${sc.badge}</span>
                      <span><strong>${st.reps}×</strong> ${escapeHtml(st.label)}</span>
                    </div>
                  `;
                  })
                  .join('')}
              </div>

              <!-- Current Shot Callout -->
              <div class="shot-callout">
                <div class="callout-badges">
                  <span class="cat-badge lg" style="--cat-color:${cat.color}">${cat.badge}</span>
                  <span class="spot-callout-pill">
                    Spot: <strong>${escapeHtml(App.getZoneLabel(activeZone))}</strong>
                    ${sess.overrideZone ? ' <em>(manual)</em>' : ''}
                  </span>
                  <span class="rep-callout-pill">
                    ${isExtra ? 'Bonus Rep' : `Rep ${slot.repInStep} of ${slot.repsInStep}`}
                  </span>
                </div>
                <div class="callout-step-title">${escapeHtml(slot.stepLabel)}</div>
                <div class="callout-step-sub">${escapeHtml(slot.shotType)} · ${blockAttempts}/${blockPlanned} reps logged in this mini-set</div>
              </div>

              <!-- Input Mode Switcher: Shot-by-Shot vs Quick Batch Log -->
              <div class="mode-tabs">
                <button class="mode-tab ${this.inputMode === 'tap' ? 'is-active' : ''}" data-action="runner-mode" data-mode="tap">
                  Shot-by-Shot Tap
                </button>
                <button class="mode-tab ${this.inputMode === 'batch' ? 'is-active' : ''}" data-action="runner-mode" data-mode="batch">
                  Quick Batch Log (e.g. 7/10)
                </button>
              </div>

              ${
                this.inputMode === 'tap'
                  ? `
                <div class="tap-controls">
                  <button class="tap-btn tap-make" data-action="log-make">
                    <span class="tap-main">MAKE</span>
                    <span class="tap-hint">Key: M or Space</span>
                  </button>
                  <button class="tap-btn tap-miss" data-action="log-miss">
                    <span class="tap-main">MISS</span>
                    <span class="tap-hint">Key: X</span>
                  </button>
                </div>
                <div class="tap-secondary-row">
                  <button class="btn btn-ghost btn-sm" data-action="undo-shot" ${totalAttempts ? '' : 'disabled'}>↶ Undo Last Shot (Z)</button>
                  <div class="recent-dots" title="Recent shots in this mini-set">
                    ${recentShots
                      .map((sh) => `<span class="shot-dot ${sh.made ? 'is-make' : 'is-miss'}">${sh.made ? '✓' : '×'}</span>`)
                      .join('')}
                  </div>
                </div>
              `
                  : `
                <form id="batchLogForm" class="batch-form">
                  <p class="batch-hint">Shot the whole set without your phone? Enter total makes & attempts — they will auto-map across the planned spots and steps in this mini-set.</p>
                  <div class="batch-inputs">
                    <div class="form-field">
                      <label>Makes</label>
                      <input type="number" name="makes" class="text-input input-lg" min="0" max="200" value="${Math.round(remainingInBlock * 0.5)}" required />
                    </div>
                    <span class="batch-slash">/</span>
                    <div class="form-field">
                      <label>Attempts</label>
                      <input type="number" name="attempts" class="text-input input-lg" min="1" max="200" value="${remainingInBlock}" required />
                    </div>
                  </div>
                  <div class="batch-actions">
                    <button type="submit" class="btn btn-primary btn-lg">Log ${remainingInBlock} Shots</button>
                    <button type="button" class="btn btn-ghost btn-sm" data-action="undo-shot" ${totalAttempts ? '' : 'disabled'}>↶ Undo Last</button>
                  </div>
                </form>
              `
              }
            </section>

            <!-- RIGHT: Interactive Live Court Indicator -->
            <aside class="card runner-court-col">
              <div class="card-header">
                <div>
                  <h3>Active Spot</h3>
                  <p class="card-sub">Auto-tracks your rotation. Tap any spot to manually override.</p>
                </div>
                ${
                  sess.overrideZone
                    ? `<button class="btn btn-xs btn-ghost" data-action="clear-zone-override">Reset Auto</button>`
                    : ''
                }
              </div>

              <div class="live-court-wrap">
                ${App.renderCourtSvg({
                  mode: 'live',
                  activeZone,
                  clickable: true
                })}
              </div>

              <div class="spot-rotation-pills">
                ${(block.spots || [])
                  .map((sp) => {
                    const isCur = activeZone === sp;
                    return `<span class="rot-pill ${isCur ? 'is-current' : ''}">${App.getZoneShort(sp)}</span>`;
                  })
                  .join('')}
              </div>
            </aside>
          </div>
        </div>
      `;
    },

    renderAddBlockModal(state) {
      return `
        <div class="modal-backdrop" data-action="close-modal">
          <div class="modal-card" role="dialog" aria-modal="true" aria-label="Add Mini-Set to Active Workout">
            <div class="modal-header">
              <h2>Add Mini-Set to Active Workout</h2>
              <button class="icon-btn" data-action="close-modal">✕</button>
            </div>
            <div class="modal-body add-block-list">
              ${state.miniSets
                .map((ms) => {
                  const cat = App.SHOT_CATEGORIES[ms.category] || App.SHOT_CATEGORIES['3pt'];
                  const st = App.getMiniSetStats(ms, 1);
                  return `
                  <div class="add-block-row">
                    <div>
                      <span class="cat-badge" style="--cat-color:${cat.color}">${cat.badge}</span>
                      <strong>${escapeHtml(ms.name)}</strong>
                      <div class="add-block-sub">${st.totalShots} shots · ${ms.steps.map((s) => `${s.reps}× ${s.label}`).join(' + ')}</div>
                    </div>
                    <button class="btn btn-sm btn-primary" data-action="add-live-block" data-id="${ms.id}">+ Add</button>
                  </div>
                `;
                })
                .join('')}
            </div>
          </div>
        </div>
      `;
    }
  };
})(window);

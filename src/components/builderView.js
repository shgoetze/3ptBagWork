/**
 * Modular Workout Composer & Mini-Set Library View
 * Lets users browse/filter modular mini-sets, create/edit custom multi-step mini-sets,
 * load/save workout templates, stack mini-sets into Today's Workout Queue, and launch Practice!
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

  App.BuilderView = {
    categoryFilter: 'all',
    searchQuery: '',

    render(state) {
      const { categoryFilter, searchQuery } = this;
      const filteredMiniSets = state.miniSets.filter((ms) => {
        if (categoryFilter !== 'all' && ms.category !== categoryFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const inName = (ms.name || '').toLowerCase().includes(q);
          const inDesc = (ms.description || '').toLowerCase().includes(q);
          const inSteps = (ms.steps || []).some((s) => (s.label || '').toLowerCase().includes(q));
          return inName || inDesc || inSteps;
        }
        return true;
      });

      // Compute workout queue totals
      let totalShots = 0;
      let totalThrees = 0;
      let totalOther = 0;
      let totalMins = 0;
      const resolvedQueue = state.workoutQueue
        .map((q) => {
          const ms = App.Store.getMiniSetById(q.miniSetId);
          if (!ms) return null;
          const st = App.getMiniSetStats(ms, q.rounds);
          totalShots += st.totalShots;
          totalThrees += st.threeShots;
          totalOther += st.otherShots;
          totalMins += st.estMinutes;
          return { ...q, ms, st };
        })
        .filter(Boolean);

      return `
        <div class="view-container">
          <div class="view-header">
            <div>
              <h1>Modular Workout Builder</h1>
              <p class="subtitle">Stack reusable mini-sets — from Spot-Up 3s and Shooting + Counters to Free Throws, Layups, and Floaters.</p>
            </div>
            <div class="header-actions">
              <button class="btn btn-secondary" data-action="open-miniset-modal">+ New Custom Mini-Set</button>
              ${
                state.activeSession
                  ? `<button class="btn btn-primary" data-action="go-runner">Resume Active Workout &rarr;</button>`
                  : `<button class="btn btn-primary" data-action="start-workout" ${resolvedQueue.length ? '' : 'disabled'}>Start Practice (${totalShots} shots)</button>`
              }
            </div>
          </div>

          <!-- Quick Workout Templates Strip -->
          <div class="templates-strip">
            <span class="strip-label">Quick Templates:</span>
            ${state.templates
              .map(
                (t) => `
              <button class="template-chip" data-action="load-template" data-id="${t.id}" title="${escapeHtml(t.description)}">
                <span>${escapeHtml(t.name)}</span>
              </button>
            `
              )
              .join('')}
          </div>

          <div class="builder-grid">
            <!-- LEFT: Mini-Set Library -->
            <section class="card library-col">
              <div class="card-header">
                <div>
                  <h2>Mini-Set Library</h2>
                  <p class="card-sub">Click <strong>+ Add</strong> to stack any mini-set into your workout.</p>
                </div>
                <input
                  type="search"
                  class="text-input search-input"
                  placeholder="Search mini-sets..."
                  value="${escapeHtml(searchQuery)}"
                  data-action="builder-search"
                />
              </div>

              <div class="category-pills">
                ${[
                  { id: 'all', label: 'All' },
                  { id: '3pt', label: '3PT Shooting' },
                  { id: 'ft', label: 'Free Throws' },
                  { id: 'rim', label: 'Layups / Rim' },
                  { id: 'floater', label: 'Floaters' },
                  { id: 'mid', label: 'Form / Mid' }
                ]
                  .map(
                    (c) => `
                  <button class="pill-btn ${categoryFilter === c.id ? 'is-active' : ''}" data-action="builder-cat" data-cat="${c.id}">
                    ${c.label}
                  </button>
                `
                  )
                  .join('')}
              </div>

              <div class="miniset-list">
                ${
                  filteredMiniSets.length
                    ? filteredMiniSets
                        .map((ms) => {
                          const cat = App.SHOT_CATEGORIES[ms.category] || App.SHOT_CATEGORIES['3pt'];
                          const st = App.getMiniSetStats(ms, 1);
                          return `
                        <article class="miniset-card">
                          <div class="miniset-top">
                            <div class="miniset-title-wrap">
                              <span class="cat-badge" style="--cat-color:${cat.color}">${cat.badge}</span>
                              <h3>${escapeHtml(ms.name)}</h3>
                              ${ms.builtIn ? '' : '<span class="custom-tag">Custom</span>'}
                            </div>
                            <div class="miniset-card-actions">
                              <button class="icon-btn" title="Edit mini-set" data-action="edit-miniset" data-id="${ms.id}">✎</button>
                              <button class="icon-btn" title="Duplicate mini-set" data-action="duplicate-miniset" data-id="${ms.id}">⧉</button>
                              ${
                                ms.builtIn
                                  ? ''
                                  : `<button class="icon-btn is-danger" title="Delete custom mini-set" data-action="delete-miniset" data-id="${ms.id}">✕</button>`
                              }
                              <button class="btn btn-sm btn-primary" data-action="add-to-queue" data-id="${ms.id}">+ Add</button>
                            </div>
                          </div>

                          <p class="miniset-desc">${escapeHtml(ms.description)}</p>

                          <!-- Modular sequence pills (shows 3 self-toss + 1 relocation + 1 drive clearly!) -->
                          <div class="sequence-flow">
                            ${(ms.steps || [])
                              .map((step, i) => {
                                const sc = App.SHOT_CATEGORIES[step.shotCategory] || cat;
                                return `
                                  ${i > 0 ? '<span class="seq-plus">+</span>' : ''}
                                  <span class="seq-pill" style="--cat-color:${sc.color}">
                                    <strong>${step.reps}×</strong> ${escapeHtml(step.label)}
                                  </span>
                                `;
                              })
                              .join('')}
                          </div>

                          <div class="miniset-footer">
                            <span>Spots: <strong>${ms.spots.map(App.getZoneShort).join(' · ')}</strong></span>
                            <span>1 Round = <strong>${st.totalShots} shots</strong>${st.threeShots ? ` (${st.threeShots} 3PT)` : ''} · ~${st.estMinutes}m</span>
                          </div>
                        </article>
                      `;
                        })
                        .join('')
                    : `<p class="muted-empty">No mini-sets match that filter. Try another category or create a custom mini-set!</p>`
                }
              </div>
            </section>

            <!-- RIGHT: Today's Workout Queue -->
            <aside class="card queue-col">
              <div class="card-header">
                <div>
                  <h2>Today's Workout Queue</h2>
                  <p class="card-sub">Adjust rounds or order before hitting the court.</p>
                </div>
                ${
                  resolvedQueue.length
                    ? `<button class="btn btn-xs btn-ghost" data-action="clear-queue">Clear</button>`
                    : ''
                }
              </div>

              <div class="queue-title-field">
                <label for="workoutTitleInput">Workout Name</label>
                <input
                  id="workoutTitleInput"
                  type="text"
                  class="text-input"
                  value="${escapeHtml(state.workoutTitle)}"
                  placeholder="e.g., Morning 3PT + Counters"
                  data-action="workout-title-input"
                />
              </div>

              <div class="queue-summary-bar">
                <div class="q-stat">
                  <span>3PT Shots</span>
                  <strong class="text-orange">${totalThrees}</strong>
                </div>
                <div class="q-stat">
                  <span>Other</span>
                  <strong>${totalOther}</strong>
                </div>
                <div class="q-stat">
                  <span>Total</span>
                  <strong>${totalShots}</strong>
                </div>
                <div class="q-stat">
                  <span>Est. Time</span>
                  <strong>~${totalMins}m</strong>
                </div>
              </div>

              <div class="queue-list">
                ${
                  resolvedQueue.length
                    ? resolvedQueue
                        .map((item, idx) => {
                          const cat = App.SHOT_CATEGORIES[item.ms.category] || App.SHOT_CATEGORIES['3pt'];
                          return `
                        <div class="queue-item">
                          <div class="queue-order">${idx + 1}</div>
                          <div class="queue-body">
                            <div class="queue-name">
                              <span class="dot" style="background:${cat.color}"></span>
                              <strong>${escapeHtml(item.ms.name)}</strong>
                            </div>
                            <div class="queue-meta">
                              ${item.st.totalShots} shots${item.st.threeShots ? ` (${item.st.threeShots} 3PT)` : ''} · ${item.ms.spots.length} spot${item.ms.spots.length === 1 ? '' : 's'}
                            </div>
                          </div>
                          <div class="queue-controls">
                            <div class="round-stepper" title="Rounds">
                              <button class="step-btn" data-action="queue-round" data-id="${item.id}" data-delta="-1">−</button>
                              <span>${item.rounds}×</span>
                              <button class="step-btn" data-action="queue-round" data-id="${item.id}" data-delta="1">+</button>
                            </div>
                            <button class="icon-btn" title="Move up" data-action="queue-move" data-id="${item.id}" data-dir="-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
                            <button class="icon-btn" title="Move down" data-action="queue-move" data-id="${item.id}" data-dir="1" ${idx === resolvedQueue.length - 1 ? 'disabled' : ''}>↓</button>
                            <button class="icon-btn is-danger" title="Remove" data-action="queue-remove" data-id="${item.id}">✕</button>
                          </div>
                        </div>
                      `;
                        })
                        .join('')
                    : `
                  <div class="queue-empty">
                    <p>Your workout queue is empty.</p>
                    <p class="small">Add mini-sets from the library on the left or pick a Quick Template above.</p>
                  </div>
                `
                }
              </div>

              <div class="queue-footer-actions">
                <button class="btn btn-secondary btn-block" data-action="save-template" ${resolvedQueue.length ? '' : 'disabled'}>
                  Save Queue as Template
                </button>
                <button class="btn btn-primary btn-lg btn-block" data-action="start-workout" ${resolvedQueue.length ? '' : 'disabled'}>
                  🏀 Start Practice Session
                </button>
              </div>
            </aside>
          </div>
        </div>
      `;
    },

    /**
     * Render Modal HTML for creating or editing a custom modular mini-set
     */
    renderMiniSetModal(draft) {
      const isEdit = Boolean(draft.id);
      const selectedSpots = new Set(draft.spots || ['left-corner', 'left-wing', 'top-key', 'right-wing', 'right-corner']);
      const steps = draft.steps && draft.steps.length ? draft.steps : [
        { id: App.uid('st'), label: 'Stationary Self-Toss 3', shotCategory: '3pt', shotType: 'Stationary Self-Toss', reps: 3 }
      ];

      return `
        <div class="modal-backdrop" data-action="close-modal">
          <div class="modal-card modal-lg" role="dialog" aria-modal="true" aria-label="${isEdit ? 'Edit' : 'Create'} Mini-Set">
            <div class="modal-header">
              <h2>${isEdit ? 'Edit Mini-Set' : 'Create Modular Mini-Set'}</h2>
              <button class="icon-btn" data-action="close-modal">✕</button>
            </div>

            <form id="miniSetForm" class="modal-body">
              <input type="hidden" name="id" value="${escapeHtml(draft.id || '')}" />

              <div class="form-row-2">
                <div class="form-field">
                  <label>Mini-Set Name *</label>
                  <input type="text" name="name" class="text-input" required placeholder="e.g., Flare Screen 3s + Floater Counter" value="${escapeHtml(draft.name || '')}" />
                </div>
                <div class="form-field">
                  <label>Primary Category</label>
                  <select name="category" class="select-input">
                    ${Object.entries(App.SHOT_CATEGORIES)
                      .map(
                        ([key, val]) =>
                          `<option value="${key}" ${draft.category === key ? 'selected' : ''}>${val.label}</option>`
                      )
                      .join('')}
                  </select>
                </div>
              </div>

              <div class="form-row-2">
                <div class="form-field">
                  <label>Description</label>
                  <input type="text" name="description" class="text-input" placeholder="Short cue or purpose of this mini-set" value="${escapeHtml(draft.description || '')}" />
                </div>
                <div class="form-field">
                  <label>Est. Minutes per Round</label>
                  <input type="number" name="estMinutes" min="1" max="45" class="text-input" value="${Number(draft.estMinutes) || 5}" />
                </div>
              </div>

              <!-- Court Spots Selector -->
              <div class="form-field">
                <div class="label-row">
                  <label>Court Spots (sequence repeats at each selected spot)</label>
                  <div class="preset-mini-btns">
                    <button type="button" class="btn btn-xs btn-ghost" data-action="modal-spot-preset" data-preset="5-spot-arc">5-Spot 3PT</button>
                    <button type="button" class="btn btn-xs btn-ghost" data-action="modal-spot-preset" data-preset="corners-only">Corners</button>
                    <button type="button" class="btn btn-xs btn-ghost" data-action="modal-spot-preset" data-preset="wings-top">Wings+Top</button>
                    <button type="button" class="btn btn-xs btn-ghost" data-action="modal-spot-preset" data-preset="ft-only">FT</button>
                    <button type="button" class="btn btn-xs btn-ghost" data-action="modal-spot-preset" data-preset="rim-only">Rim</button>
                    <button type="button" class="btn btn-xs btn-ghost" data-action="modal-spot-preset" data-preset="lane-only">Lane</button>
                  </div>
                </div>
                <div class="spot-checkboxes">
                  ${App.ZONES.map(
                    (z) => `
                    <label class="spot-chip ${selectedSpots.has(z.id) ? 'is-checked' : ''}">
                      <input type="checkbox" name="spots" value="${z.id}" ${selectedSpots.has(z.id) ? 'checked' : ''} />
                      <span>${z.short} · ${z.label}</span>
                    </label>
                  `
                  ).join('')}
                </div>
              </div>

              <!-- Modular Sequence Steps -->
              <div class="form-field">
                <div class="label-row">
                  <label>Mini-Set Sequence Steps (per spot)</label>
                  <button type="button" class="btn btn-xs btn-secondary" data-action="modal-add-step">+ Add Step</button>
                </div>
                <p class="field-hint">Example: Step 1 = 3× Stationary Self-Toss 3 (3PT) + Step 2 = 1× Relocation 3 (3PT) + Step 3 = 1× Closeout Drive (RIM)</p>

                <div id="modalStepsContainer" class="steps-editor">
                  ${steps.map((s, idx) => App.BuilderView.renderStepRow(s, idx)).join('')}
                </div>
              </div>

              <div class="modal-footer">
                <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
                <button type="submit" class="btn btn-primary">${isEdit ? 'Save Changes' : 'Create Mini-Set'}</button>
              </div>
            </form>
          </div>
        </div>
      `;
    },

    renderStepRow(step, idx) {
      return `
        <div class="step-row" data-step-row>
          <span class="step-num">${idx + 1}</span>
          <input type="number" class="text-input step-reps" name="stepReps" min="1" max="50" value="${Number(step.reps) || 1}" title="Reps" required />
          <span class="step-x">×</span>
          <input type="text" class="text-input step-label" name="stepLabel" placeholder="Step name (e.g., Relocation 3)" value="${escapeHtml(step.label || '')}" required />
          <select class="select-input step-cat" name="stepCategory" title="Shot Category">
            ${Object.entries(App.SHOT_CATEGORIES)
              .map(([k, v]) => `<option value="${k}" ${step.shotCategory === k ? 'selected' : ''}>${v.badge}</option>`)
              .join('')}
          </select>
          <select class="select-input step-type" name="stepShotType" title="Shot Type">
            ${App.SHOT_TYPES.map((t) => `<option value="${escapeHtml(t)}" ${step.shotType === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
          </select>
          <button type="button" class="icon-btn is-danger" data-action="modal-remove-step" title="Remove step">✕</button>
        </div>
      `;
    }
  };
})(window);

/**
 * Main Application Shell, Router, Event Delegation, Modals, Keyboard Shortcuts & Toasts
 */
(function (global) {
  const App = (global.ArcLab = global.ArcLab || {});

  let currentView = 'dashboard'; // 'dashboard' | 'builder' | 'runner' | 'history'
  let activeModal = null; // null | { type: 'miniset', draft } | { type: 'goals' } | { type: 'addBlock' }
  let toastTimer = null;

  function showToast(msg, kind = 'info') {
    const el = document.getElementById('toastContainer');
    if (!el) return;
    el.innerHTML = `<div class="toast toast-${kind}">${msg}</div>`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.innerHTML = '';
    }, 3000);
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function render() {
    const state = App.Store.getState();

    // Update Nav active state & live badge
    document.querySelectorAll('[data-nav]').forEach((btn) => {
      const target = btn.getAttribute('data-nav');
      btn.classList.toggle('is-active', target === currentView);
    });
    const liveBadge = document.getElementById('navLiveDot');
    if (liveBadge) {
      liveBadge.style.display = state.activeSession ? 'inline-block' : 'none';
    }

    // Render Main View
    const root = document.getElementById('appRoot');
    if (!root) return;

    if (currentView === 'dashboard') {
      root.innerHTML = App.DashboardView.render(state);
    } else if (currentView === 'builder') {
      root.innerHTML = App.BuilderView.render(state);
    } else if (currentView === 'runner') {
      root.innerHTML = App.RunnerView.render(state);
    } else if (currentView === 'history') {
      root.innerHTML = App.HistoryView.render(state);
    }

    // Render Modal if active
    const modalRoot = document.getElementById('modalRoot');
    if (modalRoot) {
      if (!activeModal) {
        modalRoot.innerHTML = '';
      } else if (activeModal.type === 'miniset') {
        modalRoot.innerHTML = App.BuilderView.renderMiniSetModal(activeModal.draft);
      } else if (activeModal.type === 'goals') {
        modalRoot.innerHTML = App.HistoryView.renderGoalsModal(state);
      } else if (activeModal.type === 'addBlock') {
        modalRoot.innerHTML = App.RunnerView.renderAddBlockModal(state);
      }
    }
  }

  function navigate(view) {
    currentView = view;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function bindGlobalEvents() {
    // Top navigation clicks
    document.addEventListener('click', (e) => {
      const navBtn = e.target.closest('[data-nav]');
      if (navBtn) {
        navigate(navBtn.getAttribute('data-nav'));
        return;
      }

      // Close modal on backdrop click
      if (e.target.classList.contains('modal-backdrop')) {
        activeModal = null;
        render();
        return;
      }

      // Court zone click (Heatmap or Live override)
      const zoneEl = e.target.closest('.court-zone.is-clickable');
      if (zoneEl) {
        const zoneId = zoneEl.getAttribute('data-zone');
        if (currentView === 'dashboard') {
          App.DashboardView.filters.selectedZone =
            App.DashboardView.filters.selectedZone === zoneId ? null : zoneId;
          render();
        } else if (currentView === 'runner') {
          App.Store.setActiveOverrideZone(zoneId);
        }
        return;
      }

      const actionEl = e.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.getAttribute('data-action');

      switch (action) {
        case 'go-builder':
          navigate('builder');
          break;

        case 'go-runner':
          navigate('runner');
          break;

        case 'close-modal':
          activeModal = null;
          render();
          break;

        case 'open-goals-modal':
          activeModal = { type: 'goals' };
          render();
          break;

        case 'clear-samples':
          App.Store.clearSampleSessions();
          showToast('Sample practice sessions cleared.');
          break;

        case 'restore-samples':
          App.Store.restoreSampleSessions();
          showToast('Loaded sample practice week.');
          break;

        case 'add-weak-zone': {
          const z = actionEl.getAttribute('data-zone');
          const ms = App.Store.addWeakZoneFocusToQueue(z);
          showToast(`Added "${ms.name}" to your Workout Queue!`);
          navigate('builder');
          break;
        }

        // --- Builder actions ---
        case 'builder-cat':
          App.BuilderView.categoryFilter = actionEl.getAttribute('data-cat');
          render();
          break;

        case 'load-template': {
          const tplId = actionEl.getAttribute('data-id');
          App.Store.loadTemplate(tplId);
          showToast('Workout template loaded into queue.');
          break;
        }

        case 'add-to-queue': {
          const id = actionEl.getAttribute('data-id');
          const ms = App.Store.getMiniSetById(id);
          App.Store.addToQueue(id, 1);
          if (ms) showToast(`Added "${ms.name}" to workout.`);
          break;
        }

        case 'queue-round':
          App.Store.updateQueueRounds(
            actionEl.getAttribute('data-id'),
            Number(actionEl.getAttribute('data-delta'))
          );
          break;

        case 'queue-move':
          App.Store.moveQueueItem(
            actionEl.getAttribute('data-id'),
            Number(actionEl.getAttribute('data-dir'))
          );
          break;

        case 'queue-remove':
          App.Store.removeFromQueue(actionEl.getAttribute('data-id'));
          break;

        case 'clear-queue':
          App.Store.clearQueue();
          break;

        case 'save-template': {
          const state = App.Store.getState();
          const name = window.prompt('Save this workout queue as a reusable template:', state.workoutTitle || 'My 3PT Workout');
          if (name && name.trim()) {
            App.Store.saveCurrentAsTemplate(name.trim());
            showToast(`Saved template "${name.trim()}"!`);
          }
          break;
        }

        case 'start-workout': {
          const s = App.Store.startWorkoutFromQueue();
          if (s) {
            App.RunnerView.inputMode = 'tap';
            navigate('runner');
            showToast('Practice started — lock in!');
          }
          break;
        }

        // --- Mini-Set CRUD & Modal ---
        case 'open-miniset-modal':
          activeModal = {
            type: 'miniset',
            draft: {
              name: '',
              category: '3pt',
              description: '',
              estMinutes: 5,
              spots: ['left-corner', 'left-wing', 'top-key', 'right-wing', 'right-corner'],
              steps: [
                { id: App.uid('st'), label: 'Stationary Self-Toss 3', shotCategory: '3pt', shotType: 'Stationary Self-Toss', reps: 3 },
                { id: App.uid('st'), label: 'Relocation 3', shotCategory: '3pt', shotType: 'Relocation 3', reps: 1 },
                { id: App.uid('st'), label: 'Closeout Drive', shotCategory: 'rim', shotType: 'Closeout Drive', reps: 1 }
              ]
            }
          };
          render();
          break;

        case 'edit-miniset': {
          const orig = App.Store.getMiniSetById(actionEl.getAttribute('data-id'));
          if (orig) {
            activeModal = { type: 'miniset', draft: JSON.parse(JSON.stringify(orig)) };
            render();
          }
          break;
        }

        case 'duplicate-miniset': {
          const copy = App.Store.duplicateMiniSet(actionEl.getAttribute('data-id'));
          if (copy) showToast(`Duplicated "${copy.name}".`);
          break;
        }

        case 'delete-miniset': {
          const id = actionEl.getAttribute('data-id');
          if (window.confirm('Delete this custom mini-set?')) {
            App.Store.deleteMiniSet(id);
            showToast('Custom mini-set deleted.');
          }
          break;
        }

        case 'modal-spot-preset': {
          const presetKey = actionEl.getAttribute('data-preset');
          const preset = App.SPOT_PRESETS[presetKey];
          if (!preset) return;
          const set = new Set(preset.spots);
          document.querySelectorAll('#miniSetForm input[name="spots"]').forEach((cb) => {
            cb.checked = set.has(cb.value);
            cb.closest('.spot-chip')?.classList.toggle('is-checked', cb.checked);
          });
          break;
        }

        case 'modal-add-step': {
          const container = document.getElementById('modalStepsContainer');
          if (!container) return;
          const idx = container.querySelectorAll('[data-step-row]').length;
          const wrapper = document.createElement('div');
          wrapper.innerHTML = App.BuilderView.renderStepRow(
            { id: App.uid('st'), label: '', shotCategory: '3pt', shotType: 'Catch & Shoot', reps: 1 },
            idx
          );
          container.appendChild(wrapper.firstElementChild);
          break;
        }

        case 'modal-remove-step': {
          const container = document.getElementById('modalStepsContainer');
          if (!container) return;
          const rows = container.querySelectorAll('[data-step-row]');
          if (rows.length <= 1) {
            showToast('A mini-set needs at least one step.', 'warn');
            return;
          }
          actionEl.closest('[data-step-row]')?.remove();
          container.querySelectorAll('[data-step-row]').forEach((row, i) => {
            const num = row.querySelector('.step-num');
            if (num) num.textContent = i + 1;
          });
          break;
        }

        // --- Live Runner actions ---
        case 'select-block':
          App.Store.selectActiveBlock(Number(actionEl.getAttribute('data-index')));
          break;

        case 'runner-mode':
          App.RunnerView.inputMode = actionEl.getAttribute('data-mode');
          render();
          break;

        case 'log-make': {
          const res = App.Store.logShot(true);
          if (res && res.blockCompleted) showToast(`Completed "${res.blockName}"!`, 'success');
          break;
        }

        case 'log-miss': {
          const res = App.Store.logShot(false);
          if (res && res.blockCompleted) showToast(`Completed "${res.blockName}"!`, 'success');
          break;
        }

        case 'undo-shot':
          App.Store.undoLastShot();
          break;

        case 'clear-zone-override':
          App.Store.setActiveOverrideZone(null);
          break;

        case 'toggle-cue':
          App.Store.toggleActiveCue(actionEl.getAttribute('data-cue'));
          break;

        case 'open-add-block-modal':
          activeModal = { type: 'addBlock' };
          render();
          break;

        case 'add-live-block': {
          const id = actionEl.getAttribute('data-id');
          const ms = App.Store.getMiniSetById(id);
          App.Store.addMiniSetToActiveSession(id, 1);
          activeModal = null;
          render();
          if (ms) showToast(`Added "${ms.name}" to active workout!`);
          break;
        }

        case 'finish-session': {
          const done = App.Store.finishActiveSession();
          if (done) {
            App.HistoryView.expandedId = done.id;
            showToast('Workout saved! 3PT stats updated.', 'success');
            navigate('dashboard');
          }
          break;
        }

        case 'discard-session':
          if (window.confirm('Discard this live workout without saving?')) {
            App.Store.discardActiveSession();
            navigate('builder');
          }
          break;

        // --- History & Export ---
        case 'toggle-session-detail': {
          const id = actionEl.getAttribute('data-id');
          App.HistoryView.expandedId = App.HistoryView.expandedId === id ? null : id;
          render();
          break;
        }

        case 'delete-session': {
          const id = actionEl.getAttribute('data-id');
          if (window.confirm('Delete this logged workout permanently?')) {
            App.Store.deleteSession(id);
            showToast('Workout deleted.');
          }
          break;
        }

        case 'export-json':
          downloadFile(
            `arclab-3pt-backup-${new Date().toISOString().slice(0, 10)}.json`,
            App.Store.exportJSON(),
            'application/json'
          );
          showToast('Exported JSON backup.');
          break;

        case 'export-csv':
          downloadFile(
            `arclab-3pt-shots-${new Date().toISOString().slice(0, 10)}.csv`,
            App.Store.exportCSV(),
            'text/csv'
          );
          showToast('Exported shot-by-shot CSV.');
          break;
      }
    });

    // Change & Input events
    document.addEventListener('change', (e) => {
      const target = e.target;
      const action = target.getAttribute('data-action');

      if (target.name === 'spots' && target.closest('#miniSetForm')) {
        target.closest('.spot-chip')?.classList.toggle('is-checked', target.checked);
        return;
      }

      if (action === 'dash-filter-days') {
        App.DashboardView.filters.days = target.value;
        render();
      } else if (action === 'dash-filter-type') {
        App.DashboardView.filters.shotType = target.value;
        render();
      } else if (action === 'import-json') {
        const file = target.files && target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            App.Store.importJSON(reader.result);
            showToast('Imported practice data successfully!', 'success');
          } catch (err) {
            showToast(`Import failed: ${err.message}`, 'warn');
          }
        };
        reader.readAsText(file);
      }
    });

    document.addEventListener('input', (e) => {
      const target = e.target;
      const action = target.getAttribute('data-action');
      if (action === 'builder-search') {
        const pos = target.selectionStart;
        App.BuilderView.searchQuery = target.value;
        render();
        const fresh = document.querySelector('[data-action="builder-search"]');
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(pos, pos);
        }
      } else if (action === 'workout-title-input') {
        App.Store.getState().workoutTitle = target.value;
        // save quietly without re-rendering input
        try {
          localStorage.setItem('arclab_3pt_tracker_v1', JSON.stringify(App.Store.getState()));
        } catch (_) {}
      } else if (action === 'session-notes') {
        App.Store.setActiveNotes(target.value);
      }
    });

    // Form Submissions (Mini-Set Builder, Batch Log, Goals)
    document.addEventListener('submit', (e) => {
      const form = e.target;

      if (form.id === 'miniSetForm') {
        e.preventDefault();
        const fd = new FormData(form);
        const spots = fd.getAll('spots');
        if (!spots.length) {
          showToast('Pick at least one court spot for this mini-set.', 'warn');
          return;
        }
        const rows = form.querySelectorAll('[data-step-row]');
        const steps = Array.from(rows).map((row) => ({
          id: App.uid('st'),
          reps: Math.max(1, Number(row.querySelector('[name="stepReps"]').value) || 1),
          label: row.querySelector('[name="stepLabel"]').value.trim() || 'Shot',
          shotCategory: row.querySelector('[name="stepCategory"]').value,
          shotType: row.querySelector('[name="stepShotType"]').value
        }));

        const payload = {
          id: fd.get('id') || App.uid('ms-custom'),
          name: String(fd.get('name') || '').trim(),
          category: fd.get('category') || '3pt',
          focusTag: 'Custom',
          description: String(fd.get('description') || '').trim() || 'Custom modular mini-set.',
          estMinutes: Math.max(1, Number(fd.get('estMinutes')) || 5),
          spots,
          steps
        };

        App.Store.saveMiniSet(payload);
        activeModal = null;
        render();
        showToast(`Saved mini-set "${payload.name}"!`, 'success');
      } else if (form.id === 'batchLogForm') {
        e.preventDefault();
        const fd = new FormData(form);
        const makes = Number(fd.get('makes'));
        const attempts = Number(fd.get('attempts'));
        if (makes > attempts) {
          showToast('Makes cannot exceed attempts.', 'warn');
          return;
        }
        App.Store.logBatchForCurrentBlock(makes, attempts);
        showToast(`Logged ${makes}/${attempts} shots!`, 'success');
      } else if (form.id === 'goalsForm') {
        e.preventDefault();
        const fd = new FormData(form);
        App.Store.updateGoals({
          goalThreePct: Number(fd.get('goalThreePct')),
          weeklyThreeTarget: Number(fd.get('weeklyThreeTarget'))
        });
        activeModal = null;
        render();
        showToast('Practice goals updated!', 'success');
      }
    });

    // Keyboard shortcuts in Live Practice Runner
    document.addEventListener('keydown', (e) => {
      if (activeModal) {
        if (e.key === 'Escape') {
          activeModal = null;
          render();
        }
        return;
      }
      if (currentView !== 'runner' || App.RunnerView.inputMode !== 'tap') return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!App.Store.getState().activeSession) return;

      const k = e.key.toLowerCase();
      if (k === 'm' || k === '1' || e.code === 'Space') {
        e.preventDefault();
        const res = App.Store.logShot(true);
        if (res && res.blockCompleted) showToast(`Completed "${res.blockName}"!`, 'success');
      } else if (k === 'x' || k === '0') {
        e.preventDefault();
        const res = App.Store.logShot(false);
        if (res && res.blockCompleted) showToast(`Completed "${res.blockName}"!`, 'success');
      } else if (k === 'z') {
        e.preventDefault();
        App.Store.undoLastShot();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    App.Store.subscribe(render);
    bindGlobalEvents();
    render();
  });
})(window);

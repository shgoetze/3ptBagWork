/**
 * State Store & 3-Point Analytics Engine
 * Persists custom mini-sets, workout templates, queued workout, active session, and history in localStorage.
 */
(function (global) {
  const App = (global.ArcLab = global.ArcLab || {});
  const STORAGE_KEY = 'arclab_3pt_tracker_v1';

  function uid(prefix = 'id') {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getDefaultState() {
    return {
      version: 1,
      goalThreePct: 45,
      weeklyThreeTarget: 200,
      miniSets: deepClone(App.DEFAULT_MINI_SETS),
      templates: deepClone(App.DEFAULT_TEMPLATES),
      // Current workout builder queue: [{ id, miniSetId, rounds }]
      workoutQueue: [
        { id: uid('q'), miniSetId: 'ms-spot-up-self-toss', rounds: 1 },
        { id: uid('q'), miniSetId: 'ms-shooting-counters', rounds: 1 },
        { id: uid('q'), miniSetId: 'ms-free-throws', rounds: 1 }
      ],
      workoutTitle: '3-Point Practice',
      sessions: App.createSampleSessions(),
      // Active live session (null if none running)
      activeSession: null
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return getDefaultState();
      const defaults = getDefaultState();
      return {
        ...defaults,
        ...parsed,
        miniSets: Array.isArray(parsed.miniSets) && parsed.miniSets.length ? parsed.miniSets : defaults.miniSets,
        templates: Array.isArray(parsed.templates) ? parsed.templates : defaults.templates,
        workoutQueue: Array.isArray(parsed.workoutQueue) ? parsed.workoutQueue : defaults.workoutQueue,
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : []
      };
    } catch (e) {
      console.warn('Failed to load state, resetting to defaults:', e);
      return getDefaultState();
    }
  }

  let state = loadState();
  const listeners = new Set();

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('localStorage save failed:', e);
    }
  }

  function notify() {
    save();
    listeners.forEach((fn) => fn(state));
  }

  /**
   * Expand a mini-set + rounds into an ordered array of planned shot slots
   * so the Live Runner can step through Spot -> Step -> Rep seamlessly.
   */
  function expandMiniSetPlan(miniSet, rounds) {
    const spots = miniSet.spots && miniSet.spots.length ? miniSet.spots : ['top-key'];
    const plan = [];
    for (let r = 1; r <= rounds; r++) {
      spots.forEach((spot, spotIdx) => {
        (miniSet.steps || []).forEach((step, stepIdx) => {
          const reps = Math.max(1, Number(step.reps) || 1);
          for (let rep = 1; rep <= reps; rep++) {
            plan.push({
              round: r,
              totalRounds: rounds,
              spotIndex: spotIdx,
              totalSpots: spots.length,
              zone: spot,
              stepIndex: stepIdx,
              totalSteps: miniSet.steps.length,
              stepLabel: step.label,
              shotCategory: step.shotCategory || '3pt',
              shotType: step.shotType || 'Catch & Shoot',
              repInStep: rep,
              repsInStep: reps
            });
          }
        });
      });
    }
    return plan;
  }

  const Store = {
    getState() {
      return state;
    },

    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },

    // --- Settings / Goals ---
    updateGoals({ goalThreePct, weeklyThreeTarget }) {
      if (typeof goalThreePct === 'number' && !Number.isNaN(goalThreePct)) {
        state.goalThreePct = Math.min(90, Math.max(15, Math.round(goalThreePct)));
      }
      if (typeof weeklyThreeTarget === 'number' && !Number.isNaN(weeklyThreeTarget)) {
        state.weeklyThreeTarget = Math.min(2000, Math.max(25, Math.round(weeklyThreeTarget)));
      }
      notify();
    },

    // --- Mini-Set Library CRUD ---
    getMiniSetById(id) {
      return state.miniSets.find((m) => m.id === id) || null;
    },

    saveMiniSet(miniSet) {
      const idx = state.miniSets.findIndex((m) => m.id === miniSet.id);
      if (idx >= 0) {
        state.miniSets[idx] = { ...state.miniSets[idx], ...miniSet };
      } else {
        state.miniSets.push({
          ...miniSet,
          id: miniSet.id || uid('ms-custom'),
          builtIn: false
        });
      }
      notify();
    },

    deleteMiniSet(id) {
      state.miniSets = state.miniSets.filter((m) => m.id !== id);
      state.workoutQueue = state.workoutQueue.filter((q) => q.miniSetId !== id);
      notify();
    },

    duplicateMiniSet(id) {
      const orig = Store.getMiniSetById(id);
      if (!orig) return null;
      const copy = deepClone(orig);
      copy.id = uid('ms-custom');
      copy.name = `${orig.name} (Copy)`;
      copy.builtIn = false;
      state.miniSets.push(copy);
      notify();
      return copy;
    },

    // --- Workout Queue Composer ---
    setWorkoutTitle(title) {
      state.workoutTitle = title;
      notify();
    },

    addToQueue(miniSetId, rounds = 1) {
      if (!Store.getMiniSetById(miniSetId)) return;
      state.workoutQueue.push({
        id: uid('q'),
        miniSetId,
        rounds: Math.max(1, rounds)
      });
      notify();
    },

    removeFromQueue(queueItemId) {
      state.workoutQueue = state.workoutQueue.filter((q) => q.id !== queueItemId);
      notify();
    },

    updateQueueRounds(queueItemId, delta) {
      const item = state.workoutQueue.find((q) => q.id === queueItemId);
      if (!item) return;
      item.rounds = Math.min(10, Math.max(1, item.rounds + delta));
      notify();
    },

    moveQueueItem(queueItemId, direction) {
      const idx = state.workoutQueue.findIndex((q) => q.id === queueItemId);
      if (idx < 0) return;
      const target = idx + direction;
      if (target < 0 || target >= state.workoutQueue.length) return;
      const [moved] = state.workoutQueue.splice(idx, 1);
      state.workoutQueue.splice(target, 0, moved);
      notify();
    },

    clearQueue() {
      state.workoutQueue = [];
      notify();
    },

    loadTemplate(templateId) {
      const tpl = state.templates.find((t) => t.id === templateId);
      if (!tpl) return;
      state.workoutTitle = tpl.name;
      state.workoutQueue = tpl.items
        .filter((it) => Store.getMiniSetById(it.miniSetId))
        .map((it) => ({
          id: uid('q'),
          miniSetId: it.miniSetId,
          rounds: it.rounds || 1
        }));
      notify();
    },

    saveCurrentAsTemplate(name, description = '') {
      if (!state.workoutQueue.length || !name.trim()) return null;
      const tpl = {
        id: uid('tpl'),
        name: name.trim(),
        description: description.trim() || `${state.workoutQueue.length} mini-sets`,
        items: state.workoutQueue.map((q) => ({ miniSetId: q.miniSetId, rounds: q.rounds }))
      };
      state.templates.push(tpl);
      notify();
      return tpl;
    },

    deleteTemplate(templateId) {
      state.templates = state.templates.filter((t) => t.id !== templateId);
      notify();
    },

    /**
     * Create a targeted 3PT mini-set focused on a specific weak zone and add it to the queue
     */
    addWeakZoneFocusToQueue(zoneId) {
      const zoneLabel = App.getZoneLabel(zoneId);
      const customId = `ms-focus-${zoneId}`;
      let ms = Store.getMiniSetById(customId);
      if (!ms) {
        ms = {
          id: customId,
          name: `${zoneLabel} 3PT Focus`,
          category: '3pt',
          focusTag: 'Weak Zone Fix',
          description: `Targeted high-rep block from ${zoneLabel}: 5 stationary self-toss 3s, 3 relocation 3s, and 2 off-dribble 3s.`,
          estMinutes: 5,
          spots: [zoneId],
          steps: [
            { id: 'st-1', label: 'Stationary Self-Toss 3', shotCategory: '3pt', shotType: 'Stationary Self-Toss', reps: 5 },
            { id: 'st-2', label: 'Relocation 3', shotCategory: '3pt', shotType: 'Relocation 3', reps: 3 },
            { id: 'st-3', label: 'Off-Dribble 3', shotCategory: '3pt', shotType: 'Off-Dribble 3', reps: 2 }
          ],
          builtIn: false
        };
        state.miniSets.push(ms);
      }
      state.workoutQueue.push({ id: uid('q'), miniSetId: ms.id, rounds: 1 });
      notify();
      return ms;
    },

    // --- Active Practice Session (Court Runner) ---
    startWorkoutFromQueue() {
      if (!state.workoutQueue.length) return null;
      const blocks = state.workoutQueue
        .map((q) => {
          const ms = Store.getMiniSetById(q.miniSetId);
          if (!ms) return null;
          return {
            id: uid('blk'),
            miniSetId: ms.id,
            name: ms.name,
            category: ms.category,
            rounds: q.rounds,
            spots: deepClone(ms.spots),
            steps: deepClone(ms.steps),
            plan: expandMiniSetPlan(ms, q.rounds),
            shots: [] // logged shots: { zone, shotCategory, shotType, stepLabel, made, timestamp }
          };
        })
        .filter(Boolean);

      if (!blocks.length) return null;

      state.activeSession = {
        id: uid('sess'),
        title: (state.workoutTitle || '3-Point Practice').trim(),
        startedAt: new Date().toISOString(),
        currentBlockIndex: 0,
        overrideZone: null,
        cues: [],
        notes: '',
        blocks
      };
      notify();
      return state.activeSession;
    },

    addMiniSetToActiveSession(miniSetId, rounds = 1) {
      if (!state.activeSession) return;
      const ms = Store.getMiniSetById(miniSetId);
      if (!ms) return;
      state.activeSession.blocks.push({
        id: uid('blk'),
        miniSetId: ms.id,
        name: ms.name,
        category: ms.category,
        rounds,
        spots: deepClone(ms.spots),
        steps: deepClone(ms.steps),
        plan: expandMiniSetPlan(ms, rounds),
        shots: []
      });
      notify();
    },

    selectActiveBlock(blockIndex) {
      if (!state.activeSession) return;
      if (blockIndex < 0 || blockIndex >= state.activeSession.blocks.length) return;
      state.activeSession.currentBlockIndex = blockIndex;
      state.activeSession.overrideZone = null;
      notify();
    },

    setActiveOverrideZone(zoneId) {
      if (!state.activeSession) return;
      state.activeSession.overrideZone = state.activeSession.overrideZone === zoneId ? null : zoneId;
      notify();
    },

    getCurrentPlannedSlot(session = state.activeSession) {
      if (!session) return null;
      const block = session.blocks[session.currentBlockIndex];
      if (!block) return null;
      const idx = block.shots.length;
      if (idx < block.plan.length) {
        return { slot: block.plan[idx], isExtra: false, block, index: idx };
      }
      // Bonus/extra shot beyond planned target repeats the last slot's metadata
      const last = block.plan[block.plan.length - 1] || {
        round: block.rounds,
        totalRounds: block.rounds,
        zone: 'top-key',
        stepLabel: block.name,
        shotCategory: block.category || '3pt',
        shotType: 'Catch & Shoot',
        repInStep: 1,
        repsInStep: 1
      };
      return { slot: last, isExtra: true, block, index: idx };
    },

    logShot(made) {
      const sess = state.activeSession;
      if (!sess) return null;
      const info = Store.getCurrentPlannedSlot(sess);
      if (!info) return null;
      const { slot, block } = info;
      const zone = sess.overrideZone || slot.zone;
      block.shots.push({
        zone,
        shotCategory: slot.shotCategory,
        shotType: slot.shotType,
        stepLabel: slot.stepLabel,
        made: Boolean(made),
        timestamp: Date.now()
      });

      // Auto-advance to next incomplete block if this block just reached exact planned count
      let blockCompleted = false;
      if (block.shots.length === block.plan.length) {
        blockCompleted = true;
        const nextIdx = sess.blocks.findIndex((b, i) => i > sess.currentBlockIndex && b.shots.length < b.plan.length);
        if (nextIdx >= 0) {
          sess.currentBlockIndex = nextIdx;
          sess.overrideZone = null;
        }
      }
      notify();
      return { blockCompleted, blockName: block.name };
    },

    /**
     * Quick Batch Log for the current step or remaining reps of the current block
     */
    logBatchForCurrentBlock(makes, attempts, customZone = null) {
      const sess = state.activeSession;
      if (!sess) return;
      const a = Math.max(0, Math.min(200, Math.round(Number(attempts) || 0)));
      const m = Math.max(0, Math.min(a, Math.round(Number(makes) || 0)));
      if (a === 0) return;

      const block = sess.blocks[sess.currentBlockIndex];
      if (!block) return;

      const startIdx = block.shots.length;
      const misses = a - m;
      let mLeft = m;
      let xLeft = misses;

      for (let i = 0; i < a; i++) {
        const planSlot = block.plan[startIdx + i] || block.plan[block.plan.length - 1] || {
          zone: 'top-key',
          shotCategory: block.category || '3pt',
          shotType: 'Catch & Shoot',
          stepLabel: block.name
        };
        let made = false;
        if (mLeft > 0 && xLeft > 0) {
          made = i % 2 === 0 ? mLeft >= xLeft : mLeft > xLeft;
          if (!made && mLeft > 0 && i === a - 1) made = true;
        } else {
          made = mLeft > 0;
        }
        if (made) mLeft--;
        else xLeft--;

        block.shots.push({
          zone: customZone || sess.overrideZone || planSlot.zone,
          shotCategory: planSlot.shotCategory,
          shotType: planSlot.shotType,
          stepLabel: planSlot.stepLabel,
          made,
          timestamp: Date.now()
        });
      }

      if (block.shots.length >= block.plan.length) {
        const nextIdx = sess.blocks.findIndex((b, i) => i > sess.currentBlockIndex && b.shots.length < b.plan.length);
        if (nextIdx >= 0) {
          sess.currentBlockIndex = nextIdx;
          sess.overrideZone = null;
        }
      }
      notify();
    },

    undoLastShot() {
      const sess = state.activeSession;
      if (!sess) return false;
      const cur = sess.blocks[sess.currentBlockIndex];
      if (cur && cur.shots.length > 0) {
        cur.shots.pop();
        notify();
        return true;
      }
      // Otherwise look backwards for the most recent shot in any previous block
      for (let i = sess.blocks.length - 1; i >= 0; i--) {
        if (sess.blocks[i].shots.length > 0) {
          sess.blocks[i].shots.pop();
          sess.currentBlockIndex = i;
          notify();
          return true;
        }
      }
      return false;
    },

    toggleActiveCue(cue) {
      if (!state.activeSession) return;
      const idx = state.activeSession.cues.indexOf(cue);
      if (idx >= 0) state.activeSession.cues.splice(idx, 1);
      else state.activeSession.cues.push(cue);
      notify();
    },

    setActiveNotes(notes) {
      if (!state.activeSession) return;
      state.activeSession.notes = notes;
      save(); // silent save while typing
    },

    finishActiveSession() {
      const sess = state.activeSession;
      if (!sess) return null;
      const totalLogged = sess.blocks.reduce((acc, b) => acc + b.shots.length, 0);
      if (totalLogged === 0) return null;

      const started = new Date(sess.startedAt).getTime();
      const durationMin = Math.max(1, Math.round((Date.now() - started) / 60000));

      const completed = {
        id: sess.id,
        isSample: false,
        date: new Date().toISOString(),
        title: sess.title,
        durationMin,
        cues: [...sess.cues],
        notes: sess.notes.trim(),
        blocks: sess.blocks
          .filter((b) => b.shots.length > 0)
          .map((b) => ({
            miniSetId: b.miniSetId,
            name: b.name,
            rounds: b.rounds,
            shots: b.shots.map((s) => ({
              zone: s.zone,
              shotCategory: s.shotCategory,
              shotType: s.shotType,
              stepLabel: s.stepLabel,
              made: s.made
            }))
          }))
      };

      state.sessions.unshift(completed);
      state.activeSession = null;
      notify();
      return completed;
    },

    discardActiveSession() {
      state.activeSession = null;
      notify();
    },

    // --- History Management & Data Portability ---
    deleteSession(sessionId) {
      state.sessions = state.sessions.filter((s) => s.id !== sessionId);
      notify();
    },

    clearSampleSessions() {
      state.sessions = state.sessions.filter((s) => !s.isSample);
      notify();
    },

    restoreSampleSessions() {
      const existingIds = new Set(state.sessions.map((s) => s.id));
      const samples = App.createSampleSessions().filter((s) => !existingIds.has(s.id));
      state.sessions = [...state.sessions, ...samples].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
      notify();
    },

    exportJSON() {
      return JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          app: 'ArcLab 3PT Practice Tracker',
          version: state.version,
          goalThreePct: state.goalThreePct,
          weeklyThreeTarget: state.weeklyThreeTarget,
          miniSets: state.miniSets,
          templates: state.templates,
          sessions: state.sessions
        },
        null,
        2
      );
    },

    exportCSV() {
      const rows = [['Date', 'Workout', 'MiniSet', 'Zone', 'Category', 'ShotType', 'Step', 'Result']];
      state.sessions.forEach((sess) => {
        (sess.blocks || []).forEach((blk) => {
          (blk.shots || []).forEach((sh) => {
            rows.push([
              sess.date,
              `"${(sess.title || '').replace(/"/g, '""')}"`,
              `"${(blk.name || '').replace(/"/g, '""')}"`,
              App.getZoneLabel(sh.zone),
              sh.shotCategory,
              `"${(sh.shotType || '').replace(/"/g, '""')}"`,
              `"${(sh.stepLabel || '').replace(/"/g, '""')}"`,
              sh.made ? 'MAKE' : 'MISS'
            ]);
          });
        });
      });
      return rows.map((r) => r.join(',')).join('\n');
    },

    importJSON(rawText) {
      const parsed = JSON.parse(rawText);
      if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON file');
      if (Array.isArray(parsed.miniSets) && parsed.miniSets.length) state.miniSets = parsed.miniSets;
      if (Array.isArray(parsed.templates)) state.templates = parsed.templates;
      if (Array.isArray(parsed.sessions)) state.sessions = parsed.sessions;
      if (typeof parsed.goalThreePct === 'number') state.goalThreePct = parsed.goalThreePct;
      if (typeof parsed.weeklyThreeTarget === 'number') state.weeklyThreeTarget = parsed.weeklyThreeTarget;
      notify();
    }
  };

  // --- Analytics Engine ---
  const Analytics = {
    getAllShots(sessions) {
      const out = [];
      (sessions || []).forEach((sess) => {
        (sess.blocks || []).forEach((blk) => {
          (blk.shots || []).forEach((sh) => {
            out.push({
              ...sh,
              sessionId: sess.id,
              sessionDate: sess.date,
              miniSetName: blk.name,
              miniSetId: blk.miniSetId
            });
          });
        });
      });
      return out;
    },

    filterSessionsByDays(sessions, days) {
      if (!days || days === 'all') return sessions || [];
      const cutoff = Date.now() - Number(days) * 86400000;
      return (sessions || []).filter((s) => new Date(s.date).getTime() >= cutoff);
    },

    computeSessionSummary(sess) {
      let totalMakes = 0;
      let totalAttempts = 0;
      let threeMakes = 0;
      let threeAttempts = 0;
      let bestThreeStreak = 0;
      let curThreeStreak = 0;

      (sess.blocks || []).forEach((blk) => {
        (blk.shots || []).forEach((sh) => {
          totalAttempts++;
          if (sh.made) totalMakes++;
          if (sh.shotCategory === '3pt') {
            threeAttempts++;
            if (sh.made) {
              threeMakes++;
              curThreeStreak++;
              if (curThreeStreak > bestThreeStreak) bestThreeStreak = curThreeStreak;
            } else {
              curThreeStreak = 0;
            }
          }
        });
      });

      return {
        totalMakes,
        totalAttempts,
        totalPct: totalAttempts ? (totalMakes / totalAttempts) * 100 : 0,
        threeMakes,
        threeAttempts,
        threePct: threeAttempts ? (threeMakes / threeAttempts) * 100 : 0,
        bestThreeStreak
      };
    },

    computeDashboard(sessions, { days = 'all', shotType = 'all' } = {}) {
      const filteredSessions = Analytics.filterSessionsByDays(sessions, days);
      const allShots = Analytics.getAllShots(filteredSessions);

      const threeShotsAll = allShots.filter((s) => s.shotCategory === '3pt');
      const threeShotsFiltered =
        shotType === 'all' ? threeShotsAll : threeShotsAll.filter((s) => s.shotType === shotType);

      // 5-Zone 3PT Breakdown
      const zones = {};
      App.THREE_ZONES.forEach((z) => {
        zones[z.id] = { id: z.id, label: z.label, short: z.short, makes: 0, attempts: 0, pct: null };
      });
      threeShotsFiltered.forEach((sh) => {
        if (zones[sh.zone]) {
          zones[sh.zone].attempts++;
          if (sh.made) zones[sh.zone].makes++;
        }
      });
      Object.values(zones).forEach((z) => {
        z.pct = z.attempts > 0 ? (z.makes / z.attempts) * 100 : null;
      });

      // Best & Weakest 3PT Zone (minimum 3 attempts to qualify, or any attempts if none >= 3)
      const activeZones = Object.values(zones).filter((z) => z.attempts > 0);
      const qualified = activeZones.filter((z) => z.attempts >= 3);
      const pool = qualified.length ? qualified : activeZones;
      let weakestZone = null;
      let strongestZone = null;
      if (pool.length) {
        const sorted = [...pool].sort((a, b) => a.pct - b.pct);
        weakestZone = sorted[0];
        strongestZone = sorted[sorted.length - 1];
      }

      // Overall 3PT KPIs
      const threeMakes = threeShotsFiltered.reduce((a, s) => a + (s.made ? 1 : 0), 0);
      const threeAttempts = threeShotsFiltered.length;
      const threePct = threeAttempts ? (threeMakes / threeAttempts) * 100 : null;

      // Best 3PT Make Streak across sessions
      let bestStreak = 0;
      filteredSessions.forEach((s) => {
        const sum = Analytics.computeSessionSummary(s);
        if (sum.bestThreeStreak > bestStreak) bestStreak = sum.bestThreeStreak;
      });

      // Weekly 3PT Volume (last 7 days regardless of filter)
      const last7 = Analytics.filterSessionsByDays(sessions, 7);
      const last7Shots = Analytics.getAllShots(last7).filter((s) => s.shotCategory === '3pt');
      const weeklyThreeAttempts = last7Shots.length;
      const weeklyThreeMakes = last7Shots.filter((s) => s.made).length;

      // Shot Type Splits (3PT types + supporting skills)
      const typeMap = {};
      allShots.forEach((sh) => {
        const key = `${sh.shotCategory}::${sh.shotType}`;
        if (!typeMap[key]) {
          typeMap[key] = {
            shotCategory: sh.shotCategory,
            shotType: sh.shotType,
            makes: 0,
            attempts: 0
          };
        }
        typeMap[key].attempts++;
        if (sh.made) typeMap[key].makes++;
      });
      const shotTypeSplits = Object.values(typeMap)
        .map((t) => ({ ...t, pct: t.attempts ? (t.makes / t.attempts) * 100 : 0 }))
        .sort((a, b) => {
          if (a.shotCategory === '3pt' && b.shotCategory !== '3pt') return -1;
          if (a.shotCategory !== '3pt' && b.shotCategory === '3pt') return 1;
          return b.attempts - a.attempts;
        });

      // Trend series (chronological sessions with >= 1 3PT attempt)
      const trend = [...filteredSessions]
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .map((s) => {
          const sum = Analytics.computeSessionSummary(s);
          return {
            id: s.id,
            date: s.date,
            title: s.title,
            threeMakes: sum.threeMakes,
            threeAttempts: sum.threeAttempts,
            threePct: sum.threePct
          };
        })
        .filter((t) => t.threeAttempts > 0);

      // Mechanics Cue Correlation
      const cueMap = {};
      filteredSessions.forEach((s) => {
        const sum = Analytics.computeSessionSummary(s);
        if (!sum.threeAttempts) return;
        (s.cues || []).forEach((cue) => {
          if (!cueMap[cue]) cueMap[cue] = { cue, makes: 0, attempts: 0, sessions: 0 };
          cueMap[cue].makes += sum.threeMakes;
          cueMap[cue].attempts += sum.threeAttempts;
          cueMap[cue].sessions += 1;
        });
      });
      const cueInsights = Object.values(cueMap)
        .map((c) => ({ ...c, pct: (c.makes / c.attempts) * 100 }))
        .sort((a, b) => b.pct - a.pct);

      // Available 3PT shot types for filter dropdown
      const availableThreeTypes = Array.from(new Set(threeShotsAll.map((s) => s.shotType))).sort();

      return {
        sessionsCount: filteredSessions.length,
        totalShots: allShots.length,
        threeMakes,
        threeAttempts,
        threePct,
        bestStreak,
        weeklyThreeAttempts,
        weeklyThreeMakes,
        zones,
        weakestZone,
        strongestZone,
        shotTypeSplits,
        trend,
        cueInsights,
        availableThreeTypes
      };
    }
  };

  App.Store = Store;
  App.Analytics = Analytics;
  App.uid = uid;
})(window);

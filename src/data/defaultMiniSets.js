/**
 * Default Mini-Set Library, Workout Templates, Court Zones, and Mechanics Cues.
 * Everything is modular: each mini-set has 1+ ordered steps and optional court spots.
 */
(function (global) {
  const App = (global.ArcLab = global.ArcLab || {});

  App.ZONES = [
    { id: 'left-corner', label: 'Left Corner', short: 'LC', isThree: true },
    { id: 'left-wing', label: 'Left Wing', short: 'LW', isThree: true },
    { id: 'top-key', label: 'Top of Key', short: 'TOP', isThree: true },
    { id: 'right-wing', label: 'Right Wing', short: 'RW', isThree: true },
    { id: 'right-corner', label: 'Right Corner', short: 'RC', isThree: true },
    { id: 'ft-line', label: 'Free Throw Line', short: 'FT', isThree: false },
    { id: 'paint-rim', label: 'Paint / Rim', short: 'RIM', isThree: false },
    { id: 'mid-lane', label: 'Lane / Floater', short: 'LANE', isThree: false }
  ];

  App.THREE_ZONES = App.ZONES.filter((z) => z.isThree);

  App.SHOT_CATEGORIES = {
    '3pt': { label: '3-Point', color: '#f97316', badge: '3PT' },
    ft: { label: 'Free Throw', color: '#38bdf8', badge: 'FT' },
    rim: { label: 'Layup / Rim', color: '#22c55e', badge: 'RIM' },
    floater: { label: 'Floater', color: '#a855f7', badge: 'FLT' },
    mid: { label: 'Mid-Range / Form', color: '#eab308', badge: 'MID' }
  };

  App.SHOT_TYPES = [
    'Stationary Self-Toss',
    'Catch & Shoot',
    'Relocation 3',
    'Off-Dribble 3',
    'Closeout Drive',
    'Free Throw',
    'Layup Finish',
    'Floater',
    'Form Shot'
  ];

  App.MECHANICS_CUES = [
    'High Arc',
    'Hold Follow-Through',
    'Balanced Base',
    'Quick Dip / Rhythm',
    'Quiet Guide Hand',
    'Eyes on Rim Early',
    'Hop Into Shot',
    '1-2 Footwork',
    'Game Speed'
  ];

  App.SPOT_PRESETS = {
    '5-spot-arc': {
      label: '5-Spot Arc (LC → RC)',
      spots: ['left-corner', 'left-wing', 'top-key', 'right-wing', 'right-corner']
    },
    'corners-only': {
      label: 'Corners Only (LC & RC)',
      spots: ['left-corner', 'right-corner']
    },
    'wings-top': {
      label: 'Wings + Top (LW, Top, RW)',
      spots: ['left-wing', 'top-key', 'right-wing']
    },
    'ft-only': {
      label: 'Free Throw Line',
      spots: ['ft-line']
    },
    'rim-only': {
      label: 'Paint / Rim',
      spots: ['paint-rim']
    },
    'lane-only': {
      label: 'Lane / Floater Range',
      spots: ['mid-lane']
    }
  };

  /**
   * Built-in modular Mini-Sets.
   * Structure:
   * - spots: array of zone IDs to rotate through
   * - steps: ordered sequence performed at EACH spot (e.g. 3 self-toss + 1 relocation + 1 drive)
   */
  App.DEFAULT_MINI_SETS = [
    {
      id: 'ms-spot-up-self-toss',
      name: 'Spot-Up 3s (Self-Toss)',
      category: '3pt',
      focusTag: '3PT Core',
      description: 'Stationary self-toss catch-and-shoot around the 5 classic 3-point spots. Pure rhythm, footwork, and arc repetition.',
      estMinutes: 6,
      spots: ['left-corner', 'left-wing', 'top-key', 'right-wing', 'right-corner'],
      steps: [
        {
          id: 'st-1',
          label: 'Stationary Self-Toss 3',
          shotCategory: '3pt',
          shotType: 'Stationary Self-Toss',
          reps: 5
        }
      ],
      builtIn: true
    },
    {
      id: 'ms-shooting-counters',
      name: 'Shooting + Counters',
      category: '3pt',
      focusTag: '3PT + Counters',
      description: 'At each 3PT spot: 3 stationary self-toss 3s, 1 relocation 3 along the arc, and 1 shot-fake closeout drive to the basket.',
      estMinutes: 8,
      spots: ['left-corner', 'left-wing', 'top-key', 'right-wing', 'right-corner'],
      steps: [
        {
          id: 'st-1',
          label: 'Stationary Self-Toss 3',
          shotCategory: '3pt',
          shotType: 'Stationary Self-Toss',
          reps: 3
        },
        {
          id: 'st-2',
          label: 'Relocation 3 (Drift / Slide)',
          shotCategory: '3pt',
          shotType: 'Relocation 3',
          reps: 1
        },
        {
          id: 'st-3',
          label: 'Closeout Drive to Basket',
          shotCategory: 'rim',
          shotType: 'Closeout Drive',
          reps: 1
        }
      ],
      builtIn: true
    },
    {
      id: 'ms-corner-sprint',
      name: 'Corner-to-Corner 3s',
      category: '3pt',
      focusTag: '3PT Core',
      description: 'High-efficiency corner 3PT reps. Self-toss or sprint between Left Corner and Right Corner to build quick-set feet.',
      estMinutes: 4,
      spots: ['left-corner', 'right-corner'],
      steps: [
        {
          id: 'st-1',
          label: 'Corner Catch & Shoot 3',
          shotCategory: '3pt',
          shotType: 'Catch & Shoot',
          reps: 5
        }
      ],
      builtIn: true
    },
    {
      id: 'ms-off-dribble-3',
      name: 'Off-the-Dribble Pull-Up 3s',
      category: '3pt',
      focusTag: '3PT Creation',
      description: '1–2 dribble separation (side-step or rhythm pull-up) from both wings and the top of the key.',
      estMinutes: 6,
      spots: ['left-wing', 'top-key', 'right-wing'],
      steps: [
        {
          id: 'st-1',
          label: 'Off-Dribble Pull-Up 3',
          shotCategory: '3pt',
          shotType: 'Off-Dribble 3',
          reps: 5
        }
      ],
      builtIn: true
    },
    {
      id: 'ms-relocation-burners',
      name: 'Relocation & Flare 3s',
      category: '3pt',
      focusTag: '3PT Movement',
      description: 'Spin-out or relocate 2–3 steps into every catch along the 5-spot arc. Trains squared shoulders on the move.',
      estMinutes: 6,
      spots: ['left-corner', 'left-wing', 'top-key', 'right-wing', 'right-corner'],
      steps: [
        {
          id: 'st-1',
          label: 'Relocation 3',
          shotCategory: '3pt',
          shotType: 'Relocation 3',
          reps: 3
        }
      ],
      builtIn: true
    },
    {
      id: 'ms-free-throws',
      name: 'Free Throw Mini-Set',
      category: 'ft',
      focusTag: 'Reset / Touch',
      description: '10 deliberate free throws between heavy 3PT blocks. Great for catching your breath and resetting shooting mechanics.',
      estMinutes: 3,
      spots: ['ft-line'],
      steps: [
        {
          id: 'st-1',
          label: 'Free Throw',
          shotCategory: 'ft',
          shotType: 'Free Throw',
          reps: 10
        }
      ],
      builtIn: true
    },
    {
      id: 'ms-layup-mini',
      name: 'Layup Mini-Set',
      category: 'rim',
      focusTag: 'Finishing',
      description: 'Right-hand, left-hand, and reverse finishes around the rim. Builds touch and confidence on 3PT closeout attacks.',
      estMinutes: 4,
      spots: ['paint-rim'],
      steps: [
        {
          id: 'st-1',
          label: 'Right-Hand Finish',
          shotCategory: 'rim',
          shotType: 'Layup Finish',
          reps: 5
        },
        {
          id: 'st-2',
          label: 'Left-Hand / Reverse Finish',
          shotCategory: 'rim',
          shotType: 'Layup Finish',
          reps: 5
        }
      ],
      builtIn: true
    },
    {
      id: 'ms-floater-mini',
      name: 'Floater Mini-Set',
      category: 'floater',
      focusTag: 'Counter Touch',
      description: 'One-foot and two-foot lane floaters off a 1-dribble attack. Ideal counter when defenders fly at your 3PT shot and help rotates.',
      estMinutes: 4,
      spots: ['mid-lane'],
      steps: [
        {
          id: 'st-1',
          label: '1-Foot Runner / Floater',
          shotCategory: 'floater',
          shotType: 'Floater',
          reps: 5
        },
        {
          id: 'st-2',
          label: '2-Foot Jump-Stop Floater',
          shotCategory: 'floater',
          shotType: 'Floater',
          reps: 5
        }
      ],
      builtIn: true
    },
    {
      id: 'ms-form-warmup',
      name: 'Form Shooting Warm-Up',
      category: 'mid',
      focusTag: 'Warm-Up',
      description: 'Close-range 1-hand and guide-hand form shots before stepping behind the 3-point line. Locks in wrist snap and arc.',
      estMinutes: 3,
      spots: ['mid-lane'],
      steps: [
        {
          id: 'st-1',
          label: 'Close-Range Form Shot',
          shotCategory: 'mid',
          shotType: 'Form Shot',
          reps: 10
        }
      ],
      builtIn: true
    }
  ];

  App.DEFAULT_TEMPLATES = [
    {
      id: 'tpl-3pt-counters',
      name: 'Game-Transfer 3s & Counters',
      description: 'Warm-up + Spot-Up 3s + Shooting & Counters + Floaters + Free Throws (~25 min)',
      items: [
        { miniSetId: 'ms-form-warmup', rounds: 1 },
        { miniSetId: 'ms-spot-up-self-toss', rounds: 1 },
        { miniSetId: 'ms-shooting-counters', rounds: 2 },
        { miniSetId: 'ms-floater-mini', rounds: 1 },
        { miniSetId: 'ms-free-throws', rounds: 1 }
      ]
    },
    {
      id: 'tpl-pure-arc',
      name: 'High-Volume 3PT Builder',
      description: 'Pure 3-point volume with FT resets between blocks (~28 min)',
      items: [
        { miniSetId: 'ms-spot-up-self-toss', rounds: 2 },
        { miniSetId: 'ms-free-throws', rounds: 1 },
        { miniSetId: 'ms-corner-sprint', rounds: 2 },
        { miniSetId: 'ms-relocation-burners', rounds: 2 },
        { miniSetId: 'ms-off-dribble-3', rounds: 1 }
      ]
    },
    {
      id: 'tpl-quick-15',
      name: 'Quick 15-Min Tune-Up',
      description: 'Layups, Shooting + Counters, and Free Throws for a fast solo gym session',
      items: [
        { miniSetId: 'ms-layup-mini', rounds: 1 },
        { miniSetId: 'ms-shooting-counters', rounds: 1 },
        { miniSetId: 'ms-free-throws', rounds: 1 }
      ]
    }
  ];

  /**
   * Helper: compute total shots & 3PT shots in a mini-set (for 1 round or N rounds)
   */
  App.getMiniSetStats = function (miniSet, rounds = 1) {
    const spotsCount = (miniSet.spots && miniSet.spots.length) || 1;
    let totalPerSpot = 0;
    let threePerSpot = 0;
    (miniSet.steps || []).forEach((s) => {
      const r = Number(s.reps) || 0;
      totalPerSpot += r;
      if (s.shotCategory === '3pt') threePerSpot += r;
    });
    return {
      spotsCount,
      totalShots: totalPerSpot * spotsCount * rounds,
      threeShots: threePerSpot * spotsCount * rounds,
      otherShots: (totalPerSpot - threePerSpot) * spotsCount * rounds,
      estMinutes: Math.max(1, Math.round((miniSet.estMinutes || 5) * rounds))
    };
  };

  App.getZoneLabel = function (zoneId) {
    const z = App.ZONES.find((item) => item.id === zoneId);
    return z ? z.label : zoneId;
  };

  App.getZoneShort = function (zoneId) {
    const z = App.ZONES.find((item) => item.id === zoneId);
    return z ? z.short : zoneId;
  };
})(window);

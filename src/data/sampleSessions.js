/**
 * Realistic sample practice sessions so the 3PT heatmap, trend charts,
 * and mini-set breakdowns come alive immediately on first launch.
 * Users can clear sample data in 1 click at any time.
 */
(function (global) {
  const App = (global.ArcLab = global.ArcLab || {});

  function daysAgoIso(daysAgo, hour = 18) {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour, 15, 0, 0);
    return d.toISOString();
  }

  /**
   * Build deterministic shot events for a mini-set block
   */
  function makeShots(entries) {
    // entries: [{ zone, shotCategory, shotType, stepLabel, makes, attempts }]
    const out = [];
    entries.forEach((e) => {
      // Interleave makes and misses realistically
      const misses = Math.max(0, e.attempts - e.makes);
      let mLeft = e.makes;
      let xLeft = misses;
      for (let i = 0; i < e.attempts; i++) {
        let made = false;
        if (mLeft > 0 && xLeft > 0) {
          made = i % 2 === 0 ? mLeft >= xLeft : mLeft > xLeft;
          if (!made && mLeft > 0 && i === e.attempts - 1) made = true;
        } else {
          made = mLeft > 0;
        }
        if (made) mLeft--;
        else xLeft--;
        out.push({
          zone: e.zone,
          shotCategory: e.shotCategory,
          shotType: e.shotType,
          stepLabel: e.stepLabel,
          made
        });
      }
    });
    return out;
  }

  App.createSampleSessions = function () {
    return [
      {
        id: 'sample-1',
        isSample: true,
        date: daysAgoIso(11, 17),
        title: 'Spot-Up Foundation + FTs',
        durationMin: 22,
        cues: ['Balanced Base', 'Hold Follow-Through'],
        notes: 'Right wing felt a little flat on arc. Corners were dialed in early.',
        blocks: [
          {
            miniSetId: 'ms-spot-up-self-toss',
            name: 'Spot-Up 3s (Self-Toss)',
            rounds: 2,
            shots: makeShots([
              { zone: 'left-corner', shotCategory: '3pt', shotType: 'Stationary Self-Toss', stepLabel: 'Stationary Self-Toss 3', makes: 5, attempts: 10 },
              { zone: 'left-wing', shotCategory: '3pt', shotType: 'Stationary Self-Toss', stepLabel: 'Stationary Self-Toss 3', makes: 4, attempts: 10 },
              { zone: 'top-key', shotCategory: '3pt', shotType: 'Stationary Self-Toss', stepLabel: 'Stationary Self-Toss 3', makes: 4, attempts: 10 },
              { zone: 'right-wing', shotCategory: '3pt', shotType: 'Stationary Self-Toss', stepLabel: 'Stationary Self-Toss 3', makes: 3, attempts: 10 },
              { zone: 'right-corner', shotCategory: '3pt', shotType: 'Stationary Self-Toss', stepLabel: 'Stationary Self-Toss 3', makes: 5, attempts: 10 }
            ])
          },
          {
            miniSetId: 'ms-free-throws',
            name: 'Free Throw Mini-Set',
            rounds: 1,
            shots: makeShots([
              { zone: 'ft-line', shotCategory: 'ft', shotType: 'Free Throw', stepLabel: 'Free Throw', makes: 8, attempts: 10 }
            ])
          }
        ]
      },
      {
        id: 'sample-2',
        isSample: true,
        date: daysAgoIso(8, 18),
        title: 'Game-Transfer 3s & Counters',
        durationMin: 28,
        cues: ['High Arc', 'Quick Dip / Rhythm', 'Game Speed'],
        notes: 'Shooting + Counters felt awesome. Relocation 3s still need cleaner hip turn on the right wing.',
        blocks: [
          {
            miniSetId: 'ms-form-warmup',
            name: 'Form Shooting Warm-Up',
            rounds: 1,
            shots: makeShots([
              { zone: 'mid-lane', shotCategory: 'mid', shotType: 'Form Shot', stepLabel: 'Close-Range Form Shot', makes: 9, attempts: 10 }
            ])
          },
          {
            miniSetId: 'ms-shooting-counters',
            name: 'Shooting + Counters',
            rounds: 2,
            shots: makeShots([
              { zone: 'left-corner', shotCategory: '3pt', shotType: 'Stationary Self-Toss', stepLabel: 'Stationary Self-Toss 3', makes: 4, attempts: 6 },
              { zone: 'left-corner', shotCategory: '3pt', shotType: 'Relocation 3', stepLabel: 'Relocation 3 (Drift / Slide)', makes: 1, attempts: 2 },
              { zone: 'left-corner', shotCategory: 'rim', shotType: 'Closeout Drive', stepLabel: 'Closeout Drive to Basket', makes: 2, attempts: 2 },

              { zone: 'left-wing', shotCategory: '3pt', shotType: 'Stationary Self-Toss', stepLabel: 'Stationary Self-Toss 3', makes: 3, attempts: 6 },
              { zone: 'left-wing', shotCategory: '3pt', shotType: 'Relocation 3', stepLabel: 'Relocation 3 (Drift / Slide)', makes: 1, attempts: 2 },
              { zone: 'left-wing', shotCategory: 'rim', shotType: 'Closeout Drive', stepLabel: 'Closeout Drive to Basket', makes: 2, attempts: 2 },

              { zone: 'top-key', shotCategory: '3pt', shotType: 'Stationary Self-Toss', stepLabel: 'Stationary Self-Toss 3', makes: 3, attempts: 6 },
              { zone: 'top-key', shotCategory: '3pt', shotType: 'Relocation 3', stepLabel: 'Relocation 3 (Drift / Slide)', makes: 1, attempts: 2 },
              { zone: 'top-key', shotCategory: 'rim', shotType: 'Closeout Drive', stepLabel: 'Closeout Drive to Basket', makes: 1, attempts: 2 },

              { zone: 'right-wing', shotCategory: '3pt', shotType: 'Stationary Self-Toss', stepLabel: 'Stationary Self-Toss 3', makes: 2, attempts: 6 },
              { zone: 'right-wing', shotCategory: '3pt', shotType: 'Relocation 3', stepLabel: 'Relocation 3 (Drift / Slide)', makes: 0, attempts: 2 },
              { zone: 'right-wing', shotCategory: 'rim', shotType: 'Closeout Drive', stepLabel: 'Closeout Drive to Basket', makes: 2, attempts: 2 },

              { zone: 'right-corner', shotCategory: '3pt', shotType: 'Stationary Self-Toss', stepLabel: 'Stationary Self-Toss 3', makes: 4, attempts: 6 },
              { zone: 'right-corner', shotCategory: '3pt', shotType: 'Relocation 3', stepLabel: 'Relocation 3 (Drift / Slide)', makes: 1, attempts: 2 },
              { zone: 'right-corner', shotCategory: 'rim', shotType: 'Closeout Drive', stepLabel: 'Closeout Drive to Basket', makes: 1, attempts: 2 }
            ])
          },
          {
            miniSetId: 'ms-floater-mini',
            name: 'Floater Mini-Set',
            rounds: 1,
            shots: makeShots([
              { zone: 'mid-lane', shotCategory: 'floater', shotType: 'Floater', stepLabel: '1-Foot Runner / Floater', makes: 3, attempts: 5 },
              { zone: 'mid-lane', shotCategory: 'floater', shotType: 'Floater', stepLabel: '2-Foot Jump-Stop Floater', makes: 4, attempts: 5 }
            ])
          }
        ]
      },
      {
        id: 'sample-3',
        isSample: true,
        date: daysAgoIso(4, 19),
        title: 'High-Volume Arc + Floaters',
        durationMin: 31,
        cues: ['High Arc', 'Hold Follow-Through', 'Eyes on Rim Early'],
        notes: 'Focused on getting eyes to the rim early before the catch. Huge jump in consistency on left corner and top of key.',
        blocks: [
          {
            miniSetId: 'ms-spot-up-self-toss',
            name: 'Spot-Up 3s (Self-Toss)',
            rounds: 1,
            shots: makeShots([
              { zone: 'left-corner', shotCategory: '3pt', shotType: 'Stationary Self-Toss', stepLabel: 'Stationary Self-Toss 3', makes: 4, attempts: 5 },
              { zone: 'left-wing', shotCategory: '3pt', shotType: 'Stationary Self-Toss', stepLabel: 'Stationary Self-Toss 3', makes: 3, attempts: 5 },
              { zone: 'top-key', shotCategory: '3pt', shotType: 'Stationary Self-Toss', stepLabel: 'Stationary Self-Toss 3', makes: 3, attempts: 5 },
              { zone: 'right-wing', shotCategory: '3pt', shotType: 'Stationary Self-Toss', stepLabel: 'Stationary Self-Toss 3', makes: 2, attempts: 5 },
              { zone: 'right-corner', shotCategory: '3pt', shotType: 'Stationary Self-Toss', stepLabel: 'Stationary Self-Toss 3', makes: 3, attempts: 5 }
            ])
          },
          {
            miniSetId: 'ms-off-dribble-3',
            name: 'Off-the-Dribble Pull-Up 3s',
            rounds: 1,
            shots: makeShots([
              { zone: 'left-wing', shotCategory: '3pt', shotType: 'Off-Dribble 3', stepLabel: 'Off-Dribble Pull-Up 3', makes: 2, attempts: 5 },
              { zone: 'top-key', shotCategory: '3pt', shotType: 'Off-Dribble 3', stepLabel: 'Off-Dribble Pull-Up 3', makes: 3, attempts: 5 },
              { zone: 'right-wing', shotCategory: '3pt', shotType: 'Off-Dribble 3', stepLabel: 'Off-Dribble Pull-Up 3', makes: 1, attempts: 5 }
            ])
          },
          {
            miniSetId: 'ms-layup-mini',
            name: 'Layup Mini-Set',
            rounds: 1,
            shots: makeShots([
              { zone: 'paint-rim', shotCategory: 'rim', shotType: 'Layup Finish', stepLabel: 'Right-Hand Finish', makes: 5, attempts: 5 },
              { zone: 'paint-rim', shotCategory: 'rim', shotType: 'Layup Finish', stepLabel: 'Left-Hand / Reverse Finish', makes: 4, attempts: 5 }
            ])
          },
          {
            miniSetId: 'ms-free-throws',
            name: 'Free Throw Mini-Set',
            rounds: 1,
            shots: makeShots([
              { zone: 'ft-line', shotCategory: 'ft', shotType: 'Free Throw', stepLabel: 'Free Throw', makes: 9, attempts: 10 }
            ])
          }
        ]
      },
      {
        id: 'sample-4',
        isSample: true,
        date: daysAgoIso(1, 18),
        title: 'Shooting + Counters Mastery',
        durationMin: 26,
        cues: ['High Arc', 'Hold Follow-Through', 'Hop Into Shot'],
        notes: 'Best shooting day yet! Hop into the catch helped my balance on relocation 3s.',
        blocks: [
          {
            miniSetId: 'ms-shooting-counters',
            name: 'Shooting + Counters',
            rounds: 2,
            shots: makeShots([
              { zone: 'left-corner', shotCategory: '3pt', shotType: 'Stationary Self-Toss', stepLabel: 'Stationary Self-Toss 3', makes: 5, attempts: 6 },
              { zone: 'left-corner', shotCategory: '3pt', shotType: 'Relocation 3', stepLabel: 'Relocation 3 (Drift / Slide)', makes: 1, attempts: 2 },
              { zone: 'left-corner', shotCategory: 'rim', shotType: 'Closeout Drive', stepLabel: 'Closeout Drive to Basket', makes: 2, attempts: 2 },

              { zone: 'left-wing', shotCategory: '3pt', shotType: 'Stationary Self-Toss', stepLabel: 'Stationary Self-Toss 3', makes: 4, attempts: 6 },
              { zone: 'left-wing', shotCategory: '3pt', shotType: 'Relocation 3', stepLabel: 'Relocation 3 (Drift / Slide)', makes: 1, attempts: 2 },
              { zone: 'left-wing', shotCategory: 'rim', shotType: 'Closeout Drive', stepLabel: 'Closeout Drive to Basket', makes: 2, attempts: 2 },

              { zone: 'top-key', shotCategory: '3pt', shotType: 'Stationary Self-Toss', stepLabel: 'Stationary Self-Toss 3', makes: 4, attempts: 6 },
              { zone: 'top-key', shotCategory: '3pt', shotType: 'Relocation 3', stepLabel: 'Relocation 3 (Drift / Slide)', makes: 2, attempts: 2 },
              { zone: 'top-key', shotCategory: 'rim', shotType: 'Closeout Drive', stepLabel: 'Closeout Drive to Basket', makes: 2, attempts: 2 },

              { zone: 'right-wing', shotCategory: '3pt', shotType: 'Stationary Self-Toss', stepLabel: 'Stationary Self-Toss 3', makes: 3, attempts: 6 },
              { zone: 'right-wing', shotCategory: '3pt', shotType: 'Relocation 3', stepLabel: 'Relocation 3 (Drift / Slide)', makes: 1, attempts: 2 },
              { zone: 'right-wing', shotCategory: 'rim', shotType: 'Closeout Drive', stepLabel: 'Closeout Drive to Basket', makes: 2, attempts: 2 },

              { zone: 'right-corner', shotCategory: '3pt', shotType: 'Stationary Self-Toss', stepLabel: 'Stationary Self-Toss 3', makes: 5, attempts: 6 },
              { zone: 'right-corner', shotCategory: '3pt', shotType: 'Relocation 3', stepLabel: 'Relocation 3 (Drift / Slide)', makes: 1, attempts: 2 },
              { zone: 'right-corner', shotCategory: 'rim', shotType: 'Closeout Drive', stepLabel: 'Closeout Drive to Basket', makes: 1, attempts: 2 }
            ])
          },
          {
            miniSetId: 'ms-corner-sprint',
            name: 'Corner-to-Corner 3s',
            rounds: 1,
            shots: makeShots([
              { zone: 'left-corner', shotCategory: '3pt', shotType: 'Catch & Shoot', stepLabel: 'Corner Catch & Shoot 3', makes: 4, attempts: 5 },
              { zone: 'right-corner', shotCategory: '3pt', shotType: 'Catch & Shoot', stepLabel: 'Corner Catch & Shoot 3', makes: 4, attempts: 5 }
            ])
          },
          {
            miniSetId: 'ms-free-throws',
            name: 'Free Throw Mini-Set',
            rounds: 1,
            shots: makeShots([
              { zone: 'ft-line', shotCategory: 'ft', shotType: 'Free Throw', stepLabel: 'Free Throw', makes: 8, attempts: 10 }
            ])
          }
        ]
      }
    ];
  };
})(window);

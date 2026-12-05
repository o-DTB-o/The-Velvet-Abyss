// Night Shift's pure outcome engine. A paid shift buys three dispatches.
// Symbols 0–3 are tools, 4 is the progressively upgraded equipment.
const NightMath = (() => {
  const WILD = 5, SCATTER = 6;
  const FREE_SPINS = 4, OVERLOAD_RATE = 1.1 / 12;
  const rates = [.08, .39, 2.18];

  // Cover every three-reel starting combination before choosing extra paths.
  // Prefer shorter strokes within each group so routes stay legible on a small screen.
  function travel(path) {
    return path.slice(1).reduce((sum, row, i) => sum + Math.abs(row - path[i]), 0);
  }
  const groups = [];
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) {
    const group = [];
    for (let d = 0; d < 3; d++) for (let e = 0; e < 3; e++) group.push([a, b, c, d, e]);
    group.sort((left, right) => travel(left) - travel(right));
    groups.push(group);
  }
  const lines = [...groups.map(group => group[0]), ...groups.map(group => group[1])];
  // A stride coprime to 27 distributes the ten extra routes over the board.
  for (let i = 0; i < 10; i++) lines.push(groups[(i * 11) % 27][2]);

  function draw(rng) {
    const stop = Math.floor(rng() * 1000);
    if (stop < 10) return WILD;
    if (stop < 60) return SCATTER;
    return Math.floor((stop - 60) / 188);
  }

  function evaluate(grid, unit, rank, bonus = false) {
    const wins = [];
    let value = 0;
    for (let index = 0; index < lines.length; index++) {
      const path = lines[index];
      let symbol = WILD, length = 0;
      for (let reel = 0; reel < path.length; reel++) {
        const cell = grid[reel][path[reel]];
        if (cell === SCATTER) break;
        if (cell !== WILD) {
          if (symbol !== WILD && symbol !== cell) break;
          symbol = cell;
        }
        length++;
      }
      if (length < 3) continue;
      // An all-wild prefix pays as equipment; every route pays at most once.
      if (symbol === WILD) symbol = 4;
      const award = unit * rates[length - 3] * (symbol === 4 ? rank : 1);
      wins.push({index, length, symbol, value: award});
      value += award;
    }
    const scatters = grid.reduce((count, col) => count + col.filter(id => id === SCATTER).length, 0);
    return {grid, wins, rank, bonus, scatters, value};
  }

  function board(rng, unit, rank, bonus) {
    const grid = Array.from({length: 5}, () => Array.from({length: 3}, () => draw(rng)));
    return evaluate(grid, unit, rank, bonus);
  }

  function overload(rng, qualifyingVolume) {
    // Lock the feature denomination to the accumulated cycle, including earlier shifts.
    const unit = qualifyingVolume * OVERLOAD_RATE;
    return Array.from({length: FREE_SPINS}, () => {
      const initial = board(rng, unit, 3, true).grid;
      const candidates = initial.flatMap((reel, index) => reel.includes(WILD) ? [index] : []);
      // One natural jumper can energise an entire reel. Select uniformly when several land.
      const expandedReel = candidates.length ? candidates[Math.floor(rng() * candidates.length)] : -1;
      const grid = initial.map((reel, index) => index === expandedReel ? reel.map(() => WILD) : reel);
      return {...evaluate(grid, unit, 3, true), initial, expandedReel};
    });
  }

  function shift(rng, stake, progress, volume, echo) {
    const frames = [];
    const unit = stake / 3;
    let paged = false;
    for (let i = 0; i < 3; i++) {
      const frame = board(rng, unit, Math.min(3, 1 + Math.floor(progress / 4)), false);
      frames.push(frame);
      paged ||= frame.scatters >= 3;
      progress++;
      volume += unit;
    }
    // Resolve calls after the third dispatch; a scatter and a full meter share one award.
    // Both quotes use the accumulated stake. A last-minute stake change cannot boost the cycle.
    const complete = progress >= 12;
    const triggered = !echo && (paged || complete);
    const trigger = triggered ? (paged ? 'pager' : 'meter') : null;
    const safe = triggered ? Math.round(volume / 4) : 0;
    if (triggered) frames.push(...overload(rng, volume));
    if (triggered || complete) { progress = 0; volume = 0; }
    const base = Math.round(frames.reduce((sum, frame) => sum + frame.value, 0));
    return {frames, progress, volume, trigger, safe, base};
  }
  return {WILD, SCATTER, FREE_SPINS, lines, rates, evaluate, shift, board};
})();

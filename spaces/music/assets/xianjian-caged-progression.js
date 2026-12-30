// One bar each of I, V, vi and IV. Keep the spelling of the parent key
// (for instance D♯m in F♯ major), including on the relative minor chord.
function createCagedProgression(music) {
  const { points, major, triads, extension } = music;
  const bars = (pc) => {
    const tones = scaleTones(pc, 'major');
    return [0, 4, 5, 3].map((i) => ({
      name: tones[i].name + (i === 5 ? 'm' : ''),
      pc: tones[i].pc,
      minor: i === 5,
      tones: [0, 2, 4].map((step) => tones[(i + step) % tones.length]),
    }));
  };
  const sounding = (chord, notes) => ({ ...chord, notes, strings: notes.map((p) => 6 - p.i).join('') });
  const bounds = (chords) => {
    const frets = chords.flatMap((c) => c.notes.map((p) => p.f));
    return { chords, min: Math.min(...frets), max: Math.max(...frets) };
  };
  function open(pc) {
    return bounds(
      bars(pc).map((c) => {
        const g = major[c.pc].find((g) => (g.offset === 0 && !c.minor) || 'AED'.includes(g.form));
        // Use the small F barre rather than asking for all six strings.
        const notes =
          !c.minor && c.pc === 5
            ? [3, 2, 1, 1].map((f, i) => points[(i + 2) * fretCount + f])
            : extension(g, c.minor ? 'minor' : 'major').notes;
        return sounding(c, notes);
      }),
    );
  }

  const distance = (a, b) => a.notes.reduce((sum, p, i) => sum + Math.abs(p.f - b.notes[i].f), 0);
  const byPosition = new Map();
  function positions(pc, strings) {
    const key = pc + '-' + strings;
    if (byPosition.has(key)) return byPosition.get(key);
    const choices = bars(pc).map((c) => triads(c.pc, strings, c.minor).map(({ notes }) => sounding(c, notes)));
    // Try the close inversions that fit in one six-fret window. Count the
    // return to the first chord too, so the loop is playable across the seam.
    const routes = [];
    function visit(chords) {
      if (chords.length === choices.length) {
        const cost = chords.reduce((sum, c, i) => sum + distance(c, chords[(i + 1) % chords.length]), 0);
        routes.push({ ...bounds(chords), cost });
        return;
      }
      for (const choice of choices[chords.length]) {
        const next = [...chords, choice];
        const { min, max } = bounds(next);
        if (max - min < 6) visit(next);
      }
    }
    visit([]);
    const ranked = routes.sort((a, b) => a.cost - b.cost || a.max - a.min - (b.max - b.min) || a.min - b.min);
    const unique = ranked.filter((v, i) => ranked.findIndex((w) => w.min === v.min && w.max === v.max) === i);
    byPosition.set(key, unique);
    return unique;
  }
  function link(pc, a, b, area) {
    const third = (c) => c.notes.find((p) => p.m % 12 === c.tones[1].pc);
    const first = third(a);
    const last = third(b);
    const middle = (first.m + last.m) / 2;
    const pentatonic = scaleTones(pc, 'major5');
    const passing = area
      .filter((p) => pentatonic.some((t) => t.pc === p.m % 12) && p.m !== first.m && p.m !== last.m)
      .sort((p, q) => Math.abs(p.m - middle) - Math.abs(q.m - middle))[0];
    return [first, passing, last];
  }
  return { bars, open, positions, link };
}

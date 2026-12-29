// Positions use the player's low-to-high string indices. A position and a pitch
// are different identities: several strings can sound the same MIDI note.
function createCagedMusic({ tuning, shapes, names }) {
  const forms = [...'CAGED'];
  const keys = forms.map((form) => names.indexOf(form));
  const points = tuning.flatMap((open, i) =>
    Array.from({ length: fretCount }, (_, f) => ({ i, f, m: open + f, key: i + '-' + f })),
  );
  const maxOffset = (form) => fretCount - 1 - Math.max(...shapes[form]);
  const tones = majorKeys.map((_, pc) => scaleTones(pc, 'major'));
  // The sixth degree fixes the spelling of the relative minor (D♯ for F♯).
  const relativeMinors = [];
  for (const key of tones) relativeMinors[key[5].pc] = key[5].name;

  function grip(form, offset) {
    const pc = (keys[forms.indexOf(form)] + offset) % 12;
    const frets = shapes[form].map((f) => (f < 0 ? -1 : f + offset));
    const notes = frets.flatMap((f, i) => (f < 0 ? [] : [points[i * fretCount + f]]));
    return { form, offset, frets, notes, pc, name: majorKeys[pc] };
  }

  function placements(pc) {
    return forms
      .flatMap((form, i) => {
        const first = (pc - keys[i] + 12) % 12;
        const result = [];
        for (let offset = first; offset <= maxOffset(form); offset += 12) result.push(grip(form, offset));
        return result;
      })
      .sort((a, b) => a.offset - b.offset);
  }

  const major = majorKeys.map((_, pc) => placements(pc));

  function shared(g, h) {
    return g.notes.filter((p) => h.frets[p.i] === p.f);
  }

  // In close position the bass determines the two upper notes. Compute their
  // frets from the actual tuning, including the major third from G to B.
  function triads(pc, strings, minor = false) {
    const bass = 6 - Number(strings[0]);
    const steps = minor ? [0, 3, 7, 12, 15] : [0, 4, 7, 12, 16];
    const result = [];
    for (const p of points) {
      if (p.i !== bass) continue;
      const inversion = steps.indexOf((p.m - pc) % 12);
      if (inversion < 0) continue;
      const root = p.m - steps[inversion];
      const notes = [p];
      for (const j of [1, 2]) {
        const i = bass + j;
        const f = root + steps[inversion + j] - tuning[i];
        if (f < 0 || f >= fretCount) break;
        notes.push(points[i * fretCount + f]);
      }
      if (notes.length === 3) result.push({ notes, inversion });
    }
    return result;
  }

  function closest(form, pc, from = 0) {
    return major[pc]
      .filter((g) => g.form === form)
      .sort((a, b) => Math.abs(a.offset - from) - Math.abs(b.offset - from))[0];
  }
  function tone(m, pc) {
    return tones[pc].find((t) => t.pc === m % 12);
  }
  function nameOf(m, pc) {
    return tone(m, pc)?.name ?? (tones[pc].some((t) => t.name.includes('♭')) ? flatNames : names)[m % 12];
  }

  // Both relative keys use the same window. At the nut reach up to fret 4.
  // The D form also needs the fret above its top for a shift from open E
  // to the higher C♯ on string 3 in the relative minor.
  function bounds(g) {
    const reach = g.form !== 'C';
    const high = Math.max(...g.frets) + (g.form === 'D' ? 1 : 0);
    return {
      min: Math.max(0, g.offset - Number(reach)),
      max: reach && g.offset === 0 ? 4 : Math.min(fretCount - 1, high),
    };
  }

  function region(g, minor = false, cross = false) {
    const cycle = major[g.pc];
    const i = cycle.findIndex((v) => v.offset === g.offset);
    const neighbor = cross ? (cycle[i + 1] ?? cycle[i - 1]) : null;
    const anchor = bounds(g);
    const left = neighbor && neighbor.offset < g.offset ? bounds(neighbor) : anchor;
    const right = neighbor && neighbor.offset > g.offset ? bounds(neighbor) : anchor;
    const min = left.min;
    const max = right.max;
    const pc = minor ? (g.pc + 9) % 12 : g.pc;
    const natural = minor ? scaleTones(pc, 'minor').map((t) => ({ ...t, name: nameOf(t.pc, g.pc) })) : tones[g.pc];
    const scale = points.filter((p) => p.f >= min && p.f <= max && natural.some((t) => t.pc === p.m % 12));
    const layer = (steps) => scale.filter((p) => steps.includes((p.m - pc) % 12));
    const root = layer([0]);
    const arp = layer([0, minor ? 3 : 4, 7]);
    const penta = layer(scalePatterns[minor ? 'minor5' : 'major5'][0]);
    let shape = g.notes;
    if (minor) {
      // Use one playable local triad. Never combine several frets of one
      // string into a single strum, even when both belong to the arpeggio.
      const options = ['654', '543', '432', '321']
        .flatMap((strings) => triads(pc, strings, true))
        .filter((v) => v.notes.every((p) => p.f >= anchor.min && p.f <= anchor.max));
      shape = (options.find((v) => !v.inversion) ?? options[0]).notes;
    }
    return { g, neighbor, cross, left, right, min, max, pc, minor, tones: natural, root, shape, arp, penta, scale };
  }

  function path(r, layer = 'arp', span = 'octave') {
    const byPitch = new Map();
    for (const p of r[layer]) {
      if (!byPitch.has(p.m)) byPitch.set(p.m, []);
      byPitch.get(p.m).push(p);
    }
    const pitches = [...byPitch.keys()].sort((a, b) => a - b);
    const route = (notes) =>
      notes.map((m, i) => {
        const fraction = r.cross ? i / (notes.length - 1) : 0.5;
        const target = r.min + fraction * (r.max - r.min);
        return byPitch.get(m).reduce((p, q) => (Math.abs(p.f - target) <= Math.abs(q.f - target) ? p : q));
      });
    if (span === 'range') return route(pitches);
    const classes = new Set(pitches.map((m) => m % 12));
    const steps = r.tones.filter((t) => classes.has(t.pc)).map((t) => t.step);
    const starts = pitches.filter((m) => m % 12 === r.pc);
    const octaves = starts
      .map((m) => [...steps, 12].map((step) => m + step))
      .filter((notes) => notes.every((m) => byPitch.has(m)));
    if (!r.cross) {
      const anchor = r.g.notes[0].m;
      return route(octaves.find((notes) => notes[0] === anchor) ?? octaves[0]);
    }
    // Favor a root-to-root path that visibly moves toward the higher shape.
    const gain = (notes) => notes.at(-1).f - notes[0].f;
    return octaves.map(route).sort((a, b) => gain(b) - gain(a))[0];
  }

  // Anchor the octave to the current grip's lowest root. Prefer nearby frets,
  // and keep its fingering independent of screen width.
  function octave(g, layer) {
    const steps = layer === 'arp' ? [0, 4, 7, 12] : [...scalePatterns[layer][0], 12];
    const low = g.notes[0].m;
    return steps.map(
      (step) =>
        points
          .filter((p) => p.m === low + step)
          .sort((a, b) => Math.abs(a.f - g.offset - 1.5) - Math.abs(b.f - g.offset - 1.5))[0],
    );
  }
  return {
    ...createCagedChords(points, shapes, tones),
    forms,
    points,
    major,
    relativeMinors,
    shared,
    triads,
    closest,
    grip,
    maxOffset,
    tone,
    nameOf,
    region,
    path,
    octave,
  };
}

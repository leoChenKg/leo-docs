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
  function triads(pc, strings) {
    const bass = 6 - Number(strings[0]);
    const steps = [0, 4, 7, 12, 16];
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
  return { forms, points, major, shared, triads, closest, grip, maxOffset, tone, nameOf, octave };
}

// Each row is a movable voicing, from string 6 to 1. A negative fret stays
// muted when transposed. Some C and G shapes skip a string to fit the hand.
function createCagedChords(points, shapes, majorTones) {
  const definitions = [
    ['major', '', '大三和弦', '1 3 5'],
    ['minor', 'm', '小三和弦', '1 ♭3 5'],
    ['maj7', 'maj7', '大七和弦', '1 3 5 7'],
    ['7', '7', '属七和弦', '1 3 5 ♭7'],
    ['m7', 'm7', '小七和弦', '1 ♭3 5 ♭7'],
    ['sus2', 'sus2', '挂二和弦', '1 2 5'],
    ['sus4', 'sus4', '挂四和弦', '1 4 5'],
  ];
  const templates = {
    C: {
      minor: [-1, 3, 1, 0, 1, -1],
      maj7: [-1, 3, 2, 0, 0, 0],
      7: [-1, 3, 2, 3, -1, 3],
      m7: [-1, 3, 1, 3, -1, 3],
      sus2: [-1, 3, 0, 0, 1, 3],
      sus4: [-1, 3, 3, 0, 1, 1],
    },
    A: {
      minor: [-1, 0, 2, 2, 1, 0],
      maj7: [-1, 0, 2, 1, 2, 0],
      7: [-1, 0, 2, 0, 2, 0],
      m7: [-1, 0, 2, 0, 1, 0],
      sus2: [-1, 0, 2, 2, 0, 0],
      sus4: [-1, 0, 2, 2, 3, 0],
    },
    G: {
      minor: [3, 1, 0, 0, 3, 3],
      maj7: [3, 2, 0, 0, 0, 2],
      7: [3, 2, 0, 0, 0, 1],
      m7: [3, 1, 0, 0, -1, 1],
      sus2: [3, 0, 0, 0, 3, 3],
      sus4: [3, 3, 0, 0, 1, 3],
    },
    E: {
      minor: [0, 2, 2, 0, 0, 0],
      maj7: [0, 2, 1, 1, 0, 0],
      7: [0, 2, 0, 1, 0, 0],
      m7: [0, 2, 0, 0, 0, 0],
      sus2: [0, 2, 2, -1, 0, 2],
      sus4: [0, 2, 2, 2, 0, 0],
    },
    D: {
      minor: [-1, -1, 0, 2, 3, 1],
      maj7: [-1, -1, 0, 2, 2, 2],
      7: [-1, -1, 0, 2, 1, 2],
      m7: [-1, -1, 0, 2, 1, 1],
      sus2: [-1, -1, 0, 2, 3, 0],
      sus4: [-1, -1, 0, 2, 3, 3],
    },
  };
  const qualities = definitions.map(([quality]) => quality);
  const qualityNames = Object.fromEntries(definitions.map(([key, , title]) => [key, title]));
  function chordInfo(pc, quality) {
    const [, suffix, title, degrees] = definitions.find(([key]) => key === quality);
    const tones = degrees.split(' ').map((degree) => {
      const t = majorTones[pc][Number(degree.at(-1)) - 1];
      if (!degree.startsWith('♭')) return t;
      const name = t.name.endsWith('♯') ? t.name.slice(0, -1) : t.name + '♭';
      return { pc: (t.pc + 11) % 12, step: t.step - 1, degree, name };
    });
    return { pc, quality, name: majorKeys[pc] + suffix, title, tones };
  }
  const at = (i, f) => points[i * fretCount + f];
  // Keep a root bass and prefer nearby strings. Seventh-chord shells retain
  // the third and seventh, which distinguish maj7, 7 and m7.
  function simplify(notes, tones, form) {
    if (form === 'G' && tones.length === 4) {
      const third = notes[0].m + tones[1].step - at(1, 0).m;
      const seventh = notes[0].m + tones[3].step - at(2, 0).m;
      if (seventh < fretCount) return [notes[0], at(1, third), at(2, seventh)];
    }
    const needed = tones.filter((t) => tones.length === 3 || t.degree !== '5').map((t) => t.pc);
    let best;
    for (const a of notes) {
      if (a.m % 12 !== needed[0]) continue;
      for (const b of notes) {
        if (b.i <= a.i) continue;
        for (const c of notes) {
          if (c.i <= b.i) continue;
          const block = [a, b, c];
          if (!needed.every((pc) => block.some((p) => p.m % 12 === pc))) continue;
          if (!best || c.i - a.i <= best[2].i - best[0].i) best = block;
        }
      }
    }
    return best;
  }
  function extension(g, quality, simple = false) {
    const { pc, form, offset } = g;
    const info = chordInfo(pc, quality);
    let template = quality === 'major' ? shapes[form] : templates[form][quality];
    // At the last A form the suspended fourth would land on fret 21.
    // Put it on string 4 instead and leave the original third silent.
    if (form === 'A' && quality === 'sus4' && offset + template[4] >= fretCount) template = [-1, 0, 0, 2, -1, 0];
    const frets = template.map((f) => (f < 0 ? -1 : offset + f));
    let notes = frets.flatMap((f, i) => (f < 0 ? [] : [at(i, f)]));
    if (simple) {
      notes = simplify(notes, info.tones, form);
      frets.fill(-1);
      for (const p of notes) frets[p.i] = p.f;
    }
    return { ...info, form, offset, simple, notes, frets, strings: notes.map((p) => 6 - p.i).join('') };
  }

  const maxStretch = 3;
  function chordSolutions(v, min, max) {
    const pcs = new Set(v.notes.map((p) => p.m % 12));
    const choices = v.notes.map(({ i }) =>
      points.filter((p) => p.i === i && p.f >= min && p.f <= max && pcs.has(p.m % 12)),
    );
    const results = [];
    function visit(notes, lo, hi) {
      if (notes.length === choices.length) {
        if (Math.min(...notes.map((p) => p.m)) % 12 !== v.pc) return;
        if (new Set(notes.map((p) => p.m % 12)).size !== pcs.size) return;
        if (notes.every((p, i) => p === v.notes[i])) results.unshift(notes);
        else results.push(notes);
        return;
      }
      for (const p of choices[notes.length]) {
        const low = p.f ? Math.min(lo, p.f) : lo;
        const high = Math.max(hi, p.f);
        if (high - low <= maxStretch) visit([...notes, p], low, high);
      }
    }
    visit([], fretCount, 0);
    return results;
  }
  return { qualities, qualityNames, chordInfo, extension, chordSolutions, maxStretch };
}

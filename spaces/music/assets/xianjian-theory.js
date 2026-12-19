// Shared by the four practice views. i = 0 is the low E, f = 0 is an open string.
// Pitch classes describe harmony. MIDI numbers distinguish unisons from octaves.
function createPracticeTheory(tuning) {
  const roots = majorKeys;
  const roles = ['根音', '三音', '五音', '七音'];
  const qualities = [
    { suffix: '', short: '大三', degrees: ['1', '3', '5'], fit: 0 },
    { suffix: 'm', short: '小三', degrees: ['1', '♭3', '5'], fit: 1 },
    { suffix: '7', short: '属七', degrees: ['1', '3', '5', '♭7'], fit: 4 },
    { suffix: 'maj7', short: '大七', degrees: ['1', '3', '5', '7'], fit: 0 },
    { suffix: 'm7', short: '小七', degrees: ['1', '♭3', '5', '♭7'], fit: 1 },
  ];

  const triads = [
    ...qualities.slice(0, 2),
    { suffix: 'dim', short: '减三', degrees: ['1', '♭3', '♭5'] },
    { suffix: 'aug', short: '增三', degrees: ['1', '3', '♯5'] },
  ];
  const scales = [
    ...['自然大调', '自然小调', '大调五声', '小调五声'].map((name, i) => ({
      name,
      degrees: scalePatterns[['major', 'minor', 'major5', 'minor5'][i]][1],
    })),
    { name: '混合利底亚', degrees: ['1', '2', '3', '4', '5', '6', '♭7'] },
    { name: '多利亚', degrees: ['1', '2', '♭3', '4', '5', '6', '♭7'] },
  ];
  // Move all frets, including the nut, by the same offset. The short seventh
  // voicings keep 1, 3 and 7. Their string sets need not be contiguous.
  const shapes = [
    {
      id: 'C',
      pc: 0,
      grips: ['x32010', 'x3101x', 'x323x3', 'x32000', 'x313x3'],
      small: ['321', '543', '543', '542', '543'],
    },
    {
      id: 'A',
      pc: 9,
      grips: ['x02220', 'x02210', 'x02020', 'x02120', 'x02010'],
      small: ['321', '321', '532', '532', '532'],
    },
    {
      id: 'G',
      pc: 7,
      grips: ['320003', '3100xx', '320001', '320002', '3100x1'],
      small: ['654', '654', '651', '651', '651'],
    },
    {
      id: 'E',
      pc: 4,
      grips: ['022100', '022000', '020100', '021100', '020000'],
      small: ['321', '321', '643', '643', '643'],
    },
    {
      id: 'D',
      pc: 2,
      grips: ['xx0232', 'xx0231', 'xx0212', 'xx0222', 'xx0211'],
      small: ['321', '321', '421', '421', '421'],
    },
  ];
  const letters = 'CDEFGAB',
    natural = scalePatterns.major[0];
  function spellPitch(pc, letter) {
    const alter = ((pc - natural[letter] + 18) % 12) - 6;
    const note = letters[letter] + (alter > 0 ? '♯' : '♭').repeat(Math.abs(alter));
    return { pc, note, base: natural[letter] + alter };
  }
  function spelling(key, degree) {
    const step = Number(degree.at(-1)) - 1;
    const rel = natural[step] + (degree.includes('♯') ? 1 : degree.includes('♭') ? -1 : 0);
    const letter = (letters.indexOf(roots[key][0]) + step) % 7;
    return { ...spellPitch((key + rel) % 12, letter), rel, degree };
  }
  const chord = (key, q) => roots[key] + qualities[q].suffix;
  const tones = (key, q) => qualities[q].degrees.map((d) => spelling(key, d));
  const scaleOf = (key, idx) => scales[idx].degrees.map((d) => spelling(key, d));
  const locationId = (i, f) => i + '-' + f;
  const point = (i, f, tone, role) => ({ i, f, ...tone, role, midi: tuning[i] + f, id: locationId(i, f) });
  const pitch = (p) => p.note + ((p.midi - p.base) / 12 - 1);
  const locationName = (p) => 6 - p.i + ' 弦 ' + (p.f === 0 ? '空弦' : p.f + ' 品');
  const readable = (p) =>
    locationName(p) +
    ' · ' +
    pitch(p) +
    (p.role >= 0 ? ' · ' + roles[p.role] : p.degree ? ' · 音阶 ' + p.degree + ' 级' : '');
  function makeGrip(shape, offset, q, small = false) {
    const key = (shape.pc + offset) % 12,
      notes = tones(key, q),
      points = [];
    [...shape.grips[q]].forEach((v, i) => {
      if (v === 'x' || (small && !shape.small[q].includes(String(6 - i)))) return;
      const f = offset + Number(v);
      const role = notes.findIndex((t) => t.pc === (tuning[i] + f) % 12);
      points.push(point(i, f, notes[role], role));
    });
    return {
      shape,
      offset,
      key,
      q,
      notes,
      points,
      small,
      sym: chord(key, q),
      lo: Math.min(...points.map((p) => p.f)),
      hi: Math.max(...points.map((p) => p.f)),
    };
  }
  function five(key, q) {
    return shapes.map((s) => makeGrip(s, (key - s.pc + 12) % 12, q)).sort((a, b) => a.offset - b.offset);
  }
  const seq = (g) => tuning.map((_, i) => g.points.find((p) => p.i === i)?.f ?? '×');
  const common = (a, b) => a.points.filter((p) => b.points.some((x) => x.id === p.id));
  function scalePositions(g, idx) {
    const notes = scaleOf(g.key, idx),
      cells = [],
      line = [];
    const start = g.points.find((p) => p.role === 0).midi;
    for (let i = 0; i < 6; i++)
      for (let f = g.offset; f <= g.offset + 4; f++) {
        const pc = (tuning[i] + f) % 12;
        const tone = notes.find((n) => n.pc === pc);
        const role = g.notes.findIndex((n) => n.pc === pc);
        if (role < 0 && !tone) continue;
        cells.push({ ...point(i, f, role < 0 ? tone : g.notes[role], role), inScale: !!tone });
      }
    for (const n of [...notes, { rel: 12 }]) {
      const picks = cells.filter((c) => c.midi === start + n.rel);
      const best = picks.find((c) => g.points.some((p) => p.id === c.id)) || picks[0];
      if (best) line.push(best);
    }
    const out = g.notes.filter((t) => !notes.some((n) => t.pc === n.pc));
    return { cells, line, notes, out };
  }
  function changeList(a, b) {
    const moves = [];
    for (let i = 0; i < 4; i++) {
      const before = a.notes[i],
        after = b.notes[i];
      if (before?.pc === after?.pc) continue;
      const delta = before && after ? after.rel - before.rel : 0;
      moves.push({
        head: !before ? '加入' + roles[i] : !after ? '去掉' + roles[i] : roles[i],
        note: [before?.note, after?.note].filter(Boolean).join(' → '),
        detail: delta ? (delta > 0 ? '升' : '降') + ' 1 个半音' : (after || before).degree + ' 级',
      });
    }
    return moves;
  }

  function commonPitch(m) {
    const aa = m.base.points.filter((p) => p.role === 0),
      bb = m.next.points.filter((p) => p.role === 0);
    return aa
      .flatMap((x) => bb.map((y) => [x, y]))
      .sort(
        ([a, b], [c, d]) =>
          Math.abs(a.midi - b.midi) - Math.abs(c.midi - d.midi) || Math.abs(a.f - b.f) - Math.abs(c.f - d.f),
      )[0];
  }

  // Build close-position triads from the bass up, allowing one fret of space
  // below each major shape so changing quality keeps the same hand position.
  const inversions = ['原位', '第一转位', '第二转位'];
  function triad(key, q, group, inv) {
    const quality = triads[q];
    const notes = quality.degrees.map((d) => spelling(key, d));
    const order = [inv, (inv + 1) % 3, (inv + 2) % 3];
    const standard = tones(key, 0);
    const first = 3 - group;
    const frets = order.map((role, k) => {
      const rise = role < inv ? 12 : 0;
      return 60 + key + standard[role].rel + rise - tuning[first + k];
    });
    const shift = 12 * Math.floor((Math.min(...frets) - 1) / 12);
    const points = order.map((r, k) =>
      point(first + k, frets[k] - shift + notes[r].rel - standard[r].rel, notes[r], r),
    );
    const sym = roots[key] + quality.suffix + (inv ? '/' + notes[inv].note : '');
    return {
      sym,
      notes,
      points,
      inv,
      lo: Math.min(...points.map((p) => p.f)),
      hi: Math.max(...points.map((p) => p.f)),
    };
  }

  function fretPoints(first = 0, last = fretCount - 1, string = 0) {
    const positions = [];
    for (let i = 5; i >= 0; i--) {
      if (string && 6 - i !== string) continue;
      for (let f = first; f <= last; f++) {
        const pc = (tuning[i] + f) % 12;
        positions.push(point(i, f, { pc, base: pc, note: roots[pc] }, -1));
      }
    }
    return positions;
  }

  const intervalNames = [
    '纯一度',
    '小二度',
    '大二度',
    '小三度',
    '大三度',
    '纯四度',
    '三全音',
    '纯五度',
    '小六度',
    '大六度',
    '小七度',
    '大七度',
    '纯八度',
  ];
  // Spell the destination by interval (the tritone uses an augmented fourth).
  // Match absolute pitch, not only pitch class, so a unison never becomes an octave.
  function intervalTargets(pool, start, delta) {
    const steps = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6, 7];
    const letter = (letters.indexOf(start.note[0]) + Math.sign(delta) * steps[Math.abs(delta)] + 7) % 7;
    return pool.filter((p) => p.midi === start.midi + delta).map((p) => ({ ...p, ...spellPitch(p.pc, letter) }));
  }
  function distance(delta) {
    const n = Math.abs(delta);
    const octaves = Math.floor(n / 12),
      rest = n % 12;
    if (n <= 12) return intervalNames[n];
    return octaves + ' 个八度' + (rest ? ' + ' + intervalNames[rest] : '');
  }

  // Pick only from notes present in the chosen window and on the selected string.
  function question(pool, naturals, prev, random = Math.random) {
    const keys = [...new Set(pool.map((p) => p.pc))].filter((k) => !naturals || natural.includes(k));
    const available = keys.length > 1 ? keys.filter((k) => k !== prev) : keys;
    const pc = available[Math.floor(random() * available.length)];
    const targets = pool.filter((p) => p.pc === pc);
    return { pc, targets, example: targets[Math.floor(random() * targets.length)] };
  }
  return {
    roots,
    roles,
    qualities,
    triads,
    scales,
    chord,
    locationId,
    pitch,
    locationName,
    readable,
    makeGrip,
    five,
    seq,
    common,
    scalePositions,
    changeList,
    commonPitch,
    inversions,
    triad,
    fretPoints,
    intervalNames,
    intervalTargets,
    distance,
    question,
  };
}

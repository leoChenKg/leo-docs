import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const script = (file) => readFileSync(new URL('../../../assets/' + file, import.meta.url), 'utf8');
const context = {};
runInNewContext(
  [
    'xianjian-fretboard.js',
    'xianjian-caged-chords.js',
    'xianjian-caged-music.js',
    'xianjian-caged-progression.js',
    'xianjian-caged-tasks.js',
    'xianjian-course.js',
  ]
    .map(script)
    .join('\n'),
  context,
);
const tuning = [40, 45, 50, 55, 59, 64];
const names = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ');
const shapes = {
  C: [-1, 3, 2, 0, 1, 0],
  A: [-1, 0, 2, 2, 2, 0],
  G: [3, 2, 0, 0, 0, 3],
  E: [0, 2, 2, 1, 0, 0],
  D: [-1, -1, 0, 2, 3, 2],
};
const music = context.createCagedMusic({ tuning, shapes, names });
const { lessons, make, grade, groups } = context.createCagedCourse({ tuning, shapes, names }, music);
const midi = (key) => tuning[Number(key[0])] + Number(key.slice(2));
const positions = (max) => tuning.flatMap((_, i) => Array.from({ length: max + 1 }, (_, f) => i + '-' + f));

function checkQuestion(q) {
  assert.ok(q.answer.length > 0);
  if (!['path', 'progression'].includes(q.kind)) assert.equal(new Set(q.answer).size, q.answer.length);
  assert.ok(grade(q, q.answer).ok);
  if (q.kind === 'progression')
    assert.ok(
      grade(
        q,
        q.answer.map((a) => [...a].reverse()),
      ).ok,
    );
  else assert.equal(grade(q, [...q.answer].reverse()).ok, !['order', 'path'].includes(q.kind));
  assert.equal(grade(q, []).ok, false);
  if (q.max === 5 && !q.min) assert.equal(q.start, 0);
  for (const text of [q.prompt, q.hint, q.explain]) {
    assert.ok(text);
    assert.doesNotMatch(text, /undefined|NaN/);
  }
  const keys = [...(q.given ?? [])];
  if (q.kind === 'choice') {
    assert.ok(q.choices.includes(q.answer[0]));
    const wrong = q.choices.find((value) => value !== q.answer[0]);
    assert.equal(grade(q, [wrong]).ok, false);
  } else if (q.kind === 'order') {
    assert.deepEqual([...q.choices].sort(), [...q.answer].sort());
    assert.equal(q.answer.length, 5);
  } else if (q.kind === 'move') {
    assert.ok(Number(q.answer[0]) >= 0 && Number(q.answer[0]) < 12);
    assert.notEqual(String(q.offset), q.answer[0]);
  } else {
    keys.push(...q.answer.flat());
    if (q.kind === 'grip') {
      assert.equal(q.answer.length, 6);
      q.answer.forEach((key, i) => assert.equal(key[0], String(i)));
      assert.ok(q.given.every((key) => q.answer.includes(key)));
    }
  }
  keys.forEach((key) => {
    assert.match(key, /^[0-5]-(-1|\d+)$/);
    if (q.min != null) assert.ok(Number(key.slice(2)) >= q.min);
    assert.ok(Number(key.slice(2)) <= q.max);
  });
  if (groups[3].includes(q.type) || groups[4].includes(q.type)) {
    const { first, span } = context.fretRange(320, q.start, false);
    for (const key of q.given ?? []) {
      const f = Number(key.slice(2));
      assert.ok(f >= first && f < first + span, q.prompt + ' ' + key);
    }
  }
}

test('All nine stages have a guided task, an independent task and a different transfer task for each lesson', () => {
  assert.equal(lessons.length, 57);
  assert.equal(new Set(lessons.map((item) => item.id)).size, lessons.length);
  for (const lesson of lessons) {
    assert.ok(lesson.title && lesson.text && lesson.task);
    const questions = [0, 1, 2].map((variant) => make(lesson.type, { lesson: lesson.id, variant, seed: 5 }));
    questions.forEach(checkQuestion);
    assert.equal(new Set(questions.map((q) => q.prompt)).size, 3, lesson.id);
    if (groups.slice(5).some((types) => types.includes(lesson.type))) {
      assert.equal(new Set(questions.map((q) => q.answer.join(','))).size, 3, lesson.id);
    }
  }
  assert.equal(make('roots', { lesson: '2.1', variant: 1 }).type, 'complete');
  const transfer = make('roots', { lesson: '2.1', variant: 2 });
  assert.equal(transfer.type, 'restore');
  assert.equal(transfer.shape, 'A');
  assert.deepEqual([...make('anchor', { lesson: '3.4' }).answer], ['0--1', '1-3', '2-5', '3-5', '4-5', '5-3']);
  assert.equal(make('chord', { lesson: '3.5' }).answer[0], 'A');
});

test('Pitch, pitch class and octave exercises accept exactly the specified positions, including fret zero and repeated notes', () => {
  for (const max of [5, 12, 20]) {
    const range = positions(max);
    for (let pc = 0; pc < 12; pc++) {
      for (const type of ['all', 'find', 'name', 'bass', 'octave', 'unison']) {
        const q = make(type, { max, pc, seed: pc });
        checkQuestion(q);
        if (q.kind === 'choice') {
          assert.equal(q.hideTuning, true);
          assert.equal(q.answer[0], names[midi(q.given[0]) % 12]);
          if (type === 'bass') {
            assert.match(q.given[0], /^[01]-/);
            assert.match(q.answer[0], /^[A-G]$/);
          }
        } else if (type === 'all' || type === 'find') {
          const expected = range.filter(
            (key) => midi(key) % 12 === pc && (type === 'all' || key[0] === q.answer[0][0]),
          );
          assert.deepEqual([...q.answer], expected);
        } else {
          const ref = q.given[0];
          const target = midi(ref) + (type === 'octave' ? 12 : 0);
          assert.deepEqual(
            [...q.answer],
            range.filter((key) => key !== ref && midi(key) === target),
          );
        }
      }
    }
  }
  const octave = make('octave', { lesson: '1.5' });
  assert.deepEqual([...octave.answer], ['3-5', '4-1']);
  assert.match(grade(octave, ['1-3']).message, /参考音/);
  assert.match(grade(octave, ['0-0']).message, /低 20 个半音/);
  assert.ok(make('all', { pc: 0, max: 20 }).answer.includes('0-20'));
});

test('Open forms distinguish muted, open and unselected strings and include open roots', () => {
  for (const [shape, frets] of Object.entries(shapes)) {
    const expected = frets.map((f, i) => i + '-' + f);
    for (const type of ['identify', 'roots', 'complete', 'restore', 'string']) {
      const q = make(type, { shape, seed: 0 });
      checkQuestion(q);
      assert.equal(!!q.hideTuning, type === 'string');
      if (q.kind === 'grip') assert.deepEqual([...q.answer], expected);
      else assert.deepEqual([...q.given], expected);
      if (type === 'roots')
        assert.deepEqual(
          [...q.answer],
          expected.filter((key) => !key.endsWith('--1') && names[midi(key) % 12] === shape),
        );
    }
  }
  const g = make('roots', { shape: 'G' });
  assert.deepEqual([...g.answer], ['0-3', '3-0', '5-3']);
  const partial = grade(g, ['0-3', '1-2']);
  assert.deepEqual([...partial.right], ['0-3']);
  assert.deepEqual([...partial.wrong], ['1-2']);
  assert.deepEqual([...partial.missing], ['3-0', '5-3']);
  assert.match(partial.message, /B2/);
  const c = make('restore', { shape: 'C' });
  assert.match(grade(c, ['0-0']).message, /跳过/);
  assert.match(grade(c, ['3--1']).message, /需要发声/);
  assert.match(grade(c, c.answer.slice(1)).message, /1 根弦未选/);
});

test('Every root and form has a unique nut position within 0–11, and transposition preserves muted strings', () => {
  for (const [shape, frets] of Object.entries(shapes)) {
    for (let pc = 0; pc < 12; pc++) {
      const target = (pc - names.indexOf(shape) + 12) % 12;
      const expected = frets.map((f, i) => i + '-' + (f < 0 ? -1 : f + target));
      for (const type of ['anchor', 'chord', 'move', 'shift']) {
        const q = make(type, { shape, pc, seed: pc });
        checkQuestion(q);
        if (type === 'anchor') {
          assert.deepEqual([...q.answer], expected);
          assert.equal(q.given.length, 1);
          assert.equal(midi(q.given[0]) % 12, pc);
        } else if (type === 'chord') {
          assert.deepEqual([...q.given], expected);
          assert.equal(q.answer[0], context.scaleTones(pc, 'major')[0].name);
        } else {
          assert.equal(q.answer[0], String(target));
          if (type === 'shift') {
            assert.ok(Math.abs(target - q.offset) <= 2);
            assert.match(q.prompt, target > q.offset ? /升高/ : /降低/);
            assert.match(q.prompt, Math.abs(target - q.offset) === 2 ? /全音/ : /半音/);
          }
          const feedback = grade(q, [String(q.offset)]);
          assert.match(feedback.message, target > q.offset ? /高品移动/ : /低品移动/);
        }
      }
    }
  }
});

test('Mixed practice retains seeded questions from each of the four earlier releases', () => {
  const types = new Set();
  const legacy = new Set();
  const second = new Set();
  const third = new Set();
  const fourth = new Set();
  for (let seed = 0; seed < 160; seed++) {
    const recipe = { seed, max: [5, 12, 20][seed % 3] };
    const q = make('mixed', recipe);
    checkQuestion(q);
    types.add(q.type);
    legacy.add(make('mixed', { ...recipe, legacy: true }).type);
    second.add(make('mixed', { ...recipe, legacy: 2 }).type);
    third.add(make('mixed', { ...recipe, legacy: 3 }).type);
    fourth.add(make('mixed', { ...recipe, legacy: 4 }).type);
    assert.equal(JSON.stringify(q), JSON.stringify(make('mixed', recipe)));
    assert.ok(grade(JSON.parse(JSON.stringify(q)), q.answer).ok);
  }
  assert.equal(types.size, 55);
  assert.deepEqual(types, new Set(groups.flat()));
  assert.equal(legacy.size, 15);
  assert.deepEqual(legacy, new Set(groups.slice(0, 3).flat()));
  assert.equal(second.size, 27);
  assert.deepEqual(second, new Set(groups.slice(0, 5).flat()));
  assert.equal(third.size, 40);
  assert.deepEqual(third, new Set(groups.slice(0, 7).flat()));
  assert.equal(fourth.size, 47);
  assert.deepEqual(fourth, new Set(groups.slice(0, 8).flat()));
  assert.deepEqual([...make('mixed', { legacy: true, seed: 0 }).answer], ['3-10', '4-6', '5-1']);
  assert.deepEqual([...make('mixed', { legacy: 2, seed: 9 }).answer], ['3 · 三音']);
  assert.deepEqual([...make('mixed', { legacy: 3, seed: 1 }).answer], ['1-0', '2-1', '3-2', '4-4']);
  assert.deepEqual([...make('mixed', { legacy: 4, seed: 1 }).answer], ['0-0', '1-2', '2-2', '3-1', '4-0', '5-0']);
});

test('Full-neck exploration keeps the cycle, shared notes, chord tones and octave paths for every root', () => {
  for (let pc = 0; pc < 12; pc++) {
    const placements = music.major[pc];
    assert.equal(new Set(placements.slice(0, 5).map((g) => g.form)).size, 5);
    for (const [index, grip] of placements.entries()) {
      const previous = placements[index - 1];
      assert.ok(grip.notes.every((p) => p.f >= 0 && p.f <= 20 && midi(p.key) === p.m));
      assert.equal(grip.notes[0].m % 12, pc);
      assert.deepEqual(new Set(grip.notes.map((p) => (p.m - pc) % 12)), new Set([0, 4, 7]));
      assert.equal(music.closest(grip.form, pc, grip.offset).offset, grip.offset);
      assert.equal(music.grip(grip.form, grip.offset).pc, pc);
      if (previous) {
        assert.ok(grip.offset > previous.offset);
        assert.ok(grip.notes.some((p) => previous.notes.some((q) => p.key === q.key)));
      }
      if (index >= 5) assert.equal(grip.offset, placements[index - 5].offset + 12);
      for (const [layer, steps] of Object.entries({
        major: [0, 2, 4, 5, 7, 9, 11, 12],
        major5: [0, 2, 4, 7, 9, 12],
        arp: [0, 4, 7, 12],
      })) {
        const octave = music.octave(grip, layer);
        assert.deepEqual(
          Array.from(octave, (p) => p.m - grip.notes[0].m),
          steps,
        );
      }
    }
  }
});

test('Neighbor, shared, carry-over and transposition questions honor the selected form and actual fret order', () => {
  const shared = make('shared', { lesson: '4.2' });
  assert.deepEqual([...shared.answer], ['2-5', '3-5', '4-5']);
  assert.match(grade(shared, ['0-8']).message, /同弦同品/);
  const connect = make('connect', { lesson: '4.3' });
  assert.deepEqual([...connect.given], [...shared.answer]);
  assert.deepEqual([...connect.answer], ['0-8', '1-7', '2-5', '3-5', '4-5', '5-8']);
  for (const [pc, cycle] of music.major.entries()) {
    for (const shape of Object.keys(shapes)) {
      for (const type of ['next', 'shared', 'connect', 'transpose']) {
        for (const seed of [0, 1]) {
          const q = make(type, { pc, shape, seed });
          checkQuestion(q);
          assert.equal(q.pc, pc);
          assert.equal(q.shape, shape);
          const index = cycle.findIndex((g) => g.form === shape && g.offset === q.offset);
          const g = cycle[index];
          if (type === 'next') {
            const neighbor = cycle[index + (q.prompt.includes('向低品') ? -1 : 1)];
            assert.equal(q.answer[0], neighbor.form);
            assert.deepEqual(
              [...q.given],
              Array.from(g.notes, (p) => p.key),
            );
          } else if (type === 'shared' || type === 'connect') {
            const h = cycle[index + (type === 'connect' ? -1 : 1)];
            const expected = g.notes.filter((p) => h.notes.some((n) => n.key === p.key)).map((p) => p.key);
            assert.deepEqual([...(type === 'connect' ? q.given : q.answer)], [...expected]);
            if (type === 'shared')
              assert.deepEqual(new Set(q.given), new Set([...g.notes, ...h.notes].map((p) => p.key)));
          } else
            assert.equal(
              index,
              cycle.findIndex((item) => item.form === shape),
            );
          if (q.kind === 'grip')
            assert.deepEqual(
              [...q.answer],
              Array.from(g.frets, (f, i) => i + '-' + f),
            );
        }
      }
    }
  }
});

test('Order is positional and the map counts every full octave repeat, merging only equal string and fret pairs', () => {
  assert.equal(make('order', { pc: 7 }).answer.join(''), 'GEDCA');
  for (let pc = 0; pc < 12; pc++) {
    const order = make('order', { pc });
    const map = make('map', { pc });
    checkQuestion(order);
    checkQuestion(map);
    const expected = new Set();
    const placements = [];
    for (const [shape, frets] of Object.entries(shapes)) {
      for (let f = (pc - names.indexOf(shape) + 12) % 12; f + Math.max(...frets) <= 20; f += 12) {
        placements.push({ shape, f });
        frets.forEach((offset, i) => {
          if (offset >= 0) expected.add(i + '-' + (f + offset));
        });
      }
    }
    assert.deepEqual(new Set(map.answer), expected);
    assert.deepEqual(
      [...order.answer],
      placements
        .sort((a, b) => a.f - b.f)
        .slice(0, 5)
        .map((p) => p.shape),
    );
    const [a, b, c, d, e] = order.answer;
    const swapped = grade(order, [a, c, b, d, e]);
    assert.equal(swapped.ok, false);
    assert.deepEqual([...swapped.wrong], [c, b]);
    assert.match(swapped.message, /第 2/);
    assert.equal(grade(order, [a, b, c, d, e, e]).ok, false);
    const extra = positions(20).find((key) => !expected.has(key));
    assert.match(grade(map, [...map.answer, extra]).message, /完整指型/);
  }
});

test('Interval, degree location and missing thirds are relative to the chord and bounded to its shape', () => {
  const deltas = { 1: 0, 3: 4, 5: 7 };
  for (let pc = 0; pc < 12; pc++) {
    for (const shape of Object.keys(shapes)) {
      const options = { pc, shape, seed: pc };
      const g = music.closest(shape, pc);
      const interval = make('interval', options);
      checkQuestion(interval);
      assert.equal((midi(interval.given[0]) - pc) % 12, deltas[interval.answer[0][0]]);
      for (const type of ['locate', 'third']) {
        const q = make(type, options);
        checkQuestion(q);
        const degree = type === 'third' ? '3' : q.prompt.match(/所有 (\d) 级/)[1];
        const expected = g.notes.filter((p) => (p.m - pc) % 12 === deltas[degree]);
        assert.deepEqual(
          [...q.answer],
          Array.from(expected, (p) => p.key),
        );
        assert.deepEqual(new Set([...q.given, ...q.answer]), new Set(g.notes.map((p) => p.key)));
        if (type === 'third') assert.ok(q.given.every((key) => !q.answer.includes(key)));
        const other = positions(20).find((k) => (midi(k) - pc) % 12 === deltas[degree] && !q.answer.includes(k));
        assert.match(grade(q, [other]).message, /级数正确/);
      }
    }
  }
});

test('All 12 roots and four string groups accept exactly the close-position triads in range', () => {
  for (const strings of ['654', '543', '432', '321']) {
    const indices = [...strings].map((s) => 6 - Number(s));
    for (let pc = 0; pc < 12; pc++) {
      const triads = music.triads(pc, strings);
      const basses = Array.from(triads, (v) => v.notes[0].m);
      assert.deepEqual(
        basses,
        [...basses].sort((a, b) => a - b),
      );
      assert.deepEqual(new Set(triads.map((v) => v.inversion)), new Set([0, 1, 2]));
      const seen = new Set();
      for (let seed = 0; seed < 12; seed++) {
        const inversion = make('inversion', { pc, strings, seed });
        checkQuestion(inversion);
        assert.equal(inversion.inversion, [0, 4, 7].indexOf((midi(inversion.given[0]) - pc) % 12));
        seen.add(inversion.given.join(','));
      }
      assert.equal(seen.size, triads.length);
      for (const max of [12, 20]) {
        // Build an independent oracle from per-string chord tones, ignoring CAGED patterns.
        const tones = indices.map((i) =>
          positions(max).filter((k) => +k[0] === i && [0, 4, 7].includes((midi(k) - pc) % 12)),
        );
        const legal = [];
        for (const low of tones[0])
          for (const mid of tones[1])
            for (const high of tones[2]) {
              const keys = [low, mid, high];
              const [a, b, c] = keys.map(midi);
              if (a < b && b < c && c - a < 12 && new Set([a % 12, b % 12, c % 12]).size === 3) legal.push(keys);
            }
        assert.ok(legal.length >= 2);
        for (const type of ['triad', 'voice']) {
          const recipe = { pc, strings, max, seed: pc };
          const q = make(type, recipe);
          checkQuestion(q);
          assert.deepEqual(q, make(type, recipe));
          assert.equal(q.max, max);
          const expected = legal.filter(
            ([low]) => type === 'triad' || [0, 4, 7][q.inversion] === (midi(low) - pc) % 12,
          );
          assert.deepEqual(
            Array.from(q.solutions, (keys) => [...keys]),
            expected,
          );
          for (const keys of legal) {
            const result = grade(q, keys);
            assert.equal(result.ok, expected.includes(keys));
            if (!result.ok) continue;
            assert.match(result.explain, new RegExp(keys.map((k) => k.slice(2)).join(' ') + ' 品'));
            const partial = grade(q, keys.slice(1));
            assert.deepEqual([...partial.missing], [keys[0]]);
            assert.equal(partial.wrong.length, 0);
            assert.equal(grade(q, [keys[0], keys[1], keys[1]]).ok, false);
          }
          assert.equal(grade(q, [...q.answer, indices[0] + '-' + (max + 1)]).ok, false);
        }
      }
    }
  }
});

test('An alternate C voicing gets its own bass, inversion and fingering explanation', () => {
  const q = make('triad', { lesson: '5.4' });
  assert.deepEqual([...q.answer], ['3-5', '4-5', '5-3']);
  const first = grade(q, ['3-9', '4-8', '5-8']);
  assert.ok(first.ok);
  assert.match(first.explain, /9 8 8 品.*最低音是 E.*第一转位/);
  const second = make('voice', { lesson: '5.6', variant: 1 });
  assert.deepEqual([...second.answer], ['3-12', '4-13', '5-12']);
  for (const keys of [
    ['3-0', '4-1', '5-0'],
    ['3-12', '4-13', '5-12'],
  ])
    assert.ok(grade(second, keys).ok);
  assert.equal(grade(second, ['3-5', '4-5', '5-3']).ok, false);
  assert.equal(grade(q, ['3-0', '4-5', '5-8']).ok, false); // G3, E4, C5 span more than an octave.
  assert.match(grade(q, ['2-5', '4-5', '5-8']).message, /只在/);
});

test('The A shape of C expands to a full arpeggio and the same scale positions as A minor', () => {
  const anchor = music.grip('A', 3);
  const c = music.region(anchor);
  const am = music.region(anchor, true);
  assert.deepEqual([c.min, c.max], [2, 5]);
  assert.deepEqual(
    Array.from(c.arp, (p) => p.key),
    ['0-3', '1-3', '2-2', '2-5', '3-5', '4-5', '5-3'],
  );
  assert.deepEqual(
    Array.from(music.path(c), (p) => p.key),
    ['1-3', '2-2', '2-5', '3-5'],
  );
  assert.deepEqual(
    Array.from(music.path(c), (p) => p.m),
    [48, 52, 55, 60],
  );
  assert.deepEqual(
    Array.from(music.path(am), (p) => p.m),
    [45, 48, 52, 57],
  );
  assert.deepEqual(
    Array.from(c.tones, (t) => t.name),
    [...'CDEFGAB'],
  );
  assert.deepEqual(
    Array.from(am.tones, (t) => t.name),
    [...'ABCDEFG'],
  );
  for (const [r, chord, added, rest] of [
    [c, 'CEG', 'DA', 'FB'],
    [am, 'ACE', 'DG', 'BF'],
  ]) {
    const notes = (layer) => new Set(layer.map((p) => music.nameOf(p.m, 0)));
    assert.deepEqual(notes(r.arp), new Set(chord));
    assert.deepEqual(notes(r.penta.filter((p) => !r.arp.includes(p))), new Set(added));
    assert.deepEqual(notes(r.scale.filter((p) => !r.penta.includes(p))), new Set(rest));
  }
});

test('Each relative minor keeps the note spellings of its parent key in both directions', () => {
  const relatives = 'A B♭ B C C♯ D D♯ E F F♯ G G♯'.split(' ');
  for (const [pc, name] of relatives.entries()) {
    const anchor = music.closest('A', pc);
    const major = music.region(anchor);
    const minor = music.region(anchor, true);
    assert.equal(music.relativeMinors[minor.pc], name);
    assert.equal(minor.tones[0].name, name);
    assert.deepEqual(
      Array.from(minor.tones, (t) => t.name),
      [...major.tones.slice(5), ...major.tones.slice(0, 5)].map((t) => t.name),
    );
    const toMinor = make('relative', { pc, minor: false });
    const toMajor = make('relative', { pc, minor: true });
    assert.equal(toMinor.answer[0], name);
    assert.equal(toMajor.answer[0], anchor.name);
    assert.ok(toMajor.prompt.startsWith(name + ' 自然小调'));
  }
});

test('Every position including octave repeats and fretboard edges supports both keys, every layer and both spans', () => {
  const patterns = [
    { arp: [0, 4, 7], penta: [0, 2, 4, 7, 9], scale: [0, 2, 4, 5, 7, 9, 11] },
    { arp: [0, 3, 7], penta: [0, 3, 5, 7, 10], scale: [0, 2, 3, 5, 7, 8, 10] },
  ];
  for (const [pc, cycle] of music.major.entries()) {
    for (const [index, g] of cycle.entries()) {
      for (const cross of [false, true]) {
        const major = music.region(g, false, cross);
        const minor = music.region(g, true, cross);
        assert.equal(major.neighbor, cross ? (cycle[index + 1] ?? cycle[index - 1]) : null);
        assert.deepEqual(major.scale, minor.scale);
        assert.deepEqual(major.penta, minor.penta);
        assert.deepEqual(major.shape, g.notes);
        assert.notEqual(music.path(major, 'scale')[0].m, music.path(minor, 'scale')[0].m);
        for (const r of [major, minor]) {
          assert.equal(r.pc, (pc + (r.minor ? 9 : 0)) % 12);
          assert.ok(r.min >= 0 && r.max <= 20);
          const pattern = patterns[Number(r.minor)];
          assert.equal(new Set(r.shape.map((p) => p.i)).size, r.shape.length);
          assert.deepEqual(new Set(r.shape.map((p) => (p.m - r.pc) % 12)), new Set(pattern.arp));
          assert.ok(r.shape.every((p) => r.arp.includes(p)));
          assert.deepEqual(
            r.root,
            r.arp.filter((p) => p.m % 12 === r.pc),
          );
          for (const [layer, steps] of Object.entries(pattern)) {
            const expected = positions(r.max).filter(
              (key) => Number(key.slice(2)) >= r.min && steps.includes((midi(key) - r.pc) % 12),
            );
            assert.deepEqual(
              Array.from(r[layer], (p) => p.key),
              expected,
            );
            const run = music.path(r, layer);
            assert.equal(run[0].m % 12, r.pc);
            if (!cross && !r.minor) assert.equal(run[0].m, g.notes[0].m);
            if (cross) {
              assert.ok(run[0].f <= r.left.max);
              assert.ok(run.at(-1).f >= r.right.min);
              assert.ok(run[0].f < run.at(-1).f);
            }
            assert.deepEqual(
              Array.from(run, (p) => p.m - run[0].m),
              [...steps, 12],
            );
            const all = music.path(r, layer, 'range');
            assert.deepEqual(
              Array.from(all, (p) => p.m),
              [...new Set(expected.map(midi))].sort((a, b) => a - b),
            );
            assert.ok([...all, ...run].every((p) => r[layer].includes(p)));
          }
        }
      }
    }
  }
});

test('Arpeggio and scale drills are reproducible for all roots, shapes and tonalities, with a real shift for bridge drills', () => {
  for (const type of groups.slice(5, 7).flat()) {
    for (const shape of music.forms) {
      for (let pc = 0; pc < 12; pc++) {
        for (const minor of groups[6].includes(type) ? [false, true] : [false]) {
          const opts = { pc, shape, minor, seed: pc };
          const q = make(type, opts);
          checkQuestion(q);
          assert.deepEqual(q, make(type, opts));
          assert.deepEqual([q.pc, q.shape, q.minor], [pc, shape, minor]);
          const r = music.region(music.closest(shape, pc), minor, q.cross);
          assert.deepEqual([q.min, q.max], [r.min, r.max]);
          if (q.kind === 'points') {
            const expected =
              type === 'addPenta'
                ? r.penta.filter((p) => !r.arp.includes(p))
                : type === 'addScale'
                  ? r.scale.filter((p) => !r.penta.includes(p))
                  : type === 'scaleDegree'
                    ? r.scale.filter((p) => p.m % 12 === midi(q.answer[0]) % 12)
                    : r.arp;
            assert.deepEqual(
              [...q.answer],
              Array.from(expected, (p) => p.key),
            );
            const wrong = r.scale.find((p) => !q.answer.includes(p.key));
            assert.ok(!grade(q, [...q.answer, wrong.key]).ok);
          } else if (type === 'relative') {
            const target = minor ? pc : (pc + 9) % 12;
            assert.equal(q.choices[target], q.answer[0]);
          } else {
            assert.equal(q.kind, 'path');
            assert.ok(q.answer.every((k) => r[q.layer].some((p) => p.key === k)));
            if (q.cross) {
              const frets = q.answer.map((k) => Number(k.slice(2)));
              assert.ok(frets.some((f, i) => f < r.right.min && frets.slice(i + 1).some((n) => n > r.left.max)));
              assert.ok(q.answer.every((k, i) => i === 0 || midi(k) > midi(q.answer[i - 1])));
            }
            assert.equal(q.exact, q.cross || type === 'memory' || type === 'follow');
            assert.ok(!grade(q, q.answer.slice(1)).ok);
            assert.ok(!grade(q, [...q.answer, q.answer[0]]).ok);
          }
        }
      }
    }
  }
});

test('Path grading preserves repeated attacks and checks exact position or in-range MIDI pitch per step', () => {
  const memory = make('memory', { lesson: '6.4', variant: 1 });
  assert.equal(memory.answer[2], memory.answer[3]);
  const short = grade(memory, memory.answer.slice(0, 3));
  assert.deepEqual([...short.matches], [true, true, true]);
  assert.deepEqual([...short.missing], [memory.answer[3], memory.answer[4]]);
  const same = grade(memory, memory.answer);
  assert.equal(same.right.length, memory.answer.length);
  const d = make('scaleRun', { pc: 2, shape: 'D', minor: false });
  const index = d.answer.findIndex((k) => midi(k) === 59);
  assert.ok(index > 0);
  const alternate = [...d.answer];
  alternate[index] = alternate[index] === '3-4' ? '4-0' : '3-4';
  assert.ok(grade(d, alternate).ok);
  const strict = grade({ ...d, exact: true }, alternate);
  assert.equal(strict.matches[index], false);
  assert.match(strict.message, /音高相同/);
  const out = [...d.answer];
  out[index] = '2-9';
  assert.equal(midi(out[index]), 59);
  assert.match(grade(d, out).message, /超出/);
  const c = make('degrees', { lesson: '6.3' });
  const high = [...c.answer];
  high[0] = high.at(-1);
  assert.match(grade(c, high).message, /高一个八度/);
  assert.deepEqual([...grade(c, high).matches], [false, true, true, true]);
  assert.deepEqual([...make('descend', { lesson: '6.5' }).answer], [...c.answer].reverse());
});

test('Guided chord tasks start from C in the A form and change the intended intervals', () => {
  for (const { type, id } of lessons.filter((l) => l.id.startsWith('8.'))) {
    const q = make(type, { lesson: id });
    assert.deepEqual([q.pc, q.shape, q.offset], [0, 'A', 3]);
  }
  const c = ['1-3', '2-5', '3-5', '4-5', '5-3'];
  const cm = c.with(3, '4-4');
  const maj7 = c.with(2, '3-4');
  const dominant = c.with(2, '3-3');
  for (const [type, quality, given, answer] of [
    ['changeThird', 'minor', c, cm],
    ['changeThird', 'major', cm, c],
    ['addSeventh', 'maj7', c, maj7],
    ['addSeventh', '7', c, dominant],
    ['addSeventh', 'm7', cm, cm.with(2, '3-3')],
    ['suspend', 'sus2', c, c.with(3, '4-3')],
    ['suspend', 'sus4', c, c.with(3, '4-6')],
  ]) {
    const q = make(type, { quality, shape: 'A', pc: 0 });
    assert.deepEqual([...q.given], given);
    assert.deepEqual([...q.answer], answer);
  }
  const repair = make('repair', { lesson: '8.5' });
  assert.deepEqual([...repair.given], maj7);
  assert.deepEqual([...repair.answer], dominant);
  assert.match(grade(repair, repair.given).message, /7 级.*低品移动 1 品.*♭7 级 B♭/);
  const shell = make('construct', { lesson: '8.6' });
  assert.deepEqual([...shell.answer], ['1-3', '3-3', '4-4']);
  assert.match(shell.prompt, /Cm7.*1、♭3、♭7，省略 5/);
  assert.match(make('formula', { lesson: '8.4' }).prompt, /1、♭3、5、♭7/);
  const ear = make('hear', { lesson: '8.7' });
  assert.deepEqual([...ear.reference], c);
  assert.deepEqual([...ear.sample], cm);
});

test('All chord-building drills have playable solutions and editable, unsolved starting positions', () => {
  const types = {
    changeThird: ['major', 'minor'],
    addSeventh: ['maj7', '7', 'm7'],
    suspend: ['sus2', 'sus4'],
    repair: music.qualities,
    construct: music.qualities,
  };
  for (const [type, qualities] of Object.entries(types)) {
    for (const shape of music.forms)
      for (let pc = 0; pc < 12; pc++) {
        for (const quality of qualities)
          for (const simple of type === 'construct' ? [false, true] : [false]) {
            const recipe = { pc, shape, quality, simple, seed: pc * 17 };
            const q = make(type, recipe);
            checkQuestion(q);
            assert.deepEqual(q, make(type, recipe));
            assert.deepEqual([q.kind, q.pc, q.shape, q.quality, q.simple], ['build', pc, shape, quality, simple]);
            assert.ok(q.start === q.min && q.min >= 0 && q.max <= 20 && q.max - q.min < 6);
            assert.equal(q.given.length === 0, type === 'construct');
            assert.ok(q.given.every((key) => q.strings.includes(String(6 - Number(key[0])))));
            const initial = grade(q, q.given);
            assert.equal(initial.ok, false);
            assert.doesNotMatch(initial.message + initial.explain, /undefined|NaN/);
            const required = music
              .chordInfo(pc, quality)
              .tones.filter((t, _, all) => !simple || all.length < 4 || t.degree !== '5');
            const pcs = new Set(required.map((t) => t.pc));
            assert.deepEqual(q.tones, required);
            assert.equal(q.bass.pc, pc);
            if (simple) assert.equal(q.strings.length, 3);
            if (type === 'repair') {
              assert.equal(q.given.length, q.answer.length);
              assert.equal(initial.wrong.length, 1);
              assert.equal(initial.missing.length, 1);
              assert.equal(initial.wrong[0][0], initial.missing[0][0]);
              assert.equal(Math.abs(midi(initial.wrong[0]) - midi(initial.missing[0])), 1);
              assert.ok(!pcs.has(midi(initial.wrong[0]) % 12));
            }
            assert.deepEqual([...q.solutions[0]], [...q.answer]);
            for (const keys of q.solutions) {
              assert.equal(keys.map((key) => 6 - Number(key[0])).join(''), q.strings);
              assert.equal(Math.min(...keys.map(midi)) % 12, pc);
              assert.deepEqual(new Set(keys.map((k) => midi(k) % 12)), pcs);
              assert.ok(grade(q, [...keys].reverse()).ok);
            }
          }
      }
  }
});

test('Build grading follows alternate voicings and explains bass, span, string and degree mistakes', () => {
  const opts = { pc: 0, shape: 'A', simple: false };
  const q = make('construct', { ...opts, quality: '7' });
  const alternate = ['1-3', '2-2', '3-3', '4-5', '5-3'];
  const partial = grade(q, alternate.slice(0, -1));
  assert.deepEqual([...partial.wrong], []);
  assert.deepEqual([...partial.missing], ['5-3']);
  const result = grade(q, alternate);
  assert.ok(result.ok);
  assert.match(result.explain, /3 2 3 5 3.*C、E、B♭、E、G/);
  assert.match(grade(q, ['1-7', '2-5', '3-5', '4-5', '5-6']).message, /最低音是 E.*C/);
  assert.match(grade(q, ['0-3', ...alternate]).message, /指定弦组/);
  assert.match(grade(q, ['1-0']).message, /2～7 品/);
  assert.match(grade(q, ['1-4', ...alternate]).message, /同一根弦/);
  const maj7 = make('construct', { ...opts, quality: 'maj7' });
  assert.match(grade(maj7, ['1-3', '2-5', '3-4', '4-5', '5-7']).message, /相差超过 3 品/);
  const cm7 = make('construct', { ...opts, quality: 'm7', simple: true });
  assert.match(grade(cm7, ['1-3', '3-3', '4-5']).message, /3 级.*♭3 级 E♭/);
});

test('Formulas identify the chord while listening prompts and visible positions reveal only the reference', () => {
  for (const shape of music.forms)
    for (let pc = 0; pc < 12; pc++) {
      const g = music.closest(shape, pc);
      const first = make('hear', { pc, shape, quality: 'major' });
      for (const quality of music.qualities) {
        const v = music.extension(g, quality);
        const formula = make('formula', { pc, shape, quality });
        const ear = make('hear', { pc, shape, quality });
        for (const q of [formula, ear]) {
          checkQuestion(q);
          assert.equal(q.kind, 'choice');
          assert.equal(q.given.length, 0);
          assert.deepEqual([...q.answer], [v.name]);
          assert.equal(new Set(q.choices).size, 7);
          const wrong = q.choices.find((name) => name !== v.name);
          assert.match(grade(q, [wrong]).message, /公式为/);
        }
        assert.ok(formula.prompt.includes(v.tones.map((t) => t.degree).join('、')));
        for (const field of ['min', 'max', 'start', 'choices', 'prompt', 'hint'])
          assert.deepEqual(ear[field], first[field]);
        for (const p of [...v.notes, ...g.notes]) assert.ok(p.f >= ear.min && p.f <= ear.max);
        assert.deepEqual(
          ear.sample,
          v.notes.map((p) => p.key),
        );
        assert.deepEqual(
          ear.reference,
          g.notes.map((p) => p.key),
        );
      }
    }
});

test('Stage nine teaches the documented C loop, the one-fret change and the G G A A melody', () => {
  const guided = (type) => make(type, { lesson: lessons.find((l) => l.type === type).id });
  const diagrams = (q) => Array.from(q.answer, (keys) => keys.map((k) => k.slice(2)).join(''));
  const open = guided('openLoop');
  assert.deepEqual(diagrams(open), ['32010', '320003', '02210', '3211']);
  assert.deepEqual(
    Array.from(open.steps, (s) => s.strings),
    ['54321', '654321', '54321', '4321'],
  );
  const local = guided('localLoop');
  assert.deepEqual([local.pc, local.strings, local.min, local.max], [0, '321', 3, 6]);
  assert.deepEqual(
    Array.from(local.steps, (s) => s.name),
    ['C', 'G', 'Am', 'F'],
  );
  assert.deepEqual(diagrams(local), ['553', '433', '555', '565']);
  const change = guided('closeMove');
  assert.equal(change.steps[0].index, 3);
  assert.equal(change.steps[0].moves, 1);
  assert.deepEqual([...change.steps[0].previous], [...local.answer[2]]);
  assert.deepEqual([...change.answer[0]], [...local.answer[3]]);
  assert.match(grade(change, change.answer).explain, /不动、升 1 品、不动/);
  const link = guided('linkPentatonic');
  assert.deepEqual(
    Array.from(link.answer, ([k]) => midi(k)),
    [64, 62, 59],
  );
  const arrange = guided('arrange');
  assert.deepEqual(diagrams(arrange), diagrams(local));
  assert.deepEqual(
    Array.from(arrange.steps, (s) => s.top),
    ['5-3', '5-3', '5-5', '5-5'],
  );
  const start = grade(
    arrange,
    arrange.steps.map((s) => [s.top]),
  );
  assert.equal(start.ok, false);
  assert.ok(start.results.every((r) => !r.wrong.length && r.missing.length === 2));
  const wrong = arrange.answer.map((a) => [...a]);
  wrong[2][1] = '4-6';
  const result = grade(arrange, wrong);
  assert.deepEqual(
    Array.from(result.results, (r) => r.ok),
    [true, true, false, true],
  );
  assert.deepEqual([...result.wrong], ['4-6']);
  assert.deepEqual([...result.missing], ['4-5']);
  assert.match(result.message, /第 3 步 Am/);
});

test('Progressions are reproducible and solvable in every key, string group and supported drill', () => {
  for (const type of groups[8]) {
    const fixed = ['localLoop', 'closeMove', 'arrange'].includes(type);
    for (const strings of fixed ? ['654', '543', '432', '321'] : [undefined]) {
      for (let pc = 0; pc < 12; pc++) {
        for (const seed of [1, 992, 202630]) {
          const recipe = { pc, strings, seed };
          const q = make(type, recipe);
          checkQuestion(q);
          assert.deepEqual(q, make(type, recipe));
          assert.deepEqual([q.kind, q.pc, q.strings], ['progression', pc, strings]);
          assert.ok(q.min >= 0 && q.max <= 20 && q.start <= q.min);
          const blank = grade(q, []);
          assert.equal(blank.results.length, q.steps.length);
          assert.equal(blank.missing.length, q.answer.flat().length);
          assert.ok(grade(JSON.parse(JSON.stringify(q)), q.answer).ok);
          assert.equal(grade(q, [...q.answer, q.answer[0]]).ok, false);
          for (const [i, s] of q.steps.entries()) {
            assert.ok(s.prompt && s.hint && s.name);
            assert.doesNotMatch(s.prompt + s.hint + blank.results[i].message, /undefined|NaN/);
            assert.equal(s.pc, (pc + [0, 7, 9, 5][s.index]) % 12);
            if (fixed) assert.equal(s.strings, strings);
            const chordPcs = new Set([0, s.index === 2 ? 3 : 4, 7].map((step) => (step + s.pc) % 12));
            for (const keys of s.solutions) {
              const attempt = [...q.answer];
              attempt[i] = [...keys].reverse();
              assert.ok(grade(q, attempt).ok);
              const held = keys.map((k) => Number(k.slice(2))).filter(Boolean);
              assert.ok(Math.max(...held) - Math.min(...held) <= 3);
              assert.equal(new Set(keys.map((key) => key[0])).size, keys.length);
              assert.ok(s.free ? keys.length >= s.count : keys.length === s.count);
              if (s.strings) assert.equal(keys.map((k) => 6 - Number(k[0])).join(''), s.strings);
              if (s.count > 1) assert.deepEqual(new Set(keys.map((k) => midi(k) % 12)), chordPcs);
              if (s.top) {
                assert.ok(keys.includes(s.top));
                assert.equal(Math.max(...keys.map(midi)), midi(s.top));
              }
            }
          }
        }
      }
    }
  }
});

test('Landing notes accept all in-range octaves and the middle link uses the parent pentatonic scale', () => {
  for (let pc = 0; pc < 12; pc++) {
    for (const type of ['landRoot', 'landTone', 'linkPentatonic']) {
      const q = make(type, { pc, seed: 992 });
      if (type === 'linkPentatonic')
        assert.deepEqual(
          Array.from(q.steps, (s) => s.index),
          [3, 3, 0],
        );
      for (const [i, s] of q.steps.entries()) {
        const pitchClasses =
          type === 'landRoot'
            ? [s.pc]
            : type === 'linkPentatonic' && i === 1
              ? [0, 2, 4, 7, 9].map((d) => (pc + d) % 12)
              : [0, s.index === 2 ? 3 : 4, 7].map((d) => (s.pc + d) % 12);
        for (const key of positions(20)) {
          const fret = Number(key.slice(2));
          const attempt = [...q.answer];
          attempt[i] = [key];
          const inRange = fret >= q.min && fret <= q.max;
          assert.equal(grade(q, attempt).ok, inRange && pitchClasses.includes(midi(key) % 12));
        }
        const multiple = [...q.answer];
        multiple[i] = [s.solutions[0][0], s.solutions[1][0]];
        assert.match(grade(q, multiple).message, /只弹一个音/);
      }
    }
  }
});

test('A legal local inversion may still fail a minimum-distance change', () => {
  const local = make('localLoop', { pc: 0, strings: '321', seed: 1 });
  const alternate = [...local.answer];
  alternate[2] = ['3-9', '4-10', '5-8'];
  assert.ok(grade(local, alternate).ok);
  const close = make('closeMove', { pc: 0, strings: '321', seed: 9 });
  assert.equal(close.steps[0].moves, 3);
  assert.match(grade(close, [['3-19', '4-20', '5-19']]).message, /移动更少/);
  assert.match(grade(close, [['2-19', '4-20', '5-19']]).message, /请只选/);
});

test('Top voice accepts alternate inversions and doubled tones but enforces the exact melody, stretch and MIDI ceiling', () => {
  const q = make('topVoice', { lesson: '9.7' });
  assert.deepEqual([q.steps[0].name, q.steps[0].top, q.min, q.max], ['C', '5-3', 0, 5]);
  const inversion = ['2-2', '4-1', '5-3'];
  const doubled = ['1-3', '2-2', '3-0', '4-1', '5-3'];
  assert.ok(grade(q, [inversion]).ok);
  assert.ok(grade(q, [doubled]).ok);
  assert.match(grade(q, [doubled]).explain, /5 弦 3 品 C.*1 弦 3 品 G/);
  assert.match(grade(q, [['1-3', '2-2', '3-0']]).message, /保留指定/);
  assert.match(grade(q, [['1-3', '1-2', '5-3']]).message, /同一根弦/);
  assert.match(grade(q, [['1-3', '1-3', '5-3']]).message, /同一根弦/);
  assert.match(grade(q, [['0-0', '3-5', '4-1', '5-3']]).message, /相差超过 3 品/);
  assert.equal(grade(q, [['1-3', '3-5', '5-3']]).ok, false);
  const d = make('topVoice', { lesson: '9.7', variant: 1 });
  assert.equal(d.steps[0].top, '4-3');
  // F♯ on string 1 is a chord tone and one fret lower, but sounds above the fixed D.
  assert.match(grade(d, [[...d.answer[0], '5-2']]).message, /高于指定旋律音/);
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const script = (file) => readFileSync(new URL('../../../assets/' + file, import.meta.url), 'utf8');
const context = {};
runInNewContext(
  script('xianjian-fretboard.js') + '\n' + script('xianjian-caged-music.js') + '\n' + script('xianjian-course.js'),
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
  assert.equal(new Set(q.answer).size, q.answer.length);
  assert.ok(grade(q, q.answer).ok);
  assert.equal(grade(q, [...q.answer].reverse()).ok, q.kind !== 'order');
  assert.equal(grade(q, []).ok, false);
  if (q.max === 5) assert.equal(q.start, 0);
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
    keys.push(...q.answer);
    if (q.kind === 'grip') {
      assert.equal(q.answer.length, 6);
      q.answer.forEach((key, i) => assert.equal(key[0], String(i)));
      assert.ok(q.given.every((key) => q.answer.includes(key)));
    }
  }
  keys.forEach((key) => {
    assert.match(key, /^[0-5]-(-1|\d+)$/);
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

test('All five stages have a guided task, an independent task and a different transfer task for each lesson', () => {
  assert.equal(lessons.length, 29);
  assert.equal(new Set(lessons.map((item) => item.id)).size, lessons.length);
  for (const lesson of lessons) {
    assert.ok(lesson.title && lesson.text && lesson.task);
    const questions = [0, 1, 2].map((variant) => make(lesson.type, { lesson: lesson.id, variant, seed: 5 }));
    questions.forEach(checkQuestion);
    assert.equal(new Set(questions.map((q) => q.prompt)).size, 3, lesson.id);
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

test('Saved recipes reproduce mixed questions for all five stages and for the original three stages', () => {
  const types = new Set();
  const legacy = new Set();
  for (let seed = 0; seed < 96; seed++) {
    const recipe = { seed, max: [5, 12, 20][seed % 3] };
    const q = make('mixed', recipe);
    checkQuestion(q);
    types.add(q.type);
    legacy.add(make('mixed', { ...recipe, legacy: true }).type);
    assert.equal(JSON.stringify(q), JSON.stringify(make('mixed', recipe)));
    assert.ok(grade(JSON.parse(JSON.stringify(q)), q.answer).ok);
  }
  assert.equal(types.size, 27);
  assert.deepEqual(types, new Set(groups.flat()));
  assert.equal(legacy.size, 15);
  assert.deepEqual(legacy, new Set(groups.slice(0, 3).flat()));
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

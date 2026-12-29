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
const { lessons, make, grade } = context.createCagedCourse({ tuning, shapes, names }, music);
const midi = (key) => tuning[Number(key[0])] + Number(key.slice(2));
const positions = (max) => tuning.flatMap((_, i) => Array.from({ length: max + 1 }, (_, f) => i + '-' + f));

function checkQuestion(q) {
  assert.ok(q.answer.length > 0);
  assert.equal(new Set(q.answer).size, q.answer.length);
  assert.ok(grade(q, [...q.answer].reverse()).ok);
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
}

test('Seventeen lessons have a playable guided task, an independent task and a different transfer task', () => {
  assert.equal(lessons.length, 17);
  assert.equal(new Set(lessons.map((item) => item.id)).size, 17);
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

test('A saved recipe reconstructs the same question and mixed practice covers all 15 types', () => {
  const types = new Set();
  for (let seed = 0; seed < 96; seed++) {
    const recipe = { seed, max: [5, 12, 20][seed % 3] };
    const q = make('mixed', recipe);
    checkQuestion(q);
    types.add(q.type);
    assert.equal(JSON.stringify(q), JSON.stringify(make('mixed', recipe)));
    assert.ok(grade(JSON.parse(JSON.stringify(q)), q.answer).ok);
  }
  assert.equal(types.size, 15);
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

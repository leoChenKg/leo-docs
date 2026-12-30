// Each step is a chord or one melody note. Keep every legal answer with the
// question so replaying an attempt also reproduces its per-step feedback.
function createCagedTasks(music) {
  const progression = createCagedProgression(music);
  const byKey = new Map(music.points.map((p) => [p.key, p]));
  const roots = majorKeys.map((_, i) => i);
  const groups = ['321', '432', '543', '654'];
  const keys = (notes) => notes.map((p) => p.key);
  const frets = (notes) => notes.map((p) => p.f).join(' ');
  const stringsOf = (s) => s.split('').join('、') + ' 弦';
  const place = (p) => 6 - p.i + ' 弦 ' + p.f + ' 品';
  const names = (tones) => tones.map((t) => t.name).join('、');
  const highest = (notes) => notes.reduce((a, b) => (a.m > b.m ? a : b));
  const distance = (a, b) => a.reduce((sum, p, i) => sum + Math.abs(p.f - b[i].f), 0);
  const hasTone = (tones, p) => tones.some((t) => t.pc === p.m % 12);
  const tooWide = (notes) => {
    const held = notes.map((p) => p.f).filter((f) => f > 0);
    return Math.max(...held) - Math.min(...held) > music.maxStretch;
  };

  function melodyStep(chord, index, area, tones, target, prompt) {
    const choices = area.filter((p) => hasTone(tones, p));
    const ordered = [target, ...choices.filter((p) => p !== target)];
    return {
      index,
      name: chord.name,
      pc: chord.pc,
      count: 1,
      prompt,
      hint: '可选音为 ' + names(tones) + '，任选一处，八度不限。',
      solutions: ordered.map((p) => [p.key]),
    };
  }

  function melody(type, pc, chords, area, index) {
    if (type !== 'linkPentatonic') {
      const root = type === 'landRoot';
      return chords.map((c, i) => {
        const tones = root ? [c.tones[0]] : c.tones;
        const target = root ? c.notes.find((p) => p.m % 12 === c.pc) : highest(c.notes);
        return melodyStep(c, i, area, tones, target, '在 ' + c.name + ' 上弹一个' + (root ? '根音。' : '和弦音。'));
      });
    }
    const next = (index + 1) % chords.length;
    const a = chords[index];
    const b = chords[next];
    const pentatonic = scaleTones(pc, 'major5');
    // Demonstrate a short melodic link, but allow other chord tones and octaves.
    const [first, passing, last] = progression.link(pc, a, b, area);
    return [
      melodyStep(a, index, area, a.tones, first, '从 ' + a.name + ' 的任一和弦音出发。'),
      melodyStep(
        a,
        index,
        area,
        pentatonic,
        passing,
        '在 ' + a.name + ' 上用 ' + majorKeys[pc] + ' 大调五声音阶中的一个音过渡。',
      ),
      melodyStep(b, next, area, b.tones, last, '落到 ' + b.name + ' 的任一和弦音。'),
    ];
  }

  // The designated note is fixed by string and fret. Every other string
  // must stay at or below its sounding pitch, even in a crossed voicing.
  function harmonize(c, area, top, free) {
    const answers = [];
    const strings = free ? '654321' : c.strings;
    const options = [...strings].map((s) => {
      const i = 6 - Number(s);
      if (i === top.i) return [top];
      return area.filter((p) => p.i === i && p.m <= top.m && hasTone(c.tones, p));
    });
    function add(notes, i) {
      if (i === options.length) {
        if (new Set(notes.map((p) => p.m % 12)).size !== c.tones.length) return;
        const answer = keys(notes);
        if (notes.every((p, i) => p === c.notes[i])) answers.unshift(answer);
        else answers.push(answer);
        return;
      }
      if (free && 6 - Number(strings[i]) !== top.i) add(notes, i + 1);
      for (const p of options[i]) {
        const next = [...notes, p];
        if (!tooWide(next)) add(next, i + 1);
      }
    }
    add([], 0);
    return answers;
  }

  function chordStep(type, pc, chords, index, area) {
    const c = chords[index];
    const group = stringsOf(c.strings);
    const step = {
      index,
      name: c.name,
      pc: c.pc,
      count: c.notes.length,
      tones: c.tones,
      hint: '配齐 ' + names(c.tones) + '，每根弦只能选一个位置。',
    };
    if (type === 'openLoop') {
      const sequence = c.notes.map((p) => music.nameOf(p.m, pc)).join('、');
      return {
        ...step,
        strings: c.strings,
        solutions: [keys(c.notes)],
        prompt: c.name + ' 用 ' + group + '，依次弹 ' + sequence + '。',
      };
    }
    if (type === 'arrange' || type === 'topVoice') {
      const free = type === 'topVoice';
      const top = highest(c.notes);
      const pitchText = pitch(music.nameOf(top.m, pc), top.m);
      return {
        ...step,
        ...(free ? { free } : { strings: c.strings }),
        top: top.key,
        solutions: harmonize(c, area, top, free),
        prompt: '为 ' + c.name + ' 配齐三个和弦音，最高音固定在 ' + place(top) + ' ' + pitchText + '。',
      };
    }
    const local = { ...step, strings: c.strings, prompt: '用 ' + group + ' 弹 ' + c.name + ' 的紧密排列三和弦。' };
    const alternatives = music
      .triads(c.pc, c.strings, c.minor)
      .map((t) => t.notes)
      .filter(
        (notes) =>
          notes.every((p) => area.includes(p)) && !tooWide(notes) && keys(notes).join() !== keys(c.notes).join(),
      );
    const choices = [c.notes, ...alternatives];
    if (type === 'localLoop') return { ...local, solutions: choices.map(keys) };
    const before = chords[(index + chords.length - 1) % chords.length];
    const moves = (notes) => distance(before.notes, notes);
    const best = Math.min(...choices.map(moves));
    return {
      ...local,
      previous: keys(before.notes),
      moves: best,
      prompt: before.name + ' 在 ' + group + '按 ' + frets(before.notes) + ' 品。就近换到 ' + c.name + '。',
      solutions: choices.filter((notes) => moves(notes) === best).map(keys),
    };
  }

  function make(type, options, pick) {
    const example = options.lesson?.startsWith('9.');
    const v = options.variant;
    const pc = example ? [0, 7, 2][v] : (options.pc ?? pick(roots));
    const fixed = ['localLoop', 'closeMove', 'arrange'].includes(type);
    const top = type === 'topVoice';
    let strings = '321';
    if (example) strings = groups[v];
    else if (fixed) strings = options.strings ?? pick(groups);
    else if (top) strings = pick(['321', '432']);
    const routes = type === 'openLoop' ? [progression.open(pc)] : progression.positions(pc, strings);
    const route = example ? routes[0] : pick(routes);
    const { chords } = route;
    let { min, max } = route;
    const index = example ? (type === 'closeMove' ? [3, 1, 2][v] : [0, 1, 2][v]) : pick([0, 1, 2, 3]);
    if (top) {
      const notes = chords[index].notes;
      const high = Math.max(...notes.map((p) => p.f));
      min = Math.max(0, Math.min(fretCount - 6, Math.max(high - 5, highest(notes).f - 3)));
      max = min + 5;
    }
    const area = music.points.filter((p) => p.f >= min && p.f <= max);
    const single = ['landRoot', 'landTone', 'linkPentatonic'].includes(type);
    const indices = top || type === 'closeMove' ? [index] : [0, 1, 2, 3];
    const steps = single
      ? melody(type, pc, chords, area, index)
      : indices.map((i) => chordStep(type, pc, chords, i, area));
    const scope = min + '～' + max + ' 品' + (fixed ? '，' + stringsOf(strings) : '') + '。';
    const stretch = '按住的品位相差最多 ' + music.maxStretch + ' 品，空弦不计。';
    const task = {
      openLoop: '依次还原低把位按法，含空弦或横按。只选指定弦。',
      localLoop: '每个和弦用紧密排列，三根弦各弹一个不同的和弦音。',
      closeMove: '保持弦组，用紧密排列换和弦。三根弦移动的品数之和要最小。',
      landRoot: '每小节选一个根音，弦和八度不限。',
      landTone: '每小节选一个和弦音，弦和八度不限。',
      linkPentatonic: '先选和弦音，再用调内五声音阶过渡，最后落到下一和弦音。每步只弹一音。',
      topVoice: '保留指定高音，至少用三根弦。低音不限，可重复和弦音。' + stretch,
      arrange: '每小节保留指定高音，在另外两根弦补齐和弦。' + stretch,
    }[type];
    const sequence =
      type === 'linkPentatonic'
        ? [steps[0], steps[2]]
        : type === 'closeMove'
          ? [chords[(index + chords.length - 1) % chords.length], steps[0]]
          : steps;
    const prompt = majorKeys[pc] + ' 大调　' + sequence.map((s) => s.name).join(' → ') + '，' + scope + task;
    return {
      type,
      kind: 'progression',
      pc,
      group: strings,
      route: routes.indexOf(route),
      ...(fixed ? { strings } : {}),
      min,
      max,
      start: Math.min(min, fretCount - 6),
      steps,
      answer: steps.map((s) => s.solutions[0]),
      given: [],
      prompt,
      hint: steps[0].hint,
      explain: steps
        .map((s) => s.name + ' ' + s.solutions[0].map((k) => music.nameOf(byKey.get(k).m, pc)).join('、'))
        .join(' → '),
    };
  }

  function mistake(q, step, notes, wrong, missing) {
    if (notes.some((p) => !p || p.f < q.min || p.f > q.max)) return '请在 ' + q.min + '～' + q.max + ' 品内作答。';
    if (step.count === 1 && notes.length > 1) return '这一步只弹一个音。';
    if (new Set(notes.map((p) => p.i)).size !== notes.length) return '同一根弦只能选一个位置。';
    if (step.strings && notes.some((p) => !step.strings.includes(String(6 - p.i))))
      return '请只选 ' + stringsOf(step.strings) + '。';
    if (step.top) {
      const top = byKey.get(step.top);
      if (!notes.includes(top)) return '请保留指定的最高音 ' + place(top) + '。';
      if (highest(notes).m > top.m) return place(highest(notes)) + '高于指定旋律音 ' + place(top) + '。';
    }
    if (tooWide(notes)) return '按住的品位相差超过 ' + music.maxStretch + ' 品，请把按法收拢。';
    if (wrong.length) {
      const p = byKey.get(wrong[0]);
      const actual = place(p) + '是 ' + music.nameOf(p.m, q.pc) + '。';
      if (!step.tones || !hasTone(step.tones, p)) return actual + step.hint;
      if (q.type === 'openLoop') return actual + '请按题目给出的弦序和音名还原。';
      const lacks = step.tones.filter((t) => !notes.some((n) => n.m % 12 === t.pc));
      if (lacks.length) return actual + '还需配齐 ' + names(lacks) + '。';
      if (step.previous) return '有移动更少的换法。只需合计移动 ' + step.moves + ' 品。';
      return actual + '检查三个和弦音的排列和间距。';
    }
    return step.count === 1 ? '请先弹一个音。' : '还需补 ' + missing.length + ' 根弦。' + step.hint;
  }

  function gradeStep(q, step, values) {
    // Favor the legal fingering that preserves the most of this attempt.
    let answer = step.solutions[0];
    let best = -1;
    for (const keys of step.solutions) {
      const score = keys.filter((k) => values.includes(k)).length;
      if (score > best || (score === best && keys.length < answer.length)) {
        answer = keys;
        best = score;
      }
    }
    const unused = new Set(answer);
    const right = [],
      wrong = [];
    for (const key of values) (unused.delete(key) ? right : wrong).push(key);
    const missing = [...unused];
    const ok = !wrong.length && !missing.length;
    const message = ok
      ? '这一步正确。'
      : mistake(
          q,
          step,
          values.map((k) => byKey.get(k)),
          wrong,
          missing,
        );
    const notes = answer.map((k) => byKey.get(k));
    const show = notes.map((p) => place(p) + ' ' + music.nameOf(p.m, q.pc)).join('、');
    let explain = step.name + '　' + show + '。';
    if (step.previous) {
      const moves = notes.map((p, i) => p.f - byKey.get(step.previous[i]).f);
      explain +=
        '各弦依次' +
        moves.map((n) => (n ? (n > 0 ? '升 ' : '降 ') + Math.abs(n) + ' 品' : '不动')).join('、') +
        '。';
    }
    return { ok, right, wrong, missing, message, explain };
  }

  function grade(q, selected) {
    const results = q.steps.map((step, i) => gradeStep(q, step, selected[i] ?? []));
    const error = results.findIndex((result) => !result.ok);
    const extra = selected.slice(q.steps.length).flat();
    const ok = error < 0 && !extra.length;
    const message = ok
      ? '全部正确。'
      : error < 0
        ? '请移除多余的步骤。'
        : '第 ' + (error + 1) + ' 步 ' + q.steps[error].name + '，' + results[error].message;
    return {
      ok,
      results,
      message,
      right: results.flatMap((r) => r.right),
      wrong: [...results.flatMap((r) => r.wrong), ...extra],
      missing: results.flatMap((r) => r.missing),
      explain: results.map((r) => r.explain).join(' '),
    };
  }
  return { make, grade };
}

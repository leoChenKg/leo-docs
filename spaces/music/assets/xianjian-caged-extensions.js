function cagedExtensionDefaults(type) {
  const quality =
    {
      changeThird: 'minor',
      addSeventh: 'maj7',
      suspend: 'sus2',
      formula: 'm7',
      repair: '7',
      construct: 'm7',
      hear: 'minor',
    }[type] || 'major';
  return {
    layer: 'extensions',
    form: 'A',
    offset: 3,
    quality,
    simple: type === 'construct',
    reference:
      type === 'construct' ? 'other' : type === 'repair' ? 'maj7' : quality === 'major' ? 'minor' : 'major',
    label: type === 'formula' ? 'degree' : 'name',
    filter: 'single',
    degree: '',
    lock: '',
  };
}

function createCagedExtensions(music, { button, group, select, line, place, formLabels, ranges, roots, byKey }) {
  const { qualities, chordInfo, extension } = music;
  const tone = (v, p) => v.tones.find((t) => t.pc === p.m % 12);
  const name = (v, p) => tone(v, p)?.name || music.nameOf(p.m, v.pc);
  const frets = (v) => v.frets.map((f) => (f < 0 ? '×' : f)).join(' ');
  const options = (pc, omit) =>
    new Map(
      qualities
        .filter((k) => k !== omit)
        .map((k) => {
          const info = chordInfo(pc, k);
          return [k, info.name + ' · ' + info.title];
        }),
    );
  function pair(s) {
    const g = music.grip(s.form, s.offset);
    const v = extension(g, s.quality, s.simple);
    const base =
      s.reference === 'other' ? extension(g, s.quality, !s.simple) : extension(g, s.reference, s.simple);
    return [base, v];
  }
  function bounds(s) {
    const frets = pair(s).flatMap((v) => v.notes.map((p) => p.f));
    return { min: Math.min(...frets), max: Math.max(...frets) };
  }

  // Derive both selectors from the formula, so changing degrees and choosing a
  // chord by name always lead to the same seven supported structures.
  function change(s, action, value) {
    if (action === 'simple') s.simple = value === 'simple';
    else if (action === 'reference') s.reference = value;
    else {
      const v = chordInfo(0, s.quality);
      const third = action === 'third' ? value : v.tones[1].degree;
      const seventh = action === 'seventh' ? value : v.tones[3]?.degree || '';
      const match = (key) => {
        const formula = chordInfo(0, key).tones;
        return formula[1].degree === third && (formula[3]?.degree || '') === seventh;
      };
      const quality =
        action === 'quality'
          ? value
          : qualities.find(match) || qualities.find((key) => chordInfo(0, key).tones[1].degree === third);
      if (s.reference === quality) s.reference = s.quality;
      s.quality = quality;
    }
  }

  function controls(s) {
    const [, v] = pair(s);
    const third = v.tones[1].degree;
    const seventh = v.tones[3]?.degree || '';
    const all = qualities.flatMap((k) => chordInfo(v.pc, k).tones);
    const label = (d) => (d ? d + ' · ' + all.find((t) => t.degree === d).name : '无七音');
    const row = (title, action, values, current) =>
      '<div class="xc-group" role="group" aria-label="' +
      title +
      '">' +
      values
        .map((d) => {
          const unavailable =
            action === 'seventh' && d && (third === '2' || third === '4' || (third === '♭3' && d === '7'));
          return button(label(d), action, d, d === current, '', unavailable);
        })
        .join('') +
      '</div>';
    const omit = s.simple && seventh;
    return (
      line(
        line(
          select('根音', 'root', roots, v.pc),
          select('指型', 'form', formLabels, s.form),
          select('和弦', 'quality', options(v.pc, null), s.quality),
        ),
        line(
          group('按法', 'simple', { full: '完整按法', simple: '简化按法' }, s.simple ? 'simple' : 'full'),
          ranges(),
        ),
      ) +
      line(
        '<div class="xc-formula">' +
          '<b>' +
          label('1') +
          '</b>' +
          row('三音或挂留音', 'third', ['2', '♭3', '3', '4'], third) +
          (omit ? '<del title="简化按法省略五音">' + label('5') + '</del>' : '<b>' + label('5') + '</b>') +
          row('七音', 'seventh', ['', '♭7', '7'], seventh) +
          '</div>',
        select('标记', 'label', { name: '音名', degree: '级数', pitch: '音高' }, s.label),
      )
    );
  }

  function changes(base, v) {
    return v.frets.flatMap((f, i) => {
      if (base.frets[i] === f) return [];
      const before = base.notes.find((p) => p.i === i);
      const after = v.notes.find((p) => p.i === i);
      const note = (chord, p) => (p ? name(chord, p) + ' ' + p.f + ' 品' : '×');
      const text = 6 - i + ' 弦　' + note(base, before) + ' → ' + note(v, after);
      return [{ i, text, before, after }];
    });
  }
  function comparison(s) {
    const [base, v] = pair(s);
    const references = options(v.pc, v.quality);
    references.set('other', v.name + ' · ' + (s.simple ? '完整按法' : '简化按法'));
    const moves = changes(base, v).map((c) => button(c.text, 'listen', 'voice' + c.i));
    return (
      '<div class="xc-diff">' +
      line(
        select('对照', 'reference', references, s.reference),
        '<span class="xc-frets">' + frets(base) + ' → <b>' + v.name + '　' + frets(v) + '</b></span>',
      ) +
      line(...moves) +
      '</div>'
    );
  }
  function detail(s, p, now) {
    const [base, v] = pair(s);

    if (p) {
      const chord = now === base.name ? base : v;
      const t = tone(chord, p);
      const n = t?.name || tone(base, p)?.name || name(v, p);
      return (
        (now ? now + '　' : '') +
        place(p) +
        ' · ' +
        pitch(n, p.m) +
        ' · ' +
        (t ? t.degree + ' 级 · ' + t.step + ' 半音' : v.name + ' 和弦外')
      );
    }
    const omitted = v.simple && v.tones.length === 4;
    const formula = v.tones
      .filter((t) => !omitted || t.degree !== '5')
      .map((t) => t.name)
      .join(' · ');
    return (
      v.name + '　' + formula + (omitted ? '　省略五音' : '') + '　最低音 ' + pitch(v.tones[0].name, v.notes[0].m)
    );
  }
  function pin(v, p, label) {
    const t = tone(v, p);
    const text = label === 'degree' ? t.degree : label === 'pitch' ? pitch(t.name, p.m) : t.name;
    return {
      text,
      css: t.step ? '' : 'root',
      label: v.name + '，' + pitch(t.name, p.m) + '，' + t.degree + ' 级',
    };
  }
  function board(s, pins) {
    const [base, v] = pair(s);
    for (const p of base.notes)
      if (!v.notes.includes(p)) {
        const dot = pin(base, p, s.label);
        pins.set(p.key, { ...dot, css: 'ghost', label: '对照位置，' + dot.label });
      }
    for (const p of v.notes) {
      const dot = pin(v, p, s.label);
      if (!base.notes.includes(p)) dot.css += ' changed';
      pins.set(p.key, dot);
    }
    v.frets.forEach((f, i) => {
      if (f < 0) pins.set(i + '--1', { text: '×', css: 'mute' });
    });
    return { pins, allow3D: true };
  }
  function demo(s, type) {
    const [base, v] = pair(s);
    const chord = (c) => ({
      notes: c.notes,
      beats: 2,
      now: c.name + (s.reference === 'other' ? (c.simple ? ' 简化按法' : ' 完整按法') : ''),
    });
    if (type === 'compare') return [chord(base), chord(v)];
    if (type === 'split') return v.notes.map((p) => ({ ...p, now: v.name }));
    if (type.startsWith('voice')) {
      const change = changes(base, v).find((c) => 'voice' + c.i === type);
      return [
        change.before && { ...change.before, now: base.name },
        change.after && { ...change.after, now: v.name },
      ].filter(Boolean);
    }
    return [chord(v)];
  }

  const fromKeys = (keys) => keys.map((k) => byKey.get(k)).sort((a, b) => a.i - b.i);
  function answerDemo(a, type) {
    const { q, values, result } = a;
    const chord = (keys, now, hidden = false) => ({ notes: fromKeys(keys), now, hidden, beats: 2 });
    if (q.type === 'hear') {
      const reference = chord(q.reference, '参考和弦', true);
      const sample = chord(q.sample, '题目和弦', !a.submitted);
      return type === 'compare' ? [reference, sample] : [type === 'reference' ? reference : sample];
    }
    if (type === 'mine') return [chord(values, '我的按法')];
    if (type === 'arpeggiate') return fromKeys(values);
    const keys =
      q.kind === 'build'
        ? [...result.right, ...result.missing]
        : music.extension(music.grip(q.shape, q.offset), q.quality).notes.map((p) => p.key);
    return [chord(keys, '参考按法')];
  }
  function answerControls(a, sequence, paused, speed) {
    const { q, values, submitted } = a;
    const hear = q.type === 'hear';
    if (q.type === 'formula' && !submitted) return '';
    const mine = q.kind === 'build';
    const now = sequence?.items[Math.max(0, sequence.index - 1)]?.now;
    const buttons = hear
      ? line(
          button('听参考', 'listen', 'reference', now === '参考和弦'),
          button('听题目', 'listen', 'sample', now === '题目和弦'),
          button('听对比', 'listen', 'compare'),
        )
      : line(
          mine ? button('听我的按法', 'listen', 'mine', null, '', !values.length) : '',
          mine ? button('逐弦分解', 'listen', 'arpeggiate', null, '', !values.length) : '',
          submitted ? button('听参考按法', 'listen', 'answer') : '',
          mine && !submitted && q.given.length ? button('恢复起始按法', 'restoreGrip') : '',
        );
    return (
      '<div class="xc-audition">' +
      line(
        buttons,
        line(speed, sequence ? button(paused ? '继续' : '暂停', 'play') + button('停止', 'stop') : ''),
      ) +
      '</div>'
    );
  }
  function questionPins(a, pins, judgment) {
    const { q, values, submitted } = a;
    const v = music.extension(music.grip(q.shape, q.offset), q.quality, q.simple);
    if (q.kind === 'choice') {
      if (submitted) for (const p of v.notes) pins.set(p.key, pin(v, p, 'name'));
    } else {
      for (const key of values) {
        const p = byKey.get(key);
        const correct = judgment?.right.includes(key);
        const css = judgment ? (correct ? 'right' : 'wrong') : '';
        const text = judgment ? name(v, p) : '●';
        pins.set(key, {
          text,
          css: 'selected ' + css,
          label: judgment ? text + (correct ? '，正确' : '，待调整') : '已选',
        });
      }
      if (judgment)
        for (const key of judgment.missing) {
          const text = name(v, byKey.get(key));
          pins.set(key, { text, css: submitted ? 'missing' : 'ghost', label: '参考位置，' + text });
        }
    }
    return { pins, min: q.min, max: q.max, strings: q.strings, allow3D: false };
  }
  return { controls, change, bounds, board, demo, detail, comparison, answerControls, answerDemo, questionPins };
}

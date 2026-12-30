function cagedJamDefaults(type, tonic = 0, strings = '321') {
  const hints = { landRoot: 'root', landTone: 'tone', linkPentatonic: 'penta', topVoice: 'top', arrange: 'top' };
  return {
    layer: 'jam',
    tonic,
    group: strings,
    form: 'A',
    offset: (tonic + 3) % 12,
    label: 'name',
    filter: 'single',
    degree: '',
    lock: '',
    approach: type === 'openLoop' ? 'open' : type === 'closeMove' ? 'near' : 'local',
    route: 0,
    questionRoute: null,
    bar: type === 'closeMove' ? 2 : 0,
    beat: 0,
    focus: hints[type] || 'grip',
    repeat: true,
    take: [],
  };
}

function createCagedJam(music, { button, group, select, line, ranges, byKey, roots, place, stringGroups }) {
  const progression = createCagedProgression(music);
  const routes = (s) => progression.positions(s.tonic, s.group);
  const region = (s) =>
    s.questionRoute ?? (s.approach === 'open' ? progression.open(s.tonic) : routes(s)[s.route]);
  function fromQuestion(q, stepIndex) {
    const { index } = q.steps[stepIndex];
    const s = { ...cagedJamDefaults(q.type, q.pc, q.group), route: q.route, bar: index };
    if (q.type === 'closeMove') {
      // The shortest move from the given chord may differ from the loop's
      // voicing. Replace only that destination, leaving the cached route intact.
      const chords = routes(s)[s.route].chords.slice();
      chords[index] = { ...chords[index], notes: q.answer[stepIndex].map((key) => byKey.get(key)) };
      s.bar = (index + chords.length - 1) % chords.length;
      s.questionRoute = { chords, min: q.min, max: q.max };
    }
    return s;
  }
  const high = (c) => c.notes.reduce((a, b) => (a.m > b.m ? a : b));
  const area = ({ min, max }) => music.points.filter((p) => p.f >= min && p.f <= max);
  const name = (p, pc) => music.nameOf(p.m, pc);
  const tone = (c, p) => c.tones.some((t) => t.pc === p.m % 12);
  const nextBar = (s, chords) => (s.bar + 1) % chords.length;
  const improvising = (s) => ['root', 'tone', 'penta'].includes(s.focus);
  const beats = 4;
  function voicing(c, open) {
    if (!open) return c.notes.map((p) => p.f).join(' ');
    return Array.from({ length: 6 }, (_, i) => c.notes.find((p) => p.i === i)?.f ?? '×').join(' ');
  }
  function clock(s) {
    const { chords, cost } = region(s),
      a = chords[s.bar],
      b = chords[nextBar(s, chords)];
    let detail = '';
    if (improvising(s)) {
      const targets = (c) => (s.focus === 'root' ? c.tones.slice(0, 1) : c.tones).map((t) => t.name).join(' ');
      detail = targets(a) + ' → ' + targets(b);
      if (s.focus === 'penta')
        detail +=
          '　过渡 ' +
          scaleTones(s.tonic, 'major5')
            .map((t) => t.name)
            .join(' ');
    } else if (s.focus !== 'off') {
      const strings = s.approach === 'open' ? '654321' : s.group;
      let moves = 0;
      for (const string of strings) {
        const i = 6 - Number(string);
        const from = a.notes.find((n) => n.i === i),
          to = b.notes.find((n) => n.i === i);
        if (!from && !to) continue;
        let movement = ' → ' + (to?.f ?? '×');
        if (from && to) {
          const d = to.f - from.f;
          moves += Math.abs(d);
          movement = d ? ' ' + (d > 0 ? '↑' : '↓') + Math.abs(d) + ' 至 ' + to.f : ' 保持';
        }
        detail += '<span>' + string + ' 弦 ' + (from?.f ?? '×') + movement + '</span>';
      }
      if (s.focus === 'top')
        detail += '<b>高音 ' + name(high(a), s.tonic) + ' → ' + name(high(b), s.tonic) + '</b>';
      else if (s.questionRoute) detail += '<span>本次共移 ' + moves + ' 品</span>';
      else if (s.approach === 'near') detail += '<span>全圈共移 ' + cost + ' 品</span>';
    }
    return '<strong>第 ' + (s.beat + 1) + ' / ' + beats + ' 拍　' + a.name + ' → ' + b.name + '</strong>' + detail;
  }
  function controls(s) {
    const { chords, min, max } = region(s);
    const options =
      s.approach === 'local'
        ? routes(s)
            .map((r, i) => [String(i), r.min + '～' + r.max + ' 品'])
            .sort((a, b) => routes(s)[+a[0]].min - routes(s)[+b[0]].min)
        : [];
    const bars = chords
      .map((c, i) =>
        button(
          '<b>' +
            c.name +
            '</b>' +
            (s.focus === 'off' ? '' : '<small>' + voicing(c, s.approach === 'open') + '</small>') +
            '<span class="xc-pulse" aria-hidden="true">' +
            Array.from(
              { length: beats },
              (_, j) => '<i class="' + (i === s.bar && j === s.beat ? 'on' : '') + '"></i>',
            ).join('') +
            '</span>',
          'bar',
          i,
          i === s.bar,
          i === nextBar(s, chords) ? 'xc-upcoming' : '',
        ),
      )
      .join('');
    return (
      line(
        line(
          select('大调', 'jamKey', roots, s.tonic),
          group('按法', 'approach', { open: '低把位', local: '局部三和弦', near: '就近连接' }, s.approach),
          s.approach === 'open' ? '' : select('弦组', 'jamGroup', stringGroups, s.group),
          options.length
            ? select('把位', 'position', new Map(options), s.route)
            : '<span>' + min + '～' + max + ' 品</span>',
        ),
        ranges(),
      ) +
      line(
        group(
          '指板提示',
          'focus',
          { grip: '按法', root: '根音', tone: '和弦音', penta: '五声音阶', top: '高音旋律', off: '关闭提示' },
          s.focus,
        ),
        s.focus === 'off'
          ? ''
          : select('标记', 'label', { name: '音名', degree: '调内级数', pitch: '音高' }, s.label),
      ) +
      '<div class="xc-bars" role="group" aria-label="和弦进行，点选小节试听">' +
      bars +
      '</div><div class="xc-clock' +
      (s.approach === 'open' && !improvising(s) && s.focus !== 'off' ? ' xc-open-moves' : '') +
      '">' +
      clock(s) +
      '</div>'
    );
  }
  function sync(s, top) {
    const { chords } = region(s);
    top.querySelectorAll('[data-act="bar"]').forEach((el, i) => {
      el.setAttribute('aria-pressed', String(i === s.bar));
      el.classList.toggle('xc-upcoming', i === nextBar(s, chords));
      el.querySelectorAll('i').forEach((pip, j) => pip.classList.toggle('on', i === s.bar && j === s.beat));
    });
    top.querySelector('.xc-clock').innerHTML = clock(s);
  }
  function board(s, pins) {
    const { min, max, chords } = region(s);
    const a = chords[s.bar],
      b = chords[nextBar(s, chords)];
    const settings = { pins, min, max, allow3D: true, reserveMute: false };
    if (s.focus === 'off') return settings;
    const scale = scaleTones(s.tonic, 'major');
    const penta = scaleTones(s.tonic, 'major5');
    const solo = improvising(s);
    if (!solo && s.approach === 'open') {
      settings.reserveMute = true;
      for (let i = 0; i < 6; i++)
        if (!a.notes.some((p) => p.i === i)) pins.set(i + '--1', { text: '×', css: 'mute' });
    }
    for (const p of area({ min, max })) {
      const t = scale.find((t) => t.pc === p.m % 12);
      if (!t) continue;
      const target = (c) => (s.focus === 'root' ? c.pc === t.pc : solo ? tone(c, p) : c.notes.includes(p));
      const hit = target(a),
        next = target(b);
      const passing = s.focus === 'penta' && penta.some((v) => v.pc === t.pc);
      if (!hit && !next && !passing) continue;
      const top = s.focus === 'top' && high(a) === p;
      let css = hit ? (a.pc === t.pc ? 'root' : '') : next ? (passing ? 'hollow passing' : 'hollow') : 'extra';
      if (top) css += ' bass';
      else if (hit && next) css += ' shared';
      const text = s.label === 'degree' ? t.degree : s.label === 'pitch' ? pitch(t.name, p.m) : t.name;
      pins.set(p.key, {
        text,
        css,
        label:
          text +
          (top ? '，最高音' : hit ? '，当前和弦' : passing ? '，五声音阶' : '') +
          (next ? '，下一和弦目标' : ''),
      });
    }
    return settings;
  }
  function detail(s, p) {
    if (!p) return '';
    const { chords } = region(s),
      a = chords[s.bar];
    return (
      place(p) +
      '　' +
      pitch(name(p, s.tonic), p.m) +
      (s.focus === 'off' ? '' : p.m % 12 === a.pc ? ' · 根音' : tone(a, p) ? ' · 和弦音' : ' · 和弦外音')
    );
  }
  function transport(s, sequence, paused, type, speed, picked) {
    const legend =
      s.focus === 'off'
        ? '看拍点，自己找落点'
        : s.focus === 'root'
          ? '<span class="xc-key">当前根音</span>　○ 下一根音'
          : (s.focus === 'top' ? '<span class="xc-extra">▢ 最高音</span>　' : '') +
            '<span class="xc-key">根音</span>　● 和弦音　○ 下一目标　<span class="xc-shared">◎ 共同音</span>' +
            (s.focus === 'penta' ? '　<span class="xc-extra">● 五声音阶</span>' : '');
    const mode = (text, value) =>
      button(text, 'listen', value, !!sequence && type === value, '', value === 'take' && !s.take.length);
    return (
      '<div class="xc-status"><span>' +
      legend +
      '</span><output>' +
      detail(s, picked) +
      '</output></div>' +
      line(
        line(
          mode('听示范', 'demo'),
          mode('跟着弹', 'follow'),
          mode('自由演奏', 'free'),
          s.focus === 'top' ? mode('听高音', 'lead') : '',
          mode('回听' + (s.take.length ? ' · ' + s.take.length : ''), 'take'),
        ),
        line(
          button(paused ? '继续' : '暂停', 'play', '', null, '', !sequence),
          button('停止', 'stop', '', null, '', !sequence && !picked),
          speed,
          button('循环', 'loop', '', s.repeat),
        ),
      ) +
      '<p class="xc-jam-note">跟着弹时每小节首拍有伴奏，自由演奏只走拍。两种模式都可回听本次点弦，重新弹奏会替换上一次记录。</p>'
    );
  }
  function demo(s, type) {
    const r = region(s),
      { chords } = r;
    if (type === 'take') return replay(s.take, chords.length);
    if (type === 'bar') return [{ bar: s.bar, beat: 0, notes: chords[s.bar].notes, beats: 1 }];
    const items = [];
    for (let i = 0; i < chords.length; i++) {
      const bar = (s.bar + i) % chords.length;
      const c = chords[bar],
        next = chords[(bar + 1) % chords.length];
      let pattern = [c.notes, ...c.notes.slice(-3).map((p) => [p])];
      if (type === 'follow') pattern = [c.notes];
      else if (type === 'free') pattern = [];
      else if (type === 'lead') pattern = [[high(c)]];
      else if (s.focus === 'root') pattern = [[c.notes.find((p) => p.m % 12 === c.pc)]];
      else if (s.focus === 'tone') pattern = [[high(c)]];
      else if (s.focus === 'penta') {
        const [third, passing] = progression.link(s.tonic, c, next, area(r));
        pattern = [[third], [], [third], [passing]];
      } else if (s.focus === 'top') pattern = [[high(c)], [], c.notes];
      for (let beat = 0; beat < beats; beat++) items.push({ bar, beat, notes: pattern[beat] || [], beats: 1 });
    }
    return items;
  }

  // Capture the screen performance in beats. Silent beats still advance the
  // chord display on replay, including when two hits straddle the loop seam.
  function record(s, seq, p, now) {
    if (!seq.recording) {
      s.take = [];
      seq.recording = true;
    }
    const fraction = Math.max(0, Math.min(0.999, 1 - (seq.deadline - now) / seq.beatMs));
    s.take.push({ at: seq.tick + fraction, bar: s.bar, beat: s.beat, p });
  }
  function replay(take, barCount) {
    if (!take.length) return [];
    const first = take[0],
      last = take.at(-1);
    const frames = [];
    let n = 0;
    for (let tick = Math.floor(first.at); tick <= Math.floor(last.at); tick++) {
      const index = first.bar * beats + first.beat + tick - Math.floor(first.at);
      const frame = { bar: Math.floor(index / beats) % barCount, beat: index % beats };
      let at = tick;
      while (n < take.length && take[n].at < tick + 1) {
        const hit = take[n++];
        if (hit.at > at) frames.push({ ...frame, notes: [], beats: hit.at - at });
        at = take[n]?.at < tick + 1 ? take[n].at : tick + 1;
        frames.push({ ...frame, notes: [hit.p], beats: at - hit.at });
      }
      if (at === tick) frames.push({ ...frame, notes: [], beats: 1 });
    }
    return frames;
  }

  const initial = (step) => (step.top ? [step.top] : []);
  function header(a) {
    const { q, values, result, step } = a;
    const chips = q.steps.map((target, i) => {
      const count = values[i].length + (target.free ? ' 弦' : ' / ' + target.count);
      const state = result ? (result.results[i].ok ? '✓' : '需调整') : count;
      return button(
        '<b>' + (i + 1) + ' · ' + target.name + '</b><small>' + state + '</small>',
        'jamStep',
        i,
        i === step,
      );
    });
    return (
      '<div class="xc-bars xc-targets">' +
      chips.join('') +
      '</div><p class="xc-copy">' +
      q.steps[step].prompt +
      '</p>'
    );
  }
  function answerControls(a, sequence, paused, speed) {
    const { q, step, values, submitted, result } = a;
    const target = q.steps[step];
    const listening = (text, value, disabled = false) => button(text, 'listen', value, null, '', disabled);
    return (
      line(
        line(
          listening('听本步', 'step', !values[step].length),
          listening('回听作答', 'attempt', !values.some((v) => v.length)),
          target.top ? listening('听高音', 'high') : '',
          submitted || a.hint === 2 ? listening('听参考', 'example') : '',
          sequence ? button(paused ? '继续' : '暂停', 'play') + button('停止', 'stop') : '',
          speed,
        ),
        step < q.steps.length - 1 ? button('下一步 →', 'jamStep', step + 1) : '',
      ) +
      (submitted
        ? '<p class="xc-feedback">' + result.results[step].message + ' ' + result.results[step].explain + '</p>'
        : '')
    );
  }
  function answerDemo(a, type) {
    const { q, values, step } = a;
    return q.steps.flatMap((target, i) => {
      if (type === 'step' && i !== step) return [];
      const keys = type === 'example' ? q.answer[i] : type === 'high' ? [target.top] : values[i];
      return [
        {
          step: i,
          notes: keys.map((k) => byKey.get(k)).sort((p, r) => p.m - r.m),
          beats: target.count === 1 ? 1 : 2,
        },
      ];
    });
  }
  function questionPins(a, pins, result) {
    const { q, step, values, submitted } = a;
    const target = q.steps[step];
    const check = result?.results[step];
    for (const k of target.previous || []) pins.set(k, { text: '·', css: 'hollow', label: '上一和弦' });
    for (const k of check?.missing || [])
      pins.set(k, { text: name(byKey.get(k), q.pc), css: submitted ? 'missing' : 'ghost' });
    for (const k of values[step]) {
      const top = k === target.top;
      const status = check ? (check.wrong.includes(k) ? 'wrong' : 'right') : 'selected';
      const text = top || check ? name(byKey.get(k), q.pc) : '●';
      pins.set(k, {
        text,
        css: top ? 'bass' : status,
        label: top ? text + '，固定最高音' : check ? text : '已选',
      });
    }
    return { pins, min: q.min, max: q.max, strings: target.strings, allow3D: false };
  }
  function pick(a, p) {
    const { q, step, values } = a,
      target = q.steps[step];
    if (p.f < q.min || p.f > q.max) return '请在 ' + q.min + '～' + q.max + ' 品内作答。';
    if (target.strings && !target.strings.includes(String(6 - p.i)))
      return '请在 ' + [...target.strings].join('、') + ' 弦作答。';
    if (target.top && byKey.get(target.top).i === p.i) return '保留指定的最高音，请在其他弦上补音。';
    const added = !values[step].includes(p.key);
    values[step] = target.count === 1 ? [] : values[step].filter((k) => byKey.get(k).i !== p.i);
    if (added) values[step].push(p.key);
    return '';
  }
  return {
    fromQuestion,
    region,
    controls,
    sync,
    board,
    transport,
    detail,
    demo,
    record,
    initial,
    header,
    answerControls,
    answerDemo,
    questionPins,
    pick,
  };
}

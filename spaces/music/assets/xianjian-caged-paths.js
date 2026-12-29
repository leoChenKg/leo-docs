// A position is anchored to its major shape even while its relative minor is sounding.
function cagedPathDefaults(type) {
  const cross = type === 'arpBridge' || type === 'scaleBridge';
  const pathLayer =
    {
      chordTones: 'shape',
      addPenta: 'penta',
      addScale: 'scale',
      extract: 'scale',
      scaleDegree: 'scale',
      scaleRun: 'scale',
      relative: 'scale',
      scaleBridge: 'scale',
    }[type] || 'arp';
  return {
    form: 'A',
    offset: 3,
    layer: 'melody',
    pathLayer,
    minor: false,
    cross,
    span: cross ? 'range' : 'octave',
    direction: type === 'descend' ? 'down' : 'up',
    trace: ['follow', 'degrees', 'memory', 'descend', 'arpBridge', 'scaleRun', 'scaleBridge'].includes(type),
    label: type === 'degrees' || type === 'scaleDegree' || type === 'relative' ? 'degree' : 'name',
    filter: 'single',
    degree: '',
    lock: '',
  };
}

function createCagedPaths(music, { button, group, select, line, place, formLabels, ranges, byKey }) {
  const region = (s) => music.region(music.grip(s.form, s.offset), s.minor, s.cross);
  const tone = (r, p) => r.tones.find((t) => t.pc === p.m % 12);
  const note = (r, p) => pitch(tone(r, p)?.name || music.nameOf(p.m, r.g.pc), p.m);
  const isRun = (s) => ['arp', 'penta', 'scale'].includes(s.pathLayer);
  const showRange = (r) => r.min + '～' + r.max + ' 品';
  const layers = { root: '根音', shape: '按法', arp: '和弦内音', penta: '五声音阶', scale: '自然音阶' };

  function controls(s, arpOnly) {
    const r = region(s);
    const keys = majorKeys.map((name, i) => (s.minor ? music.relativeMinors[(i + 9) % 12] : name));
    const tonic = select(arpOnly ? '根音' : '主音', 'root', keys, r.g.pc);
    const mode = group(
      '关系大小调',
      'tonality',
      {
        major: r.g.name + ' 大调',
        minor: music.relativeMinors[(r.g.pc + 9) % 12] + ' 小调',
      },
      s.minor ? 'minor' : 'major',
    );
    const shape = select(s.minor ? '大调指型' : '指型', 'form', formLabels, s.form);
    const tools = group(
      '展开音位',
      'pathLayer',
      arpOnly ? { root: '根音', shape: '和弦按法', arp: '和弦内音' } : layers,
      s.pathLayer,
      'xc-layers',
    );
    return (
      line(line(tonic, shape, arpOnly ? '' : mode), line(button('相邻把位', 'cross', '', s.cross), ranges())) +
      line(
        tools,
        isRun(s)
          ? group('显示音位', 'trace', { all: '全部音位', path: '推荐路径' }, s.trace ? 'path' : 'all')
          : '',
        select('标记', 'label', { name: '音名', degree: '级数', pitch: '音高' }, s.label),
      )
    );
  }

  function ordered(notes, direction) {
    if (direction === 'down') return notes.slice().reverse();
    if (direction === 'both') return notes.concat(notes.slice(0, -1).reverse());
    return notes;
  }
  function route(s, r) {
    return ordered(music.path(r, s.pathLayer, s.span), s.direction);
  }
  function demo(s, type) {
    const r = region(s);
    if (type === 'chord' || (type === 'demo' && s.pathLayer === 'shape')) return [{ notes: r.shape, beats: 2 }];
    if (type === 'split') return r.shape;
    if (s.pathLayer === 'root') return r.root.slice().sort((p, q) => p.m - q.m);
    return route(s, r);
  }

  function pin(r, p, label) {
    const t = tone(r, p);
    const text = label === 'degree' ? t.degree : label === 'pitch' ? note(r, p) : t.name;
    const css = !t.step ? 'root' : r.arp.includes(p) ? '' : r.penta.includes(p) ? 'extra' : 'hollow';
    return { text, css, label: note(r, p) + '，' + t.degree + ' 级' };
  }

  function board(s, pins, markBands) {
    const r = region(s);
    const trace = isRun(s) && s.trace;
    const notes = trace ? route(s, r) : r[s.pathLayer];
    if (r.cross) {
      const pair = [r.g, r.neighbor].sort((a, b) => a.offset - b.offset);
      markBands(
        pair.map((g, i) => {
          const bounds = i ? r.right : r.left;
          return { form: g.form, offset: bounds.min, frets: [bounds.max] };
        }),
      );
    }
    notes.forEach((p, index) => {
      if (pins.has(p.key)) return;
      const marker = pin(r, p, s.label);
      if (trace) {
        marker.step = index + 1;
        marker.label = '第 ' + marker.step + ' 音，' + marker.label;
      } else if (s.degree && tone(r, p).degree !== s.degree) marker.css += ' subdued';
      if (r.cross && p.f >= r.right.min && p.f <= r.left.max) {
        marker.css += ' shared';
        marker.label += '，相邻把位重叠';
      }
      pins.set(p.key, marker);
    });
    return { pins, allow3D: true, min: r.min, max: r.max };
  }

  function detail(s, picked) {
    const r = region(s);
    if (picked) {
      const t = tone(r, picked);
      return (
        place(picked) +
        ' · ' +
        note(r, picked) +
        ' · ' +
        (t ? t.degree + ' 级' : '音阶外') +
        (picked.f < r.min || picked.f > r.max ? ' · 把位外' : '')
      );
    }
    const tonic = r.tones[0].name + (s.minor ? ' 小调' : ' 大调');
    const focus = r.cross
      ? [r.g, r.neighbor]
          .sort((a, b) => a.offset - b.offset)
          .map((g) => g.form)
          .join(' / ')
      : s.form;
    const size = isRun(s) && s.trace ? route(s, r).length + ' 音' : r[s.pathLayer].length + ' 处';
    return [tonic, focus + ' 型' + (s.minor ? '区域' : ''), showRange(r), size].join(' · ');
  }

  function legend(s) {
    let text = '<span class="xc-key">根音</span>';
    if (s.pathLayer !== 'root') text += '　● 和弦音';
    if (['penta', 'scale'].includes(s.pathLayer)) text += '　<span class="xc-extra">● 五声新增</span>';
    if (s.pathLayer === 'scale') text += '　○ 自然新增';
    if (s.cross) text += '　<span class="xc-shared">◎ 重叠</span>';
    return text;
  }

  function strip(s, sequence) {
    const r = region(s);
    const trace = isRun(s) && s.trace;
    const points = trace ? route(s, r) : r[s.pathLayer];
    const tones = r.tones.filter((t) => points.some((p) => p.m % 12 === t.pc));
    const head = trace ? '弹奏顺序' : '突出音级';
    const items = trace
      ? points.map((p, i) => {
          const playing = sequence?.index === i + 1;
          return button('<small>' + (i + 1) + '</small>' + note(r, p), 'playPoint', p.key, playing);
        })
      : tones.map((t) => {
          const color = pin(
            r,
            points.find((p) => p.m % 12 === t.pc),
            'name',
          ).css;
          return button(
            '<small>' + t.degree + '</small>' + t.name,
            'emphasis',
            t.degree,
            s.degree === t.degree,
            'xc-tone ' + color,
          );
        });
    return (
      '<div class="xc-strip"><span>' + head + '</span><div class="xc-steps">' + items.join('') + '</div></div>'
    );
  }
  function actions(s, arpOnly) {
    const run = isRun(s);
    return line(
      run ? select('音域', 'span', { octave: '一个八度', range: '把位全音域' }, s.span) : '',
      run ? select('方向', 'direction', { up: '上行', down: '下行', both: '往返' }, s.direction) : '',
      button('扫弦', 'listen', 'chord'),
      button('逐弦分解', 'listen', 'split'),
      button('听琶音', 'listen', 'arp'),
      arpOnly ? '' : button('听音阶', 'listen', 'scale'),
    );
  }

  // The take is ordered. Two visits to the same fret occupy different slots,
  // even though the board can draw only one marker at that location.
  function take(a, sequence, paused, speed, checking) {
    const { q, values, submitted, result } = a;
    const guide = a.hint === 2;
    const demo = submitted || guide || q.exact;
    const slots = q.answer.map((key, i) => {
      const p = byKey.get(values[i] || (submitted && key));
      const good = (result || checking)?.matches[i];
      const color = !values[i]
        ? submitted
          ? 'missing'
          : ''
        : good === undefined
          ? 'filled'
          : good
            ? 'right'
            : 'wrong';
      const text = p ? 6 - p.i + '弦' + p.f + '品' : '·';
      return '<span class="' + color + '"><small>' + (i + 1) + '</small>' + text + '</span>';
    });
    const rows = '<div class="xc-take" aria-label="我的演奏顺序">' + slots.join('') + '</div>';
    const progress = sequence
      ? '<span role="status">' + sequence.index + ' / ' + sequence.items.length + ' 音</span>'
      : '';
    return (
      rows +
      line(
        demo
          ? button(submitted ? '听答案' : q.type === 'memory' ? '听记忆示范' : '听示范', 'listen', 'example')
          : '',
        button('回听作答', 'listen', 'recording', null, '', !values.length),
        !submitted ? button('撤回一音', 'undo', '', null, '', !values.length) : '',
        speed,
        sequence ? button(paused ? '继续' : '暂停', 'play') + button('停止', 'stop') : '',
        progress,
      )
    );
  }

  function takePins(pins, a, playing, checking) {
    const { q, values, submitted, result } = a;
    // A memory prompt may flash a note during playback, never a static answer trail.
    const guide = a.hint === 2 && q.type !== 'memory' && !playing;
    values.forEach((key, i) => {
      const correct = (result || checking)?.matches[i];
      const css = correct === undefined ? '' : correct ? 'right' : 'wrong';
      pins.set(key, { text: String(i + 1), css: 'selected ' + css, label: '已弹第 ' + (i + 1) + ' 音' });
    });
    if (submitted) {
      q.answer.forEach((key, i) => {
        if (!result.matches[i] && !pins.has(key))
          pins.set(key, { text: String(i + 1), css: 'missing', label: '参考位置，第 ' + (i + 1) + ' 音' });
      });
    } else if (guide && values.length < q.answer.length) {
      const next = values.length + 1;
      pins.set(q.answer[values.length], {
        text: String(next),
        css: 'next-note',
        label: '跟练目标，第 ' + next + ' 音',
      });
    }
    return { pins, min: q.min, max: q.max, allow3D: false };
  }

  return { region, controls, demo, board, detail, legend, strip, actions, take, takePins };
}

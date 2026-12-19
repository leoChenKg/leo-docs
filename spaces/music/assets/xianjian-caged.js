function createCaged(ui) {
  const {
    el,
    range,
    audioBtn,
    btn,
    sign,
    pill,
    strip,
    tools,
    select,
    option,
    toneList,
    digits,
    mini,
    rootSelect,
    labels,
  } = ui;
  const {
    roots,
    qualities,
    scales,
    chord,
    five,
    makeGrip,
    common,
    commonPitch,
    changeList,
    scalePositions,
    seq,
    locationName,
    readable,
    pitch,
  } = ui.theory;
  const st = {
    key: 0,
    form: 'A',
    mode: 'compare',
    q: 0,
    other: 1,
    display: 'grip',
    label: false,
    scale: -1,
    all: false,
  };
  let solved = false,
    showAnswer = false;
  const hits = new Set(),
    misses = new Set();
  function model() {
    const items = five(st.key, st.q);
    const i = items.findIndex((a) => a.shape.id === st.form);
    const base = items[i],
      other = makeGrip(base.shape, base.offset, st.other);
    const next = items[i + 1] || makeGrip(items[0].shape, items[0].offset + 12, st.q);
    const small = st.mode === 'learn' && st.display === 'small';
    const g = ui.frame?.grip || (small ? makeGrip(base.shape, base.offset, base.q, true) : base);
    const scale = st.scale < 0 ? qualities[st.q].fit : st.scale;
    const layer = scalePositions(base, scale);
    const pair = st.mode === 'compare' ? other : next;
    const shared = common(base, pair);
    const rootNotes = base.points.filter((p) => p.role === 0);
    return { items, base, g, other, next, shared, rootNotes, scale, layer };
  }

  function header(m) {
    const { items, next } = m;
    el('modes').innerHTML = strip(
      [
        ['learn', '看指型'],
        ['compare', '和弦对比'],
        ['scale', '音阶叠加'],
        ['link', '连把位'],
        ['quiz', '找根音'],
      ]
        .map(([id, title]) => pill('view', id, title, st.mode === id))
        .join(''),
      'CAGED 练习方式',
    );
    const quality = qualities
      .map((t, i) => pill('quality', i, '<b>' + chord(st.key, i) + '</b><span>' + t.short + '</span>', st.q === i))
      .join('');
    const cards = items
      .map((g) => {
        const id = g.shape.id,
          on = st.form === id,
          isNext = st.mode === 'link' && next.shape.id === id;
        return (
          '<button type="button" data-form="' +
          id +
          '" class="shape' +
          (isNext ? ' next' : '') +
          '" aria-label="' +
          id +
          ' 型，' +
          range(g) +
          '" aria-pressed="' +
          on +
          '"><span><b>' +
          id +
          ' 型</b><small>' +
          range(g) +
          '</small></span>' +
          (st.mode !== 'quiz' ? mini(g) : '') +
          '</button>'
        );
      })
      .join('');
    el('controls').innerHTML =
      '<div class="picker">' +
      rootSelect(st.key) +
      '<div class="quality" role="group" aria-label="和弦性质">' +
      quality +
      '</div>' +
      (st.mode === 'quiz' ? '' : labels(st.label)) +
      '</div><div class="choices" role="group" aria-label="CAGED 把位">' +
      cards +
      '</div>';
  }
  function cap(m) {
    const { g, base, other, next, rootNotes, layer } = m;
    const frame = ui.frame?.grip,
      hot = ui.frame?.part;
    let left = '',
      right = '',
      legend = '',
      tones = toneList(g, st.label && st.mode !== 'quiz');
    if (st.mode === 'compare') {
      const options = qualities
        .map((t, i) => (i === st.q ? '' : option(i, chord(st.key, i) + ' · ' + t.short + '和弦', i === st.other)))
        .join('');
      left =
        '<span class="double"><span class="muted">' +
        st.form +
        ' 型</span><strong class="' +
        (hot === 'before' ? 'visible' : '') +
        '">' +
        base.sym +
        '</strong>' +
        '<button type="button" data-act="swap" aria-label="交换前后和弦" class="swap"><svg width="19" height="19" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" aria-hidden="true"><path d="M3 7h16l-4-4M19 15H3l4 4"/></svg></button>' +
        '</span>' +
        select('other', '对比和弦', options);
      right = tools(
        audioBtn('before', '听 ' + base.sym),
        audioBtn('after', '听 ' + other.sym),
        audioBtn('compare', '对比听', true),
      );
      tones =
        '<div class="row tones"><b class="' +
        (hot === 'before' ? 'visible' : '') +
        '">' +
        base.sym +
        '</b><span>' +
        base.notes.map((n) => (st.label ? n.degree : n.note)).join(' · ') +
        '</span><span class="muted">→</span><b class="' +
        (hot === 'after' ? 'visible' : '') +
        '">' +
        other.sym +
        '</b><span>' +
        other.notes.map((n) => (st.label ? n.degree : n.note)).join(' · ') +
        '</span></div>';
      legend = sign('old', base.sym + ' 原位置') + sign('new', other.sym + ' 新位置') + sign('add', '位置不变');
    } else if (st.mode === 'scale') {
      const options =
        option(-1, '自动 · ' + scales[qualities[st.q].fit].name, st.scale < 0) +
        scales.map((s, i) => option(i, roots[st.key] + ' ' + s.name, st.scale === i)).join('');
      left =
        '<strong>' +
        base.sym +
        '</strong>' +
        select('scale', '叠加音阶', options) +
        strip(pill('all', 0, '按法', !st.all) + pill('all', 1, '全部音位', st.all), '和弦音范围');
      right = tools(audioBtn('block', '听和弦'), audioBtn('scale', '听音阶', true));
      legend =
        sign('add', st.all ? '和弦音' : '当前指法') +
        sign('', st.all ? '其他音阶音' : '其他可练音') +
        (layer.out.length ? sign('out', '音阶外') : '');
    } else if (st.mode === 'learn') {
      const title = frame ? '移位 · ' + g.sym : base.sym + ' · ' + st.form + ' 型';
      left =
        '<strong>' +
        title +
        '</strong>' +
        strip(
          [
            ['grip', '实用指法'],
            ['small', '三根弦'],
            ['map', '音位分布'],
          ]
            .map(([id, t]) => pill('display', id, t, st.display === id))
            .join(''),
          '指板视图',
        );
      right = tools(audioBtn('arp', '分解听'), audioBtn('block', '一起听', true));
      legend =
        st.display === 'map' ? sign('add', '示范指法') + sign('', '其他和弦音') : '<span>金色双圈为根音</span>';
    } else if (st.mode === 'link') {
      left =
        '<strong>' +
        base.sym +
        '</strong><span>' +
        st.form +
        ' 型 → ' +
        next.shape.id +
        ' 型' +
        (next.offset >= 12 ? '（高八度，' + range(next) + '）' : '') +
        '</span>';
      right = tools(audioBtn('two', '听两种指型', true));
      legend =
        sign('add', st.form + ' 型') +
        sign('', next.shape.id + ' 型') +
        (m.shared.length ? sign('square', '共用') : '');
    } else {
      left =
        '<strong>' +
        g.sym +
        ' · ' +
        st.form +
        ' 型</strong><span>找 ' +
        rootNotes.length +
        ' 个 ' +
        roots[st.key] +
        '</span>';
      right = tools(audioBtn('hint', '听根音'));
      legend = '点击问号选出根音';
    }
    el('cap').innerHTML =
      '<div class="pair' + (st.mode === 'compare' ? ' vs' : '') + '">' + left + '</div>' + right;
    el('keyline').innerHTML = tones + '<div class="legend">' + legend + '</div>';
  }
  function compareCodes(a, b) {
    return (
      '<div class="codes"><span class="quiet">前</span><b>' +
      a.sym +
      '</b>' +
      digits(a, b, true) +
      '<span class="quiet">后</span><b>' +
      b.sym +
      '</b>' +
      digits(b, a) +
      '</div>'
    );
  }

  function footer(m) {
    const { g, shared, base, other, next, scale, layer, rootNotes } = m;
    const message = ui.message;
    let summary = '',
      more = '',
      prompt = '点指板上的音试听';
    if (st.mode === 'compare') {
      const moves = changeList(base, other);
      const kept = base.notes.filter((t) => other.notes.some((b) => b.pc === t.pc));
      summary =
        '<div class="change">' +
        moves
          .map(
            (x) =>
              '<span><span class="muted">' +
              x.head +
              ' </span><b class="playnote">' +
              x.note +
              '</b> <span class="muted">' +
              x.detail +
              '</span></span>',
          )
          .join('') +
        '</div>';
      const rawA = seq(base),
        rawB = seq(other);
      const finger = (g, i) => {
        const p = g.points.find((n) => n.i === i);
        return p ? (p.f ? p.f + ' 品' : '空弦') + ' ' + p.note : '不弹';
      };
      const rows = rawA
        .map((old, i) =>
          old === rawB[i]
            ? ''
            : '<span>' + (6 - i) + ' 弦 ' + finger(base, i) + ' → ' + finger(other, i) + '</span>',
        )
        .filter(Boolean);
      more =
        compareCodes(base, other) +
        '<div class="side words"><div class="steps"><b>指法变化</b>' +
        rows.join('') +
        '</div><div class="muted">保留音名 ' +
        kept.map((n) => n.note).join('、') +
        '　·　品位从 6 弦读到 1 弦，× 不弹</div></div>';
      prompt = '点虚线圈和方框分别听';
    } else if (st.mode === 'scale') {
      summary =
        '<div class="change"><strong>' +
        roots[st.key] +
        ' ' +
        scales[scale].name +
        '</strong><span class="quiet">' +
        g.offset +
        '–' +
        (g.offset + 4) +
        ' 品</span></div>';
      const sharedNotes = layer.notes.filter((t) => g.notes.some((k) => k.pc === t.pc));
      const chips = layer.notes
        .map(
          (t) =>
            '<span class="chip ' +
            (sharedNotes.includes(t) ? 'full' : '') +
            '">' +
            (st.label ? t.degree : t.note) +
            '</span>',
        )
        .join('');
      more =
        '<div class="side"><div class="degs">' +
        chips +
        '</div><span class="muted">重合音 ' +
        sharedNotes.map((t) => t.note).join('、') +
        '</span></div>' +
        (layer.out.length
          ? '<div class="overwarn">' +
            base.sym +
            ' 的 ' +
            layer.out.map((t) => t.note).join('、') +
            ' 在所选音阶外</div>'
          : '<span class="read">' + base.sym + ' 的全部和弦音都在音阶内</span>');
      if (!st.all) prompt = '实心为当前按法 · 空心可单独弹';
    } else if (st.mode === 'learn') {
      const small = st.display === 'small',
        map = st.display === 'map';
      summary = map
        ? '<span class="muted">覆盖 ' + g.offset + '–' + (g.offset + 4) + ' 品 · 播放实心圆</span>'
        : '<div class="row"><span class="muted">6 → 1 弦</span>' +
          digits(g) +
          '<span class="quiet">× 不弹 · 0 空弦</span></div>';
      const bass = base.shape.small[st.q],
        symbol = chord(base.shape.pc, st.q);
      let info;
      if (small)
        info =
          bass.split('').join('、') +
          ' 弦 · ' +
          (st.q < 2 ? ['原位', '第一转位', '第二转位'][g.points[0].role] : '根、三、七音，省略五音');
      else if (map) info = '按同名音找其他弦上的位置';
      else if (st.form === 'G' && base.offset > 0) info = '跨度较大，可先练三根弦';
      else if (seq(g).slice(g.points[0].i, g.points.at(-1).i).includes('×')) info = '中间有跳弦，建议分弦拨奏';
      else if (base.offset && ['A', 'E'].includes(st.form))
        info = '第 ' + base.offset + ' 品横按 ' + (st.form === 'A' ? '5' : '6') + ' 至 1 弦';
      else info = '从第 ' + (6 - base.points[0].i) + ' 弦起弹';
      const head = base.offset
        ? symbol + ' 指法升 ' + base.offset + ' 品 → ' + base.sym
        : base.sym + ' · 八度对照';
      more =
        '<div class="side"><strong>' +
        head +
        '</strong><span class="muted">' +
        info +
        '</span></div>' +
        audioBtn('move', base.offset ? '逐品演示' : '对比八度');
    } else if (st.mode === 'link') {
      const pair = commonPitch(m);
      summary = shared.length
        ? '<strong>共用 ' + shared.length + ' 个按弦位置</strong>'
        : '<strong>两种指法没有重合的按弦位置</strong>';
      more =
        '<div class="side"><strong>' +
        (shared.length ? '相同弦、相同品' : '对照两型的根音') +
        '</strong><span class="read">' +
        (shared.length ? shared : pair)
          .map((p) => locationName(p) + ' ' + pitch(p))
          .join(shared.length ? '　' : ' → ') +
        '</span></div>' +
        audioBtn('bridge', shared.length ? '听共用音' : '听两个根音');
    } else {
      summary =
        '<b>' +
        (showAnswer ? '已揭晓' : solved ? '已找齐' : '已找到 ' + hits.size + ' / ' + rootNotes.length) +
        '</b><span class="muted">　点错 ' +
        misses.size +
        ' 处</span>';
      prompt = '点问号听音并核对';
      more =
        '<div class="run">' +
        (solved || showAnswer ? rootNotes.map((p) => locationName(p)).join('　') : '目标根音 ' + roots[st.key]) +
        '</div>' +
        tools(
          solved || showAnswer ? btn('again', '再练一次') : btn('show', '看答案'),
          btn('next', '下一型 →', 'strong'),
        );
    }
    el('base').innerHTML =
      '<div>' +
      summary +
      '</div><div class="' +
      (message ? 'read' : 'muted') +
      '">' +
      (message || prompt) +
      '</div>';
    el('details').innerHTML = more;
  }

  function board(m) {
    const { g, base, other, next, layer } = m;
    const quiz = st.mode === 'quiz',
      compare = st.mode === 'compare',
      link = st.mode === 'link';
    const scale = st.mode === 'scale',
      map = st.mode === 'learn' && st.display === 'map';
    const shown = new Map(),
      frame = ui.frame?.grip;
    function add(p, extra = '', flag = '', hidden = false) {
      shown.set(p.id, { ...p, cls: ((p.role < 0 ? '' : 'p' + p.role) + ' ' + extra).trim(), flag, hidden });
    }
    const has = (g, p) => g.points.some((v) => v.id === p.id);
    if (compare || link) {
      const to = compare ? other : next;
      for (const p of base.points) {
        if (has(to, p)) add(p, link ? 'shared' : '', link ? '共用' : '保留');
        else add(p, compare ? 'ghost' : '', compare ? base.sym + ' 原位置' : st.form + ' 型');
      }
      for (const p of to.points)
        if (!has(base, p))
          add(p, compare ? 'after' : 'soon', compare ? other.sym + ' 新位置' : to.shape.id + ' 型');
    } else if (scale || map) {
      const cells = frame ? scalePositions(g, m.scale).cells : layer.cells;
      for (const p of cells) {
        if (p.role < 0) {
          if (scale) add(p, 'layer', '音阶音');
        } else {
          const solid = has(g, p) || (scale && st.all);
          const out = scale && !p.inScale;
          add(
            p,
            (solid ? '' : 'other') + (out ? ' off' : ''),
            out ? '音阶外' : has(g, p) ? '示范指法' : '其他和弦音',
          );
        }
      }
    } else {
      for (const p of g.points) {
        const secret = quiz && !showAnswer && !solved && !hits.has(p.id) && !misses.has(p.id);
        add(p, secret ? 'ask' : quiz && !showAnswer && !solved && misses.has(p.id) ? 'miss' : '', '', secret);
      }
    }
    const all = [...shown.values()];
    const low = scale || map ? g.offset : Math.min(...all.map((p) => p.f));
    const high = scale || map ? g.offset + 4 : Math.max(...all.map((p) => p.f));

    ui.board(all, { low, high, degrees: st.label && !quiz, motion: compare ? [base, other] : null });
  }
  function sound(kind) {
    const m = model();
    const { g, base, other, next, rootNotes, shared, layer } = m;
    const steps = [];
    const add = (points, detail = '', grip = null, part = '', delay) =>
      steps.push({ points, detail, grip, part, delay });
    if (kind === 'move') {
      const shifts = base.offset ? Array.from({ length: base.offset + 1 }, (_, i) => i) : [0, 12];
      for (const s of shifts) {
        const grip = makeGrip(base.shape, s, st.q, st.display === 'small');
        add(
          grip.points,
          grip.sym + ' · ' + (s ? '上移 ' + s + ' 品' : '起始指法'),
          grip,
          '',
          base.offset ? 830 : 1500,
        );
      }
    } else if (kind === 'arp' || kind === 'bridge' || kind === 'scale') {
      const notes =
        kind === 'arp' ? g.points : kind === 'scale' ? layer.line : shared.length ? shared : commonPitch(m);
      for (const p of notes) add([p], readable(p), null, '', kind === 'scale' ? 470 : 580);
    } else if (kind === 'two') {
      add(base.points, base.shape.id + ' 型');
      add(next.points, next.shape.id + ' 型');
    } else if (['before', 'after', 'compare'].includes(kind)) {
      if (kind !== 'after') add(base.points, '正在听 ' + base.sym, null, 'before');
      if (kind !== 'before') add(other.points, '正在听 ' + other.sym, null, 'after');
    } else if (kind === 'hint')
      steps.push({ points: [rootNotes[0]], hide: true, detail: '根音 ' + roots[st.key] });
    else add(g.points, '正在听 ' + g.sym);
    ui.play(kind, steps);
  }
  function change(patch) {
    Object.assign(st, patch);
    hits.clear();
    misses.clear();
    solved = false;
    showAnswer = false;
    ui.update();
  }
  function tap(p) {
    if (ui.frame?.grip) {
      ui.update();
      return;
    }
    let text = readable(p) + (p.flag && p.role >= 0 ? ' · ' + p.flag : '');
    if (st.mode === 'quiz') {
      if (!solved && !showAnswer) {
        (p.role === 0 ? hits : misses).add(p.id);
        solved = hits.size === model().rootNotes.length;
      }
      text = (solved && p.role === 0 ? '已找齐 · ' : p.role === 0 ? '✓ ' : '') + readable(p);
    }
    ui.tap(p, text);
  }
  function click(d) {
    if (d.view) return change({ mode: d.view });
    if (d.form) return change({ form: d.form });
    if (d.label) return change({ label: !!+d.label });
    if (d.quality) return change({ q: +d.quality, other: st.other === +d.quality ? st.q : st.other });
    if (d.display) return change({ display: d.display });
    if (d.all) return change({ all: !!+d.all });
    if (d.act === 'swap') return change({ q: st.other, other: st.q });
    if (d.act === 'again') return change({});
    if (d.act === 'next') return change({ form: model().next.shape.id });
    if (d.act === 'show') {
      showAnswer = true;
      ui.update('已揭晓根音');
      return;
    }
    if (d.act) sound(d.act);
  }
  return {
    title: 'CAGED 指板',
    render() {
      const m = model();
      header(m);
      cap(m);
      board(m);
      footer(m);
    },
    tap,
    click,
    change: (key, value) => change({ [key]: value }),
  };
}

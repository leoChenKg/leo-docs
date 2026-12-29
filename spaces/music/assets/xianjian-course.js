// Shared by the standalone player and the article frame. Questions contain only JSON data.
function createCagedCourse({ tuning, names }, music) {
  const { forms, points: fretboard } = music;
  const chords = majorKeys;
  const lessons = [
    {
      id: '1.1',
      title: '六根弦与标准调弦',
      type: 'name',
      text: '从最粗的 6 弦到最细的 1 弦，空弦依次是 E₂、A₂、D₃、G₃、B₃、E₄。指板最上方是 1 弦，0 品就是空弦。',
      task: '从下往上点一遍空弦，再交替听两根 E 弦，比较它们的音高。',
    },
    {
      id: '1.2',
      title: '半音与全音',
      type: 'find',
      text: '同一根弦上向右一品升高一个半音，两品是一个全音。自然音中 E 到 F、B 到 C 只隔一品。',
      task: '从 6 弦空弦 E 开始，依次听 1 品 F、2 品 F♯ 和 3 品 G。再从 F 一次跨到 G。',
    },
    {
      id: '1.3',
      title: '沿一根弦认音',
      type: 'name',
      text: '沿 6 弦从 E 出发，自然音 F、G、A、B、C、D 依次在 1、3、5、7、8、10 品。12 品回到更高的 E。',
      task: '先沿 6 弦只弹自然音，再把相邻自然音之间空出的品位补上，听满十二个半音。',
    },
    {
      id: '1.4',
      title: '同音异弦',
      type: 'unison',
      text: '3 弦 5 品和 2 弦 1 品都是 C4。它们音高相同，换弦后音色和手的位置会改变。',
      task: '交替点这两个 C4，再点 5 弦 3 品 C3。听听哪两个音连八度也相同。',
    },
    {
      id: '1.5',
      title: '相隔一个八度',
      type: 'octave',
      text: '一个八度相隔 12 个半音。从 5 弦 3 品 C3 到 3 弦 5 品 C4，细两根弦、高两品。跨到 2 弦时要留意调弦的变化。',
      task: '比较 5 弦 3 品和 3 弦 5 品，再从 4 弦 2 品 E3 找到 2 弦 5 品 E4。这次向右走了几品？',
    },
    {
      id: '1.6',
      title: '速记 5、6 弦',
      type: 'bass',
      text: '6 弦 3、5、7 品是 G、A、B。5 弦相同三品是 C、D、E。熟悉这两根弦可以快速定位常用横按和弦。',
      task: '在 5、6 弦间交替点相同品位，先说出音名，再弹响核对。',
    },
    {
      id: '1.7',
      title: '全指板找音',
      type: 'all',
      text: '同名音可能处在不同八度。同一根弦每隔 12 品重复音名，不同弦上的同名音也可以用八度关系定位。',
      task: '从 5 弦 3 品开始逐弦找 C，再检查 12 品之后还有哪些位置。',
    },
    ...forms.map((shape, index) => ({
      id: '2.' + (index + 1),
      title: shape + ' 型与根音',
      type: 'roots',
      shape,
      text: {
        C: 'C 型根音在 5 弦 3 品、2 弦 1 品。跳过 6 弦，从 5 弦开始听 C、E、G、C、E。',
        A: 'A 型根音在 5 弦空弦、3 弦 2 品。4、3、2 弦都按 2 品，只有中间的 3 弦发出 A。',
        G: 'G 型在 6 弦 3 品、3 弦空弦和 1 弦 3 品各有一个 G。空弦也可以是根音。',
        E: 'E 型的 6 弦和 1 弦空弦都是根音，中间还有 4 弦 2 品的 E。三个 E 分属三个八度。',
        D: 'D 型从 4 弦空弦开始，另一个根音在 2 弦 3 品。6、5 弦标 ×，都不弹。',
      }[shape],
      task: '先从低到高逐弦听 ' + shape + ' 型，找出所有根音。再只看根音，回忆其余弦该按几品、弹空弦还是跳过。',
    })),
    {
      id: '3.1',
      title: '指型整体移动',
      type: 'move',
      shape: 'E',
      text: '同一个指型整体移动，各弦之间的音程保持不变。E 型平移 0、1、3、8 品，依次得到 E、F、G、C 大三和弦。',
      task: '将 E 型从 0 移到 1、3、8 品。每次移动后扫弦，观察 6 弦上的根音。',
    },
    {
      id: '3.2',
      title: '空弦与横按',
      type: 'anchor',
      shape: 'E',
      text: '把琴枕想成横按的手指。E 型右移一品后，原空弦改按 1 品，原 1、2 品变成 2、3 品。换用有 × 的指型时，× 依然不弹。',
      task: '比较 E 和 F 的六根弦。找出原来是空弦的三个位置，再看它们怎样跟着琴枕移动。',
    },
    {
      id: '3.3',
      title: '计算移调距离',
      type: 'shift',
      shape: 'E',
      text: '从当前把位向高品移动两品，整个和弦升高一个全音。向低品移动一品，整个和弦降低一个半音。',
      task: '将第 3 品的 E 型 G 和弦升高全音，再从新位置降低半音，听每次变化。',
    },
    {
      id: '3.4',
      title: '用根音定位指型',
      type: 'anchor',
      shape: 'A',
      text: '开放 A 型的 5 弦空弦是根音。要让 5 弦 3 品的 C 当根音，就把所有发声位置右移三品，保留 6 弦的 ×。',
      task: '先找到 5 弦 3 品，再让 A 型的根音对准它。逐弦听一遍，确认另一个 C 的位置。',
    },
    {
      id: '3.5',
      title: '从指型反推和弦',
      type: 'chord',
      shape: 'E',
      text: '先认出形状，再看这套指型的根音落在哪里。第 5 品的 E 型以 6 弦 5 品 A 为根音，所以弹出 A 大三和弦。',
      task: '用 E 型在不同位置停下。先读 6 弦的根音，再扫弦核对和弦名称。',
    },
  ];

  const noteTypes = ['name', 'find', 'all', 'octave', 'unison', 'bass'];
  const openTypes = ['identify', 'roots', 'complete', 'restore', 'string'];
  const moveTypes = ['move', 'shift', 'chord', 'anchor'];
  const position = (i, f) => 6 - i + ' 弦' + (f < 0 ? '不弹' : f === 0 ? '空弦' : ' ' + f + ' 品');
  const pitchName = (m) => names[m % 12] + (Math.floor(m / 12) - 1);
  const fretText = (f) => (f < 0 ? '×' : String(f));
  const keyOf = ({ i, f }) => i + '-' + f;
  const toKeys = (points) => points.map(keyOf);
  const show = (points) => points.map(({ i, f }) => position(i, f)).join('、');
  const point = (i, f) => ({ i, f, m: tuning[i] + f });
  const rootPc = (shape) => names.indexOf(shape);
  const fingering = (shape, offset) => music.grip(shape, offset).frets.map((f, i) => point(i, f));
  const playing = (p) => p.f >= 0;
  const isRoot = (pc) => (p) => playing(p) && p.m % 12 === pc;
  const diagram = (grip) => grip.map((p) => fretText(p.f)).join(' ');
  const windowStart = (f, max) => Math.min(max - 5, Math.max(f - 2, 0));

  function noteQuestion(type, { lesson, variant, max, pc }, pick) {
    // Fixed starting examples keep each lesson close to its demonstration.
    const examples = {
      1.1: ['0-0', '3-0', '4-0'],
      1.2: ['0-1', '0-3', '1-2'],
      1.3: ['0-3', '0-7', '1-8'],
      1.4: ['3-5', '2-5', '4-5'],
      1.5: ['1-3', '0-3', '2-2'],
      1.6: ['1-3', '0-5', '1-7'],
      1.7: ['1-3', '0-3', '2-0'],
    };
    max ??= lesson === '1.7' ? 20 : ['1.1', '1.2', '1.4', '1.5'].includes(lesson) ? 5 : 12;
    const board = fretboard.filter((p) => p.f <= max);
    let candidates = board;
    if (type === 'bass') candidates = board.filter((p) => p.i < 2 && names[p.m % 12].length === 1);
    if (type === 'unison' || type === 'octave') {
      const distance = type === 'octave' ? 12 : 0;
      candidates = board.filter((p) => board.some((q) => q.m === p.m + distance && p !== q));
    }
    if (pc != null && candidates.some((p) => p.m % 12 === pc)) {
      candidates = candidates.filter((p) => p.m % 12 === pc);
    }
    const example = examples[lesson]?.[variant];
    const from = candidates.find((p) => keyOf(p) === example) ?? pick(candidates);
    pc = from.m % 12;
    const name = names[pc];
    const spot = position(from.i, from.f);
    const base = { type, pc, max, start: windowStart(from.f, max) };
    if (type === 'name' || type === 'bass') {
      const choices =
        type === 'bass' || (lesson === '1.1' && from.f === 0) ? names.filter((n) => n.length === 1) : names;
      const open = names[tuning[from.i] % 12];
      return {
        ...base,
        kind: 'choice',
        choices,
        given: [keyOf(from)],
        answer: [name],
        prompt: spot + ' 的音名是什么？',
        hint: from.f ? '从空弦 ' + open + ' 开始，每升一品走一个半音。' : '从 6 弦到 1 弦回忆标准调弦。',
        explain:
          spot +
          ' 是 ' +
          pitchName(from.m) +
          '。' +
          (from.f ? '从 ' + open + ' 向上数 ' + from.f + ' 个半音。' : '这是标准调弦中的空弦音。'),
      };
    }
    const range = '0～' + max + ' 品内';
    let matches, prompt, reason;
    if (type === 'find' || type === 'all') {
      matches = board.filter((p) => p.m % 12 === pc && (type === 'all' || p.i === from.i));
      prompt =
        (type === 'find' ? '第 ' + (6 - from.i) + ' 弦' : '六根弦') +
        ' ' +
        range +
        '，选出所有 ' +
        name +
        '，不限八度。';
      reason = '同一根弦每隔 12 品，音名会重复。';
      base.start = 0;
    } else {
      const distance = type === 'octave' ? 12 : 0;
      const target = from.m + distance;
      matches = board.filter((p) => p !== from && p.m === target);
      prompt =
        '参考' +
        spot +
        ' ' +
        pitchName(from.m) +
        '，在 ' +
        range +
        (distance ? '选出全部高一个八度的位置。' : '选出其他弦上所有同音高的位置。');
      reason = distance
        ? '高 12 个半音是 ' + pitchName(target) + '。'
        : '音名和八度都相同，均为 ' + pitchName(target) + '。';
      base.given = [keyOf(from)];
    }
    return {
      ...base,
      kind: 'points',
      prompt,
      answer: toKeys(matches),
      hint: '要找 ' + matches.length + ' 处，可以先看第 ' + (6 - matches[0].i) + ' 弦。',
      explain: reason + '答案为' + show(matches) + '。',
    };
  }

  function openQuestion(type, { shape, lesson, variant }, pick) {
    shape ??= lessons.find((item) => item.id === lesson)?.shape ?? pick(forms);
    if (lesson?.startsWith('2.') && type === 'roots') {
      type = ['roots', 'complete', 'restore'][variant];
      if (variant === 2) shape = forms[(forms.indexOf(shape) + 1) % forms.length];
    }
    const pc = rootPc(shape);
    const grip = fingering(shape, 0);
    const roots = grip.filter(isRoot(pc));
    const base = { type, shape, pc, max: 5, start: 0, offset: 0 };
    const explain = '开放 ' + shape + ' 型从 6 到 1 弦为 ' + diagram(grip) + '，根音在' + show(roots) + '。';
    const given = toKeys(grip);
    if (type === 'identify')
      return {
        ...base,
        kind: 'choice',
        given,
        choices: forms,
        answer: [shape],
        prompt: '这是哪一种开放指型？',
        hint: '先数不弹的弦，再观察空弦的位置。',
        explain,
      };
    if (type === 'string') {
      const p = pick(grip.filter(playing));
      return {
        ...base,
        kind: 'choice',
        given,
        choices: names,
        answer: [names[p.m % 12]],
        prompt: '开放 ' + shape + ' 型的第 ' + (6 - p.i) + ' 弦弹出什么音名？',
        hint: '从第 ' + (6 - p.i) + ' 弦的空弦音算起，数 ' + p.f + ' 个半音。',
        explain: position(p.i, p.f) + ' 是 ' + pitchName(p.m) + '。' + explain,
      };
    }
    if (type === 'roots')
      return {
        ...base,
        kind: 'points',
        given,
        answer: toKeys(roots),
        prompt: '在开放 ' + shape + ' 型的发声位置中，选出所有根音 ' + shape + '。',
        hint: '共 ' + roots.length + ' 个根音。空弦也可能是根音，别漏看 0 品。',
        explain,
      };
    return {
      ...base,
      kind: 'grip',
      given: type === 'complete' ? toKeys(roots) : [],
      answer: given,
      prompt:
        (type === 'complete' ? '保留给定根音，补全' : '从空指板还原') +
        '开放 ' +
        shape +
        ' 型。每弦选一处，空弦选 0，不弹选 ×。',
      hint: '最低的根音在第 ' + (6 - roots[0].i) + ' 弦，先确定比它更粗的弦是否发声。',
      explain,
    };
  }

  function moveQuestion(type, { shape, lesson, variant, pc }, pick) {
    // Each example gives the form, target nut position and (for shifts) the starting position.
    const examples = {
      3.1: [
        ['E', 3],
        ['E', 8],
        ['A', 5],
      ],
      3.2: [
        ['E', 1],
        ['E', 3],
        ['D', 2],
      ],
      3.3: [
        ['E', 5, 3],
        ['E', 4, 5],
        ['A', 3, 1],
      ],
      3.4: [
        ['A', 3],
        ['A', 5],
        ['C', 4],
      ],
      3.5: [
        ['E', 5],
        ['E', 7],
        ['A', 3],
      ],
    };
    const sample = examples[lesson]?.[variant];
    shape = sample?.[0] ?? shape ?? pick(forms);
    const original = rootPc(shape);
    const target =
      pc != null ? (pc - original + 12) % 12 : (sample?.[1] ?? pick([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]));
    pc = (original + target) % 12;
    const grip = fingering(shape, target);
    const root = grip.find(isRoot(pc));
    const base = { type, shape, pc, max: 20, offset: target, start: Math.max(0, target - 1) };
    const explain =
      shape +
      ' 型从开放位置移高 ' +
      target +
      ' 品，' +
      position(root.i, root.f) +
      ' 是根音 ' +
      chords[pc] +
      '。从 6 到 1 弦为 ' +
      diagram(grip) +
      '。';
    if (type === 'chord')
      return {
        ...base,
        kind: 'choice',
        given: toKeys(grip),
        choices: chords,
        answer: [chords[pc]],
        prompt: shape + ' 型整体移高 ' + target + ' 品，得到哪个大三和弦？',
        hint: '看第 ' + (6 - root.i) + ' 弦，找到它弹出的根音。',
        explain,
      };
    if (type === 'anchor')
      return {
        ...base,
        kind: 'grip',
        given: [keyOf(root)],
        answer: toKeys(grip),
        prompt:
          '以' +
          position(root.i, root.f) +
          ' 的 ' +
          chords[pc] +
          ' 为最低根音，构建完整 ' +
          shape +
          ' 型。空弦选 0，不弹选 ×。',
        hint: '先拿这个根音和开放 ' + shape + ' 型同一根弦比较，其他发声位置也移动相同品数。',
        explain,
      };
    let offset = target === 0 ? 1 : 0;
    let prompt = '整体移动 ' + shape + ' 型，得到 ' + chords[pc] + ' 大三和弦。';
    if (type === 'shift') {
      const starts = [-2, -1, 1, 2].map((delta) => target + delta).filter((f) => f >= 0 && f < 12);
      offset = sample?.[1] === target && sample[2] != null ? sample[2] : pick(starts);
      const distance = target - offset;
      prompt =
        '把当前 ' +
        shape +
        ' 型的 ' +
        chords[(original + offset) % 12] +
        ' 大三和弦' +
        (distance > 0 ? '升高' : '降低') +
        (Math.abs(distance) === 2 ? '一个全音。' : '一个半音。');
    }
    return {
      ...base,
      kind: 'move',
      offset,
      start: Math.max(0, offset - 1),
      answer: [String(target)],
      prompt: prompt + '虚拟琴枕限 0～11 品。',
      hint: '观察第 ' + (6 - root.i) + ' 弦上的根音。每移一品，所有发声位置同向改变一个半音。',
      explain,
    };
  }

  /**
   * @returns {{ type:string, kind:string, prompt:string, hint:string, explain:string, answer:string[],
   *   start:number, max:number, pc:number, shape?:string, offset?:number, given?:string[], choices?:string[] }}
   */
  function make(type, options = {}) {
    // Keep a seed local to one question so bookmarked mistakes can be reconstructed independently.
    let seed = options.seed;
    const pick = (items) => {
      if (seed == null) return items[Math.floor(Math.random() * items.length)];
      seed = (Math.imul(seed, 2654435761) + 1013904223) >>> 0;
      return items[Math.floor((seed / 2 ** 32) * items.length)];
    };
    const settings = { variant: 0, shape: undefined, lesson: undefined, pc: undefined, max: undefined, ...options };
    if (type === 'mixed') {
      type = pick([...noteTypes, ...openTypes, ...moveTypes]);
    }
    if (noteTypes.includes(type)) return noteQuestion(type, settings, pick);
    if (openTypes.includes(type)) return openQuestion(type, settings, pick);
    if (moveTypes.includes(type)) return moveQuestion(type, settings, pick);
    throw new RangeError('未知题型 ' + type);
  }

  function describeError(q, value) {
    if (q.kind === 'move') {
      const offset = Number(value);
      const delta = Number(q.answer[0]) - offset;
      const current = chords[(rootPc(q.shape) + offset) % 12];
      return (
        '当前根音是 ' + current + '，还需向' + (delta > 0 ? '高' : '低') + '品移动 ' + Math.abs(delta) + ' 品。'
      );
    }
    if (q.kind === 'choice') {
      if (q.type === 'identify') return value + ' 型的按法与题图不同。' + q.hint;
      const labels = q.type === 'chord' ? chords : names;
      const delta = (labels.indexOf(q.answer[0]) - labels.indexOf(value) + 12) % 12;
      return '从 ' + value + ' 再' + (delta <= 6 ? '升高 ' + delta : '降低 ' + (12 - delta)) + ' 个半音试试。';
    }
    const i = Number(value[0]);
    const f = Number(value.slice(2));
    const note = position(i, f);
    const m = tuning[i] + f;
    const actual = f < 0 ? note + '。' : note + ' 是 ' + pitchName(m) + '。';
    if (q.kind === 'grip') {
      const expected = Number(q.answer[i].slice(2));
      if (expected === -1) return actual + '这根弦要跳过，选 ×。';
      if (f === -1) return actual + '这根弦需要发声。';
      if (expected === 0) return actual + '这里需要弹空弦。';
      return actual + '试着向' + (expected > f ? '高' : '低') + '品移动 ' + Math.abs(expected - f) + ' 品。';
    }
    if (q.type === 'roots' && !q.given.includes(value)) return actual + '只在给定指法中选根音。';
    if (q.type === 'find' && q.answer[0][0] !== value[0]) return actual + '请回到题目指定的琴弦。';
    if (q.type === 'unison' || q.type === 'octave') {
      if (q.given.includes(value)) return actual + '这是参考音，请另选位置。';
      const goal = q.answer[0];
      const diff = m - (tuning[Number(goal[0])] + Number(goal.slice(2)));
      return actual + '比目标音' + (diff > 0 ? '高 ' : '低 ') + Math.abs(diff) + ' 个半音。';
    }
    return actual + '要找的是 ' + names[q.pc] + '。';
  }

  function grade(q, selected) {
    const values = [...new Set(selected)];
    const right = values.filter((v) => q.answer.includes(v));
    const wrong = values.filter((v) => !q.answer.includes(v));
    const missing = q.answer.filter((v) => !values.includes(v));
    const ok = !wrong.length && !missing.length;
    let message;
    if (ok) message = '答对了。';
    else if (wrong.length) message = describeError(q, wrong[0]);
    else if (q.kind === 'grip') message = '还有 ' + missing.length + ' 根弦未选。空弦选 0，不弹选 ×。';
    else if (q.kind === 'points')
      message = '还差 ' + missing.length + ' 处。再找找第 ' + (6 - Number(missing[0][0])) + ' 弦。';
    else message = q.kind === 'move' ? '请先移动指型。' : '请选择一个答案。';
    return { ok, right, wrong, missing, message };
  }

  return { lessons, make, grade, groups: [noteTypes, openTypes, moveTypes] };
}

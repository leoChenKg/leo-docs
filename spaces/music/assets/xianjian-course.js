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
    {
      id: '4.1',
      title: '从一型走到下一型',
      type: 'next',
      text: '固定 C 大三和弦，从低品到高品依次是 C、A、G、E、D 型。越过 D 型又回到 C 型，形状相同，整体高了 12 品。',
      task: '从开放 C 开始，每次向高品走一个把位。先猜下一型，再听它的最低音。试着从 D 型倒走回来。',
    },
    {
      id: '4.2',
      title: '找两型的共享音',
      type: 'shared',
      text: 'C 和弦的 A 型和 G 型都按住 4、3、2 弦的第 5 品，分别弹出 G、C、E。换到别的弦弹出同样的音，手指的位置也会变。',
      task: '先分开看 A 型和 G 型，再把它们叠在一起。只看共享音时，逐个点响那三个不用移动的位置。',
    },
    {
      id: '4.3',
      title: '保留共享音换把',
      type: 'connect',
      text: '从 C 和弦的 A 型换到 G 型，保留中间三根弦的 5 品。把最低的 C 换到 6 弦 8 品，再补上 5 弦 7 品 E 和 1 弦 8 品 C。',
      task: '先弹共享的三个音，再听两种完整按法。换到下一对指型时，试着先确定哪些手指能留在原位。',
    },
    {
      id: '4.4',
      title: '给五个把位排序',
      type: 'order',
      text: '形状沿着 C、A、G、E、D 循环，最低把位从哪个字母开始取决于和弦。G 大三和弦从开放 G 起步，往上依次是 E、D、C、A 型。',
      task: '从最低把位出发，读出五个不同的指型。再换成 G 和弦，找出新的起点，沿相同的循环走一遍。',
    },
    {
      id: '4.5',
      title: '还原整块指板',
      type: 'map',
      text: '把每个完整指型的发声位置合在一起，共享点只标一次。12 品后继续补上能完整弹出的重复指型，超出 20 品的指型整组跳过。',
      task: '观察全指板。先还原低品的五型，再把它们各升高 12 品，检查哪几组仍能完整放下。',
    },
    {
      id: '4.6',
      title: '换调后重找五型',
      type: 'transpose',
      text: '换根音后，先找到目标和弦最低把位的指型，再沿循环找其余四型。例如 G 和弦的 E 型横按在 3 品，D 型从 5 品开始。',
      task: '把 C 和弦换成 G 和弦。先用 6 弦上的 G 定位 E 型，再找相邻的 G 型和 D 型。换一个根音重试。',
    },
    {
      id: '5.1',
      title: '从半音数推导级数',
      type: 'interval',
      text: '从根音向上数，0、4、7 个半音分别对应根音 1、大三度 3 和纯五度 5。以 C 为根音就是 C、E、G。跨八度时，每 12 个半音算一轮。',
      task: '在 5 弦从 3 品 C 出发，分别走到 7 品 E 和 10 品 G。再到 A 型里找这三个音名，核对级数。',
    },
    {
      id: '5.2',
      title: '在指型里定位音程',
      type: 'locate',
      text: '同一个和弦音出现在不同八度，级数不变。C 和弦的 A 型中，4 弦 5 品和 1 弦 3 品都发出 G，都是五音。',
      task: '先只听 5，再加上 1。切换音名与级数核对这两个 G，换一种指型找出所有五音。',
    },
    {
      id: '5.3',
      title: '补回大三和弦的三音',
      type: 'third',
      text: '只有根音和五音时，听不出大三和弦特有的三音。给 C 和 G 补上比 C 高 4 个半音的 E，就能听到完整的大三和弦。',
      task: '比较 1、5 与 1、3、5 的声音。再换到 C 型，找出两个八度里的 E，分别弹给自己听。',
    },
    {
      id: '5.4',
      title: '用三根弦弹出和弦',
      type: 'triad',
      text: '从 C 和弦的 A 型抽出 3、2、1 弦，按 5、5、3 品得到 C、E、G。每根弦弹一个不同的和弦音，最高音与最低音相隔不到一个八度，称为密集排列。',
      task: '先逐弦弹出这三个音，再一起听。换到 4、3、2 弦，观察同样的三个音名在新弦组上怎样排列。',
    },
    {
      id: '5.5',
      title: '从最低音判断转位',
      type: 'inversion',
      text: 'C 和弦的根音始终是 C。最低音是 C 时为原位，是 E 时为第一转位，是 G 时为第二转位。最低音决定转位。',
      task: '在 3、2、1 弦上，从 5、5、3 品依次走到 9、8、8 和 12、13、12 品。每次先听最粗的一根弦，再听全部。',
    },
    {
      id: '5.6',
      title: '按指定转位还原指法',
      type: 'voice',
      text: '密集排列从低到高依次为原位 1、3、5，第一转位 3、5、1，第二转位 5、1、3。把最低音升高一个八度，就得到下一种排列。',
      task: '先找 C 和弦第一转位的最低音 E。再向上找最近的 G 和 C。换弦组后也按这个顺序尝试。',
    },
  ];

  const noteTypes = ['name', 'find', 'all', 'octave', 'unison', 'bass'];
  const openTypes = ['identify', 'roots', 'complete', 'restore', 'string'];
  const moveTypes = ['move', 'shift', 'chord', 'anchor'];
  const linkTypes = ['next', 'shared', 'connect', 'order', 'map', 'transpose'];
  const triadTypes = ['interval', 'locate', 'third', 'triad', 'inversion', 'voice'];
  const groups = [noteTypes, openTypes, moveTypes, linkTypes, triadTypes];
  const position = (i, f) => 6 - i + ' 弦' + (f < 0 ? '不弹' : f === 0 ? '空弦' : ' ' + f + ' 品');
  const pitchName = (m) => names[m % 12] + (Math.floor(m / 12) - 1);
  const fretText = (f) => (f < 0 ? '×' : String(f));
  const keyOf = ({ i, f }) => i + '-' + f;
  const toKeys = (points) => points.map(keyOf);
  const show = (points) => points.map(({ i, f }) => position(i, f)).join('、');
  const point = (i, f) => ({ i, f, m: tuning[i] + f });
  const pointFor = (key) => point(Number(key[0]), Number(key.slice(2)));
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

  const lastFret = fretCount - 1;
  const anyRoot = chords.map((_, i) => i);
  const shapeName = (g) => g.form + ' 型（' + g.offset + '～' + Math.max(...g.frets) + ' 品）';
  const boardText = (g) => diagram(fingering(g.form, g.offset));

  function linkQuestion(type, { shape, pc, lesson, variant }, pick) {
    const examples = {
      4.1: [
        [0, 'C'],
        [0, 'D'],
        [7, 'E'],
      ],
      4.2: [
        [0, 'A'],
        [0, 'G'],
        [7, 'D'],
      ],
      4.3: [
        [0, 'G'],
        [0, 'E'],
        [7, 'C'],
      ],
      4.4: [[0], [7], [2]],
      4.5: [[0], [7], [9]],
      4.6: [
        [7, 'E'],
        [2, 'A'],
        [5, 'C'],
      ],
    };
    const sample = examples[lesson]?.[variant];
    pc = sample?.[0] ?? pc ?? pick(anyRoot);
    shape = sample?.[1] ?? shape;
    const cycle = music.major[pc];
    const chord = chords[pc] + ' 大三和弦';
    const base = { type, pc, max: lastFret, start: 0 };
    if (type === 'order' || type === 'map') {
      const order = cycle.slice(0, forms.length).map((g) => g.form);
      const sequence = order.join(' → ');
      if (type === 'order')
        return {
          ...base,
          kind: 'order',
          choices: forms,
          answer: order,
          prompt: chord + '从最低把位开始，按品位由低到高依次选出五型，每型只选一次。',
          hint: '先找能在最低把位弹出的指型，再按 C → A → G → E → D 循环。',
          explain: '最低把位是 ' + shapeName(cycle[0]) + '，往高品依次为 ' + sequence + '。',
        };
      const answer = [...new Set(cycle.flatMap((g) => toKeys(g.notes)))];
      return {
        ...base,
        kind: 'points',
        answer,
        prompt: chord + '，选出 0～' + lastFret + ' 品内所有完整指型的发声位置。算上重复把位，共享点只选一次。',
        hint: '从 ' + order[0] + ' 型起，共有 ' + cycle.length + ' 个完整把位。每隔 12 品检查一次重复指型。',
        explain:
          '从低到高是 ' +
          cycle.map((g) => g.form + ' 型 ' + g.offset + ' 品起').join('、') +
          '。去掉共享点的重复计数，共 ' +
          answer.length +
          ' 处。',
      };
    }
    if (type === 'transpose') {
      const g = music.closest(shape ?? pick(forms), pc);
      const from = pc === 0 ? 'G' : 'C';
      return {
        ...base,
        kind: 'grip',
        shape: g.form,
        offset: g.offset,
        start: windowStart(g.offset, lastFret),
        given: [],
        answer: toKeys(fingering(g.form, g.offset)),
        prompt: '从 ' + from + ' 换到 ' + chord + '，还原最低把位的 ' + g.form + ' 型。每弦选一处，不弹选 ×。',
        hint:
          '从开放 ' +
          g.form +
          ' 型的最低根音出发，向高品找到第一个 ' +
          g.name +
          '。若起点就是目标音，保留开放指法。',
        explain:
          '从开放 ' +
          g.form +
          ' 型移高 ' +
          g.offset +
          ' 品，得到 ' +
          boardText(g) +
          '。最低根音在' +
          position(g.notes[0].i, g.notes[0].f) +
          '。',
      };
    }

    // For connect, shape specifies the destination. Other pairs start on the chosen shape.
    const pairs = cycle.slice(0, -1).map((g, i) => [g, cycle[i + 1]]);
    const down = type === 'next' && (sample ? variant === 2 : pick([false, true]));
    const candidates = pairs.filter(([g, h]) => !shape || (type === 'connect' || down ? h : g).form === shape);
    const [g, h] = sample ? candidates[0] : pick(candidates);
    base.start = g.offset;
    if (type === 'next') {
      const [from, to] = down ? [h, g] : [g, h];
      return {
        ...base,
        kind: 'choice',
        shape: from.form,
        offset: from.offset,
        given: toKeys(from.notes),
        choices: forms,
        answer: [to.form],
        prompt: chord + '的 ' + shapeName(from) + '，向' + (down ? '低' : '高') + '品走一个把位是什么型？',
        hint: '按 C → A → G → E → D 循环，向低品时反过来读。',
        explain: '从低到高，' + shapeName(g) + ' 紧接着 ' + shapeName(h) + '。',
      };
    }
    const shared = music.shared(g, h);
    const common =
      '共享位置在' + show(shared) + '，依次发出 ' + shared.map(({ m }) => music.nameOf(m, pc)).join('、') + '。';
    if (type === 'shared')
      return {
        ...base,
        kind: 'points',
        shape: g.form,
        offset: g.offset,
        given: [...new Set(toKeys([...g.notes, ...h.notes]))],
        answer: toKeys(shared),
        prompt: chord + '，找出 ' + shapeName(g) + ' 和 ' + shapeName(h) + ' 全部同弦同品的共享音。',
        hint: '从 ' + boardText(g) + ' 和 ' + boardText(h) + ' 的同一根弦上找相同品数。两型都不弹的弦不计。',
        explain: common,
      };
    return {
      ...base,
      kind: 'grip',
      shape: h.form,
      offset: h.offset,
      given: toKeys(shared),
      answer: toKeys(fingering(h.form, h.offset)),
      prompt: chord + '从 ' + shapeName(g) + ' 向高品换到 ' + h.form + ' 型，保留共享音，补全其余弦。不弹选 ×。',
      hint: '把开放 ' + h.form + ' 型移高 ' + h.offset + ' 品。给定的 ' + shared.length + ' 处保持不动。',
      explain: common + '换到 ' + shapeName(h) + ' 后，6 到 1 弦为 ' + boardText(h) + '。',
    };
  }

  const degrees = ['1', '3', '5'];
  const intervalLabels = ['1 · 根音', '3 · 三音', '5 · 五音'];
  const inversionNames = ['原位', '第一转位', '第二转位'];
  const role = (p, pc) => music.tone(p.m, pc);

  function intervalQuestion(type, { shape, pc, lesson, variant }, pick) {
    const example = lesson?.startsWith('5.');
    pc = example ? [0, 0, 7][variant] : (pc ?? pick(anyRoot));
    shape = example ? ['A', 'C', 'E'][variant] : (shape ?? pick(forms));
    const g = music.closest(shape, pc);
    const chord = g.name + ' 和弦的 ' + shapeName(g);
    const base = { type, pc, shape, offset: g.offset, max: lastFret, start: windowStart(g.offset, lastFret) };
    if (type === 'interval') {
      const p = example ? g.notes.find((n) => role(n, pc).degree === ['3', '5', '1'][variant]) : pick(g.notes);
      const t = role(p, pc);
      return {
        ...base,
        kind: 'choice',
        given: [p.key],
        choices: intervalLabels,
        answer: [intervalLabels[degrees.indexOf(t.degree)]],
        prompt: chord + '，' + position(p.i, p.f) + ' 相对根音是几级？忽略八度。',
        hint: '先读出这一点的音名。从根音向上数，0、4、7 个半音依次是 1、3、5。',
        explain:
          position(p.i, p.f) +
          ' 是 ' +
          t.name +
          '。从 ' +
          g.name +
          ' 向上数，忽略八度后相差 ' +
          t.step +
          ' 个半音，对应 ' +
          t.degree +
          ' 级。',
      };
    }
    const degree = type === 'third' ? '3' : example ? ['5', '1', '3'][variant] : pick(degrees);
    const target = g.notes.filter((p) => role(p, pc).degree === degree);
    const t = role(target[0], pc);
    const given = type === 'third' ? g.notes.filter((p) => role(p, pc).degree !== '3') : g.notes;
    return {
      ...base,
      kind: 'points',
      given: toKeys(given),
      answer: toKeys(target),
      prompt:
        chord + (type === 'third' ? '。只选出缺少的所有三音。' : '。在标出的位置中选出所有 ' + degree + ' 级音。'),
      hint: '从 ' + g.name + ' 向上数 ' + t.step + ' 个半音，找齐指型中的 ' + target.length + ' 处，不限八度。',
      explain:
        g.name + ' 的 ' + degree + ' 级是 ' + t.name + '，在' + show(target) + '。完整按法为 ' + boardText(g) + '。',
    };
  }

  function describeTriad(pc, notes) {
    const tones = notes.map((p) => role(p, pc));
    const inversion = degrees.indexOf(tones[0].degree);
    return (
      '按 ' +
      diagram(notes) +
      ' 品，依次发出 ' +
      tones.map((t) => t.name).join('、') +
      '。最低音是 ' +
      tones[0].name +
      '（' +
      tones[0].degree +
      ' 级），属于' +
      inversionNames[inversion] +
      '。'
    );
  }

  function voicingQuestion(type, { pc, strings, lesson, variant, max }, pick) {
    const example = lesson?.startsWith('5.');
    pc = example ? [0, 0, 7][variant] : (pc ?? pick(anyRoot));
    strings = example
      ? (type === 'triad' ? ['321', '432', '543'] : ['321', '321', '432'])[variant]
      : (strings ?? pick(['654', '543', '432', '321']));
    max = type !== 'inversion' && max === 12 ? 12 : lastFret;
    const triads = music.triads(pc, strings).filter((v) => v.notes.every((p) => p.f <= max));
    const base = { type, pc, strings, max };
    const chord = chords[pc] + ' 大三和弦，' + strings.split('').join('、') + ' 弦';
    const hint = '从低到高，原位是 1、3、5，第一转位是 3、5、1，第二转位是 5、1、3。';
    if (type === 'inversion') {
      const v = example ? triads.find((t) => t.inversion === variant) : pick(triads);
      const bass = v.notes[0];
      return {
        ...base,
        kind: 'choice',
        inversion: v.inversion,
        start: windowStart(Math.min(...v.notes.map((p) => p.f)), max),
        given: toKeys(v.notes),
        choices: inversionNames,
        answer: [inversionNames[v.inversion]],
        prompt: chord + '按 ' + diagram(v.notes) + ' 品。根据最低音判断转位。',
        hint: '先听' + position(bass.i, bass.f) + ' 的最低音。' + hint,
        explain: describeTriad(pc, v.notes),
      };
    }
    // Keep all in-range solutions, including octave repetitions of one inversion.
    const inversion = type === 'voice' ? (example ? [1, 2, 0][variant] : pick(triads).inversion) : undefined;
    const solutions = triads.filter((v) => inversion == null || v.inversion === inversion);
    const root = triads.find((v) => v.inversion === 0);
    // Prefer the ascending classroom example; the lower octave remains valid.
    const first = solutions.find((v) => root && v.notes[0].m >= root.notes[0].m) ?? solutions[0];
    return {
      ...base,
      kind: 'voicing',
      start: 0,
      inversion,
      solutions: solutions.map((v) => toKeys(v.notes)),
      answer: toKeys(first.notes),
      prompt:
        chord +
        '，0～' +
        max +
        ' 品。每弦选一处，构建' +
        (inversion == null ? '任一密集排列' : '密集排列的' + inversionNames[inversion]) +
        '。从粗弦到细弦音高递增，三个音不重复，跨度小于八度。',
      hint,
      explain: describeTriad(pc, first.notes),
    };
  }

  /**
   * @returns {{ type:string, kind:string, prompt:string, hint:string, explain:string, answer:string[],
   *   start:number, max:number, pc:number, shape?:string, offset?:number, given?:string[], choices?:string[],
   *   strings?:string, inversion?:number, solutions?:string[][] }}
   */
  function make(type, options = {}) {
    // Keep a seed local to one question so bookmarked mistakes can be reconstructed independently.
    let seed = options.seed;
    const pick = (items) => {
      if (seed == null) return items[Math.floor(Math.random() * items.length)];
      seed = (Math.imul(seed, 2654435761) + 1013904223) >>> 0;
      return items[Math.floor((seed / 2 ** 32) * items.length)];
    };
    const settings = {
      variant: 0,
      shape: undefined,
      lesson: undefined,
      pc: undefined,
      max: undefined,
      strings: undefined,
      ...options,
    };
    if (type === 'mixed') {
      type = pick((options.legacy ? groups.slice(0, 3) : groups).flat());
    }
    if (noteTypes.includes(type)) return noteQuestion(type, settings, pick);
    if (openTypes.includes(type)) return openQuestion(type, settings, pick);
    if (moveTypes.includes(type)) return moveQuestion(type, settings, pick);
    if (linkTypes.includes(type)) return linkQuestion(type, settings, pick);
    if (['interval', 'locate', 'third'].includes(type)) return intervalQuestion(type, settings, pick);
    if (triadTypes.includes(type)) return voicingQuestion(type, settings, pick);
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
      if (q.type === 'next') return '留意题目指定的方向，从 ' + q.shape + ' 型只走一个把位。' + q.hint;
      if (q.type === 'interval') return '再核对从根音到这个音的半音数。' + q.hint;
      if (q.type === 'inversion')
        return value + '应以 ' + degrees[inversionNames.indexOf(value)] + ' 级作最低音。' + q.hint;
      if (q.type === 'identify') return value + ' 型的按法与题图不同。' + q.hint;
      const labels = q.type === 'chord' ? chords : names;
      const delta = (labels.indexOf(q.answer[0]) - labels.indexOf(value) + 12) % 12;
      return '从 ' + value + ' 再' + (delta <= 6 ? '升高 ' + delta : '降低 ' + (12 - delta)) + ' 个半音试试。';
    }
    const { i, f, m } = pointFor(value);
    const note = position(i, f);
    const pitchLabel =
      linkTypes.includes(q.type) || triadTypes.includes(q.type) ? pitch(music.nameOf(m, q.pc), m) : pitchName(m);
    const actual = f < 0 ? note + '。' : note + ' 是 ' + pitchLabel + '。';
    if (q.type === 'shared') return actual + '只有两种指型都弹响的同弦同品位置才算共享。';
    if (q.type === 'map') return actual + '这里不属于范围内的任何完整指型。';
    if (q.type === 'third' || q.type === 'locate') {
      const t = music.tone(m, q.pc);
      const target = role(pointFor(q.answer[0]), q.pc);
      if (t?.degree === target.degree) return actual + '级数正确，但不在指定把位的按法中。';
      return actual + '要在该指型中找 ' + target.degree + ' 级音 ' + target.name + '。';
    }
    if (q.kind === 'voicing') {
      if (!q.strings.includes(String(6 - i))) return '请只在 ' + q.strings.split('').join('、') + ' 弦上作答。';
      if (f < 0 || f > q.max) return '每根指定的弦都要在 0～' + q.max + ' 品内发声。';
      const t = music.tone(m, q.pc);
      if (!degrees.includes(t?.degree)) return actual + '请选 ' + chords[q.pc] + ' 大三和弦的 1、3、5 级。';
      if (q.inversion != null && i === 6 - Number(q.strings[0]) && t.degree !== degrees[q.inversion])
        return actual + '这一转位需要 ' + degrees[q.inversion] + ' 级作最低音。';
      return actual + '这是和弦音。请检查转位和弦组，每音只弹一次，三个音从低到高须在一个八度内。';
    }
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
    const ordered = q.kind === 'order';
    const values = ordered ? selected : [...new Set(selected)];
    let answer = q.answer;
    if (q.kind === 'voicing') {
      // A partial answer should keep the closest legal voicing, even if it
      // belongs to another inversion or another octave than the example.
      const matches = (keys) => keys.filter((k) => values.includes(k)).length;
      for (const keys of q.solutions) if (matches(keys) > matches(answer)) answer = keys;
    }
    const isRight = (v, i) => (ordered ? answer[i] === v : answer.includes(v));
    const right = values.filter(isRight);
    const wrong = values.filter((v, i) => !isRight(v, i));
    const missing = answer.filter((v, i) => (ordered ? values[i] !== v : !values.includes(v)));
    const ok = !wrong.length && !missing.length;
    let message;
    if (ok) message = '答对了。';
    else if (ordered)
      message = wrong.length
        ? '从第 ' + (values.findIndex((v, i) => !isRight(v, i)) + 1) + ' 个指型开始检查顺序。'
        : '还差 ' + missing.length + ' 个指型，继续向高品走。';
    else if (wrong.length) message = describeError(q, wrong[0]);
    else if (q.kind === 'grip') message = '还有 ' + missing.length + ' 根弦未选。空弦选 0，不弹选 ×。';
    else if (q.kind === 'points' || q.kind === 'voicing')
      message = '还差 ' + missing.length + ' 处。再找找第 ' + (6 - Number(missing[0][0])) + ' 弦。';
    else message = q.kind === 'move' ? '请先移动指型。' : '请选择一个答案。';
    let explain = q.explain;
    if (q.kind === 'voicing') {
      explain = describeTriad(q.pc, answer.map(pointFor));
      if (!ok && q.solutions.length > 1) explain += '这个范围内共有 ' + q.solutions.length + ' 种合法按法。';
    }
    return { ok, right, wrong, missing, message, explain };
  }

  return { lessons, make, grade, groups };
}

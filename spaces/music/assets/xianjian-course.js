// Shared by the standalone player and the article frame. Questions contain only JSON data.
function createCagedCourse({ tuning, names }, music) {
  const { forms, points: fretboard } = music;
  const chords = majorKeys;
  const tasks = createCagedTasks(music);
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
    {
      id: '6.1',
      title: '从按法展开和弦内音',
      type: 'chordTones',
      text: 'C 和弦的 A 型每根弦最多按一处。弹旋律时，同一根弦能先后弹几个音。展开 2～5 品里的 C、E、G，看看原按法还漏掉了哪些位置。',
      task: '先扫一遍 A 型，再弹 4 弦 2 品 E 和 6 弦 3 品 G。回到原按法，哪些弦上原来没有选这两个位置？',
    },
    {
      id: '6.2',
      title: '跟着亮点弹一个八度',
      type: 'follow',
      text: '从 5 弦 3 品 C3 出发，向上依次弹 E3、G3、C4。E 和 G 都在 4 弦上。按音高走琶音时，手指有时要留在同一根弦上换品。',
      task: '先逐弦分解 A 型，再听一个八度的琶音，比较两次的第二个音。跟着顺序号慢弹一次。',
    },
    {
      id: '6.3',
      title: '按级数走琶音',
      type: 'degrees',
      text: '大三和弦上行一个八度依次是 1、3、5、高八度的 1。相邻两音分别相隔 4、3、5 个半音。换根音后，距离保持不变。',
      task: '切到级数。先说出下一个音离当前音有几个半音，再点响。最后从 C4 回到 C3，听两个 1 的区别。',
    },
    {
      id: '6.4',
      title: '记住顺序再复弹',
      type: 'memory',
      text: '同一组和弦音可以反复出现。试着记住起音，听后面的音是升高、降低还是停留在原处。回到先前的音时也要再弹一次。',
      task: '先用上行琶音熟悉位置。进入跟练后点「听记忆示范」，留意哪些音重复了，等亮点消失再照原顺序复弹。',
    },
    {
      id: '6.5',
      title: '从高八度往下走',
      type: 'descend',
      text: '从 3 弦 5 品 C4 向下，依次是 G3、E3、C3。先下降 5 个半音到五音，再降 3 个到三音，最后降 4 个回根音。',
      task: '先听上行，再听下行。唱出 1、5、3、1，每弹一个音都比前一个低，最后在 5 弦 3 品停下。',
    },
    {
      id: '6.6',
      title: '跨把位连接琶音',
      type: 'arpBridge',
      text: 'C 和弦的 A 型与 G 型在 5 品共享 G、C、E。换把时先找一个共享位置，再把后面的和弦音移到高品区域。',
      task: '在 A 型和 G 型之间听全音域上行。观察从哪个音开始，手指越过了 5 品。放慢速度，跟着这次换把弹。',
    },
    {
      id: '7.1',
      title: '给和弦音补上五声音阶',
      type: 'addPenta',
      text: 'C 大三和弦的 C、E、G 加入 D、A，得到 C 大调五声音阶。换成 A 小调，从 A、C、E 出发，加入 D、G。两组的音相同，主音不同。',
      task: '从根音逐层展开到五声音阶。先弹和弦内音，再只找新增的两个音名，最后一起听。',
    },
    {
      id: '7.2',
      title: '从五声补到自然音阶',
      type: 'addScale',
      text: 'C 大调五声音阶加上 F、B，得到 C 自然大调。A 小调五声音阶加上 B、F，得到 A 自然小调。F、B 是 C 的 4、7 级，也是 A 的 ♭6、2 级。',
      task: '比较五声音阶和自然音阶，找出新增的两个音。听 E 到 F、B 到 C，这两步都是一个半音。',
    },
    {
      id: '7.3',
      title: '从音阶里找和弦音',
      type: 'extract',
      text: '在自然音阶里从主音起每隔一个音取一次。C 大调得到 C、E、G，级数是 1、3、5。A 小调得到 A、C、E，级数是 1、♭3、5。',
      task: '先听完整音阶，再只听和弦内音。切换关系大小调，观察同一块指板上的哪些位置换了作用。',
    },
    {
      id: '7.4',
      title: '定位指定音级',
      type: 'scaleDegree',
      text: '级数从当前主音算起。把主音从 C 换成 A，原来唱 1 的 C 成了 ♭3。带降号的级数表示它比同主音大调中的对应级数低半音。',
      task: '切到级数，在各根弦上找出全部 3 级。换成 A 小调，再找全部 ♭3，切回音名核对。',
    },
    {
      id: '7.5',
      title: '连贯弹完一个八度',
      type: 'scaleRun',
      text: '从主音开始，按音高依次走过七个音级，在高八度主音结束。自然大调的半音在 3 到 4、7 到 1。自然小调的半音在 2 到 ♭3、5 到 ♭6。',
      task: '先看所有可用音，再只跟随推荐路径。从 C3 弹到 C4，逐个唱出音名，留意哪两步只走一品。',
    },
    {
      id: '7.6',
      title: '在关系大小调之间切换',
      type: 'relative',
      text: '从大调主音降 3 个半音，得到关系小调主音。从小调主音升 3 个半音，就回到关系大调。指板上的自然音阶位置相同，作为起点和终点的音改变了。',
      task: '固定把位，先从 C 弹到高八度 C，再从 A 弹到高八度 A。听两次收尾的区别，再看根音和级数怎样变化。',
    },
    {
      id: '7.7',
      title: '跨相邻把位走音阶',
      type: 'scaleBridge',
      text: '跨把位时，同一个音高可能在两根弦上都能弹。先选一个能顺手换把的落点，接着按音阶顺序向上走，避免把同一音高算成两步。',
      task: '把 A 型和 G 型的范围连起来，听全音域上行。先只练越过 5 品的前后几个音，再连起来弹。',
    },
    {
      id: '8.1',
      title: '改变三音，切换大小和弦',
      type: 'changeThird',
      text: '从根音向上数，大三度是 4 个半音，小三度是 3 个半音。C 的 1、3、5 是 C、E、G。把 E 降低一品到 E♭，就得到 Cm 的 1、♭3、5。',
      task: '先听 C，再听 Cm。逐弦比较 A 型，留意 2 弦的 5 品怎样变成 4 品。换一种指型时，记得检查重复的三音。',
    },
    {
      id: '8.2',
      title: '加入七音，比较三种七和弦',
      type: 'addSeventh',
      text: 'Cmaj7 在 C、E、G 上加入 B，C7 加入 B♭。两者的七音离根音分别有 11 和 10 个半音。把 C7 的三音 E 降为 E♭，又得到 Cm7。',
      task: '保留 5 弦 3 品的根音，把 3 弦 5 品上重复的 C 先换成 4 品 B，再换成 3 品 B♭。最后比较 C7 与 Cm7 的 2 弦。',
    },
    {
      id: '8.3',
      title: '用二音或四音替换三音',
      type: 'suspend',
      text: '挂二和弦的级数是 1、2、5，挂四和弦是 1、4、5。两种和弦都拿掉了三音。Csus2 用 D 替换 E，Csus4 用 F 替换 E。',
      task: '在 A 型上轮流听 Csus2、C、Csus4。弹 2 弦 3、5、6 品，比较 D 和 F 各要移动几品才能回到三音 E。',
    },
    {
      id: '8.4',
      title: '从音程公式认和弦',
      type: 'formula',
      text: '先看有没有 3 或 ♭3，分清大、小三和弦与挂和弦。再看有没有 7 或 ♭7。比如 1、♭3、5、♭7 同时有小三度和小七度，表示小七和弦。',
      task: '从 C 开始，逐弦听 Cm7，读出每个音的级数。把重复的音只算一次，试着还原公式，再换根音检查。',
    },
    {
      id: '8.5',
      title: '找出错音并修正',
      type: 'repair',
      text: '指型看起来很像，只差一品，和弦的性质也可能改变。C7 中要有 B♭，若弹成 B，七音便从 ♭7 升到了 7。',
      task: '逐弦听给出的按法，按目标公式检查每个音。找到错音后，在同一根弦上换品，再听一次完整和弦。',
    },
    {
      id: '8.6',
      title: '从空指板构建和弦',
      type: 'construct',
      text: '先确定最低音，再给其余琴弦分配和弦音。三根弦能把三和弦弹全。弹七和弦的简化按法时，保留根音、三音和七音，省略五音。',
      task: '比较 Cm7 的完整按法与简化按法。只用三根弦时，找出 C、E♭、B♭。确认三个音能分别落在三根弦上。',
    },
    {
      id: '8.7',
      title: '对照参考和弦听辨',
      type: 'hear',
      text: '以同根音的大三和弦为参照。先听三音有没有改变，再听是否多了七音。遇到挂和弦，试着听二音或四音回到三音时的距离。',
      task: '先听 C 与 Cm 的对比，再换七和弦和挂和弦。练习时交替点「听参考」和「听题目」，判断两次的和弦是否相同。',
    },
    {
      id: '9.1',
      title: '在低把位弹四个和弦',
      type: 'openLoop',
      text: '在 C 大调里，I、V、vi、IV 分别是 C、G、Am、F。每个和弦弹一小节，数满四拍就换。低把位可以用空弦，也可以用横按。F 用 4 到 1 弦的 3、2、1、1 品，食指小横按两根弦。',
      task: '选「低把位」，点「听示范」，跟着数拍。再点「跟着弹」，换到 F 时让 6、5 弦保持安静，第四小节结束后回到 C。',
    },
    {
      id: '9.2',
      title: '用局部三和弦弹完整进行',
      type: 'localLoop',
      text: '固定 3、2、1 弦与 3～6 品，每个和弦只弹三个音。C、G、Am、F 依次按 5 5 3、4 3 3、5 5 5、5 6 5。根音可以在中间或最高声部。',
      task: '选「局部三和弦」，先逐弦听每个和弦，再保持同一个把位弹四小节。回听时检查每次换和弦有没有漏掉三音。',
    },
    {
      id: '9.3',
      title: '保留共同音，就近连接',
      type: 'closeMove',
      text: '把每根弦移动的品数相加，就能比较两种换法。Am 的 5 5 5 到 F 的 5 6 5，3 弦的 C 和 1 弦的 A 都保留，只把 2 弦的 E 升高一品到 F。',
      task: '选「就近连接」，先看哪些弦不用动，再按箭头移动其余的音。听完 Am 到 F，试着自己找 F 回到 C 的走法。',
    },
    {
      id: '9.4',
      title: '每小节先落在根音',
      type: 'landRoot',
      text: '换和弦时先弹一个能听清和声方向的音。C、G、Am、F 的根音依次是 C、G、A、F。小三和弦的根音也按和弦名找。',
      task: '先唱出四个根音，再在每小节第一拍弹出一个。试着在不同弦上找到同名音，挑换把最少的一条路线。',
    },
    {
      id: '9.5',
      title: '把落点换成其他和弦音',
      type: 'landTone',
      text: '除了根音，三音和五音也能当作落点。例如从 C 到 G，可以让 E 走到 D，也可以把共同音 G 留在原位。',
      task: '每小节只选一个当前和弦音。第二遍换掉两个落点，回听哪一条旋律更连贯。',
    },
    {
      id: '9.6',
      title: '用五声音阶连接前后和弦',
      type: 'linkPentatonic',
      text: '先定前后两个和弦的落点，中间加一个调内五声音阶音。C 大调五声音阶是 C、D、E、G、A。从 C 到 G 可以弹 E、D、B。最后的 B 来自 G 和弦。',
      task: '在换和弦前弹出起音和过渡音，新小节第一拍落到下一和弦音。试着换一个过渡音，再关闭提示自由演奏。',
    },
    {
      id: '9.7',
      title: '为固定高音配和弦',
      type: 'topVoice',
      text: '把 1 弦 3 品的 G 留给旋律，在它下方加入 C 和 E。可以重复和弦音，也可以让三音或五音在最低声部。跨弦时要听实际音高。',
      task: '先单弹指定的高音，再加入下面的声部。逐弦核对组成音，试两种低音不同的配法，听旋律是否仍在最上方。',
    },
    {
      id: '9.8',
      title: '让高音旋律贯穿四小节',
      type: 'arrange',
      text: '把四个和弦的最高音连起来就是一条旋律。3、2、1 弦上的 C、G、Am、F 可以让 1 弦依次弹 G、G、A、A，其余两根弦补齐和声。',
      task: '先只弹四个高音，再逐个加入下面的两个声部。按顺序连弹，回听时检查高音旋律和换和弦的时机。',
    },
  ];

  const noteTypes = ['name', 'find', 'all', 'octave', 'unison', 'bass'];
  const openTypes = ['identify', 'roots', 'complete', 'restore', 'string'];
  const moveTypes = ['move', 'shift', 'chord', 'anchor'];
  const linkTypes = ['next', 'shared', 'connect', 'order', 'map', 'transpose'];
  const triadTypes = ['interval', 'locate', 'third', 'triad', 'inversion', 'voice'];
  const arpTypes = ['chordTones', 'follow', 'degrees', 'memory', 'descend', 'arpBridge'];
  const scaleTypes = ['addPenta', 'addScale', 'extract', 'scaleDegree', 'scaleRun', 'relative', 'scaleBridge'];
  const extensionTypes = ['changeThird', 'addSeventh', 'suspend', 'formula', 'repair', 'construct', 'hear'];
  const progressionTypes = [
    'openLoop',
    'localLoop',
    'closeMove',
    'landRoot',
    'landTone',
    'linkPentatonic',
    'topVoice',
    'arrange',
  ];
  const groups = [
    noteTypes,
    openTypes,
    moveTypes,
    linkTypes,
    triadTypes,
    arpTypes,
    scaleTypes,
    extensionTypes,
    progressionTypes,
  ];
  const earlierStageCounts = new Map([
    [2, 5],
    [3, 7],
    [4, 8],
  ]);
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
        hideTuning: true,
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
        hideTuning: true,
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

  const scaleTone = (r, p) => r.tones.find((t) => t.pc === p.m % 12);
  const sounding = (p, pc) => pitch(music.nameOf(p.m, pc), p.m);
  const keyLabel = (r) => r.tones[0].name + (r.minor ? ' 自然小调' : ' 自然大调');

  function layerQuestion(base, r, area, degree) {
    const { type } = base;
    const third = r.minor ? '♭3' : '3';
    const details = {
      chordTones: [[], r.arp, '选出全部和弦内音。原按法之外的位置也要选。'],
      addPenta: [r.arp, r.penta, '保留给定的和弦音，只选补成五声音阶所需的新增位置。'],
      addScale: [r.penta, r.scale, '保留给定的五声音阶，只选补成自然音阶所需的新增位置。'],
      extract: [r.scale, r.arp, '在给定的音阶位置中找出所有主和弦音。'],
      scaleDegree: [
        r.scale,
        r.scale.filter((p) => scaleTone(r, p).degree === degree),
        '在音阶里找齐所有 ' + degree + ' 级。',
      ],
    };
    const [given, layer, task] = details[type];
    const target = type === 'addPenta' || type === 'addScale' ? layer.filter((p) => !given.includes(p)) : layer;
    const tones = r.tones.filter((t) => target.some((p) => p.m % 12 === t.pc));
    const roles = tones.map((t) => t.degree + ' 级 ' + t.name).join('、');
    const hint =
      type === 'chordTones' || type === 'extract'
        ? '找 1、' + third + '、5 级，同一根弦可能有多处。'
        : '从主音向上数 ' + tones.map((t) => t.step).join('、') + ' 个半音，再换弦找同名音。';
    return {
      ...base,
      kind: 'points',
      given: toKeys(given),
      answer: toKeys(target),
      prompt: area + task + '不限八度。',
      hint: hint + '共 ' + target.length + ' 处。',
      explain: roles + '，共 ' + target.length + ' 处。' + show(target) + '。',
    };
  }

  // Cross the overlap, including at least one position unique to each side.
  function bridgePath(r, layer) {
    const notes = music.path(r, layer, 'range');
    const left = notes.findIndex((p) => p.f < r.right.min);
    const right = notes.findIndex((p, i) => i > left && p.f > r.left.max);
    const from = notes.slice(0, right).findLastIndex((p) => p.f < r.right.min);
    return notes.slice(Math.max(0, from - 1), right + 2);
  }

  function pathQuestion(base, r, area, pattern) {
    const { type, layer, cross, pc } = base;
    let notes = cross ? bridgePath(r, layer) : music.path(r, layer);
    if (type === 'descend') notes.reverse();
    if (type === 'memory') notes = pattern.map((index) => notes[index]);
    const exact = cross || type === 'follow' || type === 'memory';
    const first = notes[0];
    const start = position(first.i, first.f) + ' ' + sounding(first, pc);
    const sequence = notes.map((p) => scaleTone(r, p).degree).join(' → ');
    const strings = notes.map((p) => 6 - p.i).join('、');
    let task;
    if (type === 'memory') task = '听示范，记住亮点消失前的顺序。重复音也要弹。';
    else if (type === 'follow') task = '跟随示范上行一个八度。';
    else if (cross) task = '跨把位上行，按 ' + strings + ' 弦的顺序弹' + (layer === 'arp' ? '琶音。' : '音阶。');
    else if (type === 'scaleRun') task = '依次弹出自然音阶，上行一个八度。';
    else task = '按 ' + sequence + (type === 'descend' ? ' 下行' : ' 上行') + '一个八度。';
    return {
      ...base,
      kind: 'path',
      exact,
      answer: toKeys(notes),
      prompt:
        area +
        '从 ' +
        start +
        ' 起，共 ' +
        notes.length +
        ' 音。' +
        task +
        (exact ? '弦和品须与示范一致。' : '范围内同音高可换弦，八度须相同。'),
      hint: type === 'memory' ? '先记住方向，再留意哪个音回来了。可以重听示范。' : '音级顺序为 ' + sequence + '。',
      explain:
        notes.map((p) => sounding(p, pc)).join(' → ') +
        '。' +
        (exact ? '演奏位置为 ' : '一种按法是 ') +
        show(notes) +
        '。',
    };
  }

  function melodyQuestion(type, { pc, shape, lesson, variant, minor }, pick) {
    const scale = scaleTypes.includes(type);
    const example = lesson?.startsWith('6.') || lesson?.startsWith('7.');
    const cross = type === 'arpBridge' || type === 'scaleBridge';
    if (example) {
      pc = [0, 0, 7][variant];
      // Relative keys share the pentatonic and natural scale positions.
      // Change position when switching keys alone would repeat the exercise.
      const shift = type === 'addScale' || type === 'scaleBridge';
      shape = (scale ? ['A', shift ? 'E' : 'A', 'E'] : ['A', 'E', 'G'])[variant];
      minor = variant === 1;
    }
    pc ??= pick(anyRoot);
    shape ??= pick(forms);
    minor = scale && (minor ?? pick([false, true]));
    const g = music.closest(shape, pc);
    const r = music.region(g, minor, cross);
    const { min, max } = r;
    const layer = !scale ? 'arp' : type === 'addPenta' ? 'penta' : 'scale';
    const base = { type, pc, shape, offset: g.offset, minor, layer, cross, min, max, start: Math.max(0, min - 1) };
    const area = (scale ? keyLabel(r) : g.name + ' 大三和弦') + '，' + min + '～' + max + ' 品。';
    if (type === 'relative') {
      const target = minor ? chords[pc] : music.relativeMinors[(pc + 9) % 12];
      const hint = '从当前主音' + (minor ? '升高' : '降低') + ' 3 个半音。';
      return {
        ...base,
        kind: 'choice',
        choices: minor ? chords : music.relativeMinors,
        given: toKeys(r.scale),
        answer: [target],
        prompt: area + '保持音阶位置不变。关系' + (minor ? '大调' : '小调') + '的主音是什么？',
        hint,
        explain: hint + '从 ' + r.tones[0].name + ' 到 ' + target + '，两调共用相同的七个音，主音和各音级改变。',
      };
    }
    if (['chordTones', 'addPenta', 'addScale', 'extract', 'scaleDegree'].includes(type)) {
      const degree = example ? r.tones[variant === 2 ? 6 : 2].degree : pick(r.tones).degree;
      return layerQuestion(base, r, area, degree);
    }
    const patterns = [
      [0, 1, 2, 1],
      [0, 2, 1, 1, 3],
      [0, 1, 0, 2, 3, 2],
    ];
    return pathQuestion(base, r, area, example ? patterns[variant] : pick(patterns));
  }

  const chordTone = (chord, p) => chord.tones.find((t) => t.pc === p.m % 12);
  const chordFormula = (v) => v.tones.map((t) => t.degree).join('、');
  const toneList = (tones) => tones.map((t) => t.name).join('、');

  function extensionExample(type, variant) {
    const examples = {
      changeThird: ['minor', 'major', 'minor'],
      addSeventh: ['maj7', '7', 'm7'],
      suspend: ['sus2', 'sus4', 'sus2'],
      formula: ['m7', 'sus4', 'maj7'],
      repair: ['7', 'minor', 'sus4'],
      construct: ['m7', '7', 'sus4'],
      hear: ['minor', '7', 'sus4'],
    };
    const compare = type === 'addSeventh' || type === 'suspend';
    return {
      quality: examples[type][variant],
      pc: (compare ? [0, 0, 7] : [0, 7, 2])[variant],
      shape: (compare ? ['A', 'A', 'E'] : ['A', 'E', 'D'])[variant],
      simple: type === 'construct' && variant !== 1,
    };
  }

  function chordChoice(base, g, v) {
    const hear = base.type === 'hear';
    const choices = music.qualities.map((quality) => music.chordInfo(g.pc, quality).name);
    return {
      ...base,
      kind: 'choice',
      choices,
      given: [],
      answer: [v.name],
      ...(hear ? { reference: toKeys(g.notes), sample: toKeys(v.notes) } : {}),
      prompt: hear
        ? '以 ' + g.name + ' 大三和弦为参考。听同根音的题目，选出和弦名。两次可能相同。'
        : '根音为 ' + g.name + '，音程公式为 ' + chordFormula(v) + '。这是哪个和弦？',
      hint: hear
        ? '先对比三音是否改变，再听有没有七音。必要时重听参考和题目。'
        : '先看是 3 还是 ♭3，再区分 7 和 ♭7。挂和弦用 2 或 4 替换三音。',
      explain: v.name + ' 是' + v.title + '，' + chordFormula(v) + ' 分别对应 ' + toneList(v.tones) + '。',
    };
  }

  function tooWide(notes) {
    const held = notes.map((p) => p.f).filter((f) => f > 0);
    return Math.max(...held) - Math.min(...held) > music.maxStretch;
  }

  // Move one note outside the chord. Prefer the altered degree, e.g. B♭ → B in C7.
  function repairStart(v, min, max, pick, example) {
    const options = [];
    for (const p of v.notes) {
      const degree = chordTone(v, p).degree;
      for (const shift of [1, -1]) {
        const f = p.f + shift;
        if (f < min || f > max || chordTone(v, point(p.i, f))) continue;
        const notes = v.notes.map((n) => (n === p ? point(p.i, f) : n));
        if (!tooWide(notes)) options.push({ degree, keys: toKeys(notes) });
      }
    }
    if (!example) return pick(options).keys;
    const characteristic = v.tones.length === 4 ? v.tones[3] : v.tones[1];
    return (options.find((o) => o.degree === characteristic.degree) ?? options[0]).keys;
  }

  function buildQuestion(base, g, v, pick, example) {
    const { type, simple, min, max } = base;
    const solutions = music.chordSolutions(v, min, max).map(toKeys);
    const omit = simple && v.tones.length === 4;
    const required = v.tones.filter((t) => !omit || t.degree !== '5');
    const bass = chordTone(
      v,
      v.notes.reduce((low, p) => (p.m < low.m ? p : low)),
    );
    let given = [];
    let task;
    if (type === 'repair') {
      given = repairStart(v, min, max, pick, example);
      task = '按法中有一个错音，修正为 ' + v.name + '。';
    } else if (type === 'construct') {
      task = '从空指板构建 ' + v.name + (simple ? ' 的简化按法。' : ' 的完整按法。');
    } else {
      const from = v.quality === 'major' || v.quality === 'm7' ? 'minor' : 'major';
      const source = music.extension(g, from);
      const usable = source.notes.filter((p) => v.strings.includes(String(6 - p.i)) && p.f >= min && p.f <= max);
      given = toKeys(usable);
      task = '从 ' + source.name + ' 改成 ' + v.name + '。';
      if (usable.length !== source.notes.length) task += '已保留目标弦组内的起始音。';
    }
    const formula = required.map((t) => t.degree).join('、');
    return {
      ...base,
      kind: 'build',
      strings: v.strings,
      tones: required,
      bass,
      given,
      answer: toKeys(v.notes),
      solutions,
      prompt:
        task +
        v.strings.split('').join('、') +
        ' 弦各选一处，限 ' +
        min +
        '～' +
        max +
        ' 品。最低音为 ' +
        bass.name +
        '，配齐 ' +
        formula +
        (omit ? '，省略 5' : '') +
        '。按住的品位相差最多 ' +
        music.maxStretch +
        ' 品，空弦不计。',
      hint:
        '目标音为 ' +
        toneList(required) +
        '。' +
        required
          .slice(1)
          .map((t) => t.degree + ' 级比根音高 ' + t.step + ' 个半音')
          .join('，') +
        '。',
      explain: v.name + ' 的公式为 ' + chordFormula(v) + '。' + (omit ? '三根弦保留根音、三音和七音。' : ''),
    };
  }

  function extensionQuestion(type, options, pick) {
    const example = options.lesson?.startsWith('8.');
    const settings = example ? extensionExample(type, options.variant) : options;
    const pc = settings.pc ?? pick(anyRoot);
    const shape = settings.shape ?? pick(forms);
    const g = music.closest(shape, pc);
    const available =
      {
        changeThird: ['minor', 'major'],
        addSeventh: ['maj7', '7', 'm7'],
        suspend: ['sus2', 'sus4'],
      }[type] ?? music.qualities;
    const quality = available.includes(settings.quality) ? settings.quality : pick(available);
    const simple = type === 'construct' && (settings.simple ?? pick([false, true]));
    const v = music.extension(g, quality, simple);
    // A shared six-fret window covers every variant without revealing the listening answer.
    const min = windowStart(g.offset + 1, lastFret);
    const base = { type, pc, shape, offset: g.offset, quality, simple, min, max: min + 5, start: min };
    if (type === 'formula' || type === 'hear') return chordChoice(base, g, v);
    return buildQuestion(base, g, v, pick, example);
  }

  /**
   * @returns {{ type:string, kind:string, prompt:string, hint:string, explain:string, answer:string[] | string[][],
   *   steps?:{index:number, name:string, pc:number, count:number, prompt:string, hint:string, top?:string,
   *     strings?:string, solutions:string[][], previous?:string[], moves?:number, free?:boolean}[],
   *   start:number, max:number, pc:number, shape?:string, offset?:number, given?:string[], choices?:string[], hideTuning?:boolean,
   *   strings?:string, inversion?:number, solutions?:string[][], minor?:boolean, layer?:string, cross?:boolean,
   *   min?:number, exact?:boolean, quality?:string, simple?:boolean, sample?:string[], reference?:string[],
   *   tones?:{pc:number, name:string, degree:string, step:number}[], bass?:{pc:number, name:string} }}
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
      minor: undefined,
      ...options,
    };
    if (type === 'mixed') {
      const stages = options.legacy === true ? 3 : (earlierStageCounts.get(options.legacy) ?? groups.length);
      type = pick(groups.slice(0, stages).flat());
    }
    if (noteTypes.includes(type)) return noteQuestion(type, settings, pick);
    if (openTypes.includes(type)) return openQuestion(type, settings, pick);
    if (moveTypes.includes(type)) return moveQuestion(type, settings, pick);
    if (linkTypes.includes(type)) return linkQuestion(type, settings, pick);
    if (['interval', 'locate', 'third'].includes(type)) return intervalQuestion(type, settings, pick);
    if (triadTypes.includes(type)) return voicingQuestion(type, settings, pick);
    if (arpTypes.includes(type) || scaleTypes.includes(type)) return melodyQuestion(type, settings, pick);
    if (extensionTypes.includes(type)) return extensionQuestion(type, settings, pick);
    if (progressionTypes.includes(type)) return tasks.make(type, settings, pick);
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
      if (q.type === 'formula' || q.type === 'hear') {
        const quality = music.qualities[q.choices.indexOf(value)];
        return quality
          ? value + ' 的公式为 ' + chordFormula(music.chordInfo(q.pc, quality)) + '。' + q.hint
          : q.hint;
      }
      if (q.type === 'relative') return '从当前主音重新计算，保持指板上的七个音名不变。' + q.hint;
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
    if (q.min != null) {
      if (f < q.min || f > q.max) return '请在 ' + q.min + '～' + q.max + ' 品内找音。';
      const actual = note + ' 是 ' + sounding({ m }, q.pc) + '。';
      if (['addPenta', 'addScale'].includes(q.type) && q.given.includes(value))
        return actual + '这里已经给出，只选新增的位置。';
      return actual + q.hint;
    }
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

  function buildError(q, values, wrong, answer) {
    const p = pointFor(wrong);
    if (!q.strings.includes(String(6 - p.i))) return position(p.i, p.f) + '不在指定弦组内。';
    if (p.f < q.min || p.f > q.max) return '请在 ' + q.min + '～' + q.max + ' 品内找音。';
    if (values.some((key) => key !== wrong && key[0] === wrong[0])) return '同一根弦只能选一个位置。';
    const notes = values.map(pointFor);
    const low = notes.reduce((a, b) => (a.m < b.m ? a : b));
    if (notes.length === q.strings.length && low.m % 12 !== q.bass.pc)
      return '最低音是 ' + music.nameOf(low.m, q.pc) + '，应以 ' + q.bass.name + ' 作最低音。';
    const target = pointFor(answer.find((key) => key[0] === wrong[0]));
    const delta = target.f - p.f;
    const t = chordTone(q, target);
    const degree = ['1', '♭2', '2', '♭3', '3', '4', '♯4', '5', '♭6', '6', '♭7', '7'][(p.m - q.pc) % 12];
    const reason = tooWide(notes) ? '按住的品位相差超过 ' + music.maxStretch + ' 品。' : '';
    return (
      reason +
      position(p.i, p.f) +
      '是 ' +
      degree +
      ' 级，试着向' +
      (delta > 0 ? '高' : '低') +
      '品移动 ' +
      Math.abs(delta) +
      ' 品到 ' +
      t.degree +
      ' 级 ' +
      t.name +
      '。'
    );
  }

  // Each attack is a separate step, including consecutive visits to the same fret.
  function gradePath(q, values) {
    const matches = values.map((key, index) => {
      const target = q.answer[index];
      if (!target) return false;
      if (q.exact) return key === target;
      const p = pointFor(key);
      return p.i >= 0 && p.i < tuning.length && p.f >= q.min && p.f <= q.max && p.m === pointFor(target).m;
    });
    const right = values.filter((_, i) => matches[i]);
    const wrong = values.filter((_, i) => !matches[i]);
    const missing = q.answer.filter((_, i) => !matches[i]);
    const ok = !wrong.length && !missing.length;
    const index = matches.indexOf(false);
    let message;
    if (ok) message = '音高和顺序都正确。';
    else if (index === -1) message = '还差 ' + missing.length + ' 个音，接着弹第 ' + (values.length + 1) + ' 个音。';
    else if (index >= q.answer.length) message = '已经弹完，请撤回多出的音。';
    else {
      const p = pointFor(values[index]);
      const target = pointFor(q.answer[index]);
      const delta = p.m - target.m;
      message = '第 ' + (index + 1) + ' 音是 ' + sounding(p, q.pc) + '。';
      if (p.f < q.min || p.f > q.max) message += '超出本题的品位范围。';
      else if (!delta) message += '音高相同，这次请弹' + position(target.i, target.f) + '。';
      else
        message +=
          '比目标音' +
          (delta > 0 ? '高' : '低') +
          (Math.abs(delta) === 12 ? '一个八度。' : ' ' + Math.abs(delta) + ' 个半音。');
    }
    return { ok, matches, right, wrong, missing, message, explain: q.explain };
  }

  function grade(q, selected) {
    if (q.kind === 'progression') return tasks.grade(q, selected);
    if (q.kind === 'path') return gradePath(q, selected);
    const ordered = q.kind === 'order';
    const values = ordered ? selected : [...new Set(selected)];
    let answer = q.answer;
    if (q.kind === 'voicing' || q.kind === 'build') {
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
    else if (q.kind === 'build')
      message = wrong.length
        ? buildError(q, values, wrong[0], answer)
        : '还差 ' + missing.length + ' 根弦，试试第 ' + (6 - Number(missing[0][0])) + ' 弦。';
    else if (wrong.length) message = describeError(q, wrong[0]);
    else if (q.kind === 'grip') message = '还有 ' + missing.length + ' 根弦未选。空弦选 0，不弹选 ×。';
    else if (q.kind === 'points' || q.kind === 'voicing')
      message = '还差 ' + missing.length + ' 处。再找找第 ' + (6 - Number(missing[0][0])) + ' 弦。';
    else message = q.kind === 'move' ? '请先移动指型。' : '请选择一个答案。';
    let explain = q.explain;
    if (q.kind === 'voicing') {
      explain = describeTriad(q.pc, answer.map(pointFor));
      if (!ok && q.solutions.length > 1) explain += '这个范围内共有 ' + q.solutions.length + ' 种合法按法。';
    } else if (q.kind === 'build') {
      const notes = answer.map(pointFor);
      explain +=
        q.strings.split('').join('、') +
        ' 弦按 ' +
        diagram(notes) +
        ' 品，依次发出 ' +
        toneList(notes.map((p) => chordTone(q, p))) +
        '。';
    }
    return { ok, right, wrong, missing, message, explain };
  }

  return { lessons, make, grade, groups };
}

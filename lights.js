// ===== 灯（ともしび）：集める、混ぜる、本に残す =====
// 灯の番号：もとの灯 = o.名前 ／ 種火 = s.番号 ／ 混ぜた灯 = m.種火の番号.名前.名前（名前は BASE の並び順）
const BASE = { // n 名前, a/b 混ぜたときの名前の前半と後半, c 色, how 見つけ方, st 物語
  hearth:  { n: 'かまどの灯', a: 'ぬくもりの', b: 'かまど火', c: 0xff8a3c, how: '台所で料理を作る', st: 'どの家にも、最初にあった灯。' },
  wheat:   { n: '麦穂の灯', a: '金穂の', b: '穂波', c: 0xf2c14e, how: '小麦を収穫する', st: '風が吹くたび、畑いちめんに走る金色。' },
  herb:    { n: '若草の灯', a: '若草の', b: '木漏れ日', c: 0x8fd45a, how: '薬草を収穫する', st: '踏まれても、朝にはまた起き上がる。' },
  hi:      { n: '火ふきの灯', a: '燃えさかる', b: '火の粉', c: 0xff4f2e, how: '火ふき草を育てるか、使う', st: '近づきすぎると、前髪がこげる。' },
  nemuri:  { n: 'まどろみの灯', a: 'まどろむ', b: '夢灯り', c: 0xa58bff, how: '眠り草を育てるか、使う', st: '見つめていると、まぶたが重くなる。' },
  kinoko:  { n: 'きのこの灯', a: 'ほの青い', b: '胞子あかり', c: 0x4fe8cf, how: '地下2階へ下りる', st: '太陽を知らないまま、光り方を覚えた。' },
  crystal: { n: '水晶の灯', a: '透きとおる', b: 'きらめき', c: 0x8fdcff, how: '洞窟で水晶を拾う', st: '遠い昔の光が、まだ中で迷っている。' },
  golem:   { n: '番人の灯', a: '苔むした', b: '石あかり', c: 0xc9b48a, how: '石の番人を倒す', st: '何を守っていたのか、本人ももう覚えていない。' },
  slime:   { n: 'もちの灯', a: 'まるい', b: 'もち火', c: 0xffe4c4, how: 'もちスライムを倒す', st: 'ちぎっても、ちぎっても、まるくなる。' },
  rat:     { n: 'いたずらの灯', a: 'すばしこい', b: 'いたずら火', c: 0xd98ad0, how: 'くすね小鬼を倒す', st: 'つかまえたと思ったら、もう後ろにいる。' },
  deep:    { n: '深みの灯', a: '底知れぬ', b: '深淵', c: 0x3f6bff, how: '地下3階へ下りる', st: '一番深い場所の色は、なぜか空に似ていた。' },
  gold:    { n: '宝の灯', a: 'まばゆい', b: '黄金', c: 0xffcf33, how: '宝を街へ持ち帰る', st: '誰かが大切にしていた物は、長く光る。' },
  home:    { n: '帰り道の灯', a: 'なつかしい', b: '道しるべ', c: 0xff9f7a, how: '洞窟から生きて帰る', st: '出かけた人の数だけ、ともっている。' },
  gen:     { n: '棟梁の灯', a: '頼もしい', b: 'かがり火', c: 0xd9773f, how: 'ゲンの頼みごとをかなえる', st: 'ゲンの親方の、そのまた親方から続く火。' },
  sora:    { n: '野良の灯', a: 'のどかな', b: '野あかり', c: 0xb7e06a, how: 'ソラの頼みごとをかなえる', st: '急がなくても、季節はちゃんと来る。' },
  mina:    { n: '旅の灯', a: 'さすらう', b: '旅あかり', c: 0x6a7bff, how: 'ミナの頼みごとをかなえる', st: '次の角を曲がるために、持ち歩く。' },
  haru:    { n: '笑顔の灯', a: 'はずむ', b: '笑い火', c: 0xff8fb0, how: 'ハルの頼みごとをかなえる', st: '転んでも、三歩で笑う。' },
  build:   { n: '礎の灯', a: 'ゆるがぬ', b: '礎火', c: 0xc7a27a, how: '工務店で街に材料を出す', st: '建物の下で、見えないまま街を支える。' },
  share:   { n: 'おすそわけの灯', a: 'わけあう', b: 'おすそ灯り', c: 0xffb3c7, how: 'みんなの棚に品を置く', st: '渡した手のほうに、なぜか温かさが残る。' },
  night:   { n: '夜道の灯', a: 'しずかな', b: '星影', c: 0x5f74d9, how: '夜7時から朝5時の間に、街を歩く', st: '眠れない人のために、空が残した明かり。' }
};
const BK = Object.keys(BASE), SEEDS12 = [['暁', 0xff9a76], ['宵', 0x7f68e0], ['海', 0x2fa8d8], ['森', 0x4fae62], ['雪', 0xe6f4ff], ['雷', 0xffe14a], ['砂', 0xe0b878], ['花', 0xff8fc0], ['月', 0xf4eec0], ['星', 0xa9c4ff], ['風', 0x9fe8d0], ['炎', 0xff5a36]];
// 特別な灯：なぞなぞを手がかりに見つける。[名前, なぞなぞ, 物語]
const TALES = {
  'hearth+wheat': ['焼きたての朝', '麦が、いちばんいい香りになる場所は？', '沈んだ街でも、朝はこの匂いで始まったという。'],
  'hearth+home': ['ただいま', '帰り道の先で、湯気が待っている。', '言う相手がいて、はじめて灯る。'],
  'wheat+nemuri': ['金色の昼寝', '眠くなった麦畑は、何を見る？', '畑の真ん中に、人の形のくぼみがあった。'],
  'wheat+night': ['麦の海の月', '夜の畑に、波が立つ。', '船乗りだった農夫が、最後に見た海。'],
  'wheat+sora': ['畑の約束', '種をまいた人と、実った穂。', '「来年もここで」と、二人は言った。'],
  'herb+nemuri': ['森の寝息', '草と草が、いっしょに眠る。', '耳をすますと、森は深く息をしている。'],
  'herb+home': ['いたわり', '傷ついて帰った人に、まず渡すもの。', '街で一番古い診療所の、窓の明かり。'],
  'hi+crystal': ['氷の中の焔', '燃えるものと、冷たく透きとおるもの。', '溶けないのは、どちらも譲らないから。'],
  'hi+slime': ['焼きもち', 'もちに火を近づけると、ふくらむ気持ち。', '本人は「怒ってない」と言っている。'],
  'nemuri+golem': ['千年のうたた寝', '石の番人が、いちばん欲しいもの。', '門の前で眠ってしまい、街が沈んだことを知らない。'],
  'nemuri+night': ['子守唄', '夜道と、まどろみ。歌うのは誰？', '沈んだ街の歌。節だけが、まだ残っている。'],
  'kinoko+deep': ['地底の星空', '空のない場所で、星を見る方法。', '沈んだ子どもたちが、さびしくないように。'],
  'kinoko+night': ['ほたる茸', '夜にだけ、飛びたくなるきのこ。', '飛べたのは、たった一度きり。'],
  'crystal+deep': ['忘れられた湖', '深い底で、透きとおっているもの。', '湖の底に、時計台の先が見える。'],
  'crystal+sora': ['朝焼け', '畑の人が、水晶ごしに見た空。', '大きな灯が砕けた、次の日の空の色。'],
  'golem+gen': ['石工のまなざし', '石を見る目と、石に見られる目。', '番人の背中に、ゲンの家の印が刻まれていた。'],
  'golem+build': ['礎の記憶', '守る石と、支える石。', '今の街は、昔の街の屋根の上に建っている。'],
  'slime+haru': ['はしゃぎ声', 'まるいものを追いかける子ども。', '二匹に増えて、声も二倍になった。'],
  'slime+share': ['はんぶんこ', 'ちぎれるものと、分けあう気持ち。', '大きいほうを渡せたら、もう大人。'],
  'rat+gold': ['盗まれた王冠', '宝物庫の、小さなどろぼう。', '王さまは笑って、もう一つ作らせた。'],
  'rat+home': ['抜け道', 'いたずら者だけが知る、帰り方。', '沈んだ街から逃げのびた人は、小鬼のあとを追ったという。'],
  'deep+gold': ['王の寝所', '一番深い場所にある、一番の宝。', '寝台は空だった。王も、逃げのびたのだろうか。'],
  'deep+home': ['生きて見る空', '底まで行って、帰ってきた人だけが知る色。', 'まぶしくて、しばらく目が開かない。'],
  'deep+mina': ['まだ見ぬ階段', '旅人は、底の底で何を探す？', '一番下のはずの床から、風が吹いてくる。'],
  'gold+share': ['いちばんの贈り物', '宝を、棚に置いた人がいた。', '名前は残っていない。それでよかったらしい。'],
  'gen+haru': ['弟子の金づち', '棟梁に、小さな弟子ができた。', '釘は曲がっているが、筋はいい。'],
  'gen+build': ['街のはじまり', '棟梁が、最初の石を置いた日。', '「また沈んだら、また建てるさ」'],
  'mina+night': ['野営の語らい', '旅の途中、夜はたき火を囲んで。', '一番怖い話は、いつも実話だった。'],
  'haru+night': ['秘密の夜ふかし', '子どもが、夜に起きている理由。', '布団の中の冒険は、朝まで続く。'],
  'build+share': ['助け合い', '支えることと、分けること。', '大きな灯は、この色をしていたという。']
};
// 物語の灯だけは、物語に合う色を手で決める [下の色, 上の色]
const TALEC = Object.fromEntries('ff9a4a ffe6a3,ff7a52 ffd0b0,e8b84a c9a8ff,2f5fc0 ffe9a0,8fb84a ffd45e,3f9a6a b7a8ff,ffa08a c8f0a0,ff5a30 a8ecff,ff8a5a fff0dc,9a9080 b9a0ff,5a4ac0 ffd8f0,1c2f8a 6ff5e0,3fe0b0 fff59a,1f6fd0 b8f0ff,ff7a8a ffd27a,a8906a ffb070,8a7a60 f0dcb0,ffb0c8 fff4d8,ffd9c0 ffa0b8,e0b030 e8a0e0,9a6a90 ffc08a,2a3aa0 ffd34a,4aa8ff ffffff,2f3fb8 8fd8ff,ffc83a ffb0cc,d9703a ffa8c0,b0683a ffe08a,3a3f9a ffa050,4a4a9a ff9ac8,ffa070 fff2c0'.split(',').map((v, i) => [Object.keys(TALES)[i], v.split(' ').map(c => parseInt(c, 16))]));
const TRIL = { // 試練の灯。e は灯くらべでの性
  first: { n: '見せ合いの灯', c: [0xffb070, 0xfff0c0], e: ['hi', 'ka'], st: '比べたのではなく、見せたかったのだと気づく。' }, run: { n: '追い風の灯', c: [0x6fe0c0, 0xe8fff6], e: ['ku', 'ka'], st: '追いかけているうちは、背中を押されている。' }, mem: { n: '響きの灯', c: [0xff9ad0, 0xffe6a0], e: ['ka', 'mi'], st: '覚えていた順に、もう一度灯る。' }, show: { n: '見せたがりの灯', c: [0xffc83a, 0xff9a6a], e: ['ka', 'hi'], st: '扉は、開けておくために作った。' },
  bare: { n: '素手の灯', c: [0xe8c8a8, 0xffffff], e: ['hi', 'ku'], st: '何も持たない手は、何でもつかめる。' }, hush: { n: '忍び足の灯', c: [0x4a4a8a, 0xb0a8ff], e: ['yo', 'ku'], st: '誰も傷つけずに、一番奥まで行った人がいる。' }, fast: { n: '駆け足の灯', c: [0xff6a3a, 0x8fe8ff], e: ['hi', 'mi'], st: '振り返らなかったので、落とし物に気づかない。' }, pair: { n: 'ふたりの灯', c: [0xff8fa8, 0x8fd0ff], e: ['mi', 'hi'], st: '1人では、どうしても灯らなかった。' }, root: { n: '根の灯', c: [0x8a5a34, 0xa8e070], e: ['ku', 'yo'], st: '一番下で待っていたのは、上へ伸びる力だった。' },
  four: { n: '好敵手の灯', c: [0xd93a3a, 0x6a52cf], e: ['hi', 'yo'], st: '強い相手がいる街は、あたたかい。' }, gale: { n: '嵐の目の灯', c: [0x2f6fb8, 0xd8fff4], e: ['mi', 'yo'], st: 'いちばん速い場所の真ん中は、静かだった。' }, echo: { n: 'こだまの灯', c: [0x7a63e0, 0xffd8f4], e: ['yo', 'ka'], st: '沈んだ街の鐘が、九つ鳴って返ってきた。' }
};
const TK = Object.keys(TALES), seedOf = p => { let h = 7; for (const c of p) h = (h * 31 + c.charCodeAt(0)) % 100003; return h % 12; }, MYSEED = seedOf(D.pid);
const TOTAL = BK.length + 12 + BK.length * (BK.length - 1) / 2 * 12 + 20, MINE = 20 + BK.length + 1 + BK.length * (BK.length - 1) / 2, REST = 180; // REST: 混ぜた灯が眠る秒数
const pairOf = (x, y) => BK.indexOf(x) < BK.indexOf(y) ? [x, y] : [y, x], mixId = (x, y, s = MYSEED) => `m.${s}.${pairOf(x, y).join('.')}`;
D.lights = D.lights && typeof D.lights === 'object' ? D.lights : {}; D.rest = D.rest || {};
const hx = c => `#${new T.Color(c).getHexString()}`, blend = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k).getHex();
function light(id) { // 番号から、その灯のすべてを決める。形の合わない番号は null
  const p = String(id).split('.'); if (p[0] === 'o' && p.length === 2 && Object.hasOwn(BASE, p[1])) { const b = BASE[p[1]]; return { id, n: b.n, st: b.st, c1: b.c, c2: blend(b.c, 0xffffff, .55), f: BK.indexOf(p[1]) % 4, k: 'o' }; }
  if (p[0] === 't' && p.length === 2 && Object.hasOwn(TRIL, p[1])) { const b = TRIL[p[1]]; return { id, n: b.n, st: b.st, c1: b.c[0], c2: b.c[1], f: Object.keys(TRIL).indexOf(p[1]) % 4, k: 't', sp: Object.keys(TRIL).indexOf(p[1]) % 3 }; }
  if (p[0] === 's' && p.length === 2 && SEEDS12[p[1]] && String(+p[1]) === p[1]) { const s = SEEDS12[p[1]]; return { id, n: `${s[0]}の種火`, st: '生まれたときから、胸の中にある火。混ぜる灯は、すべてこの火の色を帯びる。', c1: s[1], c2: 0xffffff, f: 1, k: 's', seed: +p[1] }; }
  if (p[0] === 'm' && p.length === 4 && SEEDS12[p[1]] && String(+p[1]) === p[1] && Object.hasOwn(BASE, p[2]) && Object.hasOwn(BASE, p[3]) && BK.indexOf(p[2]) < BK.indexOf(p[3])) { const A = BASE[p[2]], B = BASE[p[3]], t = TALES[`${p[2]}+${p[3]}`], s = SEEDS12[p[1]], h = BK.indexOf(p[2]) * 7 + BK.indexOf(p[3]) * 3; return { id, n: t ? t[0] : A.a + B.b, st: t ? t[2] : `${A.n}と${B.n}が、とけあって生まれた。`, c1: blend(t ? TALEC[`${p[2]}+${p[3]}`][0] : A.c, s[1], t ? .1 : .16), c2: blend(t ? TALEC[`${p[2]}+${p[3]}`][1] : B.c, s[1], t ? .1 : .16), f: h % 4, k: 'm', seed: +p[1], tale: !!t, pa: p[2], pb: p[3], sp: h % 3 }; }
  return null;
}
const SHAPE = ['M32 6C36 18 50 26 50 41a18 18 0 0 1-36 0C14 28 28 22 32 6Z', 'M32 10C42 20 48 30 48 41a16 16 0 0 1-32 0C16 30 22 20 32 10Z', 'M36 5C34 17 52 24 50 42a18 17 0 0 1-36 1C12 32 20 30 21 20c5 3 6 6 7 9C31 22 32 14 36 5Z', 'M30 6c0 10 8 12 10 20 2-2 3-4 3-7 6 7 8 14 7 22a18 18 0 0 1-36 0C14 28 28 22 30 6Z'];
let gid = 0;
function flame(l, off) { // 灯の絵
  if (!l) return ''; const g = `fl${++gid}`, a = hx(l.c1), b = hx(l.c2), sp = l.k !== 'm' && l.k !== 't' ? '' : [[[12, 18], [52, 22], [48, 10], [16, 32]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${2.2 - i * .3}" fill="${i % 2 ? a : b}"/>`).join(''), `<ellipse cx="32" cy="42" rx="27" ry="8" fill="none" stroke="${b}" stroke-width="1.8" opacity=".8"/>`, [[11, 24], [53, 28], [44, 9]].map(([x, y]) => `<path d="M${x} ${y - 5}l1.4 3.6 3.6 1.4-3.6 1.4L${x} ${y + 5}l-1.4-3.6L${x - 5} ${y}l3.6-1.4Z" fill="${b}"/>`).join('')][l.sp];
  return `<svg viewBox="0 0 64 64" aria-hidden="true"${off ? ' style="opacity:.32"' : ''}><defs><radialGradient id="${g}"><stop offset="0" stop-color="${a}" stop-opacity=".65"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient><linearGradient id="${g}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient></defs><circle cx="32" cy="36" r="30" fill="url(#${g})"/><path d="${SHAPE[l.f]}" fill="url(#${g}b)"/><path d="M32 27c3 7 9 11 9 18a9 9 0 0 1-18 0c0-7 6-11 9-18Z" fill="#fff" opacity=".78"/>${sp}${l.seed !== undefined ? `<circle cx="32" cy="48" r="3.4" fill="${hx(SEEDS12[l.seed][1])}" stroke="#fff" stroke-width="1"/>` : ''}${l.tale ? '<path d="M8 50l1.8 4 4.2.4-3.2 2.8 1 4.2L8 59.200l-3.800 2.200 1-4.200L2 54.400l4.200-.400Z" fill="#ffcf5c"/>' : ''}</svg>`;
}

// ----- 灯を手に入れる -----
const day = t => { const d = new Date(t); return `${d.getMonth() + 1}月${d.getDate()}日`; };
function gainLight(id, memo, quiet) {
  const l = light(id); if (!l || D.lights[id]) return false; D.lights[id] = { t: Date.now(), m: memo }; save();
  if (SH.state === 'on' || joint()) tellTown(id); if (!quiet) toast(l); if (!S && !MK.on && !BM.on && me) orbs(); return true;
}
const spark = (k, memo) => gainLight(`o.${k}`, memo);
let toastQ = [], toastOn = false;
function toast(l) { toastQ.push(l); if (!toastOn) nextToast(); }
function nextToast() { const l = toastQ.shift(), b = $('toast'); if (!l) { toastOn = false; b.hidden = true; return; } toastOn = true; b.innerHTML = `${flame(l)}<span><small>新しい灯</small>${l.n}</span>`; b.hidden = false; if (!calm) b.animate([{ transform: 'translate(-50%,-30px)', opacity: 0 }, { transform: 'translate(-50%,0)', opacity: 1 }], { duration: 320, easing: 'ease-out' }); tune([523, 659, 988]); setTimeout(nextToast, 3400); }
function watchCave(ev) { // 洞窟での出来事から灯を見つける
  const at3 = `地下${S.depth}階で`; if (S.depth >= 2) { spark('kinoko', '地下2階に初めて下りた'); if (!S.cv) { S.cv = 1; D.cv = (D.cv || 0) + 1; save(); } } if (S.depth >= 3) spark('deep', '地下3階に初めて下りた'); if (S.bag?.crystal) spark('crystal', `${at3}水晶を拾った`);
  for (const e of ev) { if (e.t === 'die' && MOBS[e.k]) spark(e.k, `${at3}${MOBS[e.k].n}を倒した`); if (e.t === 'used' && (e.k === 'hi' || e.k === 'nemuri')) spark(e.k, `${at3}${ITEMS[e.k].n}を使った`); }
}
function watchTown() { const h = new Date().getHours(); if (h >= 19 || h < 5) spark('night', '夜の街を歩いた'); }

// ----- 街で最初に灯した人の記録 -----
SH.lights = new Map();
function tellTown(id) { const k = id.replaceAll('.', '-'); if (!SH.lights.has(k) && !D.pend.some(q => q.o === 'l' && q.s === k)) { D.pend.push({ i: newId(), o: 'l', s: k }); save(); flush(); } }
function onLights(s) {
  SH.lights = new Map(rows(s).filter(x => light(x.id.replaceAll('-', '.'))).map(x => [x.id, { by: cleanName(x.n), p: String(x.p), t: num(x.t, 0, 1e14) }])); if (s.metadata.fromCache) return;
  D.pend = D.pend.filter(q => q.o !== 'l' || !SH.lights.has(q.s)); save(); if (!SH.told) { SH.told = 1; for (const id of Object.keys(D.lights)) tellTown(id); }
}

// ----- 混ぜる -----
const MX = { a: null, b: null, msg: '' }, asleep = k => Math.max(0, Math.ceil(((D.rest[k] || 0) - Date.now()) / 1000)), clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const owned = () => BK.filter(k => D.lights[`o.${k}`]), mixes = () => Object.keys(D.lights).filter(i => i[0] === 'm').length;
function mixView() {
  const own = owned(), { a, b } = MX, id = a && b ? mixId(a, b) : null, had = id && D.lights[id], slot = (k, w) => `<button class="slot" data-slot="${w}">${k ? flame(light(`o.${k}`)) : '<i></i>'}<span>${k ? BASE[k].n : '灯を選ぶ'}</span></button>`;
  sheet(`${head('灯の祠')}${shTabs('mix')}<div class="mixtop"><div class="mix">${slot(a, 'a')}<div class="seed" title="${SEEDS12[MYSEED][0]}の種火">${flame(light(`s.${MYSEED}`))}<small>${SEEDS12[MYSEED][0]}の種火</small></div>${slot(b, 'b')}</div><button class="big" data-mix${id && !had ? '' : ' disabled'}>${had ? `「${light(id).n}」はもう灯した` : '混ぜる'}</button></div><p class="how">灯は混ぜてもなくなりません。ただし、使った2つは3分ほど眠ります。同じ組み合わせでも、種火が違う人とは別の灯になります。</p><div class="fgrid">${own.map(k => { const z = asleep(k), other = a && !b ? a : null, done = other && other !== k && D.lights[mixId(other, k)]; return `<button data-pick="${k}" class="${k === a || k === b ? 'on' : ''}"${z ? ' disabled' : ''}>${flame(light(`o.${k}`), z)}<span>${z ? `眠り中 <b data-z="${k}">${clock(z)}</b>` : BASE[k].n}</span>${done ? '<em>済</em>' : ''}</button>`; }).join('')}</div>${own.length < 2 ? '<p class="how">混ぜるには灯が2つ要ります。畑、台所、頼みごと、洞窟で見つかります。見つけ方は「灯の本」に載っています。</p>' : ''}`); SH.view = 'mix';
}
function doMix() {
  const { a, b } = MX, id = mixId(a, b), l = light(id), w = $('sheet').querySelector('.mix'); if (D.lights[id] || asleep(a) || asleep(b)) return; SH.view = '';
  D.rest[a] = D.rest[b] = Date.now() + REST * 1000; MX.a = MX.b = null; gainLight(id, `${BASE[a].n}と${BASE[b].n}を混ぜた`, true); const show = () => reveal(l);
  if (calm) return show(); w.classList.add('go'); tune([262, 330, 392, 523]); setTimeout(() => { if (!$('sheet').hidden && w.isConnected) show(); else toast(l); }, 1050);
}
function reveal(l) { tune(l.tale ? [523, 659, 784, 1047, 1319] : [523, 784, 1047]); sheet(`<div class="reveal">${flame(l)}<small>${l.tale ? '物語の灯を見つけた！' : '新しい灯が生まれた'}</small><h2>${l.n}</h2><p>${l.st}</p><p class="how">灯の本 ${ownN()}/${MINE}</p></div><div class="row"><button class="p" data-lit="${l.id}">ランタンへ</button><button data-again>続ける</button><button data-close>閉じる</button></div>`); }

// ----- 灯の本 -----
const ownN = () => Object.keys(D.lights).filter(i => light(i) && !foreign(i) && !/^t\.[xyz]/.test(i)).length; // もらい火を除いた数
const BOOK = { page: 'base' };
function bookView() {
  setTimeout(() => { const h = $('sheet').querySelector('.h'); if (h && SH.view !== 'x' && !$('sheet').querySelector('[data-lo]')) h.insertAdjacentHTML('afterend', `<div class="row"><button data-lo="tale">物語の本（${loreN()}/${LOREMAX}）</button>${D.end ? `<button data-lo="comp">夜守りの帳面</button>` : ''}<button data-lf="1">暮らしの腕前</button></div>`); });
  const n = ownN(), tabs = [['base', 'もとの灯'], ['tale', '物語の灯'], ['trial', '試練の灯'], ['night', '長い夜の灯'], ['gift', 'もらい火'], ...BK.filter(k => D.lights[`o.${k}`]).map(k => [k, BASE[k].n])]; if (!tabs.some(([k]) => k === BOOK.page)) BOOK.page = 'base';
  const cell = (id, name, hint) => { const h = D.lights[id]; return `<button data-light="${id}" class="${h ? '' : 'no'}"${h ? '' : ' disabled'}>${h ? flame(light(id)) : '<i>？</i>'}<span>${h ? light(id).n : name}</span>${!h && hint ? `<small>${hint}</small>` : ''}</button>`; };
  let body, cnt; const p = BOOK.page;
  if (p === 'base') { cnt = [owned().length + 1, BK.length + 1]; body = `<div class="fgrid">${cell(`s.${MYSEED}`)}${BK.map(k => cell(`o.${k}`, 'まだ見ぬ灯', BASE[k].how)).join('')}</div>`; }
  else if (p === 'tale') { const ids = TK.map(t => mixId(...t.split('+'))); cnt = [ids.filter(i => D.lights[i]).length, TK.length]; body = `<p class="how">なぞなぞを手がかりに、2つの灯を考えて混ぜてみましょう。</p><div class="tales">${TK.map((t, i) => { const h = D.lights[ids[i]]; return `<button data-light="${ids[i]}"${h ? '' : ' disabled'}>${h ? flame(light(ids[i])) : '<i>？</i>'}<span>${h ? TALES[t][0] : `「${TALES[t][1]}」`}<small>${h ? TALES[t][2] : ''}</small></span></button>`; }).join('')}</div>`; }
  else if (p === 'trial') { const ids = Object.keys(TR); cnt = [ids.filter(k => D.lights[`t.${k}`]).length, ids.length]; body = `<p class="how">灯の祠の「試練」で挑めます。</p><div class="fgrid">${ids.map(k => cell(`t.${k}`, 'まだ見ぬ灯', TR[k][1])).join('')}</div>`; }
  else if (p === 'night') { cnt = [CHAP.filter((_, i) => D.lights[`t.n${i + 1}`]).length, CHAP.length]; body = `<p class="how">長い夜を守りきると、1つずつ灯ります。</p><div class="fgrid">${CHAP.map((c, i) => cell(`t.n${i + 1}`, 'まだ見ぬ灯', `第${i + 1}夜`)).join('')}</div>`; }
  else if (p === 'gift') { const ids = Object.keys(D.lights).filter(foreign).reverse(); cnt = [ids.length, 0]; body = ids.length ? `<div class="fgrid">${ids.slice(0, 200).map(i => cell(i)).join('')}</div>` : '<p class="how">種火の違う人の灯は、混ぜても作れません。灯くらべのあとに、分けてもらえます。</p>'; }
  else { const ids = BK.filter(k => k !== p); cnt = [ids.filter(k => D.lights[mixId(p, k)]).length, ids.length]; body = `<div class="fgrid">${ids.map(k => cell(mixId(p, k), D.lights[`o.${k}`] ? `${BASE[k].n}と？` : 'まだ見ぬ灯', '')).join('')}</div>`; }
  const x = $('sheet').querySelector('.btabs')?.scrollLeft || 0;
  sheet(`${head('灯の本')}<div class="tally"><div><b>${n}</b>／${MINE}<small>あなたが灯せる灯</small></div><div><b>${SH.lights.size || n}</b>／${TOTAL.toLocaleString()}<small>街で見つかった灯</small></div></div><div class="btabs">${tabs.map(([k, t]) => `<button data-page="${k}" class="${k === p ? 'on' : ''}" aria-pressed="${k === p}">${t}</button>`).join('')}</div><h3>${tabs.find(([k]) => k === p)[1]}のページ　${cnt[1] ? `${cnt[0]}/${cnt[1]}` : `${cnt[0]}つ`}${cnt[0] === cnt[1] ? '　完成！' : ''}</h3>${body}`); $('sheet').querySelector('.btabs').scrollLeft = x;
}
function lightView(id) {
  const l = light(id), h = D.lights[id], f = SH.lights.get(id.replaceAll('.', '-'));
  sheet(`<div class="h"><h2>${l.n}</h2><button class="x" data-book>戻る</button></div><div class="reveal">${flame(l)}<p>${l.st}</p><p class="how">${day(h.t)}　${esc(h.m || '')}</p>${l.k === 'm' ? `<p class="how">${BASE[l.pa].n} × ${BASE[l.pb].n}（${SEEDS12[l.seed][0]}の種火）</p>` : ''}${f && l.k !== 's' ? `<p class="how">街で最初に灯した人：${esc(f.by)}</p>` : ''}</div><button class="big" data-lit="${id}"${D.lit === id ? ' disabled' : ''}>${D.lit === id ? 'ランタンに灯している' : 'ランタンに灯す'}</button>`);
}
$('sheet').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled || S) return; const q = b.dataset;
  if (q.pick) { if (MX.a === q.pick) MX.a = null; else if (MX.b === q.pick) MX.b = null; else if (!MX.a) MX.a = q.pick; else MX.b = q.pick; beep(480, .06); keepScroll(mixView); }
  if (q.slot) { MX[q.slot] = null; keepScroll(mixView); } if (q.mix !== undefined) doMix(); if (q.again !== undefined) mixView();
  if (q.page) { BOOK.page = q.page; bookView(); } if (q.light) lightView(q.light); if (q.book !== undefined) bookView();
  if (q.lit && D.lights[q.lit]) { D.lit = q.lit; save(); sheet(''); buildTown(); tell(true); SFX.get(); say(`ランタンに「${light(q.lit).n}」を灯した`, 'good'); }
});
const keepScroll = f => { const y = $('sheet').firstElementChild.scrollTop; f(); $('sheet').firstElementChild.scrollTop = y; };
setInterval(() => { if (SH.view !== 'mix' || $('sheet').hidden) return; let end = false; for (const b of $('sheet').querySelectorAll('[data-z]')) { const z = asleep(b.dataset.z); if (z) b.textContent = clock(z); else end = true; } if (end) keepScroll(mixView); }, 1000);
$('book').onclick = () => { if (!S) bookView(); };

// ----- 街の祠と、浮かぶ灯 -----
const SHRINE = [-3.1, 4.3]; let orbG = null;
function shrine(wall) {
  const g = grp(); g.position.set(SHRINE[0], 0, SHRINE[1]); TS.add(g); wall(SHRINE[0], SHRINE[1], .62); const m = mat(0xa9a294, { flatShading: true });
  add(g, 'cyl', 0x8f887b, 0, .06, 0, .85, .12, .85); add(g, 'cyl', 0xb9b2a4, 0, .16, 0, .62, .12, .62); for (let i = 0; i < 5; i++) { const q = i * 1.257 + .3; add(g, 'rock', m, Math.sin(q) * .82, .2, Math.cos(q) * .82, .13, .22, .12); }
  add(g, 'cyl', 0xa49c8c, 0, .42, 0, .16, .5, .16); add(g, 'cyl', 0xb9b2a4, 0, .7, 0, .42, .14, .42); add(g, 'cyl', 0x5a5248, 0, .775, 0, .34, .02, .34); const s = SEEDS12[MYSEED][1];
  { const c1 = new T.Color(s), c2 = c1.clone().lerp(new T.Color(0xffe9a8), .55); fire(g, 0, .76, 0, .52, .8, { a: c1, b: c2, k: 0xfffbe8 }); } halo(g, s, 0, 1, 0, 2.2); orbs();
}
function orbs() { // 持っている灯が、祠のまわりに浮かぶ
  if (orbG) { TS.remove(orbG); free(orbG); } orbG = grp(); orbG.position.set(SHRINE[0], 0, SHRINE[1]); TS.add(orbG);
  Object.keys(D.lights).slice(-36).forEach((id, i) => { const l = light(id); if (!l) return; const o = grp(), q = i * 2.4, r = .75 + (i % 5) * .22; o.position.set(Math.cos(q) * r, 1 + (i * 7 % 12) * .13, Math.sin(q) * r); add(o, 'ball', glow(l.c2), 0, 0, 0, .045); halo(o, l.c1, 0, 0, 0, .55); orbG.add(o); });
}
function orbStep(t) { if (!orbG) return; orbG.rotation.y = calm ? 0 : t * .16; if (!calm) orbG.children.forEach((o, i) => { o.position.y = 1 + (i * 7 % 12) * .13 + Math.sin(t * 1.3 + i) * .07; }); }
const litColor = () => light(D.lit)?.c1 ?? 0xffb84a;
function initLights() { // 前から遊んでいる人にも、もう果たしたことの灯を渡す
  gainLight(`s.${MYSEED}`, 'この街に来た日', true); if (!D.lit || !light(D.lit)) D.lit = `s.${MYSEED}`;
  if (D.tre.length) { gainLight('o.gold', '宝を街へ持ち帰った', true); gainLight('o.deep', '地下3階に下りた', true); gainLight('o.kinoko', '地下2階に下りた', true); } if (D.rec.win) gainLight('o.home', '洞窟から帰ってきた', true);
}

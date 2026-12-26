// ===== 街：歩く、育てる、作る、建てる、頼みごと =====
const RES = { wood: '木材', stone: '石材', crystal: '水晶', wheat: '小麦', shroom: '光るキノコ' };
const nameOf = k => RES[k] || MATS[k] || ITEMS[k].n;
const have = k => k in RES ? D.res[k] : k.startsWith('s_') ? D.seeds[k.slice(2)] : D.store.filter(x => x === k).length;
const gain = (k, n) => { if (k in RES) D.res[k] += n; else if (k.startsWith('s_')) D.seeds[k.slice(2)] += n; else for (let i = 0; i < n; i++) D.store.push(k); };
const pay = need => { for (const [k, n] of Object.entries(need)) if (k in RES) D.res[k] -= n; else for (let i = 0; i < n; i++) D.store.splice(D.store.indexOf(k), 1); };
const enough = need => Object.entries(need).every(([k, n]) => have(k) >= n);

// 作物：sec は育つまでの秒数（試作なので短め）。放っておいても育ち、枯れない
const CROPS = {
  mugi:   { n: '小麦', sec: 120, get: ['wheat', 3], c: 0xeebc4e, free: 1 },
  yakuso: { n: '薬草', sec: 180, get: ['yakuso', 2], c: 0x7fce5b, free: 1 },
  nemuri: { n: '眠り草', sec: 240, get: ['nemuri', 2], c: 0x9b86e8 },
  hi:     { n: '火ふき草', sec: 300, get: ['hi', 2], c: 0xf4603c },
  kinoko: { n: '光るキノコ', sec: 300, get: ['shroom', 3], c: 0x59d6c4 }
};
const COOK = [
  ['maru', { wheat: 2 }], ['baguette', { wheat: 3 }], ['brioche', { wheat: 3, yakuso: 1 }], ['kinoko', { wheat: 2, shroom: 1 }], ['chikara', { wheat: 3, crystal: 1 }]
];
const FORGE = [['stick', { wood: 2 }], ['peel', { wood: 3, stone: 1 }], ['sword', { stone: 4, crystal: 2 }], ['wshield', { wood: 4 }], ['ishield', { stone: 5, crystal: 1 }]];
const BUILDS = {
  field: { n: '畑を広げる', d: '荒れ地を耕して、畑を3つ増やす。', need: { wood: 3, stone: 1 } },
  bag:   { n: '背負い袋を大きくする', d: '洞窟に持っていける物が、4つから5つになる。', need: { wood: 5 } },
  well:  { n: '井戸を直す', d: '水が行きわたり、作物の育つ速さが1.5倍になる。', need: { stone: 5 } },
  forge: { n: '鍛冶場を建てる', d: '剣や長ヘラなど、武器を作れるようになる。', need: { wood: 4, stone: 4, crystal: 1 } },
  camp:  { n: '洞窟に休憩所を作る', d: '地下2階にたき火ができる。1回の冒険に1度、体力が全部戻る。', need: { wood: 4, stone: 4, crystal: 2 } },
  lamp:  { n: '水晶の街灯を立てる', d: '夜の街が、やわらかく光る。', need: { stone: 3, crystal: 4 } },
  field2:{ n: '畑をもっと広げる', d: '畑をさらに3つ増やす。', need: { wood: 5, stone: 4, crystal: 1 }, after: 'field' }
};
// 住人の頼みごと。潜らなくても、ここで木材や石材、水晶が手に入る
const ORDERS = [
  ['gen',  { maru: 1 }, { wood: 3 }, '弁当を忘れちまった。腹が減ると柱も立たん。', 'うまい！ これで日暮れまで働ける。'],
  ['gen',  { baguette: 1 }, { wood: 2, stone: 2 }, 'かたいパンを頼む。かみごたえのあるやつだ。', 'これこれ。釘も打てそうだな。'],
  ['gen',  { yakuso: 2 }, { stone: 3 }, '若いのが指を打ってな。薬草をくれないか。', '助かった。石は好きに使ってくれ。'],
  ['sora', { wheat: 5 }, { s_kinoko: 2 }, '種もみが足りないの。小麦を分けてくれる？', 'ありがとう。地下で見つけた菌をあげる。'],
  ['sora', { brioche: 1 }, { wood: 2, s_nemuri: 1 }, '畑の合間に、ふわふわのパンが食べたいな。', 'しあわせ…。珍しい種、育ててみて。'],
  ['mina', { maru: 2 }, { crystal: 1, stone: 1 }, 'これから潜るの。食べ物を2つ、お願い。', 'おかげで地下2階まで行けたよ。はい、おみやげ。'],
  ['mina', { kinoko: 1 }, { crystal: 3 }, '暗い階で迷うんだ。光るパンがあればなあ。', '地図が全部見えて、宝石みたいな場所を見つけたの！'],
  ['mina', { yakuso: 1, baguette: 1 }, { crystal: 1, s_hi: 1 }, '石の番人に勝ちたい。薬草と、かたいパンを。', 'バゲットで勝ったよ。ほんとに。'],
  ['haru', { wheat: 3 }, { wood: 2 }, '麦わらで人形を作りたいんだ。', '見て、上手にできたでしょ。'],
  ['haru', { nemuri: 1 }, { stone: 2, crystal: 1 }, 'おばあちゃんがよく眠れるように、眠り草を。', 'ぐっすりだって。ありがとう！']
];
const orderPay = i => Math.max(80, Math.round(Object.entries(ORDERS[i][1]).reduce((s, [k, n]) => s + PRICE[k] * n, 0) * 1.6 * (1 + (lifeLv('help') - 1) * .05) / 10) * 10); // 頼みごとのお礼のこはく
const FOLK = {
  gen:  { n: '棟梁のゲン', x: -4.6, z: 3.3, look: { type: 'animal', kind: 'bear', wear: 'happi', c1: 4, c2: 8, c3: 1, head: 'band', neck: 'none', back: 'none', eye: 'dot' }, say: ['材料さえあれば、何でも建ててやる。', '木は浅い階、水晶は深い階によく落ちてるらしい。', '壊れた物を直すと、前よりいい物になる。それが仕事だ。'] },
  sora: { n: '農家のソラ', x: 4.9, z: 1.5, look: { type: 'human', skin: 1, hair: 'bob', hairc: 3, wear: 'overall', c1: 3, c2: 8, c3: 1, head: 'straw', neck: 'none', back: 'none', glass: 'freckle' }, say: ['畑は逃げないよ。何日か放っておいても大丈夫。', '小麦と薬草の種は、いつでも分けてあげる。', '洞窟の菌は、ここの土でもよく育つの。'] },
  mina: { n: '冒険者のミナ', x: 1.9, z: -4.3, look: { type: 'animal', kind: 'cat', wear: 'cape', c1: 5, c2: 9, c3: 5, head: 'witch', neck: 'none', back: 'quiver', eyec: 1 }, say: ['引き返すのも腕のうち。物資だけ持って帰る日もあるよ。', 'スライムはパンに弱いの。投げてみて。', '宝を取ると、地下が騒ぎだす。帰り道の体力を残しておいて。'] },
  toto: { n: '商人のトト', x: 1.55, z: 5.4, look: { type: 'animal', kind: 'cat', fur: 1, wear: 'apron', c1: 2, c2: 8, c3: 1, head: 'beret', neck: 'none', back: 'none', eyec: 2 }, say: ['家具は毎日入れ替わるニャ。', '売りすぎると、その日は安くなるニャ。'] },
  haru: { n: '街の子ハル', x: -.6, z: 3.9, s: .78, look: { type: 'human', skin: 0, hair: 'twin', hairc: 1, wear: 'dress', c1: 6, c2: 8, c3: 2, head: 'bow', neck: 'none', back: 'none', eye: 'smile' }, say: ['洞窟の奥って、星空みたいなんだって。', '掲示板、見た？ みんな何か困ってるよ。', '大きくなったら冒険者になるんだ。'] }
};

// ----- 畑と頼みごとの状態 -----
const plotN = () => 3 + (built('field') ? 3 : 0) + (built('field2') ? 3 : 0);
const grown = p => p ? Math.min(1, (Date.now() - p.t) / 1000 / p.sec) : 0; // p.sec は植えた時点の長さ
const left = p => { const s = Math.ceil(p.sec * (1 - grown(p))); return s >= 60 ? `あと${Math.ceil(s / 60)}分` : `あと${s}秒`; };
function fillOrders() {
  D.orders = (D.orders || []).filter(o => o && ORDERS[o.i]);
  while (D.orders.length < 3) { const free = ORDERS.map((_, i) => i).filter(i => !D.orders.some(o => o.i === i) && i !== D.lastOrder), first = !D.done && !D.orders.length ? 0 : null; D.orders.push({ i: first ?? free[Math.floor(Math.random() * free.length)], t: Date.now() + (D.orders.length && D.done ? 40000 : 0) }); }
}
const openOrders = () => D.orders.filter(o => o.t <= Date.now());

// ----- 街の場面 -----
const TS = new T.Scene(), tsun = new T.DirectionalLight(0xffffff, 2), themi = new T.HemisphereLight(0xffffff, 0xffffff, 1.6);
tsun.castShadow = true; tsun.shadow.mapSize.set(1024, 1024); tsun.shadow.normalBias = .04; Object.assign(tsun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, far: 40 });
const PLOT = i => ({ x: 7 + (i % 3) * 1.7, z: 3.3 - Math.floor(i / 3) * 1.7 });
const RX = 21, RZ = 13.5, CZ = 4.6, edgeOf = (x, z, m = 0) => Math.hypot(x / (RX - m), (z - CZ) / (RZ - m)); /* 街の広さ。北の端は洞窟のまま、東西と南へ広い */ let me = null, folk = [], solid = [], spotsT = [], plotG = [], nightG = [], tufts = null, goal = null, near = null, tick = 0, camT = new T.Vector3(0, 0, 1);
const HOUR = () => D.sky === 1 ? 12 : D.sky === 2 ? 22 : new Date().getHours();
const SKY = h => h >= 7 && h < 16 ? { n: '昼', bg: 0xa9d8dc, a: 0xfff8ea, b: 0xa89a70, i: 1.7, s: 0xfff0cf, si: 2.1 } : h >= 16 && h < 19 ? { n: '夕方', bg: 0xf4b48a, a: 0xffe0c4, b: 0x9a6a6a, i: 1.45, s: 0xffb070, si: 2.1 } : h >= 5 && h < 7 ? { n: '朝', bg: 0xf6d2c0, a: 0xfff0ea, b: 0x8a8a78, i: 1.5, s: 0xffd6b0, si: 1.7 } : { n: '夜', bg: 0x1c2a4c, a: 0x9db4ff, b: 0x3a4a5c, i: 1.05, s: 0xa9bfff, si: .75, night: 1 };
function sign(text, x, y, z) { // 場所の名札
  const c = document.createElement('canvas'), g = c.getContext('2d'), f = '700 40px "Zen Maru Gothic","Hiragino Maru Gothic ProN",sans-serif'; g.font = f; const w = g.measureText(text).width + 44; c.width = w; c.height = 64; g.font = f; g.fillStyle = 'rgba(38,48,44,.86)'; g.beginPath(); g.roundRect(0, 0, w, 64, 24); g.fill(); g.fillStyle = '#fff6e6'; g.textBaseline = 'middle'; g.fillText(text, 22, 34);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, fog: false })); s.position.set(x, y, z); s.scale.set(w / 64 * .44, .44, 1); s.renderOrder = 9; TS.add(s); return s;
}
function buildTown() {
  stepM = null;  const keep = me ? me.position.clone() : null, B = Object.fromEntries(['well', 'forge', 'lamp', 'fountain'].map(k => [k, built(k)])), sky = SKY(HOUR()), night = sky.night;
  TS.traverse(o => { if (o.material) { if (o.material.map && o.material.map !== haloT) o.material.map.dispose(); o.material.dispose(); } }); // 前の街の材質を片づける
  TS.remove(HM.group); for (const g of folk) unbake(g);
  if (me) me.bub = null;
  TS.clear(); solid = []; spotsT = []; plotG = []; folk = [];
  TS.background = new T.Color(sky.bg); TS.fog = new T.Fog(sky.bg, 22, 46); themi.color.set(sky.a); themi.groundColor.set(sky.b); themi.intensity = sky.i * .7; tsun.color.set(sky.s); tsun.intensity = sky.si * 1.5; TS.add(themi, tsun, tsun.target);
  const A = (...a) => add(TS, ...a), wall = (x, z, r) => solid.push([x, z, r]);
  const win = night ? 0xffd98a : 0xffeeb8;
  const base = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 56), mat(0xa4c465)); base.scale.set(RX + 1.4, .6, RZ + 1.5); base.position.set(0, -.3, CZ); base.receiveShadow = true; TS.add(base);
  A('cyl', 0xa9794f, 0, -1.3, CZ, RX + .9, 1.4, RZ + 1);
  // 道と広場
  const dots = [], path = (x0, z0, x1, z1, w = .75) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .4); for (let i = 0; i <= n; i++) dots.push([x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, w * (.92 + (i * 7 % 5) * .04)]); };
  path(0, 0, 0, -6.4, .95); path(0, 0, -7, -1.2); path(-1, 1, -7.4, 3.2); path(0, .6, 5.4, 2.4); path(1, -1, 4.6, -3); path(0, 1, 0, 17, .8); path(-6.6, 4.6, -9.5, 5.6); path(-9.5, 5.6, -12.8, 6.4); path(-12.8, 6.4, -10, 10.7); path(-10, 10.7, -5, 11.8); path(-5, 11.8, 0, 11.8); path(-7, -.7, -13.4, .2); path(4.6, -3, 8.5, -2.7); path(8.5, -2.7, 13.2, -1); path(13.2, -1, 14, 3.6); path(14, 3.6, 12, 7.8); path(12, 7.8, 6, 9.6); path(6, 9.6, 0, 9.6); path(0, 15, 8, 14.6); if (B.forge) path(-2, -1, -4.4, -4.2);
  dots.push([0, .3, 2.7]); const disc = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 26), mat(0xecd6a6), dots.length); dots.forEach(([x, z, r], i) => { O.rotation.set(0, 0, 0); O.position.set(x, .012, z); O.scale.set(r, .03, r); O.updateMatrix(); disc.setMatrixAt(i, O.matrix); }); disc.receiveShadow = true; disc.frustumCulled = false; TS.add(disc);
  const onPath = (x, z, m = .25) => dots.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + m);
  // 草と花
  const rnd = k => { const v = Math.sin(k * 127.1) * 43758.5; return v - Math.floor(v); }; tufts = new T.InstancedMesh(G.cone, mat(0xffffff), 920); let n = 0;
  for (let i = 0; n < 900 && i < 1900; i++) { const a = rnd(i) * 6.28, q = Math.sqrt(rnd(i + .3)), x = Math.cos(a) * q * RX, z = CZ + Math.sin(a) * q * RZ; if (onPath(x, z) || Math.hypot((x + 16) / 3, (z - 7) / 2.4) < 1 || (x > 5.8 && x < 11.6 && z > -1.4 && z < 4.4)) continue; for (let j = 0; j < 3; j++) { const h = .1 + rnd(i + j * .17) * .16; O.position.set(x + (j - 1) * .07, h / 2, z + rnd(j + i) * .06); O.scale.set(.03, h, .03); O.rotation.set(0, 0, (1 - j) * .3); O.updateMatrix(); tufts.setMatrixAt(n, O.matrix); tufts.setColorAt(n++, C.set(j === 1 && i % 9 === 0 ? [0xfff3d6, 0xf5a28a, 0xf6cf5a][i % 3] : i % 2 ? 0x7fae4e : 0x8fc05a)); } }
  O.rotation.set(0, 0, 0); tufts.count = n; tufts.frustumCulled = false; TS.add(tufts);
  // 家
  const house = (x, z, r, w, roof, s = 1, o = {}) => {
    const g = grp(); g.position.set(x, 0, z); g.rotation.y = r; g.scale.setScalar(s); TS.add(g); wall(x, z, 1.35 * s);
    add(g, 'box', 0x9a8d7a, 0, .1, 0, 2.12, .24, 1.82); add(g, 'box', w, 0, .85, 0, 2, 1.5, 1.7);
    const gable = new T.Mesh(gableG, mat(w)); gable.position.set(0, 1.6, 0); gable.castShadow = true; g.add(gable);
    for (const k of [-1, 1]) { add(g, 'box', roof, 0, 2, k * .55, 2.4, .13, 1.42, k * .69); for (let i = 0; i < 3; i++) add(g, 'box', C.set(roof).multiplyScalar(.86).getHex(), 0, 1.72 + i * .24, k * (.96 - i * .3), 2.42, .05, .06, k * .69); }
    for (const [px, pz] of [[-1, .86], [1, .86]]) add(g, 'box', 0x7a4f32, px, .85, pz, .12, 1.52, .1); add(g, 'box', 0x7a4f32, 0, 1.58, .87, 2.05, .1, .08);
    add(g, 'box', 0x6b4027, -.45, .6, .87, .52, .98, .08); add(g, 'ball', glow(0xffcf5c), -.27, .58, .93, .035);
    add(g, 'box', 0x7a4f32, .45, .95, .87, .66, .6, .06); add(g, 'box', glow(win), .45, .95, .9, .54, .48, .05); add(g, 'box', 0x7a4f32, .45, .95, .93, .04, .48, .03); add(g, 'box', 0x7a4f32, .45, .95, .93, .54, .04, .03); add(g, 'box', 0x8a5a34, .45, .56, .98, .72, .14, .2); for (let i = 0; i < 4; i++) add(g, 'ball', [0xf5806a, 0xffd86b, 0xffffff][i % 3], .2 + i * .17, .67, 1, .065);
    if (o.chim) { add(g, 'box', 0xa9785a, .6, 2.35, -.3, .32, .9, .32); add(g, 'box', 0x8d5f45, .6, 2.8, -.3, .4, .1, .4); }
    if (night) halo(g, 0xffb860, .45, .95, 1.1, 1.9); return g;
  };
  const kit = house(-7.6, -2.3, .5, 0xfff0d8, 0xd9603f, 1.05, { chim: 1 }); for (let i = 0; i < 6; i++) add(kit, 'box', i % 2 ? 0xffffff : 0xd9603f, .1 + i * .14, 1.42, 1.1, .14, .04, .5, .45); smoke.at = new T.Vector3(-7.1, 3.1, -2.8);
  const work = house(-8, 3.3, .75, 0xe9dcc2, 0x4f7f8c); for (let i = 0; i < 6; i++) { const l = i < 3 ? [i * .3, .15] : i < 5 ? [.15 + (i - 3) * .3, .42] : [.3, .69]; add(TS, 'cyl', 0x9a6a3e, -6 + l[0] * .7, l[1], 5 + l[0] * .7, .15, 1.5, .15, Math.PI / 2, .8); } wall(-5.8, 5.2, .7); A('box', 0x8a5a34, -5.7, .4, 2.1, 1.2, .1, .6, 0, .6); for (const k of [-1, 1]) A('box', 0x7a4f32, -5.7 + k * .4, .2, 2.1 - k * .27, .09, .4, .5, 0, .6); A('box', 0xb9c4cc, -5.6, .48, 2.1, .4, .04, .12, 0, 1); wall(-5.7, 2.1, .6);
  const home = house(5.6, -4.1, -.5, 0xf7e0cc, 0xc98a35); house(3.2, 6.4, Math.PI + .3, 0xf2e6d4, 0x8a5a83, .85); house(-3.6, 6.6, Math.PI - .3, 0xdfe8dc, 0x5f8f6a, .8);
  // 宝の台
  A('cyl', 0xb9b2a4, 3.6, .3, -2.9, .34, .6, .34); A('cyl', 0xcfc8ba, 3.6, .62, -2.9, .44, .08, .44); wall(3.6, -2.9, .5); if (D.tre.length) { add(TS, 'rock', glow(0xffd75e), 3.6, .95, -2.9, .2, .26, .2); halo(TS, 0xffc840, 3.6, .95, -2.9, 1.7); }
  // 洞窟の入口
  for (let i = 0; i < 26; i++) { const a = i / 25, x = -5.4 + a * 10.8, up = Math.sin(a * Math.PI), gap = Math.abs(x) < 1; const m = mat(i % 3 ? 0x9c9484 : 0xb0a896, { flatShading: true }); { const ht = gap ? 1 : 1.2 + up * 1.9 + (i % 3) * .28; A('hex', m, x, gap ? 2.7 : ht / 2, -8.35 - up * .5 - (i % 2) * .22, .5 + (i % 3) * .06, ht, .62, 0, (i % 2) * .5); if (!gap) A('hex', mat(i % 2 ? 0x8b8375 : 0xa79e8d, { flatShading: true }), x + (i % 2 - .5) * .3, ht * .28, -7.75 - up * .3, .36, ht * .56, .4, 0, i % 3); } if (i % 3 === 0) A('ball', 0x86b14f, x, gap ? 3.24 : 1.24 + up * 1.9 + (i % 3) * .28, -8.35 - up * .5 - (i % 2) * .22, .44, .1, .5); if (!gap) wall(x, -8.3, .9); }
  A('box', glow(0x0c1024), 0, 1.05, -8.35, 1.9, 2.1, .3); halo(TS, 0x46f0e0, 0, .9, -7.9, night ? 3.6 : 2.6); for (const k of [-1, 1]) { A('box', 0x7a4f32, k * .95, 1, -7.85, .2, 2.1, .2); } A('box', 0x7a4f32, 0, 2.1, -7.85, 2.4, .22, .26); for (const [x, c, s] of [[-1.6, 0x46f0e0, .5], [1.7, 0xff78c8, .42]]) { A('cyl', 0xf5ead2, x, .2 * s * 2, -7.2, .07, .5 * s * 2, .07); A('ball', glow(c), x, .5 * s * 2, -7.2, .24 * s * 2, .16 * s * 2, .24 * s * 2); }
  wall(0, -8.6, .9);
  // 井戸
  { const g = grp(); g.position.set(4.9, 0, 4.7); TS.add(g); wall(4.9, 4.7, .75); for (let i = 0; i < 9; i++) if (B.well || i % 4 !== 1) add(g, 'box', i % 2 ? 0xb9b2a4 : 0xa49c8c, Math.cos(i * .698) * .5, .25, Math.sin(i * .698) * .5, .2, .5, .34, 0, -i * .698); add(g, 'cyl', B.well ? glow(0x5fc2e8) : mat(0x5a5248), 0, B.well ? .36 : .06, 0, .43, .04, .43); if (B.well) { for (const k of [-1, 1]) add(g, 'box', 0x7a4f32, k * .55, .8, 0, .1, 1.6, .1); for (const k of [-1, 1]) add(g, 'box', 0xd9603f, 0, 1.7, k * .24, 1.5, .08, .62, k * .7); add(g, 'cyl', 0x9a6a3e, 0, .9, 0, .13, .2, .13); } else { add(g, 'box', 0x8a7a64, .7, .09, .5, .3, .16, .2, .2, .6); add(g, 'box', 0x7a4f32, -.5, .1, .7, 1, .08, .1, 0, .5); } }
  // 鍛冶場
  { const g = grp(); g.position.set(-4.9, 0, -5.3); g.rotation.y = .3; TS.add(g); wall(-4.9, -5.3, 1.1); if (B.forge) { add(g, 'box', 0x8f887b, 0, .06, 0, 2.3, .14, 1.9); for (const [x, z] of [[-1, -.8], [1, -.8], [-1, .8], [1, .8]]) add(g, 'box', 0x6b4027, x, .95, z, .14, 1.8, .14); for (const k of [-1, 1]) add(g, 'box', 0x5a6472, 0, 2.05, k * .5, 2.6, .1, 1.25, k * .5); add(g, 'box', 0x7a7266, -.45, .5, -.4, 1, .8, .8); add(g, 'box', glow(0xff7a2a), -.45, .55, .02, .5, .32, .06); halo(g, 0xff8a3a, -.45, .55, .2, 1.8); add(g, 'box', 0x454b55, .55, .55, .3, .6, .16, .26); add(g, 'box', 0x6b4027, .55, .28, .3, .3, .44, .3); } else { for (let i = 0; i < 7; i++) add(g, 'box', i % 2 ? 0xb0a896 : 0x9c9484, Math.cos(i * .9) * .95, .1, Math.sin(i * .9) * .8, .42, .2, .3, 0, i); add(g, 'box', 0x7a4f32, 0, .1, 0, 1.4, .1, .12, 0, .6); } }
  // 掲示板
  { const g = grp(); g.position.set(-2.3, 0, -1.7); g.rotation.y = .35; TS.add(g); wall(-2.3, -1.7, .55); for (const k of [-1, 1]) add(g, 'box', 0x7a4f32, k * .62, .75, 0, .12, 1.5, .12); add(g, 'box', 0xa9743f, 0, .95, 0, 1.3, .85, .08); for (const k of [-1, 1]) add(g, 'box', 0x4f7f8c, 0, 1.54, k * .13, 1.65, .07, .34, k * .6); openOrders().forEach((o, i) => { add(g, 'box', 0xfff6e2, -.38 + i * .38, .97, .06, .3, .4, .02, 0, 0, (i - 1) * .08); add(g, 'ball', glow(0xe2603a), -.38 + i * .38, 1.13, .08, .035); }); }
  // 街灯
  if (B.lamp) for (const [x, z] of [[2.5, 1.8], [-2.6, 1.9], [1.3, -4.6], [-1.3, -4.6], [-5.2, .1], [4.4, .3], [1.1, 5.4]]) { A('cyl', 0x4a5560, x, .75, z, .05, 1.5, .05); A('cyl', 0x4a5560, x, .05, z, .15, .1, .15); add(TS, 'cone', glow(0x9fe6ff), x, 1.75, z, .13, .4, .13); add(TS, 'cone', glow(0xdff7ff), x, 1.5, z, .13, .16, .13, Math.PI); halo(TS, 0x7fd8ff, x, 1.65, z, night ? 3.2 : 1.1); wall(x, z, .22); if (night && Math.abs(x) > 2) { const l = new T.PointLight(0x9fe0ff, 5, 6, 1.4); l.position.set(x, 1.8, z); TS.add(l); } }
  // 木
  for (const [x, z, s] of [[-11.4, -2.4, 1.2], [-11.3, 1.6, 1], [-11.6, 3.7, 1.1], [-8.2, 7.6, 1.1], [-10.2, -4.6, 1.3], [-7.4, -6.2, 1.1], [7.8, -5.8, 1.2], [10, -4, 1.3], [12.6, -4.2, 1], [12.4, 2, 1.1], [10.6, 5.8, 1.2], [7.2, 7, 1], [-1.9, 8.8, .8], [2, -6.1, .7], [5.9, 7.7, .9], [-15, -3.6, 1.2], [-17.6, -1.4, 1.3], [-19.2, 2.2, 1.2], [-19.4, 9.6, 1.1], [-16.4, 12.2, 1.3], [-12.4, 13.4, 1.1], [-8.4, 15.6, 1.2], [-3, 16.6, .9], [-6, 17.1, 1], [5.4, 17, 1], [14.4, 12.6, 1.2], [17.4, 10, 1.1], [19.4, 6.6, 1.2], [19.6, 2.4, 1], [18.8, -1.8, 1.3], [15.4, -4.4, 1.2], [-13.2, 9.2, .8], [9.6, 9.9, .8]]) { const g = grp(), pine = (x * 7 + z * 3 | 0) % 3 === 0; g.position.set(x, 0, z); g.scale.setScalar(s); TS.add(g); wall(x, z, .45 * s); add(g, 'cyl', 0x7f5636, 0, .4, 0, .13, .9, .13); if (pine) for (const [y, r] of [[1, .75], [1.5, .6], [1.95, .42]]) add(g, 'cone', y > 1.4 ? 0x5f9a5a : 0x4f8850, 0, y, 0, r, .85, r); else { add(g, 'ball', 0x79aa4a, 0, 1.35, 0, .72, .68, .7); add(g, 'ball', 0x8dbd58, -.28, 1.72, .15, .46); add(g, 'ball', 0x9acb64, .3, 1.6, .24, .38); } }
  // 畑
  for (let i = 0; i < 9; i++) {
    const q = PLOT(i), g = grp(); g.position.set(q.x, 0, q.z); TS.add(g); const on = i < plotN();
    if (on) { add(g, 'box', 0x7d5538, 0, .05, 0, 1.4, .14, 1.4); for (let k = -1; k < 2; k++) add(g, 'box', 0x946845, 0, .13, k * .42, 1.3, .08, .24); } else { add(g, 'box', 0x93a35c, 0, .02, 0, 1.35, .05, 1.35); add(g, 'rock', 0xa49c8c, -.3, .1, .2, .2, .14, .18); add(g, 'rock', 0xb0a896, .35, .07, -.25, .13); add(g, 'cone', 0x6f8a40, .1, .2, .35, .05, .4, .05); add(g, 'cone', 0x6f8a40, .2, .16, .35, .05, .32, .05, 0, 0, -.4); }
    const c = grp(); g.add(c); plotG.push({ c, i, k: '' });
  }
  for (const [x, z, w, r] of [[8.7, 4.55, 5.6, 0], [11.55, 1.6, 5.9, Math.PI / 2], [8.7, -1.35, 5.6, 0]]) { const m = Math.round(w / 1.1); for (let i = 0; i <= m; i++) { const d = -w / 2 + w * i / m; A('box', 0xc9a06a, x + Math.cos(r) * d, .3, z + Math.sin(r) * d, .1, .6, .1); } for (const y of [.25, .46]) A('box', 0xd8b27c, x, y, z, w, .06, .05, 0, r); for (let d = -w / 2; d <= w / 2; d += .5) wall(x + Math.cos(r) * d, z + Math.sin(r) * d, .12); }
  // 場所
  const place = (id, label, x, z, r, y, lx = x, lz = z) => { spotsT.push({ id, x, z, r }); sign(label, lx, y, lz); };
  place('cave', '洞窟', 0, -6.7, 1.5, 3.5, 0, -7.9); place('cook', '台所', -6.7, -.7, 1.6, 3.5, -7.6, -2.3); place('build', '工務店', -6.6, 4.3, 1.7, 3.4, -8, 3.3); place('board', openOrders().some(o => enough(ORDERS[o.i][1])) ? '掲示板 ！' : '掲示板', -2, -.8, 1.15, 2.2, -2.3, -1.7); place('mix', '灯の祠', -2.7, 3.4, 1.35, 3.1, SHRINE[0], SHRINE[1]); place('shelf', 'みんなの棚', 1.9, -1.15, 1.15, 2.35, 2.1, -2.2); place('store', 'よろず屋', 1.55, 6.5, 1.15, 2.9, 3.2, 6.2); place('hill', 'みんなの丘へ', 0, 16.6, 1.4, 1.7); place('site', 'みんなの現場へ', 3.2, 15.1, 1.2, 2.1, 3.2, 15.9); place('home', '倉庫', 4.8, -2.7, 1.5, 3.4, 5.6, -4.1); if (B.forge) place('forge', '鍛冶場', -4.4, -3.9, 1.3, 2.9, -4.9, -5.3); sign('畑', 8.7, 1.5, 4.7);
  // 噴水
  if (B.fountain) { const g = grp(); g.position.set(0, 0, .3); TS.add(g); wall(0, .3, 1); add(g, 'cyl', 0xb9b2a4, 0, .16, 0, .95, .32, .95); add(g, 'cyl', glow(0x5fc2e8), 0, .3, 0, .82, .06, .82); add(g, 'cyl', 0xcfc8ba, 0, .5, 0, .16, .8, .16); add(g, 'cyl', 0xb9b2a4, 0, .9, 0, .44, .1, .44); add(g, 'cyl', glow(0x7fd6f2), 0, .95, 0, .38, .04, .38); for (const [x, h, a] of [[0, .5, 0], [.09, .3, -.4], [-.09, .3, .4]]) add(g, 'cone', glow(0x9fe6ff), x, .95 + h / 2, 0, .07, h, .07, 0, 0, a); for (let i = 0; i < 8; i++) { const q = i * .785; add(g, 'cap', glow(0xd6f5ff, .7), Math.cos(q) * .52, .6, Math.sin(q) * .52, .018, .16, .018, Math.sin(q) * .5, 0, -Math.cos(q) * .5); } halo(g, 0x7fd8ff, 0, 1.1, 0, night ? 2.8 : 1.4); }
  // みんなの棚
  { const g = grp(); g.position.set(2.1, 0, -2.2); g.rotation.y = -.25; TS.add(g); wall(1.75, -2.2, .5); wall(2.45, -2.1, .5); for (const [x, z] of [[-.75, -.3], [.75, -.3], [-.75, .3], [.75, .3]]) add(g, 'box', 0x7a4f32, x, .85, z, .09, 1.7, .09); add(g, 'box', 0xa9743f, 0, .5, 0, 1.6, .08, .7); add(g, 'box', 0xc08a52, 0, .27, .33, 1.6, .42, .05); add(g, 'box', 0xa9743f, 0, .98, -.18, 1.6, .06, .32); for (let i = 0; i < 8; i++) add(g, 'box', i % 2 ? 0xfff6e6 : 0x3f8f88, -.77 + i * .22, 1.72, .06, .22, .06, 1.05, .28); SH.shelf.filter(x => !x.w && !x.shop).slice(0, 10).forEach((x, i) => { const o = itemMesh(x.k); o.position.set(-.58 + (i % 5) * .29, i < 5 ? .55 : 1.02, i < 5 ? .08 : -.18); o.scale.setScalar(.8); g.add(o); }); }
  outskirts(A, wall, house, night); hurtPut(); shrine(wall); pairStones(); dropsPut();
  // 人
  for (const [id, f] of Object.entries(FOLK)) { const g = bake(heroMesh(f.look)); g.scale.setScalar(1.15 * (f.s || 1)); g.position.set(f.x, 0, f.z); g.to = g.position.clone(); g.who = id; g.wait = 2 + Math.random() * 4; TS.add(g); folk.push(g); const s = sign(f.n, 0, 0, 0); s.scale.multiplyScalar(.72); g.tag = s; }
  me = heroMesh(); me.scale.setScalar(1.2); me.position.copy(keep || new T.Vector3((Math.random() - .5) * 3.4, 0, 1 + Math.random() * 1.2)); me.ang = me.rotation.y = 0; TS.add(me);
  me.tag = sign(D.ava?.name || AVA0.name, 0, 0, 0); me.tag.scale.multiplyScalar(.72); me.tag.visible = !!D.ava;
  const wp = D.store.find(k => ITEMS[k].c === 'weapon'); if (wp) { const m = itemMesh(wp, 1); m.position.set(.27, -.1, 0); me.hand.add(m); }
  smoke.list = []; othersBack(); plots(true); hillBack();
}
const gableG = (() => { const g = new T.BufferGeometry(), a = [-1, 1].flatMap(s => { const x = s; return [x, 0, .85, x, 0, -.85, x, .72, 0]; }); g.setAttribute('position', new T.BufferAttribute(new Float32Array([a[0], a[1], a[2], a[6], a[7], a[8], a[3], a[4], a[5], a[9], a[10], a[11], a[12], a[13], a[14], a[15], a[16], a[17]]), 3)); g.computeVertexNormals(); return g; })();
const smoke = { at: null, list: [], t: 0 };
function plots(force) { // 作物の姿。育ちぐあいが変わったときだけ作り直す
  for (const q of plotG) {
    const p = D.plots[q.i], v = grown(p), key = p ? p.k + (v >= 1 ? 9 : Math.floor(v * 5)) : ''; if (key === q.k && !force) continue; q.k = key; q.c.clear(); if (!p) continue;
    const K = CROPS[p.k], s = .3 + Math.floor(v * 5) / 5 * .7, ripe = v >= 1;
    for (let r = -1; r < 2; r++) for (let i = -1; i < 2; i++) {
      const x = i * .42 + r * .03, z = r * .42, y = .15;
      if (p.k === 'mugi') { const c = ripe ? 0xf0c050 : 0x9ac24e; for (let j = -1; j < 2; j++) { add(q.c, 'cyl', c, x + j * .07, y + .24 * s, z, .012, .5 * s, .012, 0, 0, -j * .15); if (v > .5) add(q.c, 'ball', c, x + j * .11, y + .52 * s, z, .035, .1, .035, 0, 0, -j * .2); } }
      else if (p.k === 'kinoko') { add(q.c, 'cyl', 0xe8f5ee, x, y + .11 * s, z, .04, .24 * s, .04); add(q.c, 'ball', ripe ? glow(0x59f0d8) : mat(0x4aa898), x, y + .24 * s, z, .15 * s, .1 * s, .15 * s); }
      else { for (let j = 0; j < 4; j++) add(q.c, 'ball', ripe ? K.c : 0x86b558, x + Math.cos(j * 1.57) * .07 * s, y + .12 * s, z + Math.sin(j * 1.57) * .07 * s, .035 * s + .01, .16 * s, .06 * s, Math.sin(j * 1.57) * .6, 0, -Math.cos(j * 1.57) * .6); if (ripe) add(q.c, 'ball', 0xfff3c9, x, y + .24, z, .035); }
    }
    if (ripe) halo(q.c, K.c, 0, .5, 0, 1.5);
  }
}

// ----- 街での動き -----
function townHud() {
  const sky = SKY(HOUR()); $('where').textContent = `${HM.on ? HM.page === COP ? 'みんなの現場' : `みんなの丘 ${HM.page + 1}丁目` : `${sky.n}の街`}${crowd() > 1 ? `　${crowd()}人` : ''}`; $('cam').textContent = '昼と夜'; $('bag').textContent = '倉庫';
  stepHud(); $('state').innerHTML = `<div class="chips"><span title="こはく" class="ambc">${ICON('amb')}${(D.amb || 0).toLocaleString()}</span>${Object.keys(RES).map(k => `<span title="${RES[k]}">${ICON(k)}${D.res[k]}</span>`).join('')}</div>`;
}
function findNear() {
  const p = me.position; let b = null, bd = 9;
  for (const s of spotsT) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < s.r && d < bd) { bd = d; b = { t: s.id, h: s.h }; } }
  for (const g of folk) { const d = Math.hypot(g.position.x - p.x, g.position.z - p.z); if (d < 1.15 && d < bd) { bd = d; b = { t: 'talk', g }; } }
  { const w = walkNear(p, bd); if (w) { bd = w.d; b = { t: 'walk', w: w.w }; } }
  if (HM.on) { const o = nearProp(); if (o) return o; if (HM.dark) return { t: 'up' }; }
  for (let i = 0; i < plotN() && !HM.on; i++) { const q = PLOT(i), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 1.05 && d < bd) { bd = d; b = { t: 'plot', i }; } }
  if (!b) for (const o of NET.others.values()) if (o.g?.visible) { const d = Math.hypot(o.g.position.x - p.x, o.g.position.z - p.z); if (d < 1.4 && d < bd) { bd = d; b = { t: 'hi', o }; } }
  return b;
}
const LABEL = { walk: '話す', site: 'みんなの現場へ', co: '現場を見る', store: 'よろず屋に入る', stall: 'お店を見る', up: '地上へ出る', hill: 'みんなの丘へ', back: '街へ戻る', guide: '案内板を見る', lot: '建てる', visit: '家の様子', orn: 'よく見る', case: 'ケースを開ける', hi: 'あいさつ', cave: '洞窟へ潜る', cook: '料理する', build: '工務店に入る', board: '頼みごとを見る', home: '倉庫を開く', mix: '灯の祠を開く', shelf: '棚を見る', forge: '武器を作る' };
const STK = { on: false, x: 0, y: 0, run: false }, RUNP = 1.75; let shiftOn = false; for (const n of ['keydown', 'keyup']) addEventListener(n, e => { shiftOn = e.shiftKey; }); addEventListener('blur', () => { shiftOn = false; });
function townFrame(dt, t) {
  if (MK.on) return makerFrame(dt, t);
  if (BM.on) return buildFrame(dt, t);
  const p = me.position; let vx = 0, vz = 0; const open = !$('sheet').hidden || DU.on;
  if (!open) {
    if (keys.size) { const d = keyDir(); if (d >= 0) [vx, vz] = DIRS[d]; goal = null; } else if (STK.on) { vx = STK.x; vz = STK.y; goal = null; } else if (held !== null) { [vx, vz] = DIRS[held]; goal = null; }
    else if (goal) { vx = goal.x - p.x; vz = goal.z - p.z; if (Math.hypot(vx, vz) < .15 || goal.stuck > .5) { const u = goal.use; goal = null; vx = vz = 0; if (u) { near = findNear(); if (near) setTimeout(useNear, 0); } } }
  }
  const l = Math.hypot(vx, vz), run = l > .01; if (run) {
    me.run = keys.size || held !== null && !STK.on ? shiftOn : STK.on ? STK.run : !!goal && Math.hypot(goal.x - p.x, goal.z - p.z) > (me.run ? 2 : 6); // 大きく倒す、Shift を押す、遠くを押す、のどれかで走る
    const ox = p.x, oz = p.z, sp = (me.run ? RUNP : 1) * 4.3 * nightFast() * dt * (STK.on && !keys.size ? .3 + .7 * Math.min(1, l) : 1); // スティックは傾けた分だけ速く歩く
    p.x += vx / l * sp; p.z += vz / l * sp;
    for (let n = 0; n < 2; n++) for (const [x, z, r] of solid) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = r + .28; if (d < m && d > .001) { p.x = x + dx / d * m; p.z = z + dz / d * m; } }
    if (HM.on) hillMove(p, ox, oz);
    const e = HM.on ? 0 : edgeOf(p.x, p.z); if (e > 1) { p.x /= e; p.z = CZ + (p.z - CZ) / e; }
    if (goal) goal.stuck = Math.hypot(p.x - ox, p.z - oz) < sp * .35 ? (goal.stuck || 0) + dt : 0; me.ang = Math.atan2(vx, vz);
  }
  if (!run) me.run = false; if (me.run && !calm && (me.dust = (me.dust || 0) + dt) > .2) { me.dust = 0; if (!HM.on || p.y < .1) puff(p.x, p.z, 0xe8d8b0, 2, .06); }
  const step = (g, on) => { turnTo(g, dt * .7); const R2 = on && g.run, w = on ? Math.sin(t * (R2 ? 20 : 13)) * (R2 ? 1.15 : .8) : 0; g.body.rotation.x = R2 ? .2 : 0; g.legs[0].rotation.x = w; g.legs[1].rotation.x = -w; g.body.position.y = on ? Math.abs(Math.sin(t * (R2 ? 20 : 13))) * (R2 ? .1 : .06) : 0; g.body.scale.y = on ? 1 : 1 + Math.sin(t * 2.6 + g.position.x) * .015; };
  hillStep(dt); step(me, run); me.tag.position.set(p.x, p.y + 1.92, p.z);
  for (const g of folk) {
    if (NG.on) { folkNight(g, dt, t, step); continue; }
    const f = FOLK[g.who], dm = Math.hypot(p.x - g.position.x, p.z - g.position.z); let on = false;
    if (dm < 1.5) g.ang = Math.atan2(p.x - g.position.x, p.z - g.position.z); else if ((g.wait -= dt) < 0) { const dx = g.to.x - g.position.x, dz = g.to.z - g.position.z, d = Math.hypot(dx, dz); if (d < .08) { g.wait = 2 + Math.random() * 5; const a = Math.random() * 6.28, r = Math.random() * 1.1, x = f.x + Math.cos(a) * r, z = f.z + Math.sin(a) * r; if (!solid.some(([sx, sz, sr]) => Math.hypot(sx - x, sz - z) < sr + .4)) g.to.set(x, 0, z); } else { on = true; g.position.x += dx / d * dt * .9; g.position.z += dz / d * dt * .9; g.ang = Math.atan2(dx, dz); } }
    step(g, on); g.tag.position.set(g.position.x, 1.85 * (f.s || 1), g.position.z); g.tag.visible = dm < 3.4;
  }
  walkStep(dt, t); othersStep(dt, t, step); orbStep(t); trialStep(dt, t); outStep(dt, t); stepStep(dt, t);
  if ((smoke.t += dt) > .5 && !calm) { smoke.t = 0; const m = new T.Mesh(G.ball, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .4, depthWrite: false })); m.position.copy(smoke.at); m.scale.setScalar(.12); TS.add(m); smoke.list.push({ m, t: 0 }); }
  smoke.list = smoke.list.filter(q => { q.t += dt * .4; q.m.position.y += dt * .6; q.m.position.x += dt * .15; q.m.scale.setScalar(.12 + q.t * .35); q.m.material.opacity = .4 * (1 - q.t); if (q.t < 1) return true; TS.remove(q.m); q.m.material.dispose(); return false; });
  for (let i = pf.length - 1; i >= 0; i--) { const q = pf[i]; q.t += dt * 1.6; q.v[1] -= dt * 7; q.m.position.x += q.v[0] * dt; q.m.position.y = Math.max(.04, q.m.position.y + q.v[1] * dt); q.m.position.z += q.v[2] * dt; q.m.scale.multiplyScalar(1 - dt * 2); if (q.t > 1) { TS.remove(q.m); pf.splice(i, 1); } }
  if ((tick += dt) > .25) { tick = 0; plots(); watchTown(); if (logs.length && Date.now() - said > 7000) { logs.length = 0; $('log').replaceChildren(); } const n = openOrders().length; if (n !== townFrame.n) { if (townFrame.n !== undefined && n > townFrame.n && !NG.on) { say('掲示板に新しい頼みごとが貼られた', 'good'); buildTown(); } townFrame.n = n; } }
  near = findNear(); const g = $('go'); g.hidden = !near || open; if (near) { const q = D.plots[near.i]; g.textContent = near.t === 'plot' ? !q ? '種をまく' : grown(q) >= 1 ? '収穫する' : left(q) : near.t === 'talk' ? '話す' : LABEL[near.t]; }
  nightStep(dt, t); if (NG.on) g.hidden = true;
  camT.lerp(p, 1 - Math.pow(.004, dt)); const tall = innerWidth < innerHeight, k = (tall ? 1.7 : 1.2) * PZ.z; const kk = HM.inside ? k * .72 : k; camK += (kk - camK) * Math.min(1, dt * (PZ.on ? 16 : 5)); cam.position.set(camT.x, camT.y + (HM.on ? 6.6 : 5.35) * camK, camT.z + (HM.on ? 6.6 : 7.7) * camK); cam.lookAt(camT.x, camT.y + .8, camT.z);
  if (tall) cam.setViewOffset(innerWidth, innerHeight, 0, innerHeight * .05, innerWidth, innerHeight); else cam.clearViewOffset();
  const hr = HOUR(), low = hr >= 16 && hr < 19 || hr < 7; tsun.position.set(camT.x - (low ? 11 : 9), low ? 7 : 11, camT.z + 5.5); tsun.target.position.copy(camT); TS.fog.near = 16 * k; TS.fog.far = 38 * k; R.render(TS, cam);
}
let camK = 1.5;
const pf = [];
function puff(x, z, c, n = 14, h = .5) { for (let i = 0; i < (calm ? 4 : n); i++) { const m = add(TS, 'ball', glow(c), x + (Math.random() - .5) * .8, h, z + (Math.random() - .5) * .8, .05 + Math.random() * .06); pf.push({ m, t: 0, v: [(Math.random() - .5) * 3, 2 + Math.random() * 2, (Math.random() - .5) * 3] }); } }

// ----- 街でできること -----
const need = n => `<div class="need">${Object.entries(n).map(([k, v]) => `<span class="${have(k) >= v ? 'ok' : ''}">${ICON(k)}${nameOf(k)} ${have(k)}/${v}</span>`).join('')}</div>`;
const head = t => `<div class="h"><h2>${t}</h2><button class="x" data-close>閉じる</button></div>`;
const V = {
  plant(i) { sheet(`${head('何を植える？')}<p class="how">放っておいても育ち、枯れません。空いている畑：${Array.from({ length: plotN() }, (_, k) => D.plots[k]).filter(p => !p).length}</p>${Object.entries(CROPS).filter(([k, K]) => K.free || D.seeds[k]).map(([k, K]) => `<div class="card"><div class="h"><b>${K.n}</b><span>${K.free ? 'ソラがくれる種' : `種 ${D.seeds[k]}`}</span></div><p>${growSec(k) >= 60 ? Math.ceil(growSec(k) / 60) + '分' : growSec(k) + '秒'}で${nameOf(K.get[0])}が${K.get[1]}つ採れる</p><div class="row"><button data-t="plant" data-k="${k}" data-i="${i}">ここに植える</button><button data-t="plantall" data-k="${k}">空いた畑全部に</button></div></div>`).join('')}<p class="how">珍しい種や菌は、洞窟の深い階や頼みごとのお礼で手に入ります。</p>`); },
  make(list, title, note) { sheet(`${head(title)}<p class="how">${note}</p>${list.map(([k, n], i) => `<div class="card"><div class="h"><b>${ITEMS[k].n}</b><span>倉庫に${have(k)}</span></div><p>${ITEMS[k].d}</p>${need(n)}<button data-t="make" data-l="${list === COOK ? 'c' : 'f'}" data-i="${i}"${enough(n) ? '' : ' disabled'}>作る</button></div>`).join('')}`); },
  build() { const e = Object.entries(BUILDS).filter(([, b]) => !b.after || D.built[b.after]), row = ([k, b]) => `<div class="card${D.built[k] ? ' done' : ''}"><b>${b.n}</b><p>${b.d}</p>${D.built[k] ? '<p>完成</p>' : need(b.need) + `<button data-t="build" data-k="${k}"${enough(b.need) ? '' : ' disabled'}>建てる</button>`}</div>`; sheet(`${head('工務店')}<p class="how">木材や石材は、洞窟で拾うか、掲示板の頼みごとのお礼で手に入ります。</p>${e.filter(([k]) => !D.built[k]).map(row).join('') || '<p>今建てられる物は、全部建てた！</p>'}${e.filter(([k]) => D.built[k]).map(row).join('')}`); },
  board() { const o = openOrders(); sheet(`${head('掲示板')}${o.map(q => { const [w, n, g, ask] = ORDERS[q.i]; return `<div class="card"><b>${FOLK[w].n}</b><p>「${ask}」</p>${need(n)}<div class="need">お礼 <span>${ICON('amb')}${orderPay(q.i)}</span>${Object.entries(g).map(([k, v]) => `<span>${ICON(k)}${nameOf(k)} ${v}</span>`).join('')}</div><button data-t="order" data-i="${q.i}"${enough(n) ? '' : ' disabled'}>渡す</button></div>`; }).join('') || '<p>今は頼みごとがない。少しすると新しく貼られる。</p>'}${o.length < 3 && o.length ? '<p class="how">次の頼みごとは、少しすると貼られます。</p>' : ''}`); },
  cave() {
    const max = D.built.bag ? 5 : 4, list = [...['maru', 'yakuso'].map(k => [k, 1]), ...D.store.map(k => [k, 0]), ...D.gear.map(g => [g.k, 0, g])]; if (!V.pk) { const best = f => list.map(([k, , g], i) => [ITEMS[k][f] ? ITEMS[k][f] + (g?.p || 0) : 0, i]).sort((a, b) => b[0] - a[0])[0], w = best('pow'), q = best('def'); V.pk = [0, 1, ...(w[0] ? [w[1]] : []), ...(q[0] ? [q[1]] : [])]; } V.pk = V.pk.filter(i => i < list.length).slice(0, max); V.list = list; V.max = max;
    if (!D.end) V.deep = 0; else if (V.deep === undefined) V.deep = D.deepS ? 1 : 0; sheet(`${head(V.deep ? '底なしの洞窟' : '洞窟')}${D.end ? `<div class="ctab two"><button data-t="cv" data-k="0" class="${V.deep ? '' : 'on'}">洞窟（20階）</button><button data-t="cv" data-k="1" class="${V.deep ? 'on' : ''}">底なし（100階）</button></div>` : ''}${V.deep && D.deepS ? `<button class="big till" data-t="redive">地下${D.deepS.depth}階から、続きを始める</button><p class="how">レベル${D.deepS.p.lv}、持ち物${D.deepS.p.inv.length}つが、踊り場で待っています。下から新しく潜ると、この続きはなくなります。</p>` : ''}${!window.FBUI && SH.write === true ? '<div class="row"><button data-tw="1">ためし歩き（作った人だけに見えます）</button></div>' : ''}<h3>持っていく物（${V.pk.length}/${max}）</h3><div class="list">${list.map(([k, g, q], i) => `<button class="it${V.pk.includes(i) ? ' on' : ''}" data-t="pack" data-i="${i}" aria-pressed="${V.pk.includes(i)}">${ICON(k)}<span>${q ? gname(q) : ITEMS[k].n}<small>${g ? '街の差し入れ。' : ''}${q ? gstat(q) : ITEMS[k].d}</small></span></button>`).join('')}</div><button class="big" id="dive" data-t="dive">潜る</button><p class="how">洞窟で拾ったこはくは、もぐら商人の店で使えます。残りは街へ持ち帰れます。倒れると拾った物と物資は失い、持ってきた物が1つだけ残ります。${V.deep ? '底なしの洞窟は地下100階まで。10階ごとに踊り場があり、そこから街へ戻って、また続きを始められます。途中で倒れると、はじめからです。' : '洞窟は地下20階まで続き、深いほど敵も、落ちている武器や盾も強くなります。宝は地下3階、10階、20階。1階の階段から、いつでも引き返せます。'}${built('camp') ? '地下2階の休憩所では、1度だけ体力が全部戻ります。' : ''}</p>`);
  }
};
const TEMPER = 5, tCost = p => 100 + Math.max(0, p) * 120; // 街で鍛えられるのは+5まで。その先は、洞窟のとぎ石やみがき油で
const gearAll = () => [...[...new Set(D.store.filter(k => ITEMS[k].pow || ITEMS[k].def))].map(k => ({ k, p: 0, s: [], from: 's' })), ...D.gear.map((g, i) => ({ ...g, from: i }))];
function forgeView(note) {
  V.make(FORGE, '鍛冶場', note || '洞窟の石材や水晶で、武器や盾を作ります。'); const l = gearAll(); $('sheet').firstElementChild.insertAdjacentHTML('beforeend', `<h3>鍛える</h3><p class="how">石材2つとこはくで、+1にします。街で鍛えられるのは+${TEMPER}まで。石材 ${D.res.stone}、${amb(D.amb || 0)}</p>${l.length ? `<div class="list">${l.map(g => { const c = tCost(g.p), full = g.p >= TEMPER; return `<button class="it" data-tm="${g.from}" data-k="${g.k}"${full || D.res.stone < 2 || (D.amb || 0) < c ? ' disabled' : ''}>${ICON(g.k)}<span>${gname(g)}<small>${gstat(g)}</small></span>${full ? '街では限界' : amb(c)}</button>`; }).join('')}</div>` : '<p class="how">倉庫に武器や盾がありません。</p>'}`);
}
$('sheet').addEventListener('click', e => { const b = e.target.closest('[data-tm]'); if (!b || b.disabled || S) return; const q = b.dataset, g = q.tm === 's' ? { k: q.k, p: 0, s: [] } : D.gear[+q.tm]; if (!g || g.k !== q.k || g.p >= TEMPER || D.res.stone < 2 || (D.amb || 0) < tCost(g.p)) return; if (q.tm === 's') { const i = D.store.indexOf(q.k); if (i < 0) return; D.store.splice(i, 1); } D.res.stone -= 2; D.amb -= tCost(g.p); g.p++; if (q.tm === 's') { if (g.p) { D.gear.push(g); D.gear = D.gear.slice(-30); } else D.store.push(g.k); } else if (!g.p && !g.s.length) { D.gear.splice(+q.tm, 1); D.store.push(g.k); }
  save(); townHud(); [0, .13, .26].forEach(w => beep(320, .07, 'square', .06, 160, w)); setTimeout(() => SFX.lv(), 380); keepScroll(() => forgeView(`${gname(g)}になった！`)); });
const growSec = k => Math.round(CROPS[k].sec / (built('well') ? 1.5 : 1));
function storage() {
  const c = {}; D.store.forEach(k => c[k] = (c[k] || 0) + 1); const sd = Object.entries(D.seeds).filter(([, n]) => n), tr = {}; D.tre.forEach(k => tr[k] = (tr[k] || 0) + 1);
  sheet(`${head(`${esc(D.ava?.name || '')}の倉庫`)}${window.FBUI ? '<div class="row"><button data-fbui>招待とデータ</button></div>' : ''}${Object.keys(D.foe || {}).length ? '<div class="row"><button data-foes>敵の覚え書き</button></div>' : ''}<div class="chips">${Object.keys(RES).map(k => `<span>${ICON(k)}${RES[k]} ${D.res[k]}</span>`).join('')}${sd.map(([k, n]) => `<span>${ICON('s_' + k)}${MATS['s_' + k]} ${n}</span>`).join('')}</div>${Object.keys(c).length ? `<div class="list">${Object.entries(c).map(([k, n]) => `<div class="it">${ICON(k)}<span>${ITEMS[k].n} ×${n}<small>${ITEMS[k].d}</small></span></div>`).join('')}</div>` : '<p>道具はまだない。</p>'}${D.gear.length ? `<h3>鍛えた武器と盾（${D.gear.length}/30）</h3><div class="list">${D.gear.map(g => `<div class="it">${ICON(g.k)}<span>${gname(g)}<small>${gstat(g)}</small></span></div>`).join('')}</div>` : ''}<p class="how">${D.rec.dive}回潜って、${D.rec.win}回帰ってきた。${D.rec.deep ? `いちばん深くて地下${D.rec.deep}階。` : ''}頼みごとは${D.done || 0}件かなえた。棚の品が${D.thx}回役に立った。${D.tre.length ? '持ち帰った宝：' + Object.entries(tr).map(([k, n]) => k + (n > 1 ? `×${n}` : '')).join('、') : '宝はまだ持ち帰っていない。'}</p>${window.FBUI ? '' : moveCard()}`);
}
function harvest() {
  const got = {}; for (let i = 0; i < plotN(); i++) { const p = D.plots[i]; if (p && grown(p) >= 1) { spark({ mugi: 'wheat', yakuso: 'herb' }[p.k] || p.k, `畑で${CROPS[p.k].n}を収穫した`); const [k, n0] = CROPS[p.k].get, big = Math.random() < (lifeLv('farm') - 1) * .05, n = n0 * (big ? 2 : 1); life('farm', n0); if (big) say('大豊作！ 2倍とれた', 'good'); gain(k, n); got[k] = (got[k] || 0) + n; D.plots[i] = null; const q = PLOT(i); puff(q.x, q.z, CROPS[p.k].c, 10); } }
  SFX.get(); save(); plots(); townHud(); say(Object.entries(got).map(([k, n]) => `${nameOf(k)} ${n}`).join('、') + ' を収穫した', 'good');
}
function useNear() {
  if (NG.on) return;
  if (S || !near || !$('sheet').hidden) return; const n = near;
  if (n.t === 'plot') { const p = D.plots[n.i]; if (!p) V.plant(n.i); else if (grown(p) >= 1) harvest(); else say(`${CROPS[p.k].n}は、${left(p)}で育つ`); }
  else if (n.t === 'hi') { me.ang = Math.atan2(n.o.g.position.x - me.position.x, n.o.g.position.z - me.position.z); stamp(0); sheet(`${head(esc(n.o.name))}<div class="row">${n.o.pid ? `<button class="p" data-du="ask" data-k="${esc(n.o.pid)}">灯くらべを申し込む</button>` : ''}<button data-du="ppl">スタンプ</button></div>`); }
  else if (n.t === 'talk') { if (loreTalk(n.g.who)) return; if (n.g.who === 'toto') return VS.store(); const f = FOLK[n.g.who], o = openOrders().find(q => ORDERS[q.i][0] === n.g.who && enough(ORDERS[q.i][1])); beep(330, .07); if (o) V.board(); else { n.g.say = ((n.g.say ?? -1) + 1) % f.say.length; say(`${f.n}「${f.say[n.g.say]}」`); } }
  else if (n.t === 'walk') walkTalk(n.w);
  else if (n.t === 'cook') V.make(COOK, '台所', '小麦と洞窟の素材で料理を作ります。作った物は倉庫に入ります。');
  else if (n.t === 'forge') forgeView();
  else if (n.t === 'up') { const [x, z] = lotAt(HM.deep); me.position.set(x + 4, 0, z + 9.2); HM.deep = null; goal = null; camT.copy(me.position); SFX.floor(); } else if (n.t === 'hill') toHill(); else if (n.t === 'back') toTown(); else if (n.t === 'lot') openBuild(); else if (n.t === 'site') toSite(); else if (n.t === 'co') coView(n.h.co); else if (n.t === 'stall') shopView(n.h); else if (n.t === 'case') caseView(n.q, n.h); else if (n.t === 'orn') { say(ornText(n.q, n.h)); beep(520, .07); }
  else if (n.t === 'home') storage(); else if (n.t === 'mix') { MX.a = MX.b = null; mixView(); } else if (n.t === 'build' && (joint() || SH.state !== 'solo')) VS.joint(); else (VS[n.t] || V[n.t])();
}
$('sheet').addEventListener('click', e => {
  const b = e.target.closest('[data-t]'); if (!b || S) return; const q = b.dataset, i = +q.i;
  if (q.t === 'plant' || q.t === 'plantall') {
    for (let k = 0; k < plotN(); k++) if (!D.plots[k] && (q.t === 'plantall' || k === i) && (CROPS[q.k].free || D.seeds[q.k] > 0)) { if (!CROPS[q.k].free) D.seeds[q.k]--; D.plots[k] = { k: q.k, t: Date.now(), sec: growSec(q.k) }; const z = PLOT(k); puff(z.x, z.z, 0x946845, 6, .2); }
    beep(260, .12, 'triangle', .08, 180); save(); sheet(''); plots(); townHud(); say(`${CROPS[q.k].n}の種をまいた`);
  }
  if (q.t === 'make') { const list = q.l === 'c' ? COOK : FORGE, [k, n] = list[i]; if (!enough(n)) return; pay(n); gain(k, 1); if (q.l === 'c') { life('cook', 1); if (Math.random() < (lifeLv('cook') - 1) * .04) { gain(k, 1); say('手ぎわがよくて、もう1つできた！', 'good'); } } D.store = D.store.slice(-60); SFX.eat(); if (q.l === 'c') spark('hearth', `台所で${ITEMS[k].n}を作った`); save(); townHud(); const y = $('sheet').firstElementChild.scrollTop; q.l === 'c' ? V.make(COOK, '台所', `${ITEMS[k].n}ができた。`) : forgeView(`${ITEMS[k].n}ができた。`); $('sheet').firstElementChild.scrollTop = y; }
  if (q.t === 'build') { const v = BUILDS[q.k]; if (D.built[q.k] || !enough(v.need)) return; pay(v.need); D.built[q.k] = 1; save(); sheet(''); buildTown(); townHud(); [0, .16, .32].forEach(w => beep(180, .09, 'square', .07, 90, w)); setTimeout(() => SFX.lv(), 520); const at = { field: [8.7, 1.6], field2: [8.7, -.1], well: [4.9, 4.7], forge: [-4.9, -5.3], camp: [0, -7], lamp: [0, 0], bag: [me.position.x, me.position.z] }[q.k]; puff(at[0], at[1], 0xf4e3c1, 30, .8); say(q.k === 'bag' ? '背負い袋が大きくなった！' : `「${v.n}」が完成した！`, 'good'); if (q.k === 'lamp' && !SKY(HOUR()).night) say('夜になると光る。「昼と夜」で見られる'); }
  if (q.t === 'order') { const [w, n, g, , ty] = ORDERS[i]; if (!enough(n)) return; pay(n); Object.entries(g).forEach(([k, v]) => gain(k, v)); earn(orderPay(i), true); D.orders = D.orders.filter(o => o.i !== i); D.lastOrder = i; D.done = (D.done || 0) + 1; loreGot(w); life('help', 3); spark(w, `${FOLK[w].n}の頼みごとをかなえた`); fillOrders(); SFX.lv(); save(); townHud(); sheet(''); townFrame.n = openOrders().length; buildTown(); puff(me.position.x, me.position.z, 0xffd75e, 12, 1); say(`${FOLK[w].n}「${ty}」`, 'good'); say(Object.entries(g).map(([k, v]) => `${nameOf(k)} ${v}`).join('、') + ` と ${orderPay(i)}こはくをもらった`, 'good'); }
  if (q.t === 'pack') { if (V.pk.includes(i)) V.pk = V.pk.filter(x => x !== i); else if (V.pk.length < V.max) V.pk.push(i); const y = $('sheet').firstElementChild.scrollTop; V.cave(); $('sheet').firstElementChild.scrollTop = y; }
  if (q.t === 'cv') { V.deep = +q.k; beep(440, .05); V.cave(); }
  if (q.t === 'redive' && D.deepS) { const s = D.deepS; D.deepS = null; V.pk = null; logs.length = 0; sheet(''); $('cam').textContent = '視点'; padC('待つ'); $('state').textContent = ''; $('keys').textContent = KEYT[1]; begin(s); say(`地下${s.depth}階の踊り場。続きから始めます`, 'good'); return; }
  if (q.t === 'dive') { const dp = !!V.deep && !!D.end; if (dp) D.deepS = null; const ks = V.pk.map(x => V.list[x][2] || V.list[x][0]), sn = D.store.length; D.gear = D.gear.filter((_, x) => !V.pk.includes(x + 2 + sn)); D.store = D.store.filter((_, x) => !V.pk.includes(x + 2)); V.pk = null; D.rec.dive++; logs.length = 0; sheet(''); $('cam').textContent = '視点'; padC('待つ'); $('state').textContent = ''; $('keys').textContent = KEYT[1]; begin(Core.start(ks, { camp: built('camp'), hp: built('fountain') ? 5 : 0, deep: dp })); say(dp ? '底なしの洞窟、地下1階。10階ごとに、灯の踊り場があるらしい' : '地下1階。宝は地下3階にあるらしい。その下にも、まだ階段が続いている'); SFX.floor(); tell(true); }
});
const padC = t => { $('pad').querySelector('.c').textContent = t; };
const KEYT = ['矢印キーで歩く（Shift で走る）　Enter 調べる・話す　I 倉庫', '矢印キーで移動・攻撃（2つ同時で斜め）　Space 1回待つ　R 休む　I 持ち物　Enter 階段'];
$('guide').onclick = () => { if (!S) guideView(); };
function changeSky() { D.sky = (D.sky + 1) % 3; save(); buildTown(); townHud(); say(['今の時刻に合わせた', '昼にした', '夜にした'][D.sky]); }
function town(from) { // 街を開く
  S = null; D.run = null; fillOrders(); if (me && from === 'cave') me.position.set(0, 0, -5.6);
  sheet(''); document.body.classList.add('intown'); $('hud').hidden = false; $('load').hidden = true; $('view').getAnimations().forEach(a => a.cancel()); skin(DEPTHS[0]); document.documentElement.style.setProperty('--vig', .12);
  logs.length = 0; $('log').replaceChildren(); $('keys').textContent = KEYT[0]; padC('調べる'); buildTown(); camT.copy(me.position); townFrame.n = openOrders().length; save(); townHud();
  if (from === 'cave') say('街へ戻ってきた'); const r = Array.from({ length: plotN() }, (_, i) => D.plots[i]).filter(p => p && grown(p) >= 1).length; if (r) say(`畑で作物が${r}つ、収穫を待っている`, 'good');
  if (OP.boot) return; if (!D.ava) maker(true); else hello();
}
function hello() {
  if (!D.hello) { D.hello = 1; if (!D.fs && !D.done && !D.home && !D.rec.dive) D.fs = []; save(); townHud(); sheet(`<h2>ようこそ、灯の街へ</h2><p>ここは、闇に沈まずに残った、小さな広場です。畑も、台所も、洞窟もあります。</p><p>暮らすのも、建てるのも、もぐるのも自由です。誰かの役に立つたび、新しい<b>灯</b>が見つかります。</p>${stepCard()}<p class="how">歩くには、左下に指を置いて動かすか、行きたい場所を押します。くわしくは、右上の「遊び方」でいつでも見られます。</p><button class="big" data-close>はじめる</button>`); }
}
// ----- 街の操作 -----
{ // 左下のスティック。触れた場所が中心になり、どの向きにも歩ける
  const z = $('stick'), base = z.children[0], knob = base.firstElementChild, MAX = 46; let id = null, cx = 0, cy = 0;
  const move = e => { let x = e.clientX - cx, y = e.clientY - cy; const l = Math.hypot(x, y); if (l > MAX) { x *= MAX / l; y *= MAX / l; } knob.style.transform = `translate(${x}px,${y}px)`; if (l > 7 && !STK.on) STK.t = performance.now(); STK.on = l > 7; STK.x = x / MAX; STK.y = y / MAX; const r = l > (STK.run ? 48 : 57); if (r !== STK.run) { STK.run = r; z.classList.toggle('run', r); } }; // 輪の外まで大きく倒すと走る
  const end = e => { if (e && e.pointerId !== id) return; id = null; STK.on = STK.run = false; STK.x = STK.y = 0; z.classList.remove('run'); knob.style.transform = base.style.transform = ''; z.classList.remove('on'); };
  z.addEventListener('pointerdown', e => { if (S || id !== null) return; e.preventDefault(); id = e.pointerId; z.setPointerCapture(id); const b = z.getBoundingClientRect(), k = Math.min(b.width - 62, Math.max(62, e.clientX - b.left)), m = Math.min(b.height - 62, Math.max(62, e.clientY - b.top)); cx = b.left + k; cy = b.top + m; base.style.transform = `translate(${k - 75}px,${m - (b.height - 75)}px)`; z.classList.add('on'); move(e); });
  z.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) z.addEventListener(n, end); STK.end = () => end(); addEventListener('blur', () => end()); z.addEventListener('contextmenu', e => e.preventDefault());
}
$('view').addEventListener('pointerdown', e => {
  if (S || MK.on || BM.on || !$('sheet').hidden) return; ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); plane.constant = HM.on ? -me.position.y : 0; if (!ray.ray.intersectPlane(plane, hitP)) return;
  const all = [...spotsT.map(s => ({ x: s.x, z: s.z })), ...folk.map(g => ({ x: g.position.x, z: g.position.z, f: 1 })), ...WK.map(w => ({ x: w.g.position.x, z: w.g.position.z, f: 1 })), ...HM.on ? [] : Array.from({ length: plotN() }, (_, i) => PLOT(i))];
  const t = all.map(o => [Math.hypot(o.x - hitP.x, o.z - hitP.z), o]).sort((a, b) => a[0] - b[0])[0]; goal = t[0] < 1 ? { x: t[1].x, z: t[1].z + (t[1].f ? .8 : 0), use: 1 } : { x: hitP.x, z: hitP.z };
});
$('chara').onclick = () => { if (!S) maker(); };
$('pad').addEventListener('pointermove', e => { if (S || held === null) return; const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('#pad [data-d]'); if (b) held = +b.dataset.d; });
addEventListener('keydown', e => {
  if (S || MK.on || BM.on || DU.on || e.ctrlKey || e.metaKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (!$('sheet').hidden) { if (k === 'Escape' || k === 'i') sheet(''); return; }
  if (KD[k]) { e.preventDefault(); keys.add(k); } else if ((k === 'Enter' || k === ' ') && !e.repeat) { e.preventDefault(); useNear(); } else if (k === 'i') storage();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && !NG.on && !S && !MK.on && !BM.on && me && $('sheet').hidden) { buildTown(); townHud(); } });

// ----- はじまり -----
OP.boot = !window.__notitle; initLights();
if (D.run && D.run.v === 1) { $('load').hidden = true; fillOrders(); $('keys').textContent = KEYT[1]; begin(D.run); say('続きから始めます'); if (S.over) finish(); } else town();
document.fonts?.ready.then(() => { if (!S && !MK.on && !BM.on) buildTown(); });
if (OP.boot) opTitle(true); OP.boot = false; connect(); openTown();
window.__game = { BM, HM, openBuild, toHill, SH, NET, stamp, itemMesh, heroMesh, maker, MK, FOLK, TS, cam, R, get S() { return S; }, act, D, load: loadFloor, get me() { return me; }, get hero() { return hero; }, useNear, near: () => near, build: buildTown, info: () => R.info.render.calls };
requestAnimationFrame(frame);

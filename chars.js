// ===== キャラクター：人間と動物、髪、服、小物の組み合わせ =====
const GC = {}; // 同じ形は使い回す
const lathe = (k, pts) => GC[k] = GC[k] || new T.LatheGeometry((pts[0][1] > pts.at(-1)[1] ? [...pts].reverse() : pts).map(([r, y]) => new T.Vector2(r, y)), 14); // 下から上の順にすると、面が外を向く
const pill = (r, h) => GC[`p${r},${h.toFixed(2)}`] = GC[`p${r},${h.toFixed(2)}`] || new T.CapsuleGeometry(r, h, 3, 8);
const ball = GC.ball = new T.SphereGeometry(1, 14, 10), shell = GC.shell = new T.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI * .56); // shell: 髪やフードの半球
const arc = GC.arc = new T.TorusGeometry(1, .16, 5, 10, Math.PI);
function put3(p, geo, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) { const o = new T.Mesh(geo, m.isMaterial ? m : mat(m)); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); o.castShadow = !o.material.isMeshBasicMaterial; o.receiveShadow = o.castShadow; p.add(o); return o; }
function limb(p, m, a, b, r) { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), o = put3(p, pill(r, d.length()), m); o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return o; }
const onFace = (p, r, yaw, up, sy = 1) => { const g = grp(); g.position.set(Math.sin(yaw) * Math.cos(up) * r, Math.sin(up) * r * sy, Math.cos(yaw) * Math.cos(up) * r); g.rotation.set(-up, yaw, 0, 'YXZ'); p.add(g); return g; }; // 頭の表面に貼る
function face(h, r, o = {}) { // 目・眉・口・ほお
  const s = o.s || 1, ink = o.ink || 0x3a2430;
  for (const k of [-1, 1]) {
    const e = onFace(h, r, k * (o.w || .4), o.up ?? -.06, o.sy);
    put3(e, ball, glow(ink), 0, 0, 0, .036 * s, .056 * s, .012); put3(e, ball, glow(o.iris || 0x7a4a3a), 0, -.014 * s, .006, .024 * s, .032 * s, .01); put3(e, ball, glow(0xffffff), k * -.004 + .012 * s, .022 * s, .012, .013 * s, .015 * s, .006); put3(e, ball, glow(0xffffff), -.012 * s, -.022 * s, .012, .007 * s);
    if (o.brow) { const b = onFace(h, r * 1.01, k * (o.w || .4), (o.up ?? -.06) + .34, o.sy); put3(b, pill(.01, .05), o.brow, 0, 0, 0, 1, 1, .6, 0, 0, Math.PI / 2 + k * (o.tilt ?? -.15)); }
    const c = onFace(h, r * .995, k * ((o.w || .4) + .26), (o.up ?? -.06) - .24, o.sy); put3(c, ball, new T.MeshBasicMaterial({ color: o.blush || 0xff8f86, transparent: true, opacity: .55, depthWrite: false }), 0, 0, 0, .042 * s, .024 * s, .008);
  }
  if (o.mouth !== 0) { const m = onFace(h, r * 1.002, 0, (o.up ?? -.06) - .3, o.sy); put3(m, arc, glow(0x9a4a44), 0, .012, 0, .026 * s, .02 * s, .02, 0, 0, Math.PI); }
}
function rig(y, hx, hz, scale = 1.15) { // 体・足・武器を持つ腕の土台
  const g = grp(), b = grp(), arm = grp(), hand = grp(); g.add(b); g.body = b; g.legs = []; arm.position.y = y; hand.position.set(hx, 0, hz); hand.rotation.set(0, -Math.PI / 2, .75); hand.scale.setScalar(scale); arm.add(hand); b.add(arm); g.arm = arm; g.hand = hand; return [g, b, arm];
}
function legs(g, x, y, r, c, boot, foot = 1) { for (const k of [-1, 1]) { const l = grp(); l.position.set(k * x, y, 0); limb(l, c, [0, 0, 0], [0, -y + r * 1.6, 0], r); put3(l, ball, boot, 0, -y + r * 1.05, r * .45 * foot, r * 1.25, r * 1.05, r * 1.7 * foot); g.body.add(l); g.legs.push(l); } }
const tail2 = (b, c, y, z) => { limb(b, c, [-.05, y, z], [-.13, y - .16, z - .13], .035); limb(b, c, [.03, y, z], [.0, y - .2, z - .16], .032); }; // なびくマフラーの端
const two = c => new T.MeshLambertMaterial({ color: c, flatShading: true, side: T.DoubleSide });
const box1 = new T.BoxGeometry(1, 1, 1), cyl1 = new T.CylinderGeometry(1, 1, 1, 10), cone1 = new T.ConeGeometry(1, 1, 10), ring1 = new T.TorusGeometry(1, .1, 5, 16), ring3 = new T.TorusGeometry(1, .42, 6, 14), disc1 = new T.CylinderGeometry(1, 1, 1, 18).rotateX(Math.PI / 2);
const part = (k, pts, a, l) => GC[k] = GC[k] || new T.LatheGeometry((pts[0][1] > pts.at(-1)[1] ? [...pts].reverse() : pts).map(([r, y]) => new T.Vector2(r, y)), 14, a, l); // 前だけ、後ろだけの布
const dim = (c, k) => new T.Color(c).multiplyScalar(k).getHex();

function lantern(b, x, y, z, c = 0xffb84a) { put3(b, ball, glow(blend(c, 0xffffff, .5)), x, y, z, .045, .06, .045); put3(b, GC.cyl8 = GC.cyl8 || new T.CylinderGeometry(1, 1, 1, 10), 0x5a4a3a, x, y + .06, z, .045, .025, .045); put3(b, GC.cyl8, 0x5a4a3a, x, y - .06, z, .048, .025, .048); halo(b, c, x, y, z + .03, .46); }

// 選べる物。[値, 名前]。ここに足せば選択画面にも出る
const COLORS = [0x2f8f88, 0xd9513c, 0xf0a63a, 0x6f9a3e, 0x3f6fb5, 0x7a55a8, 0xdf6f93, 0x8a5a3a, 0xf2e8d5, 0x3a3f4c];
const HAIRC = [0x2b2430, 0x5a3524, 0x8a4b2a, 0xc9803a, 0xe9c76a, 0xb5483a, 0x8c8680, 0x5b7fc4, 0xd98ab0];
const SKINS = [0xffe3cc, 0xffd3ad, 0xe9b48a, 0xc08860, 0x8a5b3e];
const EYES = [0x7a4a3a, 0x3f7f5a, 0x3d6fb0, 0x8a58b0, 0xd08a2a, 0xc04a5a];
const KINDS = { fox: 'きつね', cat: 'ねこ', rabbit: 'うさぎ', bear: 'くま', tanuki: 'たぬき', shiba: 'しばいぬ', panda: 'パンダ', sheep: 'ひつじ' };
const FUR = { // [毛, 顔とおなか, 手足と模様]
  fox: [[0xe98a45, 0xfff1de, 0x5b3324], [0xf4f1ee, 0xffffff, 0x9aa4b4], [0x4a4a5c, 0xe8e4ec, 0x2c2b38]], cat: [[0x5a5870, 0xf3eef5, 0x3f3d54], [0xe7a25c, 0xfff3e0, 0xb8703a], [0xf7f0e6, 0xffffff, 0xd8b896]],
  rabbit: [[0xf6ede2, 0xffffff, 0xf2b9b4], [0xb98f6c, 0xf3e3cf, 0xe0a898], [0x9a9aa8, 0xeeeef4, 0xe6b0bc]], bear: [[0xa8744a, 0xe6c59a, 0x7c5232], [0x5c4438, 0xc9a585, 0x3e2d26], [0xf3efe6, 0xffffff, 0xc9c0b0]],
  tanuki: [[0xb79a7c, 0xf4e6cf, 0x5b4636], [0x9c8f88, 0xeee7e0, 0x4a4244], [0xd8a26a, 0xfff0d8, 0x74482e]], shiba: [[0xdd9a52, 0xfff4e2, 0xc07f3c], [0x3b3538, 0xf2dfc4, 0x2a2628], [0xf5ead6, 0xffffff, 0xe0c9a4]],
  panda: [[0xfbf8f2, 0xffffff, 0x34323c], [0xe9c9a8, 0xfff4e6, 0x8a5638], [0xffe3ea, 0xffffff, 0xc87a94]], sheep: [[0xfff8ea, 0xf3d9c0, 0xc79f82], [0x5a5560, 0xd9c2b0, 0x3c3842], [0xffdfe6, 0xfbe6d8, 0xd9a0a8]]
};
const HAIRS = [['short', 'ショート'], ['bob', 'ボブ'], ['pony', 'ポニーテール'], ['twin', 'ツインテール'], ['spiky', 'ツンツン'], ['curly', 'くるくる'], ['long', 'ロング']];
const EYEF = [['round', 'ぱっちり'], ['dot', 'つぶら'], ['sleepy', 'ねむたげ'], ['smile', 'にっこり']];
const WEAR = [['tunic', '旅のチュニック'], ['overall', 'オーバーオール'], ['cape', 'マント'], ['dress', 'ワンピース'], ['happi', 'はっぴ'], ['apron', 'エプロン'], ['armor', '軽いよろい']];
const HEAD = [['none', 'なし'], ['goggle', 'ゴーグル'], ['straw', '麦わら帽子'], ['witch', 'とんがり帽子'], ['band', 'はちまき'], ['bow', 'リボン'], ['flower', '花かんむり'], ['beret', 'ベレー帽'], ['leaf', '葉っぱ'], ['silk', 'シルクハット'], ['star', '星の髪飾り'], ['crown', '小さな王冠'], ['hood', '夜守りの額灯'], ['flame', '灯の冠']];
const GLASS = [['none', 'なし'], ['glasses', '丸めがね'], ['freckle', 'そばかす'], ['patch', 'ばんそうこう'], ['mono', '片めがね']];
const NECK = [['none', 'なし'], ['scarf', 'マフラー'], ['tie', 'リボンタイ'], ['bell', '鈴']];
const BACK = [['none', 'なし'], ['pack', 'リュック'], ['wing', '小さな羽'], ['shroom', '光るきのこ'], ['quiver', '巻物入れ']];
const AVA0 = { name: '旅人', type: 'human', skin: 0, hair: 'short', hairc: 2, kind: 'fox', fur: 0, eye: 'round', eyec: 0, wear: 'tunic', c1: 0, c2: 8, head: 'goggle', glass: 'none', neck: 'scarf', c3: 1, back: 'pack' };

function outfit(g, b, arm, a, hand, leg) { // 服。体の形は人も動物も同じなので、全部の服が着られる
  const c = COLORS[a.c1], d = COLORS[a.c2], w = a.wear, sleeve = { overall: d, cape: d, apron: d, armor: d }[w] ?? c, pants = { overall: c, armor: dim(d, .7), happi: dim(c, .55) }[w] ?? leg;
  legs(g, .085, .2, .057, pants, a.type === 'animal' ? leg : 0x6b4027, 1.1);
  const torso = (col, m = 1) => put3(b, lathe('torso', [[0, .52], [.09, .515], [.13, .47], [.165, .36], [.2, .2], [.18, .15], [0, .15]]), col, 0, 0, 0, m, 1, m);
  const belt = (col, y = .3, r = .178) => { put3(b, ring1, col, 0, y, 0, r, r, .3, Math.PI / 2); put3(b, box1, 0xffcf5c, 0, y, r + .007, .055, .05, .03); };
  if (w === 'tunic') { torso(c); put3(b, lathe('skirt', [[.165, .34], [.222, .17], [.21, .145], [.17, .16]]), c); put3(b, lathe('hem', [[.196, .2], [.224, .165], [.212, .143], [.17, .15]]), d, 0, 0, 0, 1.01, 1, 1.01); belt(0x6b4027); for (const y of [.37, .43]) put3(b, ball, d, 0, y, .165 - (y - .37) * .4, .015); }
  if (w === 'overall') { torso(d); put3(b, lathe('ovl', [[.172, .345], [.207, .2], [.19, .142], [0, .14]]), c, 0, 0, 0, 1.03, 1, 1.03); put3(b, part('bib', [[.15, .45], [.172, .34]], -.75, 1.5), two(c), 0, 0, 0, 1.06, 1, 1.06); for (const k of [-1, 1]) { limb(b, c, [k * .09, .435, .125], [k * .085, .5, .02], .017); limb(b, c, [k * .085, .5, .0], [k * .06, .36, -.17], .017); put3(b, ball, 0xffcf5c, k * .088, .43, .142, .02); } put3(b, box1, dim(c, .82), 0, .37, .178, .1, .07, .02, -.18); }
  if (w === 'cape') { torso(dim(d, .96)); belt(0x5b3a2c, .29); put3(b, part('cape', [[.1, .53], [.18, .47], [.225, .34], [.275, .13]], .62, Math.PI * 2 - 1.24), two(c)); put3(b, part('capeh', [[.262, .175], [.279, .125]], .62, Math.PI * 2 - 1.24), two(dim(c, .72)), 0, 0, 0, 1.01, 1, 1.01); put3(b, lathe('capec', [[.09, .56], [.15, .52], [.185, .46], [.17, .455]]), two(dim(c, .82))); put3(b, ball, 0xffcf5c, 0, .485, .165, .034); }
  if (w === 'dress') { torso(c); put3(b, lathe('dress', [[.15, .4], [.18, .33], [.255, .17], [.25, .135], [.2, .15]]), c); put3(b, lathe('dressh', [[.238, .2], [.258, .165], [.253, .13], [.22, .14]]), d, 0, 0, 0, 1.012, 1, 1.012); for (let i = 0; i < 10; i++) { const q = i * .628; put3(b, ball, d, Math.sin(q) * .217, .26, Math.cos(q) * .217, .018); } put3(b, lathe('collar', [[.08, .535], [.15, .485], [.165, .45], [.15, .45]]), two(d)); put3(b, ring1, d, 0, .37, 0, .163, .163, .3, Math.PI / 2); }
  if (w === 'happi') { torso(0xf6efe2, .97); put3(b, part('happi', [[.1, .52], [.145, .47], [.18, .36], [.232, .15]], .3, Math.PI * 2 - .6), two(c)); put3(b, part('happih', [[.21, .24], [.2345, .148]], .3, Math.PI * 2 - .6), two(d), 0, 0, 0, 1.01, 1, 1.01); for (const k of [-1, 1]) limb(b, d, [k * .05, .5, .1], [k * .07, .17, .222], .02); put3(b, ring1, d, 0, .29, 0, .198, .198, .4, Math.PI / 2); put3(b, disc1, d, 0, .39, -.175, .075, .075, .02, .2); }
  if (w === 'apron') { torso(d); put3(b, lathe('skirt', [[.165, .34], [.222, .17], [.21, .145], [.17, .16]]), d); put3(b, part('apron', [[.145, .45], [.182, .33], [.232, .17]], -.95, 1.9), two(c), 0, 0, 0, 1.025, 1, 1.025); put3(b, ring1, dim(c, .8), 0, .32, 0, .185, .185, .22, Math.PI / 2); for (const k of [-1, 1]) { limb(b, c, [k * .08, .445, .125], [k * .075, .51, 0], .014); put3(b, ball, dim(c, .8), k * .05, .315, -.195, .045, .03, .02, 0, 0, k * .5); } put3(b, box1, dim(c, .85), 0, .25, .218, .12, .07, .015, -.3); }
  if (w === 'armor') { torso(d); const m = new T.MeshLambertMaterial({ color: new T.Color(c).lerp(new T.Color(0xdfe6ee), .45), emissive: 0x15181c }); put3(b, lathe('plate', [[.09, .52], [.145, .47], [.18, .36], [.185, .3], [.165, .3]]), m, 0, 0, 0, 1.04, 1, 1.04); belt(0x5b3a2c, .28, .19); for (let i = 0; i < 7; i++) { const q = i * .898; put3(b, box1, m, Math.sin(q) * .198, .2, Math.cos(q) * .198, .11, .13, .03, -.18, q); } for (const k of [-1, 1]) put3(b, shell, m, k * .165, .43, 0, .082, .085, .085, 0, 0, -k * .5); put3(b, ball, glow(0x8fe6ea), 0, .41, .175, .028); }
  const cuff = w === 'happi' || w === 'dress' ? .062 : .052;
  limb(b, sleeve, [-.13, .44, 0], [-.225, .32, .05], cuff); put3(b, ball, hand, -.24, .285, .06, .052); limb(arm, sleeve, [.13, .07, 0], [.21, .01, .08], cuff); put3(arm, ball, hand, .25, -.01, .12, .054);
}
function extras(b, a) { // 首と背中
  const c = COLORS[a.c3];
  if (a.neck === 'scarf') { put3(b, ring3, c, 0, .515, 0, .118, .118, .14, Math.PI / 2); tail2(b, c, .5, -.13); }
  if (a.neck === 'tie') { for (const k of [-1, 1]) put3(b, ball, c, k * .055, .49, .145, .055, .036, .025, 0, 0, k * .4); put3(b, ball, dim(c, .8), 0, .49, .158, .022); }
  if (a.neck === 'bell') { put3(b, ring1, c, 0, .51, 0, .115, .115, .3, Math.PI / 2); put3(b, ball, 0xffcf5c, 0, .475, .145, .04); put3(b, box1, 0x7a5a20, 0, .462, .183, .04, .008, .01); }
  const z = a.wear === 'cape' ? -.29 : -.25;
  if (a.back === 'pack') { put3(b, box1, 0x9a6238, 0, .36, z, .26, .27, .14); put3(b, ball, 0x865230, 0, .46, z - .01, .145, .075, .09); limb(b, 0xe4d2a4, [-.13, .55, z], [.13, .55, z], .055); put3(b, box1, 0xffcf5c, 0, .35, z - .075, .05, .05, .02); }
  if (a.back === 'wing') for (const k of [-1, 1]) for (const [x, y, s, r] of [[.13, .48, 1, .9], [.17, .4, .85, 1.3], [.15, .33, .65, 1.7]]) put3(b, ball, 0xffffff, k * x, y, z + .02, .05 * s, .15 * s, .025, 0, k * .4, -k * r);
  if (a.back === 'shroom') { limb(b, 0xe8f5ee, [0, .3, z + .02], [0, .5, z - .04], .05); put3(b, shell, glow(0x59f0d8), 0, .5, z - .04, .17, .13, .17, -.25); for (const [x, q] of [[.07, .05], [-.08, .02], [0, -.09]]) put3(b, ball, glow(0xffffff), x, .605, z - .06 + q, .022); halo(b, 0x46f0e0, 0, .56, z - .05, .75); }
  if (a.back === 'quiver') { put3(b, cyl1, 0x7a4a2a, .02, .38, z + .03, .075, .32, .075, 0, 0, -.4); for (const [x, h, q] of [[-.02, .64, 0xf4e6c4], [.05, .67, 0xe4c48a], [.1, .61, 0xf4e6c4]]) limb(b, q, [x + .02, .5, z + .03], [x + .06, h, z + .03], .022); }
}
function headwear(h, r, a, ears) { // 頭と顔の飾り
  const c = COLORS[a.c3], id = a.head;
  if (id === 'goggle') { put3(h, ring1, 0x5b3a2c, 0, r * .52, -r * .02, r * .98, r * .96, r * .9, Math.PI / 2 - .12); for (const k of [-1, 1]) { const q = onFace(h, r * 1.07, k * .32, .56); put3(q, disc1, 0xc99a4e, 0, 0, 0, r * .27, r * .27, .05); put3(q, ball, glow(0x8fe6ea), 0, 0, .025, r * .2, r * .2, .015); put3(q, ball, glow(0xffffff), -.02, .02, .038, .014); } }
  if (id === 'straw') { put3(h, lathe('straw', [[0, .16], [.5, .15], [.62, .02], [1.12, -.04], [1.16, -.02], [.62, .06]]), two(0xe9c878), 0, r * .55, -r * .12, r * 1.25, r * 2.6, r * 1.25, -.12); put3(h, cyl1, c, 0, r * .72, -r * .14, r * .79, r * .18, r * .79, -.12); }
  if (id === 'witch') { put3(h, lathe('witch', [[.02, 1.5], [.1, 1.2], [.34, .5], [.66, .12], [.7, .04], [1.3, -.06], [1.32, -.02], [.7, .1]]), two(c), 0, r * .55, -r * .1, r * 1.12, r * 1.05, r * 1.12, -.2); put3(h, ball, glow(0x7af0e0), r * .1, r * 2.0, -r * .52, .03); }
  if (id === 'band') { put3(h, ring1, 0xfff6e6, 0, r * .34, -r * .02, r * 1.09, r * 1.02, r * 1.4, Math.PI / 2 - .1); put3(onFace(h, r * 1.1, 0, .4), disc1, c, 0, 0, 0, .035, .035, .03); limb(h, 0xfff6e6, [0, r * .4, -r * 1.08], [r * .4, r * .1, -r * 1.38], .02); limb(h, 0xfff6e6, [0, r * .4, -r * 1.08], [-r * .2, 0, -r * 1.42], .02); }
  if (id === 'bow') { for (const k of [-1, 1]) put3(h, ball, c, r * .5 + k * .075, r * .98, r * .16, .08, .058, .035, 0, 0, k * .5); put3(h, ball, dim(c, .8), r * .5, r * .98, r * .2, .03); }
  if (id === 'flower') { put3(h, ring1, 0x6f9a4a, 0, r * .62, -r * .02, r * .92, r * .9, r * .8, Math.PI / 2 - .12); for (let i = 0; i < 9; i++) { const q = i * .698, x = Math.sin(q) * r * .93, z = Math.cos(q) * r * .9 - r * .02, y = r * .62 + Math.cos(q) * -.02; put3(h, ball, [c, 0xffffff, 0xffd86b][i % 3], x, y + .015, z, .042, .036, .042); put3(h, ball, i % 3 === 2 ? 0xffffff : 0xffc23c, x * 1.05, y + .035, z * 1.05, .018); } }
  if (id === 'beret') { put3(h, ball, c, r * .12, r * .98, -r * .06, r * .98, r * .32, r * .95, -.06, 0, -.16); put3(h, ball, c, r * .16, r * 1.3, -r * .06, .022, .04, .022); }
  if (id === 'leaf') { limb(h, 0x6f9a4a, [0, r * .95, 0], [.01, r * 1.4, 0], .013); for (const k of [-1, 1]) put3(h, ball, k > 0 ? 0x8cc45a : 0x74b04c, k * .075, r * 1.52, 0, .09, .03, .052, 0, 0, k * .4); }
  if (id === 'silk') { put3(h, disc1, 0x2c2836, 0, r * .82, -r * .06, r * 1.02, r * 1.02, .03, Math.PI / 2 - .1); put3(h, cyl1, 0x2c2836, 0, r * 1.3, -r * .1, r * .62, r * .95, r * .62, -.1); put3(h, cyl1, c, 0, r * .98, -r * .08, r * .64, r * .2, r * .64, -.1); }
  if (id === 'star') { for (const [x, y, s, k] of [[.5, .98, .075, 0], [.18, 1.16, .05, .4], [.78, .7, .045, -.3]]) for (let i = 0; i < 5; i++) { const q = i * 1.2566 + k; put3(h, ball, glow(0xffd84a), r * x + Math.sin(q) * s * .62, r * y + Math.cos(q) * s * .62, r * .32, s * (i % 2 ? .42 : .42), s * .55, s * .3, 0, 0, -q); } }
  if (id === 'hood') { put3(h, cyl1, 0x3a3f8a, 0, r * .5, -r * .02, r * 1.05, r * .17, r * 1.05, -.1); put3(h, cyl1, 0xe0b34a, 0, r * .6, r * 1.0, r * .2, r * .09, r * .2, Math.PI / 2 - .1); put3(h, ball, glow(0xffd98a), 0, r * .6, r * 1.06, r * .13, r * .17, r * .1); }
  if (id === 'flame') { put3(h, cyl1, 0xe0b34a, 0, r * .92, -r * .04, r * .66, r * .14, r * .66); for (let i = 0; i < 8; i++) { const q = i * .7854, x = Math.sin(q) * r * .62, z = Math.cos(q) * r * .62 - r * .04, k = i % 2 ? .8 : 1.15; put3(h, ball, glow(0xff7a2a), x, r * (1.02 + .22 * k), z, r * .13, r * .27 * k, r * .13); put3(h, ball, glow(0xffe49a), x * 1.07, r * (1.0 + .15 * k), z * 1.07, r * .08, r * .15 * k, r * .08); } }
  if (id === 'crown') { put3(h, cyl1, 0xf0b93a, 0, r * 1.02, -r * .04, r * .5, r * .26, r * .5); for (let i = 0; i < 6; i++) { const q = i * 1.047; put3(h, ball, 0xf0b93a, Math.sin(q) * r * .48, r * 1.24, Math.cos(q) * r * .48 - r * .04, r * .1, r * .2, r * .08); put3(h, ball, glow(i % 2 ? 0xff6f6f : 0x6fd0ff), Math.sin(q) * r * .52, r * 1.02, Math.cos(q) * r * .52 - r * .04, r * .06); } }
  const g = a.glass, yaw = .4, up = a.type === 'animal' ? .02 : -.12;
  if (g === 'glasses') { for (const k of [-1, 1]) put3(onFace(h, r * 1.05, k * yaw, up), ring1, 0x4a3a34, 0, 0, .02, .07, .07, .07); limb(h, 0x4a3a34, [-.035, r * Math.sin(up), r * 1.07], [.035, r * Math.sin(up), r * 1.07], .007); }
  if (g === 'mono') { const q = onFace(h, r * 1.05, yaw, up); put3(q, ring1, 0xe0b34a, 0, 0, .02, .072, .072, .08); limb(q, 0xe0b34a, [.07, -.02, .01], [.1, -.16, -.04], .005); }
  if (g === 'freckle') for (const k of [-1, 1]) for (const [x, y] of [[.5, -.32], [.62, -.27], [.6, -.39]]) put3(onFace(h, r * 1.0, k * x, y), ball, glow(0xb5694a), 0, 0, .004, .0095, .0095, .004);
  if (g === 'patch') { const q = onFace(h, r * 1.01, -.62, -.38); put3(q, pill(.022, .06), 0xf4d9a8, 0, 0, 0, 1, 1, .4, 0, 0, 1.1); put3(q, ball, 0xe0b880, 0, 0, .007, .013, .013, .005); }
}
function eyesOf(h, r, a, o) {
  const w = o.w, up = o.up, iris = EYES[a.eyec];
  if (a.eye === 'round' || a.eye === 'sleepy') face(h, r, { ...o, iris }); else face(h, r, { ...o, s: .001, blush: undefined });
  for (const k of [-1, 1]) {
    const e = onFace(h, r * 1.003, k * w, up);
    if (a.eye === 'dot') { put3(e, ball, glow(0x33222a), 0, 0, 0, .026, .036, .01); put3(e, ball, glow(0xffffff), .008, .012, .009, .008); }
    if (a.eye === 'smile') put3(e, arc, glow(0x33222a), 0, -.012, 0, .038, .032, .03);
    if (a.eye === 'sleepy') put3(e, ball, o.lid, 0, .042, .006, .05, .036, .016);
    if (a.eye === 'dot' || a.eye === 'smile') put3(onFace(h, r * .995, k * (w + .26), up - .24), ball, new T.MeshBasicMaterial({ color: 0xff8f86, transparent: true, opacity: .55, depthWrite: false }), 0, 0, 0, .045, .026, .008);
  }
  if ((a.eye === 'dot' || a.eye === 'smile') && o.mouth !== 0) put3(onFace(h, r * 1.002, 0, up - .3), arc, glow(0x9a4a44), 0, .012, 0, .03, .023, .02, 0, 0, Math.PI);
}
function humanHead(h, a) {
  const r = .27, skin = SKINS[a.skin], hair = HAIRC[a.hairc], st = a.hair, H = (...q) => put3(h, ball, hair, ...q);
  put3(h, ball, skin, 0, 0, 0, r * 1.05, r * .96, r * .98); for (const k of [-1, 1]) put3(h, ball, dim(skin, .95), k * r * 1.02, -.03, 0, .045, .055, .035);
  eyesOf(h, r * .985, a, { w: .4, up: -.12, s: 1.25, brow: hair, lid: skin });
  put3(h, shell, hair, 0, .02, -.02, r * 1.13, r * 1.08, r * 1.1, -.42); H(0, -.02, -.1, r * 1.05, r * .92, r * .86);
  const bang = (list, k = 1) => { for (const [y, u, s, z] of list) put3(onFace(h, r * 1.02, y, u), ball, hair, 0, -.03, 0, .066 * s * k, .1 * s, .035, 0, 0, z); };
  const side = (len, w = .045) => { for (const k of [-1, 1]) put3(onFace(h, r * 1.04, k * 1.12, -.05 - len * .6), ball, hair, 0, 0, 0, w, len, .035, 0, 0, k * .12); };
  if (st === 'short') { bang([[-.62, .4, 1, .5], [-.3, .47, 1.1, .25], [.05, .5, 1.05, -.1], [.36, .46, 1, -.35], [.68, .36, .95, -.6]]); side(.1); limb(h, hair, [0, .28, -.02], [.09, .37, -.05], .018); }
  if (st === 'bob') { bang([[-.6, .42, 1, .12], [-.3, .45, 1, .05], [0, .46, 1, 0], [.3, .45, 1, -.05], [.6, .42, 1, -.12]], 1.1); H(0, -.1, -.06, r * 1.16, r * .72, r * .9); side(.19, .07); }
  if (st === 'pony') { bang([[-.5, .5, 1.2, .6], [-.1, .56, 1.2, .5], [.35, .48, 1.1, -.4], [.68, .36, .9, -.6]]); side(.14); put3(h, ring3, 0xef6f5c, 0, .15, -.28, .05, .05, .06, .5); limb(h, hair, [0, .16, -.31], [.02, .06, -.45], .075); limb(h, hair, [.02, .06, -.45], [.03, -.14, -.46], .055); }
  if (st === 'twin') { bang([[-.62, .42, 1, .3], [-.3, .48, 1.05, .15], [.02, .5, 1.05, 0], [.33, .48, 1.05, -.15], [.64, .42, 1, -.3]]); for (const k of [-1, 1]) { put3(h, ring3, 0xef6f5c, k * .275, .1, -.08, .045, .045, .05, 0, Math.PI / 2); limb(h, hair, [k * .32, .08, -.09], [k * .38, -.08, -.08], .065); limb(h, hair, [k * .38, -.08, -.08], [k * .36, -.22, -.05], .045); } }
  if (st === 'spiky') { bang([[-.66, .44, 1.1, .8], [-.32, .56, 1.25, .5], [.04, .6, 1.2, .1], [.4, .54, 1.2, -.45], [.72, .42, 1, -.8]]); for (const [x, y, z, rx, rz] of [[0, .3, -.02, -.2, .1], [.13, .27, -.04, -.2, -.6], [-.13, .27, -.04, -.2, .7], [.07, .25, -.17, -.9, -.3], [-.08, .24, -.18, -.9, .3], [.23, .12, -.1, -.4, -1.2], [-.23, .12, -.1, -.4, 1.2], [0, .1, -.31, -1.6, 0]]) put3(h, cone1, hair, x, y, z, .08, .2, .07, rx, 0, rz); side(.09); }
  if (st === 'curly') { for (let i = 0; i < 26; i++) { const y = 1 - i / 25 * 1.25, q = i * 2.4, k = Math.sqrt(Math.max(0, 1 - y * y)), z = Math.cos(q) * k; if (z > .55 && y < .35) continue; H(Math.sin(q) * k * r * 1.1, y * r * 1.03 + .02, z * r * 1.05 - .03, .085 + (i % 3) * .01); } bang([[-.5, .5, .9, .2], [-.15, .56, .95, 0], [.2, .55, .95, 0], [.55, .48, .9, -.2]], 1.3); }
  if (st === 'long') { bang([[-.62, .4, 1.1, .35], [-.28, .5, 1.15, .2], [.36, .48, 1.15, -.25], [.68, .38, 1.1, -.4]]); side(.22, .055); put3(h, lathe('long', [[0, .3], [.2, .2], [.265, 0], [.27, -.2], [.23, -.36], [0, -.38]]), hair, 0, 0, -.1, 1, 1, .74); }
  headwear(h, r, a); return r;
}
function animalHead(h, a) {
  const r = .255, k0 = a.kind, [f, w, dk] = FUR[k0][a.fur]; put3(h, ball, k0 === 'sheep' ? w : f, 0, 0, 0, r * 1.1, r * .94, r * .95);
  for (const k of [-1, 1]) put3(h, ball, k0 === 'tanuki' || k0 === 'panda' ? dk : w, k * .13, k0 === 'panda' ? -.005 : -.055, .1, k0 === 'panda' ? .1 : .13, k0 === 'panda' ? .105 : .115, k0 === 'panda' ? .15 : .135, 0, 0, k0 === 'panda' ? -k * .4 : 0);
  if (k0 !== 'sheep') put3(h, ball, w, 0, -.075, .2, .085, .062, .1); put3(h, ball, glow(k0 === 'rabbit' || k0 === 'sheep' ? 0xd97f86 : 0x3a2430), 0, -.04, k0 === 'sheep' ? .25 : .295, .03, .022, .018);
  if (k0 === 'shiba') for (const k of [-1, 1]) put3(onFace(h, r * .98, k * .34, .44), ball, w, 0, 0, 0, .035, .024, .012);
  if (k0 === 'cat') for (const k of [-1, 1]) for (const y of [-.06, -.09]) limb(h, 0xffffff, [k * .12, y, .24], [k * .25, y * .8 + .01, .2], .005);
  eyesOf(h, r * .99, a, { w: .44, up: .04, s: 1.05, mouth: 0, lid: k0 === 'tanuki' || k0 === 'panda' ? dk : f }); put3(h, arc, glow(0x9a4a44), 0, -.095, k0 === 'sheep' ? .235 : .29, .022, .016, .02, 0, 0, Math.PI);
  for (const k of [-1, 1]) {
    if (k0 === 'rabbit') { put3(h, ball, f, k * .1, .4, -.04, .058, .22, .04, -.08, 0, -k * .14); put3(h, ball, dk, k * .1, .4, -.008, .032, .16, .022, -.08, 0, -k * .14); }
    else if (k0 === 'bear' || k0 === 'tanuki' || k0 === 'panda') { put3(h, ball, k0 === 'panda' ? dk : f, k * .2, .2, -.03, .085, .085, .05); put3(h, ball, k0 === 'bear' ? w : k0 === 'panda' ? dim(dk, .8) : dk, k * .2, .2, .005, .052, .052, .03); }
    else if (k0 === 'sheep') { put3(h, ball, w, k * .3, .03, -.02, .1, .05, .04, 0, 0, -k * .35); put3(h, ring3, 0xd8b98a, k * .25, .13, -.03, .055, .055, .07, 0, Math.PI / 2 - k * .3); }
    else { const s = k0 === 'shiba' ? .8 : 1; put3(h, cone1, f, k * .165, .28 - (1 - s) * .15, -.02, .1, .25 * s, .055, 0, 0, -k * .22); put3(h, cone1, k0 === 'fox' ? dk : k0 === 'shiba' ? w : 0xf2b9c4, k * .163, .265 - (1 - s) * .15, .018, .06, .17 * s, .03, 0, 0, -k * .22); }
  }
  if (k0 === 'sheep') for (let i = 0; i < 20; i++) { const y = 1 - i / 19 * 1.1, q = i * 2.4, c = Math.sqrt(Math.max(0, 1 - y * y)), z = Math.cos(q) * c; if (z > .35 && y < .5) continue; put3(h, ball, f, Math.sin(q) * c * r, y * r * .95 + .02, z * r * .9 - .03, .095); }
  headwear(h, r, a, 1); return r;
}
function tailOf(b, a) {
  const k = a.kind, [f, w, dk] = FUR[k][a.fur];
  if (k === 'fox') { put3(b, ball, f, -.05, .27, -.3, .11, .12, .2, .5); put3(b, ball, f, -.1, .39, -.46, .125, .15, .15, .4); put3(b, ball, w, -.12, .51, -.52, .085, .11, .09, .3); }
  else if (k === 'cat') { limb(b, f, [0, .2, -.17], [.06, .22, -.36], .035); limb(b, f, [.06, .22, -.36], [.1, .42, -.44], .035); }
  else if (k === 'tanuki') { put3(b, ball, f, 0, .24, -.28, .11, .11, .17, .3); put3(b, ball, dk, 0, .31, -.4, .08); }
  else if (k === 'shiba') { put3(b, ring3, f, 0, .36, -.25, .06, .06, .1, 0, Math.PI / 2); put3(b, ball, w, 0, .4, -.27, .04); }
  else put3(b, ball, k === 'panda' ? dk : k === 'bear' ? f : w, 0, .2, -.22, .07);
}
function heroMesh(q) { // q: 見た目の設定（AVA0 と同じ形）
  const a = { ...AVA0, ...(q || D.ava || {}) }, [g, b, arm] = rig(.37, .25, .13), an = a.type === 'animal', fur = FUR[a.kind][a.fur];
  outfit(g, b, arm, a, an ? fur[2] : SKINS[a.skin], an ? fur[0] : 0x6b5a4a); extras(b, a); if (an) tailOf(b, a); if (!q || q.lamp || q.lit) lantern(b, -.24, .2, .13, q?.lit ? light(q.lit).c1 : litColor());
  const h = grp(); h.position.set(0, .78, .01); b.add(h); g.head = h; an ? animalHead(h, a) : humanHead(h, a); return g;
}

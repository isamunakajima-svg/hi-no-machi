// ===== 建てるときの手ざわり：道具を振る、ひび割れる、砕ける、素材が袋に入る、歩いて建てる =====
const KIND = { a: 'soft', b: 'soft', z: 'soft', x: 'soft', r: 'soft', v: 'soft', y: 'water', g: 'wood', i: 'wood', h: 'wood', t: 'glass', u: 'glass' };
const kindOf = B => B.s === 'straw' ? 'soft' : KIND[B.c] || 'stone', propKind = p => PROP[p[0]] ? { wood: 'wood', stone: 'stone', wheat: 'soft' }[PROP[p[0]][1]] || 'deco' : 'deco';
const HARD = { soft: .3, water: .15, glass: .28, deco: .3, wood: .5, stone: .68 }, TOOL = { soft: 'shovel', water: 'shovel', wood: 'axe', deco: 'hammer', stone: 'pick', glass: 'pick' };
const FX = { list: [], shard: {}, mats: null, crack: null, hand: '' };

// ----- 素材ごとの音 -----
let NOISE = null;
function crunch(kind, big) {
  if (!D.snd || !AC) return; if (!NOISE) { NOISE = AC.createBuffer(1, AC.sampleRate * .3, AC.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const [f, q, len, vol] = { soft: [620, .8, .1, .2], water: [900, 2, .16, .14], wood: [980, 2.2, .07, .3], stone: [2300, 1.5, .06, .24], glass: [5200, 2, .09, .13], deco: [1500, 1, .06, .12], step: [430, .9, .05, .05] }[kind], s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(), t = AC.currentTime, L = len * (big ? 2.3 : 1);
  s.buffer = NOISE; s.playbackRate.value = .85 + Math.random() * .35; b.type = 'bandpass'; b.frequency.value = f * (big ? .75 : 1); b.Q.value = q; g.gain.setValueAtTime(vol * (big ? 1.5 : 1), t); g.gain.exponentialRampToValueAtTime(.0008, t + L); s.connect(b).connect(g).connect(AC.destination); s.start(t, Math.random() * .08, L + .02);
  if (kind === 'wood') beep(big ? 150 : 210, .07, 'triangle', .1, 110); if (kind === 'stone') beep(big ? 120 : 330, .05, 'square', .025, 90); if (kind === 'glass' && big) [1900, 2500, 3200].forEach((h, i) => beep(h, .16, 'sine', .035, h * .9, i * .035)); if (kind === 'water') beep(300, .12, 'sine', .05, 520);
}

// ----- かけらと、飛んでいく素材 -----
const fxMat = glowing => { FX.mats = FX.mats || [new T.MeshLambertMaterial({ map: ATL }), new T.MeshBasicMaterial({ map: ATL })]; return FX.mats[glowing ? 1 : 0]; };
function shardGeo(s) { // 模様の一部を切り取った小さなかけら
  const l = FX.shard[s] = FX.shard[s] || []; if (l.length < 5) { const g = new T.BoxGeometry(1, 1, 1), u = g.attributes.uv, x = Math.random() * .7, y = Math.random() * .7; for (let i = 0; i < u.count; i++) u.setXY(i, ...uvOf(s, x + u.getX(i) * .28, y + u.getY(i) * .28)); l.push(g); return g; } return l[Math.random() * 5 | 0];
}
const cellPos = c => new T.Vector3(BM.lot[0] + (c[0] + .5) * HB, (c[1] + .5) * HB + .03, BM.lot[1] + (c[2] + .5) * HB);
function floorAt(c) { for (let y = c[1] - 1; y >= -UD; y--) if (inLot(c[0], y, c[2]) && BM.a[cellI(c[0], y, c[2])]) return (y + 1) * HB + .03; return c[1] < 0 ? -UD * HB : .03; }
function shards(c, s, n, pow = 1, face) {
  const o = cellPos(c), lit = s === 'cryst' || s === 'shr', low = floorAt(c); if (calm) n = Math.ceil(n / 4); if (FX.list.length > 160) return;
  for (let i = 0; i < n; i++) { const m = new T.Mesh(shardGeo(s), fxMat(lit)), z = .05 + Math.random() * .075, r = () => (Math.random() - .5) * HB * .9; m.scale.setScalar(z); m.castShadow = !lit; m.position.set(o.x + r(), o.y + r(), o.z + r()); if (face) face.forEach((f, k) => { if (f) m.position.setComponent(k, o.getComponent(k) + f * (HB / 2 + .03)); }); m.rotation.set(Math.random() * 6, Math.random() * 6, 0); TS.add(m); const v = m.position.clone().sub(o).multiplyScalar(5 * pow); v.y += (1.2 + Math.random() * 1.8) * pow; FX.list.push({ k: 'shard', m, v, t: 0, end: .55 + Math.random() * .5, z, low, w: (Math.random() - .5) * 14 }); }
}
function dust(c, col = 0xf3e7cf, n = 7) { if (calm) return; const o = cellPos(c); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .4, m = new T.Mesh(G.ball, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .55, depthWrite: false })); m.position.set(o.x + Math.cos(a) * HB * .55, o.y - HB * .42, o.z + Math.sin(a) * HB * .55); m.scale.setScalar(.05); TS.add(m); FX.list.push({ k: 'dust', m, own: 1, t: 0, end: .38, v: new T.Vector3(Math.cos(a) * 1.1, .35, Math.sin(a) * 1.1) }); } }
const unit = {}; function unitBlock(id) { if (!unit[id]) { const a = new Uint8Array(HN * HN * HH); a[0] = id; const m = meshOf(a); m.children.forEach(o => { o.position.set(-HB / 2, -HB / 2, -HB / 2); }); unit[id] = m; } return unit[id].clone(); }
function flyIn(m, c, z) { // 砕けたあとに小さな素材がはねて、袋へ吸いこまれる
  const g = grp(); g.add(m); g.position.copy(cellPos(c)); g.scale.setScalar(z); TS.add(g); FX.list.push({ k: 'item', m: g, t: 0, end: 9, z, low: floorAt(c) + .14, v: new T.Vector3((Math.random() - .5) * 1.4, 3.1, (Math.random() - .5) * 1.4) });
}
function toHandPos() { const v = new T.Vector3(); me.hand.getWorldPosition(v); return v; }
function throwBlock(c, id, then) { const g = grp(); g.add(unitBlock(id)); g.position.copy(toHandPos()); g.scale.setScalar(.4); TS.add(g); FX.list.push({ k: 'throw', m: g, t: 0, end: calm ? .01 : .13, a: g.position.clone(), b: cellPos(c), then }); }
function popProp(p, then) { const g = grp(); g.add(propMesh(p, homeName($('bname').value))); g.position.set(BM.lot[0] + (p[1] + .5) * HB, p[2] * HB + .03, BM.lot[1] + (p[3] + .5) * HB); g.rotation.y = -p[4] * Math.PI / 2; TS.add(g); FX.list.push({ k: 'pop', m: g, prop: 1, t: 0, end: calm ? .01 : .3, then }); }
function fxStep(dt) {
  FX.list = FX.list.filter(q => {
    q.t += dt; const k = Math.min(1, q.t / q.end), m = q.m;
    if (q.k === 'shard') { q.v.y -= 15 * dt; m.position.addScaledVector(q.v, dt); m.rotation.x += q.w * dt; m.rotation.z += q.w * dt * .7; if (m.position.y < q.low + q.z / 2 && q.v.y < 0) { m.position.y = q.low + q.z / 2; q.v.y *= -.35; q.v.x *= .6; q.v.z *= .6; q.w *= .4; } m.scale.setScalar(q.z * (k > .7 ? (1 - k) / .3 : 1)); }
    if (q.k === 'dust') { m.position.addScaledVector(q.v, dt); m.scale.setScalar(.05 + k * .13); m.material.opacity = .55 * (1 - k); }
    if (q.k === 'throw') { m.position.lerpVectors(q.a, q.b, k); m.position.y += Math.sin(k * Math.PI) * .22; m.scale.setScalar(.4 + .62 * k); m.rotation.y = (1 - k) * 1.6; }
    if (q.k === 'pop') { const s = Math.sin(Math.min(1, k * 1.25) * Math.PI / 2); m.scale.set(1 + (1 - k) * .25 * Math.sin(k * 9), Math.max(.05, s + Math.sin(k * Math.PI) * .22), 1 + (1 - k) * .25 * Math.sin(k * 9)); }
    if (q.k === 'item') { // はねる→引き寄せられる
      m.rotation.y += dt * 5; if (q.t < .42) { q.v.y -= 13 * dt; m.position.addScaledVector(q.v, dt); if (m.position.y < q.low && q.v.y < 0) { m.position.y = q.low; q.v.y *= -.4; } } else { const to = me.position.clone(); to.y += .55; const d = to.distanceTo(m.position); m.position.lerp(to, Math.min(1, dt * (6 + (q.t - .42) * 34))); m.scale.setScalar(q.z * Math.min(1, .35 + d)); if (d < .28 || q.t > 1.6) { beep(620 + Math.random() * 160, .07, 'sine', .07, 1150); me.gulp = 1; bump(); q.end = 0; } }
    }
    if (q.t < q.end) return true; TS.remove(m); if (q.own) m.material.dispose(); if (q.prop) wipe(m); if (q.then) q.then(); return false;
  });
}
const bump = () => { const b = $('bpal').querySelector('.on small'); if (b && !calm) b.animate([{ transform: 'scale(1.5)' }, { transform: 'none' }], 180); };
function fxClear() { for (const q of FX.list) { TS.remove(q.m); if (q.own) q.m.material.dispose(); if (q.prop) wipe(q.m); } FX.list = []; if (FX.crack) TS.remove(FX.crack); if (FX.vm) TS.remove(FX.vm); }

// ----- ひび -----
const CRACK = [0, 1, 2, 3].map(n => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 32; let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 4 + n * 4; i++) { let x = 16 + (r() - .5) * 6, y = 16 + (r() - .5) * 6, a = r() * 6.283; for (let k = 0; k < 5 + n * 4; k++) { g.fillStyle = '#1c1018c8'; g.fillRect(x | 0, y | 0, 1 + (r() > .6), 1 + (r() > .6)); g.fillStyle = '#ffffff40'; g.fillRect((x | 0) + 1, (y | 0) + 1, 1, 1); a += (r() - .5) * 1.3; x += Math.cos(a) * 1.5; y += Math.sin(a) * 1.5; } } const t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; t.minFilter = T.LinearFilter; t.generateMipmaps = false; t.colorSpace = T.SRGBColorSpace; return t; });
function crackAt(c, k) { if (!FX.crack) { FX.crack = new T.Mesh(new T.BoxGeometry(HB * 1.012, HB * 1.012, HB * 1.012), new T.MeshBasicMaterial({ map: CRACK[0], transparent: true, depthWrite: false })); FX.crack.renderOrder = 5; } const m = FX.crack; if (k < 0) { TS.remove(m); return; } m.position.copy(cellPos(c)); m.material.map = CRACK[Math.min(3, k * 4 | 0)]; TS.add(m); }

// ----- 手に持つ物と、腕の動き -----
function toolMesh(k) {
  const g = grp(), W = 0x9a6a3e, S1 = 0xb9c3cc, S2 = 0x8e9aa6; add(g, 'cyl', W, .3, 0, 0, .026, .62, .026, 0, 0, Math.PI / 2);
  if (k === 'pick') { add(g, 'box', S2, .58, 0, 0, .1, .1, .1); for (const s of [-1, 1]) { add(g, 'box', S1, .57, s * .1, 0, .08, .13, .07, 0, 0, s * .18); add(g, 'cone', S1, .53, s * .22, 0, .045, .15, .045, 0, 0, s > 0 ? .4 : Math.PI - .4); } }
  if (k === 'axe') { add(g, 'box', S2, .55, -.03, 0, .13, .1, .07); add(g, 'box', S1, .55, -.14, 0, .2, .13, .045); add(g, 'box', 0xe6edf2, .55, -.21, 0, .23, .03, .025); }
  if (k === 'shovel') { add(g, 'box', S1, .68, 0, 0, .2, .17, .03); add(g, 'cone', S1, .82, 0, 0, .085, .1, .016, 0, 0, -Math.PI / 2); }
  if (k === 'hammer') { add(g, 'cyl', 0xc99a62, .58, 0, 0, .09, .28, .09); for (const s of [-1, 1]) add(g, 'cyl', 0x7a4f32, .58, s * .12, 0, .096, .03, .096); }
  g.traverse(o => { o.castShadow = true; }); return g;
}
function hold(k) { if (FX.hand === k && me.hand.children.length) return; FX.hand = k; me.hand.clear(); if (k[0] === '#') { const m = unitBlock(+k.slice(1)); m.scale.setScalar(.42); m.position.set(.1, -.02, 0); me.hand.add(m); } else me.hand.add(toolMesh(k)); }
const holdSel = () => { const s = BM.sel; hold(BM.mode === 'del' ? 'pick' : s[1] === ':' ? 'hammer' : `#${BID.get(s)}`); };
const swing = (len = .3) => { me.sw = 0; me.swl = len; };
function armStep(dt) { // 振り上げて、勢いよく下ろす
  let r = 0, lean = 0; if (me.sw !== undefined && me.sw < 1) { me.sw = Math.min(1, me.sw + dt / me.swl); const q = me.sw; r = q < .3 ? -1.15 * (q / .3) : q < .55 ? -1.15 + 1.95 * ((q - .3) / .25) : .8 * (1 - (q - .55) / .45); lean = q > .3 && q < .8 ? Math.sin((q - .3) / .5 * Math.PI) * .16 : 0; } me.arm.rotation.x = r; me.body.rotation.x = lean;
  me.gulp = Math.max(0, (me.gulp || 0) - dt * 5); me.body.scale.x = me.body.scale.z = 1 + Math.sin(me.gulp * Math.PI) * .07;
}

// ----- 歩く・とぶ -----
const walkB = () => BM.view === 'walk';
function freeStand() { const p = me.position; for (let y = p.y; y < HH * HB + 1; y += HB) { const g = groundAt(p.x, p.z, y); if (g !== null) { if (g > p.y) p.y = g; return; } } p.set(BM.lot[0] + 4, 0, BM.lot[1] + 8.6); }
function jump() { if (walkB() && me.air < .12) { me.vy = 5.6; me.air = 1; beep(260, .1, 'sine', .04, 480); } }
function walkStep(dt, t) {
  const p = me.position; let vx = 0, vz = 0; if (keys.size) { const d = keyDir(); if (d >= 0) [vx, vz] = DIRS[d]; } else if (STK.on) { vx = STK.x; vz = STK.y; }
  const l = Math.min(1, Math.hypot(vx, vz)), run = l > .01; if (run) { const s = Math.sin(BM.yaw), c = Math.cos(BM.yaw), q = Math.hypot(vx, vz), wx = (vx * c + vz * s) / q, wz = (-vx * s + vz * c) / q, sp = 3.3 * dt * (keys.size ? 1 : .3 + .7 * l), ox = p.x, oz = p.z; p.x += wx * sp; p.z += wz * sp; hillMove(p, ox, oz); { const e = HM.deep != null ? 2 : 0; p.x = Math.min(BM.lot[0] + 11 + e, Math.max(BM.lot[0] - 3 - e, p.x)); p.z = Math.min(BM.lot[1] + 11 + e, Math.max(BM.lot[1] - 3 - e, p.z)); } if (!BM.dig) me.ang = Math.atan2(wx, wz); }
  const g = groundAt(p.x, p.z, p.y); me.vy = (me.vy || 0) - 17 * dt; if (g === null) { me.vy = 0; freeStand(); } else if (p.y + me.vy * dt <= g || g > p.y) { if (me.vy < -4) { crunch('step'); me.gulp = .8; } p.y += g > p.y ? Math.min(g - p.y, dt * 6) : g - p.y; me.vy = 0; me.air = 0; } else { me.air = (me.air || 0) + dt; const L = lotUnder(p.x, p.z); if (me.vy > 0 && L && solidAt(L[0], Math.floor((p.x - L[1]) / HB), Math.floor((p.y + 1.35) / HB), Math.floor((p.z - L[2]) / HB))) me.vy = 0; p.y += me.vy * dt; }
  poseStep(run, dt, t, true); if (run && !me.air) { const f = Math.floor(t * 13 / Math.PI); if (f !== me.foot) { me.foot = f; crunch('step'); } }
}
function poseStep(on, dt, t) { turnTo(me, dt); const w = me.air ? .7 : on ? Math.sin(t * 13) * .8 : 0; me.legs[0].rotation.x = w; me.legs[1].rotation.x = -w; me.body.position.y = on && !me.air ? Math.abs(Math.sin(t * 13)) * .06 : 0; me.body.scale.y = 1 + (on ? 0 : Math.sin(t * 2.6) * .015) - Math.sin((me.gulp || 0) * Math.PI) * .06; }
function hopTo(c) { // 上から見ているときは、置く場所のそばへ跳んでいく
  if (BM.cut <= 0) { const o = cellPos(c), a = BM.yaw + .9; BM.hop = { a: me.position.clone(), b: new T.Vector3(o.x + Math.sin(a) * 1.05, BM.cut * HB + .03, o.z + Math.cos(a) * 1.05), t: 0 }; return; }
  const o = cellPos(c), p = me.position, lim = BM.cut >= HH ? HH * HB : BM.cut * HB - .5; if (Math.hypot(p.x - o.x, p.z - o.z) < 1.5 && Math.hypot(p.x - o.x, p.z - o.z) > .55 && Math.abs(p.y - o.y) < 1.2 && groundAt(p.x, p.z, p.y) !== null) return; let b = null, bs = 1e9;
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, x = o.x + Math.cos(a) * 1.05, z = o.z + Math.sin(a) * 1.05; for (const y of [lim, o.y]) { const g = groundAt(x, z, y); if (g === null) continue; const s = Math.abs(g - o.y + .2) * 1.6 + Math.hypot(x - p.x, z - p.z) * .3 + (Math.cos(a) * Math.sin(BM.yaw) + Math.sin(a) * Math.cos(BM.yaw)) * .35; if (s < bs) { bs = s; b = new T.Vector3(x, g, z); } } } if (b) BM.hop = { a: p.clone(), b, t: 0 };
}
function hopStep(dt, t) { const h = BM.hop, p = me.position; if (h) { h.t = Math.min(1, h.t + dt / .24); p.lerpVectors(h.a, h.b, h.t); p.y += Math.sin(h.t * Math.PI) * .55; me.air = 1; if (h.t >= 1) { BM.hop = null; me.air = 0; crunch('step'); } } poseStep(false, dt, t); }
const faceTo = c => { const o = cellPos(c), p = me.position; if (Math.hypot(o.x - p.x, o.z - p.z) > .2) me.ang = Math.atan2(o.x - p.x, o.z - p.z); };
const REACH = 4.4, farFrom = c => walkB() && cellPos(c).distanceTo(me.position.clone().setY(me.position.y + .6)) > REACH;
const onMe = c => { const p = me.position, o = cellPos(c), k = c[1] - Math.round(p.y / HB); return walkB() && k > 0 && k < 3 && Math.abs(o.x - p.x) < HB / 2 + .2 && Math.abs(o.z - p.z) < HB / 2 + .2; };
function walkCam(dt) { // 後ろからついていく。屋根の下で見下ろすときは上を切り、低く見るときは目の高さへ寄る
  const p = me.position, h = BM.look, s = Math.sin(BM.yaw), c0 = Math.cos(BM.yaw); BM.ly = BM.ly === undefined ? p.y : BM.ly + (p.y - BM.ly) * Math.min(1, dt * 9); const cp = Math.cos(BM.wp), d = new T.Vector3(s * cp, Math.sin(BM.wp), c0 * cp), cut = BM.wp > .32 && (isUnder() || (BM.inH = inHouse(lotUnder(p.x, p.z) || [HM.view.get(BM.i), ...BM.lot], BM.inH))); let far = BM.wd;
  if (!cut) for (let r = .3; r < BM.wd; r += .12) { const x = p.x + d.x * r, y = BM.ly + 1.2 + d.y * r, z = p.z + d.z * r; const L = lotUnder(x, z); if (!L && y < .22) { far = r - .12; break; } if (L) { const c = [Math.floor((x - L[1]) / HB), Math.floor((y - .15) / HB), Math.floor((z - L[2]) / HB)]; if (solidAt(L[0], ...c)) { far = r - .2; break; } } }
  far = Math.max(.12, far); BM.wn = BM.wn === undefined || far < BM.wn ? far : BM.wn + (far - BM.wn) * Math.min(1, dt * 5); const near1 = BM.wn < 1.7, side = near1 ? 0 : Math.min(.45, BM.wn * .06); h.set(p.x + c0 * side, BM.ly + (near1 ? 1.2 : .95), p.z - s * side); cam.position.copy(h).addScaledVector(d, near1 ? .12 : BM.wn); cam.lookAt(h); me.visible = !near1;
  const un = isUnder(); if (!me.air || !cut || un) BM.vis = cut ? Math.round((p.y + 1.5) / HB) : HH; const vt = cut && !un ? BM.vis : HH; if (BM.vt !== vt) { BM.vt = vt; redrawLot(); } clipP.constant = BM.vis * HB + .03; const v = HM.view.get(BM.i), want = cut && un ? clipP : null; if (v.clip !== want || v.wc !== want) { v.clip = v.wc = want; for (const m of v.mats) { m.clippingPlanes = want ? [want] : null; m.needsUpdate = true; } }
  const g = FX.vm = FX.vm || grp(); if (near1) { // 目の高さのときは、手に持った物だけが見える
    if (g.k !== FX.hand) { g.k = FX.hand; g.clear(); const m = FX.hand[0] === '#' ? unitBlock(+FX.hand.slice(1)) : toolMesh(FX.hand); if (FX.hand[0] === '#') m.scale.setScalar(.5); else m.rotation.set(0, Math.PI / 2 + .5, .9); g.add(m); } const q = me.arm.rotation.x; g.position.set(.3, -.2 - Math.max(0, q) * .1, -.85 - Math.max(0, q) * .25).applyMatrix4(cam.matrixWorld); g.quaternion.copy(cam.quaternion).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -q * .9)); TS.add(g); } else TS.remove(g);
}

// ----- こわす：押しているあいだ、ひびが広がる -----
function digAt(cx, cy, auto) {
  const h = hit(cx, cy); if (!h) { if (!auto) digStop(); return false; } const k = h.c.join(); if (BM.dig?.k === k) return true; if (h.c[1] < 0 && !lotOk(h.c)) { if (BM.mode === 'del') hint(WHY.dig, 1); if (!auto) digStop(); return false; } if (farFrom(h.c)) { hint(WHY.far, 1); digStop(); return false; }
  const v = BM.a[cellI(...h.c)], p = v ? null : BM.p[h.prop], kind = v ? kindOf(BDEF[v]) : propKind(p); if (p?.[0] === 'case' && p[5].length) hint('中の物は、壊しても「しまってある物」に戻ります'); BM.dig = { k, c: h.c, f: h.f, t: 0, n: 0, kind, v, p, need: HARD[kind], s: v ? BDEF[v].s : kind === 'stone' ? BDEF[BID.get('k')].s : kind === 'soft' ? 'straw' : BDEF[BID.get('g')].s, auto }; if (!walkB()) hopTo(h.c); faceTo(h.c); hold(TOOL[kind]); mark(h.c, h.c); return true;
}
function digStop() { if (!BM.dig) { if (BM.on) holdSel(); return; } BM.dig = null; crackAt(null, -1); BM.mark.visible = false; if (BM.on) holdSel(); }
function digStep(dt) {
  const g = BM.dig; if (!g || BM.hop) return; g.t += dt; const hits = Math.floor(g.t / .23) + 1; if (hits > g.n) { g.n = hits; swing(.26); setTimeout(() => { if (BM.dig === g) { crunch(g.kind); if (g.kind !== 'deco') shards(g.c, g.s, 3, .55, g.f); } }, 110); }
  if (g.v) crackAt(g.c, g.t / g.need); if (g.t < g.need) return;
  const c = g.c, p = g.p; BM.dig = null; crackAt(null, -1); BM.mark.visible = false; snapU(); if (!delAt(c)) { BM.undo.pop(); return; } crunch(g.kind, true); if (g.kind !== 'deco') shards(c, g.s, 16); dust(c, g.kind === 'deco' ? 0xffe08a : 0xf3e7cf, 6); if (navigator.vibrate && coarse()) try { navigator.vibrate(12); } catch (e) {} BM.shake = calm ? 0 : .05; if (p) flyIn(propMesh(p, ''), c, .4); else { const m = unitBlock(g.v); flyIn(m, c, .42); } done(1, '', true, true); if (g.auto && BM.on) holdSel();
}

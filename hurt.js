// ===== 長い夜の、こわさと被害：逃げる街の人、素早いかげ、壊れる建物と修理 =====
const BLD = [ // 灯台と同じ順番。消えた灯台のそばの建物がねらわれる [名前, 場所, 向き, 大きさ, 家かどうか]
  { n: '工務店', x: -8, z: 3.3, r: .75, s: 1, h: 1, w: 'gen' }, { n: '台所', x: -7.6, z: -2.3, r: .5, s: 1.05, h: 1 }, { n: '掲示板', x: -2.3, z: -1.7, r: .35, s: .55 }, { n: '倉庫', x: 5.6, z: -4.1, r: -.5, s: 1, h: 1, w: 'sora' },
  { n: 'みんなの棚', x: 2.1, z: -2.2, r: -.25, s: .6 }, { n: 'よろず屋', x: 3.2, z: 6.4, r: Math.PI + .3, s: .85, h: 1, w: 'toto' }, { n: 'ハルの家', x: -3.6, z: 6.6, r: Math.PI - .3, s: .8, h: 1, w: 'haru' }, { n: 'ミナの家', x: -5.4, z: 9.2, r: .12, s: .9, h: 1 }];
const HLV = ['', '少し壊れた', '壊れた', 'ひどく壊れた'], HCOST = [0, 50, 120, 240], HR = { m: {}, sig: '', g: [] };
const hurtOn = b => { const v = HR.m[b]; return v && v.l > 0 && !v.f ? v : null; }, hurtList = () => BLD.map((_, b) => [b, hurtOn(b)]).filter(([, v]) => v), fixing = b => D.pend.find(q => q.o === 'm' && q.k === String(b));

// ----- 傷の記録 -----
function hurtTell(l, id) { l.forEach((h, b) => { if (!h) return; if (SH.state === 'on') ask({ o: 'x', k: String(b), n: h, s: id }); else { D.hurt = { ...D.hurt, [b]: { l: Math.max(h, D.hurt?.[b]?.l || 0), i: id } }; } }); if (SH.state !== 'on') { HR.m = { ...D.hurt }; save(); } }
function onHurt(s) {
  const m = {}; for (const d of s.docs) { const b = /^b([0-7])$/.exec(d.id)?.[1], x = d.data(); if (b === undefined || !x || !idOk(x.i)) continue; m[b] = { l: num(Math.floor(x.l), 0, 3, 0), i: x.i, f: x.f && typeof x.f === 'object' ? { n: cleanName(x.f.n), p: String(x.f.p), i: String(x.f.i) } : null }; }
  const old = HR.m; HR.m = m; const done = new Set();
  for (const q of D.pend) { const v = m[q.k]; if (q.o === 'x' && v && v.i === q.s) done.add(q.i); if (q.o === 'm' && (!v || v.i !== q.s || v.f)) { done.add(q.i); if (v?.f?.i === q.i) mended(+q.k); else { D.amb = (D.amb || 0) + (q.y || 0); say(`${BLD[q.k].n}は、ひと足先に${v?.f ? v.f.n + 'が直して' : '直って'}いた。代金は返ってきた`); } } }
  D.pend = D.pend.filter(q => !done.has(q.i)); save(); for (const b in m) if (m[b].f && old[b] && !old[b].f && m[b].f.p !== D.pid && !S) say(`${m[b].f.n}が、${BLD[b].n}を直してくれた！`, 'good');
  const sig = hurtList().map(([b, v]) => b + v.l).join(); if (sig !== HR.sig) { HR.sig = sig; if (!S && !MK.on && !BM.on && !NG.on && !HM.on && me) { buildTown(); townHud(); } } redraw();
}
function mended(b) { D.fix = (D.fix || 0) + 1; life('help', 5); const w = BLD[b].w ? FOLK[BLD[b].w].n : 'みんな'; [0, .14, .28].forEach(d => beep(190, .08, 'square', .07, 90, d)); setTimeout(() => SFX.lv(), 450); puff(BLD[b].x, BLD[b].z, 0xf4e3c1, 26, 1); say(`${BLD[b].n}を直した！ ${w}「ありがとう。前より丈夫になったよ」`, 'good'); spark('build', `長い夜に壊された${BLD[b].n}を直した`); }
function hurtCard(all) {
  const l = hurtList(); if (!l.length) return all ? '<p>壊れた建物は、もうありません。</p>' : ''; return `<h3>壊れた建物</h3><p class="how">長い夜に、かげに壊されました。誰が直してもかまいません。直した人の名前が、街のみんなに伝わります。</p><div class="list">${l.map(([b, v]) => { const c = HCOST[v.l], w = fixing(b); return `<button class="it" data-hx="fix" data-b="${b}"${w || (D.amb || 0) < c ? ' disabled' : ''}><span>${BLD[b].n}<small>${HLV[v.l]}。${w ? '直しています…' : (D.amb || 0) < c ? '代金が足りない' : '押すと直す'}</small></span>${amb(c)}</button>`; }).join('')}</div>`;
}
VS.fix = () => { sheet(`${head('建物を直す')}<div class="purse">${amb(D.amb || 0)}</div>${hurtCard(true)}`); SH.view = 'fix'; };
$('sheet').addEventListener('click', e => { const b = e.target.closest('[data-hx]'), q = b?.dataset; if (!b || b.disabled || S) return; if (q.hx === 'list') return VS.fix(); const i = +q.b, v = hurtOn(i); if (!v || fixing(i) || (D.amb || 0) < HCOST[v.l]) return; const c = HCOST[v.l]; D.amb -= c;
  if (SH.state === 'on') ask({ o: 'm', k: String(i), s: v.i, y: c }); else { delete HR.m[i]; D.hurt = { ...HR.m }; save(); buildTown(); mended(i); } townHud(); redraw(); });
HR.m = SH.state === 'on' ? {} : { ...(D.hurt || {}) };

function hurtPut() { // 壊れた建物の見た目。板を打ちつけた跡、屋根の穴、がれき、かげの爪あと
  for (const [b, v] of hurtList()) {
    const B = BLD[b], g = grp(); g.position.set(B.x, 0, B.z); g.rotation.y = B.r; g.scale.setScalar(B.s); TS.add(g); const l = v.l, soot = 0x3a3040;
    if (B.h) {
      for (const f of [1, -1]) { for (let i = 0; i < 3; i++) add(g, 'box', soot, -.25 + i * .17, 1.12, f * .905, .05, .62, .03, 0, 0, .35); add(g, 'box', 0xb98450, .42, .95, f * 1, .98, .13, .05, 0, 0, .5); add(g, 'box', 0xa9743f, .42, .95, f * 1.03, .98, .13, .05, 0, 0, -.45); }
      if (l > 1) for (const f of [1, -1]) { add(g, 'box', 0x1c1420, -.45, 2.05, f * .57, .72, .06, .62, f * .69); add(g, 'box', 0xa9743f, -.5, 2.1, f * .62, .95, .07, .13, f * .69, .3); add(g, 'box', 0x7a4f32, -.2, 2.12, f * .55, .1, .06, .8, f * .69); }
      if (l > 2) for (const f of [1, -1]) { add(g, 'box', 0x1c1420, .7, 1.75, f * .86, .62, .06, .5, f * .69); add(g, 'box', soot, .02, .45, f * .9, 1.7, .5, .02); }
    } else { for (let i = 0; i < 3; i++) add(g, 'box', soot, -.4 + i * .3, 1.6, .55, .07, 1, .04, 0, 0, .35); add(g, 'box', 0xb98450, .1, 1.7, .62, 2.1, .16, .06, 0, 0, .35); if (l > 1) add(g, 'box', 0xa9743f, 0, 1.6, .66, 2.1, .16, .06, 0, 0, -.4); }
    for (let i = 0; i < 3 + l * 3; i++) { const a = i * 2.4 + b, r = 1.35 + (i % 3) * .22; i % 2 ? add(g, 'box', i % 4 === 1 ? 0xa9743f : 0x7a4f32, Math.cos(a) * r, .07, Math.sin(a) * r, .55, .08, .13, 0, a * 1.7, .1) : add(g, 'rock', 0x9c9484, Math.cos(a) * r, .09, Math.sin(a) * r, .15, .12, .14, 0, a); }
    const s = sign('こわれている', B.x, (B.h ? 1.4 : 1.3), B.z); s.scale.multiplyScalar(.66); s.material.color.set(0xffb3a0);
  }
}

// ----- 街の人は、家へ逃げこむ -----
const doorOf = B => [B.x + Math.sin(B.r) * 1.3 * B.s, B.z + Math.cos(B.r) * 1.3 * B.s], houseOf = id => BLD.find(b => b.w === id);
const CRY = { gen: 'かげだ！ みんな、家に入れ！', haru: 'きゃあっ！', toto: '店じまいニャ！ 急ぐニャ！', sora: '戸をしめて、灯を消さないで！', mina: 'わたしは祠を守る。灯台は頼んだよ！' };
function folkFlee(T) { for (const g of folk) { g.nf = T > 9 && g.who !== 'mina' ? 2 : 0; g.nw = .5 + Math.random() * 1.1; if (g.nf === 2) { g.visible = g.tag.visible = false; } } if (T <= 9) ['gen', 'haru', 'mina'].forEach((w, i) => setTimeout(() => { if (NG.on) say(`${FOLK[w].n}「${CRY[w]}」`); }, Math.max(0, 900 + i * 1700 - T * 1e3))); }
function folkNight(g, dt, t, step) {
  if (g.nf === undefined) { g.nf = g.who === 'mina' ? 0 : 2; g.nw = 0; if (g.nf === 2) g.visible = g.tag.visible = false; } if (g.nf === 2) return; const f = FOLK[g.who]; let on = false;
  if ((g.nw -= dt) < 0 && !g.nf) { const [x, z] = g.who === 'mina' ? [SHRINE[0] + 1.5, SHRINE[1] + .9] : doorOf(houseOf(g.who)), dx = x - g.position.x, dz = z - g.position.z, d = Math.hypot(dx, dz), v = 4.4 * dt; if (d < v + .05) { if (g.who === 'mina') { g.nf = 1; g.ang = .6; } else { g.nf = 2; g.visible = g.tag.visible = false; beep(140, .12, 'square', .06, 80); return; } } else { on = true; g.position.x += dx / d * v; g.position.z += dz / d * v; g.ang = Math.atan2(dx, dz); } }
  else if (!g.nf) g.position.y = calm ? 0 : Math.max(0, Math.sin(g.nw * 9)) * .16; // びくっとして
  if (on || g.nf) g.position.y = 0; step(g, on); if (on && !calm) g.body.rotation.x = .22; else g.body.rotation.x = 0; g.tag.position.set(g.position.x, 1.85 * (f.s || 1), g.position.z); g.tag.visible = true;
}
const folkBack = () => { $('dread').style.opacity = 0; };
function folkOut() { for (const g of folk) { const B = houseOf(g.who); if (!B) continue; const [x, z] = doorOf(B), f = FOLK[g.who]; g.position.set(x, 0, z); g.to.set(f.x, 0, f.z); g.wait = -1; } }

// ----- かげ：灯を食べに来る、頭巾のおばけ。ふだんは眠そうな目、近づくと目をつり上げて口をあける -----
let hoodG = null;
function shadowMesh(s) {
  hoodG = hoodG || new T.LatheGeometry([[.02, 1.62], [.1, 1.42], [.24, 1.2], [.37, .95], [.43, .7], [.42, .42], [.5, .16], [.4, .04]].map(([x, y]) => new T.Vector2(x, y)), 10); const o = grp(), k = new T.MeshLambertMaterial({ color: 0x1a2140, emissive: 0x090c1e, flatShading: true, side: T.DoubleSide }), eye = glow(s.big ? 0xff7a4a : 0xffe08a), b = o.b = grp(); o.add(b);
  const h = new T.Mesh(hoodG, k); b.add(h); limb(b, k, [0, 1.5, 0], [.05, 1.74, -.2], .07); limb(b, k, [.05, 1.74, -.2], [.12, 1.62, -.42], .045); for (let i = 0; i < 7; i++) { const a = i * .9; add(b, 'cone', k, Math.cos(a) * .37, .1, Math.sin(a) * .37, .14, .34, .12, Math.PI, a); }
  o.eyes = [-1, 1].map(x => { const e = grp(); e.position.set(x * .16, .92, .36); b.add(e); add(e, 'ball', eye, 0, 0, 0, .085, .06, .04); add(e, 'ball', glow(0x140c18), 0, 0, .035, .022, .05, .02); add(e, 'box', k, 0, .062, .03, .22, .07, .05, 0, 0, x * .12); return e; });
  o.mouth = grp(); o.mouth.position.set(0, .7, .4); b.add(o.mouth); add(o.mouth, 'ball', glow(0xff8a3a), 0, 0, 0, .15, .13, .05); add(o.mouth, 'ball', glow(0xffd98a), 0, -.03, .02, .08, .06, .04); for (const x of [-.07, .07]) add(o.mouth, 'cone', k, x, .08, .05, .035, .08, .02, Math.PI);
  o.arms = [-1, 1].map(x => { const a = grp(); a.position.set(x * .36, .78, .05); b.add(a); limb(a, k, [0, 0, 0], [x * .14, -.12, .26], .06); limb(a, k, [x * .14, -.12, .26], [x * .06, .02, .52], .045); for (const c of [-1, 0, 1]) limb(a, k, [x * .06, .02, .52], [x * .06 + c * .07, .05, .66], .018); return a; });
  halo(o, s.big ? 0x5a4aff : 0x3f6aff, 0, .8, -.25, s.big ? 3 : 2.5); o.children.at(-1).material.opacity *= .7; o.traverse(m => { m.castShadow = m.receiveShadow = false; }); o.scale.setScalar(s.s); o.px = o.pz = null; o.go = 0; return o;
}
function shadowMove(o, s, st, x, z, q, dt, t) { // 走る・貼りつく・建物をたたく。戻り値は、今いる場所
  const bz = NG.bz[s.b], B = BLD[s.b], dark = q >= 1 && st.lv[s.b] <= 0; o.go = Math.max(0, Math.min(1, o.go + (dark ? dt * 1.4 : -dt * 2)));
  if (o.go > 0) { const a = Math.atan2(bz.z - B.z, bz.x - B.x) + ((s.j % 5) - 2) * .45, r = (B.h ? 1.55 : 1) * B.s + .2, u = o.go * o.go * (3 - 2 * o.go); x += (B.x + Math.cos(a) * r - x) * u; z += (B.z + Math.sin(a) * r - z) * u; }
  const dx = o.px === null ? 0 : x - o.px, dz = o.px === null ? 0 : z - o.pz, v = dt ? Math.hypot(dx, dz) / dt : 0; o.px = x; o.pz = z; const p = me.position, dp = Math.hypot(p.x - x, p.z - z), mad = dp < 3.4 || q >= 1, tx = dark ? B.x : dp < 3 ? p.x : bz.x, tz = dark ? B.z : dp < 3 ? p.z : bz.z;
  let d = Math.atan2(tx - x, tz - z) - o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); o.rotation.y += d * Math.min(1, dt * 9); const run = Math.min(1, v / 5), hit = dark && o.go >= 1 ? Math.max(0, Math.sin(t * 9 + s.j * 1.7)) : 0;
  o.position.set(x, .12 + (calm ? 0 : Math.abs(Math.sin(t * 5 + s.j)) * .1), z); o.b.rotation.x += ((run * .55 + hit * .4 - (v < .3 && !mad ? .06 : 0)) - o.b.rotation.x) * Math.min(1, dt * 12); o.b.scale.set(1 - run * .14, 1 + run * .16, 1 + run * .3); o.b.position.z = hit * .3;
  const m = o.md = (o.md || 0) + ((mad ? 1 : 0) - (o.md || 0)) * Math.min(1, dt * 7); o.mouth.scale.set(1, Math.max(.02, m * (1 + (calm ? 0 : Math.sin(t * 12 + s.j) * .22))), 1); o.mouth.visible = m > .08; o.eyes.forEach((e, i) => { e.scale.set(1 + m * .45, .5 + m * 1, 1); e.rotation.z = (i ? 1 : -1) * m * .42; }); o.arms.forEach((a, i) => { a.rotation.x = -.2 - m * .5 - hit * 1.1 * (i === (Math.floor(t * 1.5) & 1) ? 1 : .4) + (calm ? 0 : Math.sin(t * 6 + s.j + i * 3) * .12); });
  return [x, z];
}
const WSAY = ['来る。……足音がしない', 'さっきより多い。気をつけて！', '最後の波だ！ 夜明けまで、しのげ！'];
function nightDread(st, T, T0, dt, t, p) { // 波の知らせ、鼓動、建物が襲われる様子
  if (T0 >= NLEN) { $('dread').style.opacity = 0; return; } const w = WAVES.findLastIndex(([a]) => T0 >= a - 4); if (w > NG.wave) { NG.wave = w; say(`${FOLK.mina.n}「${WSAY[w]}」`, w === 2 ? 'bad' : ''); [98, 92, 82].forEach((f, i) => beep(f, .7, 'sawtooth', .05, f * .8, i * .22)); if (BIG.length && w) beep(62, 1.4, 'sine', .16, 48, .5); }
  const low = st.lv.filter(v => v < 22).length, on = st.lv.map((v, b) => v <= 0 && NG.sh.some((s, j) => s.b === b && NG.sm[j]?.visible && NG.sm[j].go >= 1)), n = on.filter(Boolean).length; NG.hb = (NG.hb ?? 1) - dt * (.8 + low * .22 + w * .15); if (NG.hb < 0 && T0 > 2) { NG.hb = 1; beep(58, .13, 'sine', .13, 44); beep(52, .15, 'sine', .1, 40, .17); }
  $('dread').style.opacity = n ? calm ? .3 : .28 + Math.abs(Math.sin(t * 5)) * .26 : 0;
  on.forEach((a, b) => { if (!a) return; const B = BLD[b]; NG.hit3[b] = (NG.hit3[b] || 0) - dt; if (NG.hit3[b] < 0) { NG.hit3[b] = .7; if (Math.hypot(B.x - p.x, B.z - p.z) < 9) { beep(95, .1, 'square', .07, 50); puff(B.x + (Math.random() - .5) * 1.6, B.z + (Math.random() - .2) * 1.4, 0xc9a06a, 5, 1); if (!calm) camT.x += (Math.random() - .5) * .12; } } const k = 'b' + b; if (!NG.said[k] && T > (NG.said.at || 0)) { NG.said.at = T + 4; NG.said[k] = 1; say(B.w && B.w !== 'gen' ? `${FOLK[B.w].n}「戸をたたいてる！ ${B.n}に来て！」` : `${B.n}が襲われている！ 灯台に灯を！`, 'bad'); } });
}

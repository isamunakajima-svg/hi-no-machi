// ===== 灯の試練：果たした人だけに灯る、12の灯 =====
const TR = { // [星, 題, すること, 種類]
  first: [1, 'はじめての灯くらべ', '誰かと灯くらべをして、最後まで見せ合う。', 'duel'],
  run: [1, '風はしり', '街に浮かぶ8つの炎を、消える前に順番に追いかける。', 'go'],
  mem: [1, '灯おぼえ', '灯る順番を覚えて、5つ続けて同じに灯す。', 'go'],
  show: [1, '見せたい部屋', '自分の家に、見つけた物を10個以上飾る。', 'auto'],
  bare: [2, '素手の冒険', '武器を一度も手に持たず、宝を持ち帰る。', 'cave'],
  hush: [2, 'そっと通る', '敵を1匹も倒さずに、宝を持ち帰る。', 'cave'],
  fast: [2, '駆け足の冒険', '200ターン以内に、地下3階へ下りる。', 'cave'],
  pair: [2, 'ふたつの石', '洞窟の前にある2つの石に、2人で同時に乗って、3つ数える。', 'pair'],
  root: [2, '地の底', '自分の土地の地下を、一番下の10段目まで掘る。地下室つきの家が必要。', 'auto'],
  four: [3, '四人抜き', '街の4人に、灯くらべで続けて勝つ。引き分けは数えない。負けると最初から。', 'duel'],
  gale: [3, '嵐はしり', '14の炎を、もっと短い時間で追いかける。', 'go'],
  echo: [3, 'こだま', '灯る順番を、9つ続けて同じに灯す。', 'go']
};
const TKIND = { go: '挑む', duel: '灯くらべへ' };
function passTrial(id, memo) { if (!TR[id] || D.lights[`t.${id}`]) return; if (gainLight(`t.${id}`, memo)) { say(`試練「${TR[id][1]}」を果たした！`, 'good'); setTimeout(() => SFX.treasure(), 500); } }
function trialView() {
  autoTrials(); const n = Object.keys(TR).filter(k => D.lights[`t.${k}`]).length;
  sheet(`${head('灯の祠')}${shTabs('trial')}<p>沈んだ街では、一人前になる日に12の試練に挑んだといいます。果たすと、混ぜても生まれない<b>試練の灯</b>が灯ります。${n}/12</p><div class="trs">${Object.entries(TR).map(([k, [s, t, d, y]], i) => { const h = D.lights[`t.${k}`], extra = k === 'four' && !h && D.row?.length ? `（あと${4 - D.row.length}人）` : ''; return `<div class="card${h ? ' ok' : ''}"><div class="trh">${h ? flame(light(`t.${k}`)) : `<i>${i + 1}</i>`}<div><small>${'★'.repeat(s)}${'☆'.repeat(3 - s)}</small><b>${t}</b></div></div><p>${h ? `「${light(`t.${k}`).n}」　${light(`t.${k}`).st}` : d + extra}</p>${TKIND[y] && (!h || y === 'go') ? `<button data-tr="${k}">${h ? 'もう一度' : TKIND[y]}</button>` : ''}</div>`; }).join('')}</div>`); SH.view = 'trial';
}
function autoTrials() { // 家のようすだけで決まる試練
  if (!D.home) return; if (shown(cleanProps(D.home.p)).length >= 10) passTrial('show', '家に10個以上の飾りを並べた'); if (!D.lights['t.root'] && D.home.u) { const a = homeArr('', D.home.u, D.pid); if (a.indexOf(0, GND + (UD - 1) * UN * UN) >= 0) passTrial('root', '地下の一番下まで掘った'); }
}

// ----- 洞窟の試練 -----
function trialCave(ev) { const q = S.tr = S.tr || {}; if (S.p.wep) q.wep = 1; if (S.kills) q.kill = 1; if (S.depth === 3 && !q.d3) { q.d3 = S.turn; if (S.turn <= 200) passTrial('fast', `${S.turn}ターンで地下3階に着いた`); } }
function trialBack(s) { if (!s.over?.win || !s.treasure) return; const q = s.tr || {}; if (!q.wep) passTrial('bare', `武器を持たずに「${s.treasure}」を持ち帰った`); if (!s.kills) passTrial('hush', `敵を1匹も倒さずに「${s.treasure}」を持ち帰った`); }

// ----- 風はしり -----
const RUN = { on: false };
function runStart(id) {
  const N = id === 'gale' ? 14 : 8, pts = []; let x = me.position.x, z = me.position.z, len = 0; for (let n = 0; n < 4000 && pts.length < N; n++) { const a = Math.random() * 6.283, d = 3.6 + Math.random() * 3.6, u = x + Math.cos(a) * d, w = z + Math.sin(a) * d; if (edgeOf(u, w, 1.2) > 1 || solid.some(([sx, sz, r]) => Math.hypot(sx - u, sz - w) < r + .75) || pts.slice(-4).some(p => Math.hypot(p[0] - u, p[1] - w) < 2.6)) continue; let ok = 1; for (let k = 1; k < 8; k++) { const qx = x + (u - x) * k / 8, qz = z + (w - z) * k / 8; if (solid.some(([sx, sz, r]) => Math.hypot(sx - qx, sz - qz) < r + .2)) ok = 0; } if (!ok && n < 3000) continue; pts.push([u, w]); len += d; x = u; z = w; }
  sheet(''); runStop(); const g = grp(); TS.add(g); Object.assign(RUN, { on: true, id, i: 0, g, t: -3, lim: len / 4.3 * (id === 'gale' ? 1.45 : 1.95) + 1, pts, m: pts.map(([a, b]) => { const o = grp(); o.position.set(a, 0, b); add(o, 'cone', glow(0x9fe8d0), 0, .85, 0, .2, .55, .2); add(o, 'ball', glow(0xffffff), 0, .68, 0, .13); halo(o, 0x6fe0c0, 0, .8, 0, 2); add(o, 'cyl', new T.MeshBasicMaterial({ color: 0x9fe8d0, transparent: true, opacity: .4, depthWrite: false }), 0, .03, 0, .75, .02, .75); g.add(o); return o; }) }); $('trun').hidden = false;
}
function runStop() { if (RUN.g) { TS.remove(RUN.g); free(RUN.g); } RUN.on = false; RUN.g = null; $('trun').hidden = true; }
function runStep(dt, t) {
  if (!RUN.on) return; if (HM.on || S) return runStop(); if (!RUN.g.parent) TS.add(RUN.g); const c0 = Math.ceil(-RUN.t); RUN.t += dt; const c1 = Math.ceil(-RUN.t); if (RUN.t < 0) { if (c0 !== c1) beep(440, .12); } else if (RUN.t - dt < 0) beep(880, .3);
  RUN.m.forEach((o, i) => { o.visible = i >= RUN.i && i < RUN.i + 2; const k = i === RUN.i ? 1 : .5; o.scale.setScalar(k * (1 + (calm ? 0 : Math.sin(t * 7) * .05))); }); const [x, z] = RUN.pts[RUN.i], p = me.position, left = RUN.lim - Math.max(0, RUN.t), a = Math.atan2(x - p.x, -(z - p.z));
  $('trun').innerHTML = `${RUN.t < 0 ? `<b>${c1}</b>` : `<b>${left.toFixed(1)}</b>`}<svg viewBox="-12 -12 24 24" style="transform:rotate(${a}rad)"><path d="M0-10L8 6L0 2L-8 6Z"/></svg><span>${RUN.i}/${RUN.pts.length}</span>`;
  if (RUN.t < 0) return; if (Math.hypot(x - p.x, z - p.z) < .95) { puff(x, z, 0x9fe8d0, 12, .7); beep(520 + RUN.i * 55, .12, 'triangle', .1, 700 + RUN.i * 60); if (++RUN.i >= RUN.pts.length) { const id = RUN.id; runStop(); SFX.win(); const had = D.lights[`t.${id}`]; passTrial(id, `残り${left.toFixed(1)}秒で走りきった`); if (had) say(`残り${left.toFixed(1)}秒で走りきった！`, 'good'); } }
  else if (left <= 0) { const n = RUN.i, id = RUN.id; runStop(); SFX.lose(); sheet(`<h2>炎が消えてしまった</h2><p>${n}つまで追いつきました。次の炎の方向は、画面の矢印が教えてくれます。</p><div class="row"><button class="p" data-tr="${id}">もう一度</button><button data-sh="trial">試練へ戻る</button></div>`); }
}

// ----- ふたつの石 -----
const PAIR = [[-2.7, -5.7], [3.3, -5.5]]; let pairG = null, pairT = 0;
function pairStones() { pairG = PAIR.map(([x, z]) => { const g = grp(); g.position.set(x, 0, z); TS.add(g); add(g, 'cyl', 0x8f887b, 0, .04, 0, .72, .08, .72); add(g, 'cyl', 0xb9b2a4, 0, .08, 0, .58, .05, .58); const l = add(g, 'cyl', new T.MeshBasicMaterial({ color: 0x6b6458 }), 0, .11, 0, .38, .02, .38); g.lamp = l; return g; }); }
function pairStep(dt) {
  if (!pairG || HM.on) return; const at = PAIR.map(([x, z]) => { const near2 = (a, b) => Math.hypot(a - x, b - z) < .8; return { me: near2(me.position.x, me.position.z), o: [...NET.others.values()].find(o => !o.s && !o.h && near2(o.tx, o.tz)) }; });
  at.forEach((q, i) => pairG[i].lamp.material.color.setHex(q.me || q.o ? 0xffd86b : 0x6b6458)); const mine = at.findIndex(q => q.me), other = mine >= 0 ? at[1 - mine].o : null; if (!other) { if (mine >= 0 && !pairT && !D.lights['t.pair'] && !pairStep.said) { pairStep.said = 1; say('もう1つの石にも、誰かが乗れば……'); } pairT = 0; return; }
  const b = Math.floor(pairT); pairT += dt; if (Math.floor(pairT) !== b && pairT < 3.9) beep(440 + b * 110, .15); if (pairT > 3 && b < 3) { puff(...PAIR[0], 0xffd86b, 18, .5); puff(...PAIR[1], 0xffd86b, 18, .5); passTrial('pair', `${other.name}と一緒に石に乗った`); }
}

// ----- 灯おぼえ -----
const MEM = { ids: ['o.hearth', 'o.herb', 'o.crystal', 'o.nemuri', 'o.gold'], tone: [392, 440, 523, 587, 698] };
function memStart(id) { Object.assign(MEM, { id, seq: [], at: 0, play: false, run: (MEM.run || 0) + 1, goal: id === 'echo' ? 9 : 5 }); sheet(`<div class="h"><h2>${TR[id][1]}</h2><button class="x" data-sh="trial">やめる</button></div><p class="memm" id="memm" role="status"></p><div class="mem">${MEM.ids.map((x, i) => `<button data-mm="${i}">${flame(light(x))}</button>`).join('')}</div>`); memNext(); }
const memLit = (i, ms) => { const b = $('sheet').querySelector(`[data-mm="${i}"]`); if (!b) return; b.classList.add('lit'); beep(MEM.tone[i], ms / 1000, 'triangle', .11); setTimeout(() => b.classList.remove('lit'), ms); }, memSay = t => { const m = $('memm'); if (m) m.textContent = t; };
function memNext() { const r = MEM.run; MEM.play = false; MEM.at = 0; let n; do n = Math.random() * 5 | 0; while (MEM.seq.length > 1 && n === MEM.seq.at(-1) && n === MEM.seq.at(-2)); MEM.seq.push(n); memSay(`${MEM.seq.length}/${MEM.goal}　よく見て……`); const gap = MEM.id === 'echo' ? 460 : 620; MEM.seq.forEach((v, i) => setTimeout(() => { if (r === MEM.run && $('memm')) memLit(v, gap * .7); }, 700 + i * gap)); setTimeout(() => { if (r === MEM.run && $('memm')) { MEM.play = true; memSay(`${MEM.seq.length}/${MEM.goal}　同じ順番で押してください`); } }, 750 + MEM.seq.length * gap); }
function memTap(i) {
  if (!MEM.play) return; memLit(i, 240); if (MEM.seq[MEM.at] !== i) { MEM.play = false; MEM.run++; const n = MEM.seq.length - 1, id = MEM.id; beep(140, .4, 'sawtooth', .06, 80); setTimeout(() => sheet(`<h2>おしい！</h2><p>${n}つまで、続けて灯せました。</p><div class="row"><button class="p" data-tr="${id}">もう一度</button><button data-sh="trial">試練へ戻る</button></div>`), 500); return; }
  if (++MEM.at < MEM.seq.length) return; MEM.play = false; if (MEM.seq.length >= MEM.goal) { const id = MEM.id; MEM.run++; setTimeout(() => { SFX.win(); passTrial(id, `${MEM.goal}つ続けて灯した`); trialView(); }, 450); } else { const r = MEM.run; setTimeout(() => { if (r === MEM.run && $('memm')) memNext(); }, 650); }
}
$('sheet').addEventListener('pointerdown', e => { const b = e.target.closest('[data-mm]'); if (b) memTap(+b.dataset.mm); });
$('sheet').addEventListener('keydown', e => { const b = e.target.closest('[data-mm]'); if (b && (e.key === 'Enter' || e.key === ' ') && !e.repeat) memTap(+b.dataset.mm); });
$('sheet').addEventListener('click', e => { const k = e.target.closest('[data-tr]')?.dataset.tr; if (!k || S) return; if (k === 'run' || k === 'gale') runStart(k); else if (k === 'mem' || k === 'echo') memStart(k); else duelMenu(); });
function trialStep(dt, t) { runStep(dt, t); pairStep(dt); }

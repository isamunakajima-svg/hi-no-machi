// ===== みんなの現場：何人でも同時に、1つの建物を作りあげる =====
// 保存するのは「誰がどのマスをどう変えたか」の記録（yops）。全員が同じ順に重ねるので、同時に置いても誰の分も消えない。
// 記録がたまったら、書きこめる人の画面が1枚（yard）にまとめる
const COP = 400, COSLOT = [5, 6, 9, 10], CO = { base: [], ops: [], s: [], t: 0, said: 0 }; // 丘の「400ページ目」を現場として使う
const coProp = k => typeof k === 'string' && Object.hasOwn(PROP, k) && !!PROP[k][1] && !['case', 'stall'].includes(k);
const coBlank = i => ({ a: homeArr('', '', `co${i}`), p: [], name: `第${i + 1}現場`, w: {}, rev: 0 });
for (let i = 0; i < COSLOT.length; i++) CO.s.push(coBlank(i));
const coHome = i => { const s = CO.s[i]; return { id: `co${i}`, by: 'みんな', hn: s.name, b: '', u: '', p: s.p, t: 0, v: `r${s.rev}`, a: s.a, co: i }; }, coHomes = () => { const l = []; COSLOT.forEach((k, i) => { l[k] = coHome(i); }); return l; };
const coHas = id => CO.ops.some(o => o.id === id) || CO.base.some(b => b.ids.includes(id));
function coClean(x) { // 届いた記録の形を確かめる
  if (!x || typeof x !== 'object' || !Number.isInteger(x.c) || x.c < 0 || x.c >= COSLOT.length) return null; const a = parse(x.a), r = parse(x.r);
  return { c: x.c, d: typeof x.d === 'string' && x.d.length <= 4400 && /^(?:[0-9a-z]{3}[A-Za-z.])*$/.test(x.d) ? x.d : '', a: cleanProps(a).filter(p => coProp(p[0]) && p[2] >= 0), r: (Array.isArray(r) ? r : []).filter(n => Number.isInteger(n) && n >= 0 && n < GND).slice(0, 90), h: homeName(x.h) };
}
function coApply(s, q) { // 1つの記録を重ねる
  let n = 0; for (const m of q.d.matchAll(/([0-9a-z]{3})([A-Za-z.])/g)) { const i = parseInt(m[1], 36), v = m[2] === '.' ? 0 : BID.get(m[2]); if (i >= GND || v === undefined) continue; s.a[i] = v; if (v) n++; }
  if (q.r.length) s.p = s.p.filter(p => !q.r.includes(cellI(p[1], p[2], p[3]))); for (const p of q.a) if (s.p.length < 90 && !s.p.some(o => o[1] === p[1] && o[2] === p[2] && o[3] === p[3])) { s.p.push(p); n++; } if (q.h) s.name = q.h; if (n) { const w = s.w[q.p] || [q.n, 0]; s.w[q.p] = [q.n, w[1] + n]; }
}
function coState(i, mine = true) { // 今の姿。まだ保存されていない自分の分も重ねる
  const s = coBlank(i), b = CO.base[i]; if (b) { s.a.set(b.a); s.p = b.p.slice(); s.name = b.name || s.name; s.w = structuredClone(b.w); }
  for (const o of CO.ops) if (o.c === i) coApply(s, o); if (mine) for (const q of D.pend) if (q.o === 'y' && q.x?.c === i && !coHas(q.i)) { const x = coClean(q.x); if (x) coApply(s, { ...x, n: D.ava?.name || AVA0.name, p: D.pid }); } return s;
}
function onYard(sn) {
  CO.cache = !!sn.metadata.fromCache;  CO.base = []; for (const x of rows(sn)) { const i = /^co([0-3])$/.exec(x.id)?.[1]; if (i === undefined) continue; const w = {}; for (const [k, v] of Object.entries(parse(x.w) || {}).slice(0, 200)) if (idOk(k) && Array.isArray(v)) w[k] = [cleanName(v[0]), num(v[1], 0, 1e7, 0)]; const ids = parse(x.ids); CO.base[+i] = { a: unpack16(x.b), p: cleanProps(parse(x.p)).filter(p => coProp(p[0])), name: homeName(x.h), w, ids: (Array.isArray(ids) ? ids : []).filter(idOk) }; } coSync();
}
function onYops(sn) {
  CO.cache = !!sn.metadata.fromCache;  const first = !CO.ready; CO.ready = 1; const old = new Set(CO.ops.map(o => o.id)); CO.ops = rows(sn).filter(x => idOk(x.id)).map(x => { const q = coClean(x); return q && { ...q, id: x.id, n: cleanName(x.n), p: String(x.p), t: num(x.t, 0, 1e14) }; }).filter(Boolean).sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1)); coSync();
  if (!first && BM.co == null && !S && Date.now() - CO.said > 9e4) { const o = CO.ops.find(o => !old.has(o.id) && o.p !== D.pid && Date.now() - o.t < 6e4); if (o) { CO.said = Date.now(); say(`${o.n}が「${CO.s[o.c].name}」で建てている。手伝いに行ける`, 'good'); } } coTidy();
}
const pkey = p => JSON.stringify(p.slice(0, 5));
function coSync() { // 届いた変化を、見えている建物に反映する。自分がいじっている途中のマスは守る
  if (!CO.cache) D.pend = D.pend.filter(q => q.o !== 'y' || !coHas(q.i)); let seen = false;
  for (let i = 0; i < COSLOT.length; i++) {
    const old = CO.s[i], s = coState(i), diff = []; for (let k = 0; k < GND; k++) if (old.a[k] !== s.a[k]) diff.push(k); const o = new Map(old.p.map(p => [pkey(p), p])), n = new Map(s.p.map(p => [pkey(p), p])), gone = [...o.keys()].filter(k => !n.has(k)), add = [...n.keys()].filter(k => !o.has(k)), ch = diff.length || gone.length || add.length || old.name !== s.name; s.rev = old.rev + (ch ? 1 : 0); CO.s[i] = s; if (!ch) continue; seen = true;
    if (BM.on && BM.co === i) {
      const hits = []; for (const k of diff) { if (BM.a[k] === old.a[k]) { hits.push([k, BM.a[k] || s.a[k], !!s.a[k]]); BM.a[k] = s.a[k]; } for (const u of BM.undo) if (u.a[k] === old.a[k]) u.a[k] = s.a[k]; }
      const fix = l => { const r = l.filter(p => !gone.includes(pkey(p))); for (const k of add) if (!r.some(p => pkey(p) === k)) r.push(n.get(k)); return r; }; if (gone.length || add.length) { BM.p = fix(BM.p); for (const u of BM.undo) u.p = fix(u.p); } if (homeName($('bname').value) === old.name && document.activeElement !== $('bname')) $('bname').value = s.name;
      if (hits.length || gone.length || add.length) { for (const [k, id] of hits.slice(0, 10)) { const c = [k % 16, k >> 8, (k >> 4) % 16]; shards(c, BDEF[id].s, 4, .7); } if (hits.length) crunch(kindOf(BDEF[hits[0][1]])); redrawLot(); if (walkB()) freeStand(); }
    }
  }
  if (seen && HM.on && HM.page === COP && !BM.on && !S && !MK.on) refreshHill(); redraw();
}
let coT = 0; const coSoon = () => { clearTimeout(coT); coT = setTimeout(coFlush, 450); };
function coFlush() { // 前に送ったときからの違いだけを送る
  clearTimeout(coT); if (BM.co == null || !BM.on) return; const i = BM.co, s = CO.s[i], cells = []; for (let k = 0; k < GND; k++) if (BM.a[k] !== s.a[k]) cells.push(k.toString(36).padStart(3, '0') + (BM.a[k] ? BDEF[BM.a[k]].c : '.'));
  const o = new Map(s.p.map(p => [pkey(p), p])), n = new Map(BM.p.map(p => [pkey(p), p])), r = [...o].filter(([k]) => !n.has(k)).map(([, p]) => cellI(p[1], p[2], p[3])), a = [...n].filter(([k]) => !o.has(k)).map(([, p]) => p), h = homeName($('bname').value), nm = h && h !== s.name ? h : ''; if (!cells.length && !r.length && !a.length && !nm) return;
  const lim = SH.write === true ? 1000 : 70, al = SH.write === true ? 40 : 8, N = Math.max(1, Math.ceil(cells.length / lim), Math.ceil(a.length / al)); for (let j = 0; j < N; j++) ask({ o: 'y', x: { c: i, d: cells.slice(j * lim, j * lim + lim).join(''), a: a.slice(j * al, j * al + al), r: j ? [] : r, h: j ? '' : nm } });
  const q = coState(i); q.rev = s.rev + 1; CO.s[i] = q; if (cells.length || a.length) life('help', Math.min(6, Math.ceil(cells.length / 20) + 1)); if (cells.length || a.length) spark('build', `「${q.name}」を、みんなと建てた`);
}
function coTidy() { // 記録を1枚にまとめる。古い順に消すので、途中で見ても同じ姿になる
  if (SH.write !== true || CO.busy || SH.state !== 'on') return; const i = COSLOT.findIndex((_, i) => CO.ops.filter(o => o.c === i).length > 40); if (i < 0) return; CO.busy = true;
  SH.busy = SH.busy.then(async () => { const doc = SH.db.doc(`yard/co${i}`), l = await doc.acquire({ holder: `${D.pid}-tidy`, ttlMs: 9000 }); if (!l.acquired) return; const old = CO.ops.filter(o => o.c === i && Date.now() - o.t > 5000); if (old.length < 20) return; const s = coBlank(i), b = CO.base[i]; if (b) { s.a.set(b.a); s.p = b.p.slice(); s.name = b.name || s.name; s.w = structuredClone(b.w); } for (const o of old) coApply(s, o);
    await doc.set({ b: pack16(s.a), p: JSON.stringify(s.p), h: s.name, w: JSON.stringify(s.w), ids: JSON.stringify([...(b?.ids || []), ...old.map(o => o.id)].slice(-160)), t: Date.now() }); for (const o of old) await SH.db.doc(`yops/${o.id}`).delete(); }).catch(() => {}).then(() => { CO.busy = false; });
}

// ----- 行き来と画面 -----
function toSite() { HM.on = true; HM.page = COP; for (const v of HM.view.values()) { HM.group.remove(v.g); wipe(v.g); } HM.view.clear(); solid = []; const [x, z] = lotAt(5); me.position.set(x + 9.5, 0, z + 9.6); me.ang = Math.PI; goal = null; camT.copy(me.position); buildTown(); townHud(); tell(true); SFX.floor(); say('みんなの現場。何人でも一緒に、1つの建物を作れる', 'good'); }
const SUP = { wood: 6, stone: 6 };
function coView(i) {
  const s = CO.s[i], on = SH.state === 'on', l = Object.values(s.w).sort((a, b) => b[1] - a[1]), n = s.a.subarray(0, GND).reduce((t, v) => t + (v ? 1 : 0), 0) + s.p.length, near = [...NET.others.values()].filter(o => o.h === COP + 1 && !o.s).map(o => o.name); CO.at = i;
  sheet(`${head(esc(s.name))}${on ? status() : status() || '<p>現場で建てられるのは、街につながっているときです。</p>'}<p>16×16マス、高さ14段まで。誰かが置いたブロックは、すぐみんなの画面に現れます。「∞」のブロックは使い放題。木や石は自分の材料を使い、こわすと、こわした人の手もとに戻ります。</p><div class="chips"><span>積まれた数 ${n}</span><span>${ICON('wood')}木材 ${D.res.wood}</span><span>${ICON('stone')}石材 ${D.res.stone}</span></div>${near.length ? `<p>今、現場にいる人：${near.map(esc).join('、')}</p>` : ''}${l.length ? `<h3>建てた人</h3><div class="chips">${l.slice(0, 20).map(([a, c]) => `<span>${esc(a)} ${c}</span>`).join('')}</div>` : '<p class="how">まだ誰も手をつけていません。何を建てるか、名前を付けて始めてみましょう。</p>'}${D.sup === today() ? '' : `<button data-yd="sup">今日の資材をもらう（木材${SUP.wood}・石材${SUP.stone}）</button>`}<button class="big" data-yd="go"${on ? '' : ' disabled'}>一緒に建てる</button>`); SH.view = 'site';
}
VS.site = () => coView(CO.at || 0);
$('sheet').addEventListener('click', e => { const b = e.target.closest('[data-yd]'); if (!b || b.disabled || S) return; if (b.dataset.yd === 'sup' && D.sup !== today()) { D.sup = today(); for (const k in SUP) D.res[k] += SUP[k]; save(); townHud(); tune([523, 659, 784]); redraw(); say(`ゲン「使いな」　木材${SUP.wood}と石材${SUP.stone}をもらった`, 'good'); } if (b.dataset.yd === 'go' && SH.state === 'on') { const i = CO.at; sheet(''); openBuild(i); } });

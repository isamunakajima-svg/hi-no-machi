// ===== みんなの街：建物を材料を出し合って建てる、棚で物をゆずり合う =====
// 保存されるのは2種類だけ。gifts＝誰が何をいくつ出したか、shelf＝棚の品物
// 書き込める人は自分で保存する。書き込めない人の分は NET で頼み、書き込める人の画面が代わりに保存する
const SH = { db: null, state: 'wait', write: null, gifts: [], shelf: [], ready: 0, view: '', busy: Promise.resolve(), did: new Set() };
const JOINT = { // 共同で建てる物
  field:    { n: '畑を広げる', s: '新しい畑', d: '街のみんなの畑が、3つずつ増える。', need: { wood: 6, stone: 3 } },
  well:     { n: '井戸を直す', s: '井戸', d: '水が行きわたり、みんなの作物が1.5倍の速さで育つ。', need: { stone: 8 } },
  forge:    { n: '鍛冶場を建てる', s: '鍛冶場', d: '街のみんなが、剣や長ヘラを作れるようになる。', need: { wood: 8, stone: 8, crystal: 2 } },
  camp:     { n: '洞窟に休憩所を作る', s: '洞窟の休憩所', d: '地下2階にたき火ができる。1回の冒険に1度、体力が全部戻る。', need: { wood: 8, stone: 8, crystal: 4 } },
  lamp:     { n: '水晶の街灯を立てる', s: '水晶の街灯', d: '夜の街が、やわらかく光る。', need: { stone: 6, crystal: 8 } },
  fountain: { n: '広場に噴水を作る', s: '広場の噴水', d: '湧き水を飲んで出かけると、洞窟での体力が5増える。', need: { stone: 14, crystal: 6 } },
  field2:   { n: '畑をもっと広げる', s: '2つ目の新しい畑', d: '街のみんなの畑が、さらに3つずつ増える。', need: { wood: 10, stone: 8, crystal: 2 }, after: 'field' }
};
if (!D.pid) { D.pid = 'u' + Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(36).padStart(2, '0')).join(''); }
D.pend = Array.isArray(D.pend) ? D.pend : []; D.thx = D.thx || 0; save();
const joint = () => SH.state === 'on' || !!D.shared; // 共同の街とつながったことがあるか
const built = k => k === 'bag' ? !!D.built.bag : joint() ? !!D.shared?.[k] : !!D.built[k];
const given = (b, k) => SH.gifts.reduce((a, g) => a + (g.b === b && g.k === k ? g.n : 0), 0);
const waiting = (b, k) => D.pend.reduce((a, q) => a + (q.o === 'g' && q.b === b && q.k === k && !SH.gifts.some(g => g.id === q.i) ? q.n : 0), 0);
const lack = (b, k) => Math.max(0, JOINT[b].need[k] - given(b, k) - waiting(b, k));
const newId = () => `${D.pid}-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
const idOk = s => typeof s === 'string' && /^[a-z0-9-]{3,60}$/.test(s);
const jobs = q => { // 他の人から頼まれた内容も、ここで形を確かめる
  if (!q || typeof q !== 'object' || !idOk(q.i) || !idOk(q.p)) return null; const base = { i: q.i, p: q.p, n: cleanName(q.n) };
  if (q.o === 'g' && Object.hasOwn(JOINT, String(q.b)) && Object.hasOwn(JOINT[q.b].need, String(q.k))) return { ...base, o: 'g', b: q.b, k: q.k, c: num(Math.floor(q.c), 1, 20, 1) };
  if (q.o === 'h' && q.d && typeof q.d === 'object') return { ...base, o: 'h', d: { hn: homeName(q.d.hn), b: typeof q.d.b === 'string' && /^[A-Za-z0-9.]{0,14000}$/.test(q.d.b) ? q.d.b : '', u: typeof q.d.u === 'string' && /^[A-Za-z0-9._]{0,14000}$/.test(q.d.u) ? q.d.u : '', p: cleanProps(q.d.p), t: num(q.d.t, 0, 1e14), v: num(q.d.v, 0, 1e14) } };
  if (q.o === 'c' && q.x && handOk(q.x.h)) return { ...base, o: 'c', x: { h: q.x.h, t: num(q.x.t, 0, 1e14), a: cleanAva(q.x.a) } };
  if (q.o === 'v' && idOk(q.to) && q.x) return { ...base, o: 'v', to: q.to, x: { w: q.x.w === 1 ? 1 : q.x.w === -1 ? -1 : 0, g: typeof q.x.g === 'string' && light(q.x.g) ? q.x.g : '' } }; if (q.o === 'r' && idOk(q.s)) return { ...base, o: 'r', s: q.s };
  if (q.o === 'y') { const x = coClean(q.x); return x ? { ...base, o: 'y', x } : null; }
  if (q.o === 'x' && /^[0-7]$/.test(String(q.k)) && idOk(q.s)) return { ...base, o: 'x', k: String(q.k), s: q.s, c: num(Math.floor(q.c), 1, 3, 1) }; if (q.o === 'm' && /^[0-7]$/.test(String(q.k)) && idOk(q.s)) return { ...base, o: 'm', k: String(q.k), s: q.s };
  if (q.o === 'l' && idOk(q.s) && light(q.s.replaceAll('-', '.'))) return { ...base, o: 'l', s: q.s };
  if (q.o === 'p' && Object.hasOwn(ITEMS, String(q.k))) return { ...base, o: 'p', k: q.k, x: q.x && typeof q.x === 'object' ? { y: Object.hasOwn(WISH, String(q.x.y)) ? q.x.y : '' } : null }; if ((q.o === 't' || q.o === 'd') && idOk(q.s)) return { ...base, o: q.o, s: q.s }; return null;
};

// ----- 保存する -----
async function applyJob(q) {
  if (q.o === 'g') await SH.db.doc(`gifts/${q.i}`).set({ b: q.b, k: q.k, c: q.c, n: q.n, p: q.p, t: Date.now() });
  if (q.o === 'p') { if (SH.shelf.some(s => s.id === q.i)) return; await SH.db.doc(`shelf/${q.i}`).set({ k: q.k, n: q.n, p: q.p, t: Date.now(), ...(q.x ? { shop: 1, y: q.x.y } : {}) }); }
  if (q.o === 'h') await SH.db.doc(`homes/${q.p}`).set({ n: q.n, ...q.d, p: JSON.stringify(q.d.p) });
  if (q.o === 'c') await SH.db.doc(`duels/${q.p}`).set({ n: q.n, h: q.x.h, a: JSON.stringify(q.x.a), t: q.x.t });
  if (q.o === 'v') { if (!SH.replies.some(r => r.id === q.i)) await SH.db.doc(`replies/${q.i}`).set({ n: q.n, to: q.to, ...q.x, t: Date.now() }); }
  if (q.o === 'r') await SH.db.doc(`replies/${q.s}`).delete();
  if (q.o === 'l') { // 街で最初に灯した人だけを記録する
    if (SH.lights.has(q.s)) return; const doc = SH.db.doc(`lights/${q.s}`), l = await doc.acquire({ holder: `${D.pid}-${q.i}`, ttlMs: 4000 }); if (!l.acquired) throw { code: 'unavailable' };
    const v = await doc.get(); if (!v.exists || !v.data().p) await doc.set({ n: q.n, p: q.p, t: Date.now() });
  }
  if (q.o === 'y') { if (!coHas(q.i)) await SH.db.doc(`yops/${q.i}`).set({ ...q.x, a: JSON.stringify(q.x.a), r: JSON.stringify(q.x.r), n: q.n, p: q.p, t: Date.now() }); return; }
  if (q.o === 'x' || q.o === 'm') { // 建物の傷と修理。同じ夜の傷は1度だけ付く
    const doc = SH.db.doc(`hurt/b${q.k}`), l = await doc.acquire({ holder: `${D.pid}-${q.i}`, ttlMs: 4000 }); if (!l.acquired) throw { code: 'unavailable' }; const v = await doc.get(), x = v.exists && v.data() || null;
    if (q.o === 'x') { if (!x || x.i !== q.s) await doc.set({ l: Math.max(q.c, x && !x.f ? num(x.l, 0, 3, 0) : 0), i: q.s, t: Date.now() }); } else if (x && x.i === q.s && !x.f) await doc.update({ f: { n: q.n, p: q.p, i: q.i } });
  }
  if (q.o === 'd') await SH.db.doc(`shelf/${q.s}`).delete();
  if (q.o === 't') { // 2人が同時に取っても、片方だけが受け取れるように順番を守る
    if (!SH.shelf.some(s => s.id === q.s)) return; const doc = SH.db.doc(`shelf/${q.s}`), l = await doc.acquire({ holder: `${D.pid}-${q.i}`, ttlMs: 4000 }); if (!l.acquired) throw { code: 'unavailable' };
    const v = await doc.get(), x = v.exists && v.data(); if (!x || !x.k) { await doc.delete(); return; } if (!x.w) await doc.update({ w: { n: q.n, p: q.p, i: q.i } });
  }
}
function run(q, mine) { // 1つずつ順番に保存する
  if (SH.did.has(q.i)) return; SH.did.add(q.i);
  SH.busy = SH.busy.then(() => applyJob(q)).then(() => { SH.write = true; }, e => { if (e?.code === 'invalid_argument') { if (SH.write !== true) { SH.write = false; tell(true); } } else setTimeout(() => { SH.did.delete(q.i); if (mine) flush(); }, 3000 + Math.random() * 2000); });
}
function flush() { if (SH.state !== 'on') return; if (SH.write === false) return tell(true); for (const q of [...D.pend]) { const j = jobs({ ...q, d: q.o === 'h' ? D.home : undefined, c: q.n, n: q.npc ? FOLK[q.npc]?.n : D.ava?.name, p: D.pid }); if (j) run(j, true); else D.pend = D.pend.filter(x => x !== q); } }
function ask(q) { D.pend.push({ i: newId(), ...q }); save(); flush(); townHud(); }
const errands = () => SH.write === false ? D.pend.slice(0, 6).filter(q => q.o !== 'h' || JSON.stringify(D.home).length < (NG.on ? 900 : 2000)).map(q => ({ d: q.o === 'h' ? D.home : undefined, i: q.i, o: q.o, b: q.b, k: q.k, c: q.n, s: q.s, x: q.x, to: q.to, n: q.npc ? FOLK[q.npc]?.n : D.ava?.name, p: D.pid })) : null; // 代わりに保存してほしい物
function relay(list) { if (SH.state !== 'on' || !SH.write || !Array.isArray(list)) return; for (const x of list.slice(0, 6)) { const q = jobs(x); if (q) run(q, false); } }

// ----- 届いた内容を反映する -----
const rows = s => s.docs.map(d => ({ id: d.id, ...d.data() }));
function onGifts(s) {
  const old = new Set(SH.gifts.map(g => g.id)), first = !(SH.ready & 1);
  SH.gifts = rows(s).filter(g => Object.hasOwn(JOINT, String(g.b)) && Object.hasOwn(JOINT[g.b].need, String(g.k))).map(g => ({ id: g.id, b: g.b, k: g.k, n: num(Math.floor(g.c), 1, 20, 1), by: cleanName(g.n), p: String(g.p), t: num(g.t, 0, 1e14) }));
  if (s.metadata.fromCache && first) return; SH.ready |= 1; ready();
  if (!first) { const m = {}; SH.gifts.filter(g => !old.has(g.id) && g.p !== D.pid).forEach(g => { const k = `${g.by}が「${JOINT[g.b].s}」に${RES[g.k]}`; m[k] = (m[k] || 0) + g.n; }); Object.entries(m).slice(0, 3).forEach(([k, n]) => { if (!S) say(`${k} ${n}を出した`, 'good'); }); }
  D.pend = D.pend.filter(q => q.o !== 'g' || !SH.gifts.some(g => g.id === q.i));
  const now = {}; for (const b in JOINT) if (Object.keys(JOINT[b].need).every(k => given(b, k) >= JOINT[b].need[k])) now[b] = 1;
  const add = Object.keys(now).filter(b => !D.shared?.[b]), had = !!D.shared; D.shared = now; save();
  if (add.length && had) { add.forEach(b => { say(`${first ? '留守の間に' : 'みんなの力で'}「${JOINT[b].s}」が完成した！`, 'good'); }); if (!S && !MK.on && !BM.on) { buildTown(); if (!first) { [0, .16, .32].forEach(w => beep(180, .09, 'square', .07, 90, w)); setTimeout(() => SFX.lv(), 520); add.forEach(b => { const a = SITE[b]; puff(a[0], a[1], 0xf4e3c1, 30, .8); }); } } }
  else if (first && !S && !MK.on && !BM.on) buildTown(); redraw();
}
const SITE = { field: [8.7, 1.6], field2: [8.7, -.1], well: [4.9, 4.7], forge: [-4.9, -5.3], camp: [0, -7], lamp: [0, 0], fountain: [0, .3] };
function onShelf(s) {
  const first = !(SH.ready & 2); if (s.metadata.fromCache && first) return; SH.ready |= 2; ready();
  const old = new Set(SH.shelf.map(x => x.id)); SH.shelf = rows(s).filter(x => Object.hasOwn(ITEMS, String(x.k))).map(x => ({ id: x.id, k: x.k, by: cleanName(x.n), p: String(x.p), t: num(x.t, 0, 1e14), shop: !!x.shop, y: x.shop && Object.hasOwn(WISH, String(x.y)) ? x.y : '', w: x.w && typeof x.w === 'object' ? { n: cleanName(x.w.n), p: String(x.w.p), i: String(x.w.i) } : null })).sort((a, b) => a.t - b.t);
  if (!first) for (const x of SH.shelf) if (!old.has(x.id) && x.p !== D.pid && !S) say(x.shop ? `${x.by}が、よろず屋に${ITEMS[x.k].n}を預けた` : `${x.by}が、棚に${ITEMS[x.k].n}を置いた`);
  const done = new Set(); for (const q of D.pend) {
    if (q.o === 'p' && SH.shelf.some(x => x.id === q.i)) done.add(q.i); if (q.o === 'd' && !SH.shelf.some(x => x.id === q.s)) done.add(q.i);
    if (q.o === 't') { const x = SH.shelf.find(v => v.id === q.s); if (!x) { done.add(q.i); if (q.y) D.amb += q.y; } else if (x.w) { done.add(q.i); if (x.w.i === q.i && q.npc) npcTook(q, x); else if (x.w.i !== q.i && q.y) { D.amb += q.y; say('ひと足先に、誰かが買っていった。代金は返ってきた'); } else if (x.w.i === q.i) { gain(x.k, 1); SFX.get(); say(x.p === D.pid ? `${ITEMS[x.k].n}を倉庫に戻した` : `${x.by}さんの${ITEMS[x.k].n}を${q.y ? `${q.y}こはくで買った` : 'もらった'}`, 'good'); } else say('ひと足先に、誰かが持っていった'); } }
  }
  D.pend = D.pend.filter(q => !done.has(q.i));
  for (const x of SH.shelf) if (x.w && x.p === D.pid && !D.pend.some(q => q.o === 'd' && q.s === x.id)) { if (x.w.p !== D.pid) { D.thx++; if (x.shop) { if (x.y) tillAdd(costOf(x.k, x.y)); shopNote({ n: x.w.n, k: x.k, r: costOf(x.k, x.y) }); } say(`${x.w.n}が、あなたの${ITEMS[x.k].n}を${x.y ? `買った。売り上げ${costOf(x.k, x.y)}こはく` : '持っていった。ありがとう！'}`, 'good'); if (!S) SFX.lv(); } D.pend.push({ i: newId(), o: 'd', s: x.id }); setTimeout(flush, 1500); }
  if (SH.write) for (const x of SH.shelf) if (x.w && Date.now() - x.t > 6048e5) run({ i: `old-${x.id}`, o: 'd', s: x.id }, false); // 受け取られて1週間たった物は片づける
  save(); const sig = SH.shelf.filter(x => !x.w && !x.shop).map(x => x.id).join(), ssig = SH.shelf.filter(x => !x.w && x.shop).map(x => x.id).join(); if (!S && !MK.on && !BM.on && ssig !== SH.ssig) refreshHill(); SH.ssig = ssig; setTimeout(shopTick, 500); if (!S && !MK.on && !BM.on) { if (sig !== SH.sig) buildTown(); townHud(); } SH.sig = sig; redraw();
}
function ready() {
  if (SH.ready !== 3 || SH.state === 'on') return; SH.state = 'on'; clearTimeout(SH.timer);
  const mine = Object.keys(D.built).filter(k => k !== 'bag' && BUILDS[k]); if (mine.length) { for (const k of mine) for (const [r, n] of Object.entries(BUILDS[k].need)) D.res[r] += n; D.built = D.built.bag ? { bag: 1 } : {}; say('1人で建てた物は材料に戻った。今度は街のみんなで建てよう', 'good'); }
  save(); setTimeout(flush, 300); if (!S && !MK.on && !BM.on) { buildTown(); townHud(); }
}
async function openTown() {
  let db = null; try { db = await window.claude?.use?.('db'); } catch (e) {} if (!db) { SH.state = 'solo'; redraw(); return; }
  try { const u = await window.claude.use('user'), c = await u?.can('data.write'); if (c === false) SH.write = false; if (c === true) SH.write = true; } catch (e) {}
  SH.db = db; SH.timer = setTimeout(() => { if (SH.state === 'wait') { SH.state = 'slow'; redraw(); } }, 10000); const off = () => { SH.state = 'lost'; clearTimeout(SH.timer); redraw(); };
  db.collection('yard').onSnapshot(onYard, () => {}); db.collection('yops').onSnapshot(onYops, () => {}); db.collection('hurt').onSnapshot(onHurt, () => {}); db.collection('homes').onSnapshot(onHomes, off); db.collection('duels').onSnapshot(onDuels, off); db.collection('replies').onSnapshot(onReplies, off); db.collection('lights').onSnapshot(onLights, off); db.collection('gifts').onSnapshot(onGifts, off); db.collection('shelf').onSnapshot(onShelf, off);
}

// ----- 画面 -----
const status = () => SH.state === 'on' ? D.pend.length && SH.write === false ? '<p class="how">出した物を届けています。街を預かる人がページを開くと届きます。</p>' : '' : SH.state === 'solo' && !joint() ? '' : `<p class="how">${{ wait: '街の様子を読み込んでいます…', slow: '街の様子がまだ届きません。電波のよい場所で、少し待ってみてください。' }[SH.state] || '今はみんなの街とつながっていません。前に見たときの様子を表示しています。'}</p>`;
function redraw() { if (!VS[SH.view] || $('sheet').hidden || S) return; const y = $('sheet').firstElementChild.scrollTop; VS[SH.view](); $('sheet').firstElementChild.scrollTop = y; }
const VS = {
  joint() {
    const on = SH.state === 'on', list = Object.entries(JOINT).filter(([, b]) => !b.after || built(b.after)), who = b => { const m = new Map(); SH.gifts.filter(g => g.b === b).forEach(g => m.set(g.p, [g.by, (m.get(g.p)?.[1] || 0) + g.n])); return [...m.values()].sort((x, y) => y[1] - x[1]).map(([n]) => esc(n)).slice(0, 8).join('、'); };
    const card = ([k, b]) => built(k) ? `<div class="card done"><b>${b.n}</b><p>${b.d}</p><p>完成${who(k) ? `　施工：${who(k)}` : ''}</p></div>` : `<div class="card"><b>${b.n}</b><p>${b.d}</p>${Object.entries(b.need).map(([r, n]) => { const g = Math.min(n, given(k, r) + waiting(k, r)), l = lack(k, r); return `<div class="prog"><span>${ICON(r)}${RES[r]} ${g}/${n}</span><i><b style="width:${g / n * 100}%"></b></i><button data-t="give" data-k="${k}" data-r="${r}" data-n="1"${on && l && D.res[r] ? '' : ' disabled'}>1つ出す</button></div>`; }).join('')}${who(k) ? `<p>力を貸した人：${who(k)}</p>` : ''}<button data-t="giveall" data-k="${k}"${on && Object.keys(b.need).some(r => lack(k, r) && D.res[r]) ? '' : ' disabled'}>出せるだけ出す</button></div>`;
    const bag = BUILDS.bag; sheet(`${head('工務店')}${hurtCard()}${homeCard()}${status()}<div class="chips">${['wood', 'stone', 'crystal'].map(r => `<span>${ICON(r)}${RES[r]} ${D.res[r]}</span>`).join('')}</div><h3>みんなで建てる</h3><p class="how">材料は街全体で集めます。一度に出しきれなくても大丈夫です。</p>${list.filter(([k]) => !built(k)).map(card).join('') || '<p>今建てられる物は、みんなで全部建てた！</p>'}${D.built.bag ? '' : `<h3>自分の道具</h3><div class="card"><b>${bag.n}</b><p>${bag.d}</p>${need(bag.need)}<button data-t="build" data-k="bag"${enough(bag.need) ? '' : ' disabled'}>作る</button></div>`}${list.filter(([k]) => built(k)).map(card).join('')}`); SH.view = 'joint';
  },
  shelf() {
    const on = SH.state === 'on', free = SH.shelf.filter(x => !x.w && !x.shop && !D.pend.some(q => q.o === 't' && q.s === x.id)), day = new Date().toDateString(), left = 3 - (D.took?.d === day ? D.took.n : 0), mine = SH.shelf.filter(x => !x.w && !x.shop && x.p === D.pid).length + D.pend.filter(q => q.o === 'p' && !q.x).length, shops = homes().map(h => [h, stockOf(h.id)]).filter(([h, l]) => l.length && stallsOf(h)), c = {}; D.store.forEach(k => c[k] = (c[k] || 0) + 1);
    sheet(`${head('みんなの棚')}${SH.state === 'solo' ? '<p>この棚は、街につながっているときに使えます。</p>' : status()}<p class="how">余った物を置くと、誰かの冒険や暮らしの助けになります。もらえるのは1日3つまで（今日はあと${Math.max(0, left)}つ）。</p>${free.length ? `<div class="list">${free.map(x => `<button class="it" data-t="take" data-i="${esc(x.id)}"${on && (left > 0 || x.p === D.pid) ? '' : ' disabled'}>${ICON(x.k)}<span>${ITEMS[x.k].n}<small>${x.p === D.pid ? 'あなたが置いた物。押すと戻す' : `${esc(x.by)}さんから。押すともらう`}</small></span></button>`).join('')}</div>` : '<p>今は何も置かれていない。</p>'}${shops.length ? `<h3>店を構えている家</h3><div class="list">${shops.slice(0, 20).map(([h, l]) => `<button class="it" data-go="${esc(h.id)}">${ICON(l[0].k)}<span>${esc(h.hn || h.by + 'の店')}<small>${l.length}品が並んでいる。押すと見に行く</small></span></button>`).join('')}</div>` : ''}<h3>棚に置く（${mine}/6）</h3>${Object.keys(c).length ? `<div class="list">${Object.entries(c).map(([k, n]) => `<button class="it" data-t="put" data-k="${k}"${on && mine < 6 && free.length < 30 ? '' : ' disabled'}>${ICON(k)}<span>${ITEMS[k].n} ×${n}<small>1つ置く</small></span></button>`).join('')}</div>` : '<p class="how">倉庫に、置ける物がない。台所で料理を作ると置ける。</p>'}<p class="how">あなたの品が役に立った回数：${D.thx}回</p>`); SH.view = 'shelf';
  }
};
$('sheet').addEventListener('click', e => {
  const b = e.target.closest('[data-t]'); if (!b || S || b.disabled || SH.state !== 'on') return; const q = b.dataset;
  const give = (k, r, n) => { n = Math.min(n, lack(k, r), D.res[r]); if (n > 0) { D.res[r] -= n; for (let m = n; m > 0; m -= 20) ask({ o: 'g', b: k, k: r, n: Math.min(20, m) }); life('help', n * .5); } return n; };
  if (q.t === 'give' && give(q.k, q.r, 1)) { beep(300, .08); redraw(); }
  if (q.t === 'giveall') { for (const r in JOINT[q.k].need) give(q.k, r, 999); tune([330, 440]); redraw(); }
  if (q.t === 'give' || q.t === 'giveall') { if (D.pend.some(x => x.o === 'g')) spark('build', `「${JOINT[q.k].s}」のために材料を出した`); }
  if (q.t === 'put') { const i = D.store.indexOf(q.k); if (i < 0) return; D.store.splice(i, 1); ask({ o: 'p', k: q.k }); beep(420, .08); redraw(); spark('share', `棚に${ITEMS[q.k].n}を置いた`); }
  if (q.t === 'take') { const x = SH.shelf.find(v => v.id === q.i); if (!x || x.w) return; const day = new Date().toDateString(); if (x.p !== D.pid) D.took = { d: day, n: (D.took?.d === day ? D.took.n : 0) + 1 }; ask({ o: 't', s: x.id }); redraw(); }
});

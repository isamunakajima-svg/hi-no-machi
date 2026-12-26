// ===== 灯くらべ：5つの灯を1つずつ見せ合う。負けても失わず、終わると相手の灯を1つ、もらい火にできる =====
const ELE = { hi: ['火', '#e8502c'], ku: ['草', '#5c9e3a'], mi: ['水', '#2385c4'], yo: ['夜', '#6a52cf'], ka: ['光', '#c98a00'] };
const ELB = { hearth: 'hi', hi: 'hi', home: 'hi', gen: 'hi', herb: 'ku', golem: 'ku', sora: 'ku', build: 'ku', kinoko: 'mi', crystal: 'mi', mina: 'mi', slime: 'mi', nemuri: 'yo', rat: 'yo', night: 'yo', deep: 'yo', wheat: 'ka', gold: 'ka', share: 'ka', haru: 'ka' };
const ELS = ['hi', 'yo', 'mi', 'ku', 'mi', 'ka', 'ku', 'ku', 'ka', 'yo', 'ku', 'hi']; // 種火の性
const BEAT = { hi: { ku: '火が草をつつんだ', ka: '火の明るさが、光をこえた' }, ku: { mi: '草が水を吸いあげた', ka: '草が光を浴びて育った' }, mi: { hi: '水が火をしずめた', yo: '水面が夜を映しとった' }, ka: { yo: '光が夜をはらった', mi: '光が水をすきとおらせた' }, yo: { hi: '夜が火をのみこんだ', ku: '夜が草をねむらせた' } }; // どの性も、2つに強く2つに弱い
const elOf = id => { const l = light(id); return !l ? [] : l.k === 'o' ? [ELB[id.slice(2)]] : l.k === 's' ? [ELS[l.seed]] : l.k === 't' ? TRIL[id.slice(2)].e : [...new Set([ELB[l.pa], ELB[l.pb]])]; }; // 混ぜた灯は2つの性を持つ
const clash = (a, b) => { let n = 0; for (const x of elOf(a)) for (const y of elOf(b)) n += !!BEAT[x][y] - !!BEAT[y][x]; return Math.sign(n); };
const why = (a, b) => { for (const x of elOf(a)) for (const y of elOf(b)) if (BEAT[x][y]) return BEAT[x][y]; return ''; };
const badge = id => `<span class="els">${elOf(id).map(e => `<i style="background:${ELE[e][1]}">${ELE[e][0]}</i>`).join('')}</span>`;
const HANDN = 5, LOAN = ['o.hearth', 'o.crystal', 'o.herb', 'o.night', 'o.wheat', 'o.hi', 'o.slime'], handOk = h => Array.isArray(h) && h.length === HANDN && new Set(h).size === HANDN && h.every(i => typeof i === 'string' && i.length < 40 && light(i));
function myHand() { const h = (Array.isArray(D.hand) ? D.hand : []).filter(i => D.lights[i] && light(i)).slice(0, HANDN); for (const i of [...autoHand(), ...LOAN]) if (h.length < HANDN && !h.includes(i)) h.push(i); return h; }
function autoHand() { const o = {}; for (const i of Object.keys(D.lights).reverse()) for (const e of elOf(i)) (o[e] = o[e] || []).push(i); const out = []; for (let n = 0; n < 3; n++) for (const e of ['hi', 'yo', 'ku', 'ka', 'mi']) { const i = (o[e] || []).find(x => !out.includes(x)); if (i) out.push(i); } return out.slice(0, HANDN); }
const today = () => new Date().toDateString(), GIFTS = 3, gotToday = () => D.mf?.d === today() ? D.mf : (D.mf = { d: today(), n: 0, w: [] });
const foreign = id => { const l = light(id); return !!l && (l.k === 'm' || l.k === 's') && l.seed !== MYSEED; };
const DU = { on: false, net: null, wait: null, asks: new Map(), seen: new Set() }; SH.duels = []; SH.replies = [];

// ----- 街の人の手もと（日替わり） -----
const NPCS = { haru: [7, 'ハルは、気分で出してくる'], gen: [11, 'ゲンは、火の灯が好き'], sora: [3, 'ソラは、おっとりしているが読みが深い'], mina: [9, 'ミナは、相手の手をよく見ている'] };
function npcHand(who) { let s = [...(today() + who)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 7) || 7; const r = n => (s = s * 16807 % 2147483647) % n, sd = NPCS[who][0] === MYSEED ? (MYSEED + 5) % 12 : NPCS[who][0], h = [`o.${who}`]; r(9); while (h.length < HANDN) { const a = who === 'gen' && r(3) ? ['hearth', 'hi', 'home', 'gen'][r(4)] : BK[r(20)], b = BK[r(20)]; if (a === b) continue; const i = h.length < 2 ? `o.${a}` : mixId(a, b, sd); if (!h.includes(i)) h.push(i); } return h; }
function npcPick() { const o = DU.opp, left = o.hand.map((_, i) => i).filter(i => !o.used.has(i)), mine = DU.my.filter((_, i) => !DU.used.has(i)), k = { haru: 0, gen: .8, sora: 1.6, mina: 2.6 }[o.who] || 0, w = left.map(i => Math.exp(k * mine.reduce((s, m) => s + clash(o.hand[i], m), 0) / mine.length)); let r = Math.random() * w.reduce((a, b) => a + b, 0); return left[Math.max(0, w.findIndex(v => (r -= v) < 0))]; }

// ----- 灯の祠の画面 -----
const shTabs = p => `<div class="ctab four">${[['mix', '混ぜる'], ['duel', '灯くらべ'], ['trial', '試練'], ['night', '長い夜']].map(([k, n]) => `<button data-sh="${k}" class="${k === p ? 'on' : ''}">${n}</button>`).join('')}</div>`;
const WHEEL = `<div class="wheel">${Object.keys(ELE).map(k => { const i = e => `<i style="background:${ELE[e][1]}">${ELE[e][0]}</i>`; return `<p>${i(k)}　は　${Object.keys(BEAT[k]).map(i).join(' ')}　に強い</p>`; }).join('')}</div>`;
const handRow = h => `<div class="hand">${h.map(i => `<div>${flame(light(i))}${badge(i)}</div>`).join('')}</div>`;
function duelMenu() {
  const m = gotToday(), h = myHand(), loan = h.some(i => !D.lights[i]), live = [...NET.others.values()].filter(o => o.pid && !o.s), letters = SH.duels.filter(d => d.id !== D.pid), mine = SH.duels.find(d => d.id === D.pid) || D.pend.some(q => q.o === 'c'), mark = k => m.w.includes(k) ? '　今日はもう分けてもらった' : '';
  sheet(`${head('灯の祠')}${shTabs('duel')}<p>灯を5つ持ち寄って、1つずつ同時に見せ合います。<b>負けても、灯はなくなりません。</b>終わると、相手の灯を1つ分けてもらえます（今日はあと${Math.max(0, GIFTS - m.n)}つ）。</p><details class="card"><summary>強さの決まり</summary>${WHEEL}<p>混ぜた灯は、2つの性をあわせ持ちます。</p></details><h3>持っていく5つ</h3>${handRow(h)}${loan ? '<p class="how">足りない分は、祠が貸してくれます。</p>' : ''}<button data-du="hand">選び直す</button><h3>街の人と</h3><div class="list">${Object.keys(NPCS).map(k => `<button class="it" data-du="npc" data-k="${k}">${flame(light(`o.${k}`))}<span>${FOLK[k].n}<small>${NPCS[k][1]}${mark(k)}</small></span></button>`).join('')}</div><h3>いま街にいる人と</h3>${live.length ? `<div class="list">${live.map(o => `<button class="it" data-du="ask" data-k="${esc(o.pid)}"><span>${esc(o.name)}<small>申し込む${mark(o.pid)}</small></span></button>`).join('')}</div>` : '<p class="how">今は他に誰もいません。下の挑戦状なら、相手がいない時間でも勝負できます。</p>'}<h3>置いてある挑戦状</h3>${letters.length ? `<div class="list">${letters.slice(0, 20).map(d => `<button class="it" data-du="letter" data-k="${esc(d.id)}"><span>${esc(d.by)}<small>${day(d.t)}に置いた${mark(d.id)}</small></span></button>`).join('')}</div>` : '<p class="how">まだ1通もありません。</p>'}<button class="big" data-du="put"${SH.state === 'on' ? '' : ' disabled'}>${mine ? 'この5つで挑戦状を置き直す' : 'この5つで挑戦状を置く'}</button><p class="how">上に並んでいる順番で出します。誰かが受けてくれると、その人の灯が1つ届きます。</p>`); SH.view = 'duelMenu';
}
const HV = { el: '', n: 45 };
function handView() {
  const h = HV.h = HV.h || myHand().filter(i => D.lights[i]), all = Object.keys(D.lights).filter(i => light(i) && (!HV.el || elOf(i).includes(HV.el))).reverse();
  sheet(`${head('持っていく5つ')}<div class="mixtop"><div class="hand">${Array.from({ length: HANDN }, (_, i) => h[i] ? `<button data-hd="${i}" aria-label="${light(h[i]).n}を外す">${flame(light(h[i]))}${badge(h[i])}</button>` : '<div><em>あき</em></div>').join('')}</div><div class="row"><button class="p" data-du="handok">これで決める</button><button data-du="auto">おまかせ</button></div></div><div class="ctab five">${Object.entries(ELE).map(([k, [n]]) => `<button data-he="${k}" class="${HV.el === k ? 'on' : ''}">${n}</button>`).join('')}</div><div class="fgrid">${all.slice(0, HV.n).map(i => `<button data-hp="${i}" class="${h.includes(i) ? 'on' : ''}">${flame(light(i))}<span>${light(i).n}</span>${badge(i)}</button>`).join('')}</div>${all.length > HV.n ? '<button data-du="more">もっと見る</button>' : ''}`);
}

// ----- 勝負 -----
function duelStart(mode, opp) { // opp: { name, ava, hand, key, who }
  sheet(''); $('ask').hidden = true; goal = null; keys.clear(); Object.assign(DU, { on: true, mode, opp: { ...opp, used: new Set() }, my: myHand(), used: new Set(), r: 0, sc: [0, 0], pick: null, sel: null, busy: false, over: false, log: [], seq: (DU.seq || 0) + 1 }); $('duel').hidden = false; $('hud').hidden = true;
  $('dvs').innerHTML = `<div><canvas width="${PX}" height="${PX}"></canvas><b>${esc(D.ava?.name || 'あなた')}</b></div><div><canvas width="${PX}" height="${PX}"></canvas><b>${esc(opp.name)}</b></div>`; const cs = $('dvs').querySelectorAll('canvas'); photo({ ...AVA0, ...D.ava }, 'head', cs[0]); photo({ ...AVA0, ...opp.ava }, 'head', cs[1]); tune([392, 523, 659]); duelDraw(); $('dmid').innerHTML = '<p class="dbig">灯くらべ、はじめ！</p>'; clockStart();
}
function clockStart() { DU.till = DU.mode === 'live' ? Date.now() + 40000 : 0; }
function duelDraw() {
  const o = DU.opp, sel = DU.sel; $('dsc').innerHTML = DU.sc.map((n, i) => `<span>${'●'.repeat(n)}${'○'.repeat(Math.max(0, 3 - n))}</span>`).join(`<b>${Math.min(HANDN, DU.r + 1)}回目</b>`);
  $('dopp').innerHTML = o.hand.map((id, i) => { const c = sel === null || o.used.has(i) ? 0 : clash(DU.my[sel], id); return `<div class="${o.used.has(i) ? 'off' : ''}">${flame(light(id))}${badge(id)}${sel === null || o.used.has(i) ? '' : `<em class="${c > 0 ? 'win' : c < 0 ? 'lose' : ''}">${c > 0 ? '勝てる' : c < 0 ? '負ける' : 'あいこ'}</em>`}</div>`; }).join('');
  $('dmy').innerHTML = DU.my.map((id, i) => `<button data-dp="${i}" class="${i === sel ? 'on' : ''}"${DU.used.has(i) || DU.busy || DU.pick !== null ? ' disabled' : ''} aria-label="${light(id).n}">${flame(light(id))}${badge(id)}</button>`).join('');
  $('dname').textContent = sel === null ? DU.pick === null ? '出す灯を選んでください' : '相手を待っています…' : light(DU.my[sel]).n; $('dgo').disabled = sel === null || DU.busy;
}
function duelCommit() { // 出す灯を決める
  if (DU.sel === null || DU.busy || DU.pick !== null) return; DU.pick = DU.sel; DU.sel = null; beep(440, .08); if (DU.mode === 'live') { DU.net = { ...DU.net, r: DU.r + 1 }; tell(true); duelDraw(); $('dmid').innerHTML = '<p class="dbig">……</p>'; liveStep(); } else { const i = DU.mode === 'letter' ? DU.r : npcPick(); duelReveal(i); }
}
function duelReveal(oi) {
  if (DU.busy) return; const a = DU.my[DU.pick], b = DU.opp.hand[oi], c = clash(a, b), seq = DU.seq; DU.busy = true; DU.used.add(DU.pick); DU.opp.used.add(oi); duelDraw(); $('dname').textContent = '';
  $('dmid').innerHTML = `<div class="dcl ${calm ? '' : 'in'}"><div class="${c < 0 ? 'lo' : c > 0 ? 'hi' : ''}">${flame(light(a))}<span>${light(a).n}</span></div><div class="${c > 0 ? 'lo' : c < 0 ? 'hi' : ''}">${flame(light(b))}<span>${light(b).n}</span></div></div><p class="dres"></p>`; beep(330, .12); beep(330, .12, 'triangle', .09, 330, .18);
  setTimeout(() => { if (seq !== DU.seq || !DU.on) return; const t = c > 0 ? why(a, b) : c < 0 ? why(b, a) : 'ふたつの灯が、並んで揺れた'; $('dmid').querySelector('.dres').innerHTML = `${t}<b>${c > 0 ? '1つ取った！' : c < 0 ? '1つ取られた' : 'あいこ'}</b>`; $('dmid').firstChild.classList.add('go'); if (c > 0) { DU.sc[0]++; tune([660, 880]); } else if (c < 0) { DU.sc[1]++; beep(260, .2, 'triangle', .08, 150); } else tune([494, 494]); duelDraw(); $('dname').textContent = ''; }, calm ? 200 : 750);
  setTimeout(() => { if (seq !== DU.seq || !DU.on) return; DU.r++; DU.pick = null; DU.busy = false; if (DU.r >= HANDN) return duelEnd(); clockStart(); duelDraw(); if (DU.mode === 'live') liveStep(); }, 2500);
}
function duelEnd(gone) {
  if (DU.over) return; DU.over = true; const [a, b] = DU.sc, w = a > b ? 1 : a < b ? -1 : 0, o = DU.opp, m = gotToday(); DU.w = w; D.duels = D.duels || [0, 0, 0]; D.duels[w > 0 ? 0 : w < 0 ? 1 : 2]++; if (w > 0) SFX.win(); else tune([523, 494, 523]);
  if (DU.mode === 'npc') { D.row = w < 0 ? [] : w > 0 ? [...new Set([...(D.row || []), o.who])] : D.row || []; if (D.row.length >= 4) passTrial('four', '街の4人に、続けて勝った'); }
  if (w && DU.r >= HANDN) passTrial('first', `${o.name}と灯くらべをした`); const can = [...new Set(o.hand)].filter(i => foreign(i) && !D.lights[i]), ok = can.length && m.n < GIFTS && !m.w.includes(o.key); save();
  $('duel').hidden = true; $('hud').hidden = false; DU.on = false; const back = DU.mode; if (back === 'letter' && !gone) { const g = DU.my.filter(i => D.lights[i] && light(i).k === 'm')[0] || `s.${MYSEED}`; ask({ o: 'v', to: o.key, x: { w: -w, g } }); }
  sheet(`<h2>${gone ? '相手が街を離れた' : w > 0 ? '灯くらべに勝った！' : w < 0 ? '今回は、相手の灯が明るかった' : '引き分け。いい勝負だった'}</h2><p>${a}対${b}。${w < 0 ? '灯は1つも減っていません。' : ''}${w < 0 ? '順番を変えるだけで、結果はがらりと変わります。' : ''}</p>${ok ? `<h3>${esc(o.name)}から、もらい火を1つ</h3><div class="fgrid">${can.map(i => `<button data-dg="${i}">${flame(light(i))}<span>${light(i).n}</span></button>`).join('')}</div>` : `<p class="how">${m.n >= GIFTS ? `もらい火は1日${GIFTS}つまで。また明日。` : m.w.includes(o.key) ? 'この人からは、今日はもう分けてもらいました。' : '相手の灯は、もう全部持っています。'}</p>`}<div class="row"><button data-du="menu">灯くらべへ戻る</button><button data-close>終わる</button></div>`); DU.gk = o.key; DU.gn = o.name; if (back === 'live') setTimeout(() => { if (!DU.on) { DU.net = null; tell(true); } }, 9000);
}
function duelQuit() { DU.seq++; DU.on = false; DU.net = null; tell(true); $('duel').hidden = true; $('hud').hidden = false; duelMenu(); }

// ----- いま街にいる人との勝負。お互いが決めるまで、出した灯は送らない -----
const cleanDuel = g => g && typeof g === 'object' && ['ask', 'play', 'no'].includes(g.k) && idOk(g.to) && idOk(g.m) ? { k: g.k, to: g.to, m: g.m, h: handOk(g.h) ? g.h : null, r: pickN(g.r, HANDN + 1, 0), p: (Array.isArray(g.p) ? g.p : []).slice(0, HANDN).map(i => pickN(i, HANDN, 0)) } : null;
const byPid = p => [...NET.others.values()].find(o => o.pid === p);
function duelAsk(pid) { const o = byPid(pid); if (!o) return duelMenu(); DU.net = { k: 'ask', to: pid, m: newId(), h: myHand(), r: 0, p: [] }; tell(true); DU.wait = { pid, name: o.name, t: Date.now() }; sheet(`<h2>${esc(o.name)}さんに申し込みました</h2><p>返事を待っています。</p><button data-du="cancel">やめる</button>`); }
function duelHear() { // 相手の様子が届くたびに呼ばれる
  if (DU.wait) { const o = byPid(DU.wait.pid), g = o?.du; if (!o || Date.now() - DU.wait.t > 45000 || g?.to === D.pid && g.m === DU.net?.m && g.k === 'no') { const n = DU.wait.name; DU.wait = null; DU.net = null; tell(true); sheet(`<h2>また今度</h2><p>${esc(n)}さんは、今は手が離せないようです。</p><button data-du="menu">戻る</button>`); } else if (g && g.to === D.pid && g.m === DU.net.m && g.k === 'play' && g.h) { DU.wait = null; DU.net = { ...DU.net, k: 'play' }; duelStart('live', { name: o.name, ava: o.ava, hand: g.h, key: o.pid }); DU.my = DU.net.h; duelDraw(); tell(true); } }
  for (const o of NET.others.values()) { const g = o.du; if (!g || g.k !== 'ask' || g.to !== D.pid || !g.h || DU.seen.has(g.m)) continue; DU.seen.add(g.m); if (S || BM.on || MK.on || DU.on || DU.wait) { if (!DU.on && !DU.wait) { DU.net = { k: 'no', to: o.pid, m: g.m }; tell(true); } say(`${o.name}が灯くらべに誘っていた`); continue; } DU.inv = { o, g, t: Date.now() }; $('ask').querySelector('span').textContent = `${o.name}さんから、灯くらべの申し込み`; $('ask').hidden = false; tune([659, 784, 659]); }
  if (DU.inv && (Date.now() - DU.inv.t > 42000 || DU.inv.o.du?.m !== DU.inv.g.m)) { DU.inv = null; $('ask').hidden = true; } if (DU.on && DU.mode === 'live') liveStep();
}
function duelAnswer(yes) { const v = DU.inv; DU.inv = null; $('ask').hidden = true; if (!v) return; DU.net = { k: yes ? 'play' : 'no', to: v.o.pid, m: v.g.m, h: myHand(), r: 0, p: [] }; if (yes) { duelStart('live', { name: v.o.name, ava: v.o.ava, hand: v.g.h, key: v.o.pid }); DU.my = DU.net.h; duelDraw(); } tell(true); }
function liveStep() {
  if (!DU.on || DU.mode !== 'live' || DU.over) return; const o = byPid(DU.opp.key), g = o?.du; if (!o || g && (g.m !== DU.net?.m || g.k === 'no') || !g && DU.r > 0) return duelEnd(true); if (!g || g.k !== 'play') return;
  if (DU.pick !== null && !DU.busy && g.r > DU.r && DU.net.p.length <= DU.r) { DU.net = { ...DU.net, p: [...DU.net.p, DU.pick] }; tell(true); } if (DU.pick !== null && !DU.busy && g.p.length > DU.r && DU.net.p.length > DU.r) { const i = g.p[DU.r]; if (DU.opp.used.has(i)) return duelEnd(true); duelReveal(i); }
}
setInterval(() => { if (NET.on && (DU.wait || DU.inv || DU.on && DU.mode === 'live')) duelHear(); if (!DU.on || !DU.till || DU.over) { $('dclk').textContent = ''; return; } const s = Math.ceil((DU.till - Date.now()) / 1000); $('dclk').textContent = DU.pick === null && !DU.busy && s <= 20 ? `あと${Math.max(0, s)}秒` : ''; if (s <= 0 && DU.pick === null && !DU.busy) { DU.sel = DU.my.findIndex((_, i) => !DU.used.has(i)); duelCommit(); } if (s < -20) duelEnd(true); }, 500);

// ----- 挑戦状 -----
function onDuels(s) { SH.duels = rows(s).filter(x => idOk(x.id) && handOk(x.h)).map(x => ({ id: x.id, by: cleanName(x.n), a: cleanAva(typeof x.a === 'string' ? parse(x.a) : x.a), h: x.h, t: num(x.t, 0, 1e14) })).sort((a, b) => b.t - a.t); if (s.metadata.fromCache) return; const m = SH.duels.find(d => d.id === D.pid); D.pend = D.pend.filter(q => q.o !== 'c' || !(m && m.t >= q.x.t)); save(); if (SH.view === 'duelMenu' && !$('sheet').hidden && !S) keepScroll(duelMenu); }
function onReplies(s) {
  SH.replies = rows(s).filter(x => idOk(x.id) && idOk(x.to)).map(x => ({ id: x.id, to: x.to, by: cleanName(x.n), w: x.w === 1 ? 1 : x.w === -1 ? -1 : 0, g: typeof x.g === 'string' && light(x.g) ? x.g : '', t: num(x.t, 0, 1e14) })); if (s.metadata.fromCache) return; D.pend = D.pend.filter(q => q.o === 'v' ? !SH.replies.some(r => r.id === q.i) && Date.now() - q.x.t < 864e5 : q.o === 'r' ? SH.replies.some(r => r.id === q.s) : true);
  D.rseen = (D.rseen || []).slice(-60); for (const r of SH.replies) if (r.to === D.pid && !D.rseen.includes(r.id)) { D.rseen.push(r.id); D.pend.push({ i: newId(), o: 'r', s: r.id }); say(`${r.by}が、あなたの挑戦状に応えた（あなたの${r.w > 0 ? '勝ち' : r.w < 0 ? '負け' : '引き分け'}）`, 'good'); if (r.g && foreign(r.g)) gainLight(r.g, `${r.by}からのもらい火`); setTimeout(flush, 1200); }
  if (SH.write) for (const r of SH.replies) if (Date.now() - r.t > 12096e5) run({ i: `old-${r.id}`, o: 'r', s: r.id }, false); save();
}

// ----- 操作 -----
$('sheet').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled || S) return; const q = b.dataset;
  if (q.sh) ({ mix: mixView, duel: duelMenu, trial: trialView })[q.sh]?.();
  if (q.hp) { const h = HV.h, i = h.indexOf(q.hp); if (i >= 0) h.splice(i, 1); else if (h.length < HANDN) h.push(q.hp); else beep(160, .08); beep(480, .05); keepScroll(handView); } if (q.hd) { HV.h.splice(+q.hd, 1); keepScroll(handView); } if (q.he) { HV.el = HV.el === q.he ? '' : q.he; HV.n = 45; handView(); }
  if (q.dg) { const m = gotToday(); if (m.n >= GIFTS || m.w.includes(DU.gk)) return; m.n++; m.w.push(DU.gk); const l = light(q.dg); gainLight(q.dg, `${DU.gn}からのもらい火`, true); save(); tune([523, 784, 1047]); sheet(`<div class="reveal">${flame(l)}<small>${esc(DU.gn)}から、もらい火</small><h2>${l.n}</h2><p>${l.st}</p><p class="how">分けた人の灯も、消えずに残っています。</p></div><div class="row"><button class="p" data-du="menu">灯くらべへ戻る</button><button data-close>終わる</button></div>`); }
  switch (q.du) {
    case 'ppl': people(); break; case 'menu': duelMenu(); break; case 'hand': HV.h = null; HV.el = ''; HV.n = 45; handView(); break; case 'more': HV.n += 60; keepScroll(handView); break; case 'auto': HV.h = autoHand(); handView(); break; case 'handok': D.hand = HV.h; save(); duelMenu(); break;
    case 'npc': duelStart('npc', { name: FOLK[q.k].n, ava: FOLK[q.k].look, hand: npcHand(q.k), key: q.k, who: q.k }); break; case 'ask': duelAsk(q.k); break; case 'cancel': DU.wait = null; DU.net = null; tell(true); duelMenu(); break;
    case 'letter': { const d = SH.duels.find(x => x.id === q.k); if (d) { duelStart('letter', { name: d.by, ava: d.a, hand: d.h, key: d.id }); } break; }
    case 'put': D.pend = D.pend.filter(x => x.o !== 'c'); ask({ o: 'c', x: { h: myHand(), t: Date.now(), a: D.ava } }); SFX.get(); keepScroll(duelMenu); say('挑戦状を祠に置いた', 'good'); break;
  }
});
$('duel').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.dp) { DU.sel = DU.sel === +b.dataset.dp ? null : +b.dataset.dp; beep(480, .05); duelDraw(); } if (b.id === 'dgo') duelCommit(); if (b.id === 'dquit') duelQuit(); });
$('ask').addEventListener('click', e => { const b = e.target.closest('button'); if (b) duelAnswer(b.dataset.y === '1'); });

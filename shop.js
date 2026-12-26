// ===== 預けて売る：よろず屋に品物を預けると、街の人や他の人が買っていく。家に「店の台」があると、同じ品がそこにも並ぶ =====
const TILL0 = 4, SHOPN = 6, SHOPDAY = 2, VISIT = 9e6; // 誰でも預けられる数、台1つで増える並ぶ数、同じ店で1日にもらえる数、街の人が来る間隔（2時間半）
const stallsOf = h => Math.min(2, cleanProps(h?.p).filter(p => p[0] === 'stall').length), stockOf = id => SH.shelf.filter(x => x.shop && !x.w && x.p === id && !D.pend.some(q => q.o === 't' && q.s === x.id));
const putting = () => D.pend.filter(q => q.o === 'p' && q.x && !SH.shelf.some(x => x.id === q.i)), WISH = { '': ['自由にどうぞ', 0, 1], a: ['お手ごろ', 1.2, 1], b: ['ふつう', 1.6, .85], c: ['高め', 2.2, .5] }, costOf = (k, y) => Math.round((PRICE[k] || 0) * (WISH[y] || WISH[''])[1] / 5) * 5, wishT = (y, k) => y ? `${costOf(k, y).toLocaleString()}こはく` : '自由にどうぞ'; // 値段は品物ごとに決まった3段階。[呼び名, 倍率, 街の人が買う割合]
const LINES = {
  haru: { bread: ['ふわふわ！ もう1つ食べたいな', 'おうちに持って帰る！'], weapon: ['かっこいい！ 剣士ごっこする！'], herb: ['にがいけど、がまんする'] },
  gen: { bread: ['仕事の合間に、こいつは助かる'], weapon: ['いい出来だ。道具は嘘をつかねえ'], herb: ['腰にも効くといいんだが'] },
  sora: { bread: ['畑で食べると、もっとおいしいの'], weapon: ['もぐら除けに、ちょうどよさそう'], herb: ['いい香り。ていねいに育てたのね'] },
  mina: { bread: ['これで、もう1階深く潜れる'], weapon: ['次の冒険の相棒にするよ'], herb: ['切らしていたんだ。恩に着る'] }
};
const isShop = () => !!D.home && stallsOf(D.home) > 0, shopNote = e => { D.slog = [{ ...e, t: Date.now() }, ...(D.slog || [])].slice(0, 12); };

function shopView(h) {
  const mine = h.id === D.pid, on = SH.state === 'on', l = stockOf(h.id), name = esc(h.hn || `${h.by}の店`); SHV.h = h;
  if (!mine) {
    const n = tookAt(h.id), full = n >= SHOPDAY; sheet(`${head(name)}${on ? '' : status() || '<p>お店は、街につながっているときに開いています。</p>'}<p>${esc(h.by)}さんのお店。手持ちは ${amb(D.amb || 0)}。同じお店で買えるのは、1日${SHOPDAY}つまでです（今日はあと${Math.max(0, SHOPDAY - n)}つ）。</p>${l.length ? `<div class="list">${l.map(x => { const c = costOf(x.k, x.y), ok = on && !full && (D.amb || 0) >= c; return `<button class="it" data-sp="take" data-i="${esc(x.id)}"${ok ? '' : ' disabled'}>${ICON(x.k)}<span>${ITEMS[x.k].n}<small>${ITEMS[x.k].d}</small><small class="wish">${wishT(x.y, x.k)}${(D.amb || 0) < c ? '（足りない）' : ''}</small></span></button>`; }).join('')}</div>` : '<p class="how">今日は売り切れのようです。また来てみましょう。</p>'}`); SH.view = 'shop'; return;
  }
  sheet(`${head(name)}<p class="how">ここには、よろず屋に預けた品が並びます。</p>${consign()}`); SH.view = 'shop';
}
const capOf = () => TILL0 + (D.home ? stallsOf(D.home) * SHOPN : 0);
function tillAdd(n) { D.till = (D.till || 0) + n; save(); }
const tillBox = () => D.till > 0 ? `<button class="big till" data-sp="till">売り上げを受け取る　${amb(D.till)}</button>` : '';
function consign() { // 預けている品と、預ける品の画面
  const on = SH.state === 'on', l = stockOf(D.pid), cap = capOf(), wait = putting(), used = l.length + wait.length, c = {}; D.store.forEach(k => c[k] = (c[k] || 0) + 1); const w = D.wish = D.wish && Object.hasOwn(WISH, String(D.wish)) ? D.wish : 'b';
  return `${tillBox()}${on ? status() : status() || '<p>品物を預けられるのは、街につながっているときです。</p>'}<h3>預けている品（${used}/${cap}）</h3>${used ? `<div class="list">${l.map(x => `<button class="it" data-sp="back" data-i="${esc(x.id)}">${ICON(x.k)}<span>${ITEMS[x.k].n}<small>${wishT(x.y, x.k)}。押すと引き取る</small></span></button>`).join('')}${wait.map(q => `<div class="it">${ICON(q.k)}<span>${ITEMS[q.k].n}<small>預けています…</small></span></div>`).join('')}</div>` : '<p class="how">まだ何も預けていません。すぐに売るより高く売れますが、買い手がつくまで待ちます。</p>'}
<h3>倉庫から預ける</h3><p class="how">先に値段を選びます。高いと、街の人が買わずに帰ることもあります。</p><div class="wishes three">${Object.entries(WISH).filter(([y]) => y).map(([y, [n]]) => `<button data-sp="wish" data-y="${y}" class="${y === w ? 'on' : ''}">${n}</button>`).join('')}</div>${Object.keys(c).length ? `<div class="list">${Object.entries(c).map(([k, n]) => `<button class="it" data-sp="put" data-k="${k}"${on && used < cap ? '' : ' disabled'}>${ICON(k)}<span>${ITEMS[k].n} ×${n}<small>${used < cap ? `${wishT(w, k)}で1つ預ける（すぐ売ると${oneP(k, soldN(k))}）` : 'もういっぱいです'}</small></span></button>`).join('')}</div>` : '<p class="how">倉庫に預けられる物がありません。台所で料理を作るか、洞窟や街の外れで見つけてきましょう。</p>'}
${isShop() ? '' : `<p class="how">家に「店の台」を置くと、預けられる数が${SHOPN}つ増えて、同じ品が家にも並びます。</p>`}${D.slog?.length ? `<h3>売れた記録</h3><div class="slog">${D.slog.map(e => `<p><b>${esc(e.n)}</b>が${ITEMS[e.k]?.n || '品物'}を${e.r > 0 ? `買った。${e.r}こはく` : '持っていった'}${e.s ? `<br>「${esc(e.s)}」` : ''}<small>${day(e.t)}</small></p>`).join('')}</div>` : ''}`;
}
function othersStock() { // みんなが預けた品
  const l = SH.shelf.filter(x => x.shop && !x.w && x.p !== D.pid && !D.pend.some(q => q.o === 't' && q.s === x.id)).slice(-30).reverse(), on = SH.state === 'on'; if (!l.length) return '';
  return `<h3>みんなが預けた品</h3><p class="how">代金は、預けた人に届きます。同じ人から買えるのは1日${SHOPDAY}つまで。</p><div class="list">${l.map(x => { const c = costOf(x.k, x.y); return `<button class="it" data-sp="take" data-i="${esc(x.id)}"${on && tookAt(x.p) < SHOPDAY && (D.amb || 0) >= c ? '' : ' disabled'}>${ICON(x.k)}<span>${ITEMS[x.k].n}<small>${esc(x.by)}さんから。${ITEMS[x.k].d}</small></span>${c ? amb(c) : '無料'}</button>`; }).join('')}</div>`;
}
const SHV = { h: null }, tookAt = id => D.stook?.d === today() ? D.stook[id] || 0 : 0; VS.shop = () => { if (SHV.h) shopView(SHV.h); };
$('sheet').addEventListener('click', e => {
  const b = e.target.closest('[data-sp]'), q = b?.dataset; if (!b || b.disabled || S) return; if (q.sp === 'wish') { D.wish = q.y; save(); beep(480, .05); redraw(); return; } if (q.sp === 'till') { const n = D.till || 0; if (n < 1) return; D.till = 0; earn(n); life('trade', n); SFX.lv(); townHud(); redraw(); say(`売り上げ${n.toLocaleString()}こはくを受け取った`, 'good'); return; } if (SH.state !== 'on') return;
  if (q.sp === 'put') { const i = D.store.indexOf(q.k); if (i < 0 || stockOf(D.pid).length + putting().length >= capOf()) return; D.store.splice(i, 1); if (!D.npc) D.npc = { at: Date.now() - VISIT + 75e3 }; ask({ o: 'p', k: q.k, x: { y: D.wish } }); tune([523, 659]); spark('share', `よろず屋に${ITEMS[q.k].n}を預けた`); redraw(); }
  if (q.sp === 'back') { ask({ o: 't', s: q.i }); beep(320, .08); redraw(); }
  if (q.sp === 'take') { const x = SH.shelf.find(v => v.id === q.i); if (!x || x.w || x.p === D.pid || tookAt(x.p) >= SHOPDAY || (D.amb || 0) < costOf(x.k, x.y)) return; const c = costOf(x.k, x.y); D.amb -= c; D.stook = { ...(D.stook?.d === today() ? D.stook : { d: today() }), [x.p]: tookAt(x.p) + 1 }; ask({ o: 't', s: x.id, y: c }); redraw(); }
});

// ----- 街の人が買いに来る -----
function shopTick() {
  if (SH.state !== 'on' || S || !D.npc) return; const now = Date.now(); if (now - D.npc.at < VISIT) return; let n = 0; const sent = new Set();
  D.npc.at = Math.max(D.npc.at, now - VISIT * 12); while (now - D.npc.at >= VISIT && n < 3) { D.npc.at += VISIT; const x = stockOf(D.pid).filter(v => v.t <= D.npc.at && !sent.has(v.id))[0]; if (!x) continue; if (Math.random() > WISH[x.y][2]) { say(`${FOLK[['haru', 'gen', 'sora', 'mina'][Math.random() * 4 | 0]].n}がよろず屋をのぞいた。「${ITEMS[x.k].n}、欲しいけど、ちょっと高いかな」`); n++; continue; } sent.add(x.id); n++; ask({ o: 't', s: x.id, npc: ['haru', 'gen', 'sora', 'mina'][Math.random() * 4 | 0] }); } if (n >= 3) D.npc.at = now; save();
}
function npcTook(q, x) { // 街の人は、お礼に材料を1つ置いていく
  const r = x.y ? costOf(x.k, x.y) : 0, g = r ? '' : ['wood', 'wood', 'stone', 'stone', 'wheat', 'shroom'][Math.random() * 6 | 0], f = FOLK[q.npc], c = ITEMS[x.k].c, ls = LINES[q.npc]?.[['shield', 'tool'].includes(c) ? 'weapon' : c] || LINES[q.npc]?.bread, s = ls[Math.random() * ls.length | 0]; if (r) tillAdd(r); else D.res[g]++; D.thx++; shopNote({ n: f.n, k: x.k, r, s }); say(r ? `${f.n}が、よろず屋で${ITEMS[x.k].n}を買った。「${s}」　売り上げ${r}こはく` : `${f.n}「${s}」　${ITEMS[x.k].n}のお礼に${RES[g]}1つ`, 'good'); if (!S) SFX.lv(); townHud();
}
setInterval(shopTick, 15000);

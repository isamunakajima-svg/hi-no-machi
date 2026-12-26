// ===== みんなの丘：自分の土地にブロックで家を建て、見つけた物を飾る =====
const HB = .5, HN = 16, HH = 14, HC = [0, 70], LOTX = 11, LOTZ = 12.5, PER = 12; // HB: 1ブロックの大きさ
// [記号, 名前, 材料（なければ使い放題）, 横の模様, 上の模様, 性質]
const BLK = [
  ['a', '土', '', 'dirt'], ['b', '草', '', 'grass', 'grasst'], ['z', '砂', '', 'sand'], ['x', '雪', '', 'snow'], ['y', '水', '', 'water', 'water', 'clear'],
  ['c', '白しっくい', '', 'pl#fbf3e2'], ['d', '桃しっくい', '', 'pl#f4b9a8'], ['e', '黄しっくい', '', 'pl#f2d27c'], ['f', '空しっくい', '', 'pl#a9d3de'],
  ['g', '板', 'wood', 'plank#d39a5c'], ['i', '濃い板', 'wood', 'plank#7a4c30'], ['h', '丸太', 'wood', 'log', 'logt'],
  ['k', '石積み', 'stone', 'stone#a9a294'], ['l', '白い石', 'stone', 'stone#e6e0d2'], ['j', '岩', '', 'rough'], ['w', '苔石', 'stone', 'moss'], ['m', 'れんが', 'stone', 'brick'], ['n', '石畳', 'stone', 'pave'],
  ['r', 'わら', 'wheat', 'straw'], ['t', 'ガラス', 'crystal', 'glass', 'glass', 'clear'], ['u', '水晶', 'crystal', 'cryst', 'cryst', 'glow'], ['v', '光るきのこ', 'shroom', 'shr', 'shr', 'glow']
];
const ROOF = [['A', '赤い屋根', 'stone', 'tile#d9563c'], ['E', '青い屋根', 'stone', 'tile#3f7fa6'], ['I', '緑の屋根', 'stone', 'tile#5b8f56'], ['M', 'わら屋根', 'wheat', 'straw'], ['Q', 'テントの布', 'wheat', 'cloth']]; // 斜めの形。4つの向きに記号を1つずつ使う
const BID = new Map(), BDEF = [null]; BLK.forEach(([c, n, fam, s, t, k]) => { BID.set(c, BDEF.length); BDEF.push({ c, n, fam, s, t: t || s, k: k || '' }); }); ROOF.forEach(([c, n, fam, s]) => { for (let r = 0; r < 4; r++) { const q = String.fromCharCode(c.charCodeAt(0) + r); BID.set(q, BDEF.length); BDEF.push({ c: q, n, fam, s, t: s, k: 'slope', r }); } });
const FAMN = { wood: ['木材', 16], stone: ['石材', 16], crystal: ['水晶', 8], wheat: ['小麦', 16], shroom: ['光るキノコ', 8] }; // 材料1つから作れるブロックの数
const PROP = { // 家具 [名前, 材料]
  door: ['扉', 'wood'], window: ['窓', 'wood'], case: ['コレクションケース', 'wood'], sign: ['看板', 'wood'], stall: ['店の台', 'wood'], table: ['机', 'wood'], chair: ['いす', 'wood'], bed: ['ベッド', 'wood'], shelf: ['本棚', 'wood'], rug: ['じゅうたん', 'wheat'], lamp: ['ランタン', 'stone'], oven: ['かまど', 'stone'], barrel: ['たる', 'wood'], pot: ['花鉢', 'stone'], tree: ['庭木', 'wood'], fence: ['柵', 'wood'], chim: ['えんとつ', 'stone']
};
const treAt = i => i < 5 ? '地下3階' : i < 7 ? '地下10階' : i < 8 ? '地下20階' : `底なしの洞窟の${(i - 7) * 10}階`, TRE = Core.TREASURES, FIG = ['slime', 'rat', 'golem'];

// ----- 家のデータ -----
// 地下は家ごとに別の空間。土地の外側へ8マスずつ広がり、10段掘れる（すぐ下の1段だけは土地の中）
const UD = 10, UW = 8, GND = HN * HN * HH, UN = HN + UW * 2;
const cellI = (x, y, z) => y >= 0 ? y * 256 + z * 16 + x : GND + (-1 - y) * UN * UN + (z + UW) * UN + x + UW, inLot = (x, y, z) => y >= -1 ? x >= 0 && z >= 0 && x < HN && y < HH && z < HN : y >= -UD && x >= -UW && z >= -UW && x < HN + UW && z < HN + UW;
const NATS = new Map(); function natOf(id) { // 掘る前の地下。上は土、下は岩、ところどころに水晶や光るきのこ
  if (NATS.has(id)) return NATS.get(id); const n = new Uint8Array(UD * UN * UN), [A, J, W, U, V] = ['a', 'j', 'w', 'u', 'v'].map(c => BID.get(c)); let s = 7; for (const c of String(id)) s = (s * 31 + c.charCodeAt(0)) % 2147483647 || 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; r(); r();
  for (let d = 0; d < UD; d++) for (let i = 0; i < UN * UN; i++) { const q = r(); n[d * UN * UN + i] = d < 2 || d === 2 && q < .5 ? A : d > 4 && q < .004 ? U : d > 3 && q < .009 ? V : q > .94 ? W : J; } if (NATS.size > 40) NATS.clear(); NATS.set(id, n); return n;
}
function homeArr(b, u, id) { // 地上と地下をつなげた1つの配列。地下は「もとの地面と違うところ」だけ保存する
  const a = new Uint8Array(GND + UD * UN * UN), n = natOf(id); a.set(unpack16(b)); a.set(n, GND); if (typeof u === 'string' && u.length <= 14000) { let i = GND; for (const m of u.matchAll(/(\d{0,5})([A-Za-z._])/g)) { const k = m[1] ? +m[1] : 1, v = m[2] === '_' ? 0 : BID.get(m[2]); if (m[2] !== '.' && v !== undefined) a.fill(v, i, Math.min(a.length, i + k)); i += k; if (i >= a.length) break; } } return a;
}
function packU(a, id) { const n = natOf(id), t = i => a[GND + i] === n[i] ? '.' : a[GND + i] ? BDEF[a[GND + i]].c : '_'; let s = '', i = 0; while (i < n.length) { const c = t(i); let k = 1; while (i + k < n.length && t(i + k) === c) k++; i += k; if (c === '.' && i >= n.length) break; s += (k > 1 ? k : '') + c; } return s; }
function pack16(a) { let s = '', i = 0, end = Math.min(a.length, GND); while (end && !a[end - 1]) end--; while (i < end) { let n = 1; while (i + n < end && a[i + n] === a[i]) n++; s += (n > 1 ? n : '') + (a[i] ? BDEF[a[i]].c : '.'); i += n; } return s; }
function unpack16(s) { const a = new Uint8Array(HN * HN * HH); if (typeof s !== 'string' || s.length > 14000) return a; let i = 0; for (const m of s.matchAll(/(\d{0,4})([A-Za-z.])/g)) { const n = m[1] ? +m[1] : 1, v = m[2] === '.' ? 0 : BID.get(m[2]) || 0; for (let k = 0; k < n && i < a.length; k++) a[i++] = v; if (i >= a.length) break; } return a; }
const CASEN = 9, colOk = (k, e) => k === 'light' ? !!light(e) : k === 'gem' ? TRE.includes(e) : k === 'fig' && FIG.includes(e); // ケースに並べられる数と、並べられる物
const shown = l => l.flatMap(p => p[0] === 'case' ? p[5].map(i => [i[0], p[1], p[2], p[3], 0, i[1], i[2]]) : p.length > 5 ? [p] : []); // 飾ってある物を、ケースの中も含めて並べる
function cleanProps(l) { // [種類, x, y, z, 向き, 中身, 日付]
  const out = []; if (!Array.isArray(l)) return out; for (const p of l.slice(0, 90)) {
    if (!Array.isArray(p)) continue; const [k, x, y, z, r, e, t] = p; if (![x, y, z].every(Number.isInteger) || !inLot(x, y, z)) continue; const q = [k, x, y, z, pickN(r, 4, 0)], d = num(t, 0, 1e14);
    if (k === 'case') out.push([...q, (Array.isArray(e) ? e : []).filter(i => Array.isArray(i) && colOk(i[0], i[1])).slice(0, CASEN).map(i => [i[0], i[1], num(i[2], 0, 1e14)])]); else if (typeof k === 'string' && Object.hasOwn(PROP, k)) out.push(q); else if (k === 'light' && light(e)) out.push([...q, e, d]); else if (k === 'gem' && TRE.includes(e)) out.push([...q, e, d]); else if (k === 'fig' && FIG.includes(e)) out.push([...q, e, d]); else if (k === 'dish' && Object.hasOwn(ITEMS, String(e))) out.push([...q, e, d]);
  } return out;
}
const homeName = s => (typeof s === 'string' ? s : '').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').trim().slice(0, 10);
const parse = s => { try { return typeof s === 'string' && s.length < 20000 ? JSON.parse(s) : s; } catch (e) { return []; } };
function cleanHome(id, x) { return { id, by: cleanName(x.n), hn: homeName(x.hn), b: typeof x.b === 'string' ? x.b : '', u: typeof x.u === 'string' ? x.u : '', p: cleanProps(parse(x.p)), t: num(x.t, 0, 1e14), v: num(x.v, 0, 1e14) }; }
SH.homes = []; const HM = { page: 0, on: false, view: new Map(), group: grp(), inside: null };
const myHome = () => D.home && ({ id: D.pid, by: D.ava?.name || AVA0.name, hn: D.home.hn, b: D.home.b, u: D.home.u || '', p: cleanProps(D.home.p), t: D.home.t, v: D.home.v });
const homes = () => { const m = myHome(), l = SH.homes.filter(h => h.id !== D.pid); if (m) { const s = SH.homes.find(h => h.id === D.pid); l.push(s ? { ...m, t: s.t } : m); } l.push(...npcHomes()); return l.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1)); }; // 先に建てた人から順に区画が決まる
const rankOf = id => homes().findIndex(h => h.id === id), lotAt = i => { const k = i % PER; return [HC[0] + (k % 4 - 1.5) * LOTX - 4, HC[1] + (Math.floor(k / 4) - 1) * LOTZ - 4]; };
function onHomes(s) { SH.homes = rows(s).filter(x => idOk(x.id)).map(x => cleanHome(x.id, x)); if (s.metadata.fromCache) return; const m = SH.homes.find(h => h.id === D.pid); D.pend = D.pend.filter(q => q.o !== 'h' || !(m && D.home && m.v >= D.home.v)); save(); if (!S && !MK.on && !BM.on) refreshHill(); }
function sendHome() { D.pend = D.pend.filter(q => q.o !== 'h'); ask({ o: 'h' }); }

// ----- ブロックの模様 -----
const TILES = {}, ATL = (() => {
  const c = document.createElement('canvas'), Z = 32; c.width = c.height = 256; const g = c.getContext('2d'); let seed = 3, n = 0; const rn = () => (seed = seed * 16807 % 2147483647) / 2147483647, sh = (h, k) => hx(k > 0 ? blend(parseInt(h.slice(1), 16), 0xffffff, k) : blend(parseInt(h.slice(1), 16), 0x2a1826, -k));
  const spk = (x, y, h, m, a) => { for (let i = 0; i < m; i++) { g.fillStyle = sh(h, (rn() - .5) * a); g.fillRect(x + rn() * 30 | 0, y + rn() * 30 | 0, 1 + rn() * 3 | 0, 1 + rn() * 2 | 0); } }, fill = (x, y, h) => { g.fillStyle = h; g.fillRect(x, y, Z, Z); };
  const draw = {
    dirt: (x, y) => { fill(x, y, '#9a6b45'); spk(x, y, '#9a6b45', 40, .5); }, grasst: (x, y) => { fill(x, y, '#8fbf55'); spk(x, y, '#8fbf55', 50, .4); }, grass: (x, y) => { draw.dirt(x, y); g.fillStyle = '#8fbf55'; g.fillRect(x, y, Z, 8); for (let i = 0; i < 8; i++) g.fillRect(x + i * 4, y + 8, 3, rn() * 6); }, sand: (x, y) => { fill(x, y, '#ecd7a2'); spk(x, y, '#ecd7a2', 34, .25); }, snow: (x, y) => { fill(x, y, '#f7fbff'); spk(x, y, '#dfeaf5', 18, .3); }, water: (x, y) => { fill(x, y, '#5fb8de'); g.fillStyle = '#a5e0f4'; for (let i = 0; i < 6; i++) g.fillRect(x + rn() * 20, y + 3 + i * 5, 6 + rn() * 8, 1); },
    cloth: (x, y) => { fill(x, y, '#efe0bd'); for (let i = 0; i < 32; i += 2) { g.fillStyle = i % 4 ? '#e6d4ab' : '#f5e9cb'; g.fillRect(x + i, y, 1, Z); g.fillRect(x, y + i, Z, 1); } g.fillStyle = '#c96f4a'; g.fillRect(x, y + 13, Z, 5); },
    rough: (x, y) => { fill(x, y, '#83796f'); spk(x, y, '#83796f', 46, .34); g.fillStyle = '#5f574f'; for (let i = 0; i < 5; i++) { let a = x + 3 + rn() * 24, b = y + 3 + rn() * 24; for (let k = 0; k < 6; k++) { g.fillRect(a | 0, b | 0, 2, 1); a = Math.min(x + 29, a + 1 + rn() * 2); b = Math.min(y + 30, Math.max(y, b + (rn() - .4) * 3)); } } },
    pl: (x, y, h) => { fill(x, y, h); spk(x, y, h, 26, .14); }, plank: (x, y, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = sh(h, (rn() - .5) * .16); g.fillRect(x, y + i * 8, Z, 8); g.fillStyle = sh(h, -.38); g.fillRect(x, y + i * 8 + 7, Z, 1); g.fillRect(x + (i * 13 + 6) % 32, y + i * 8, 1, 8); g.fillStyle = sh(h, -.15); g.fillRect(x + rn() * 16, y + i * 8 + 3, 12, 1); } }, log: (x, y) => { fill(x, y, '#8a5a36'); for (let i = 0; i < 9; i++) { g.fillStyle = sh('#8a5a36', (rn() - .5) * .6); g.fillRect(x + rn() * 31 | 0, y, 2, Z); } }, logt: (x, y) => { fill(x, y, '#8a5a36'); g.fillStyle = '#ddb07a'; g.beginPath(); g.arc(x + 16, y + 16, 13, 0, 7); g.fill(); g.strokeStyle = '#b5834f'; for (const r of [4, 8, 11]) { g.beginPath(); g.arc(x + 16, y + 16, r, 0, 7); g.stroke(); } },
    stone: (x, y, h) => { fill(x, y, sh(h, -.3)); for (const [a, b, w, k] of [[0, 0, 14, 9], [15, 0, 17, 9], [0, 10, 9, 10], [10, 10, 12, 10], [23, 10, 9, 10], [0, 21, 16, 11], [17, 21, 15, 11]]) { g.fillStyle = sh(h, (rn() - .4) * .3); g.fillRect(x + a, y + b, w, k); g.fillStyle = sh(h, .3); g.fillRect(x + a, y + b, w, 1); } }, moss: (x, y) => { draw.stone(x, y, '#98958a'); g.fillStyle = '#7da554'; for (let i = 0; i < 14; i++) g.fillRect(x + rn() * 26 | 0, y + rn() * 26 | 0, 3 + rn() * 4 | 0, 2 + rn() * 3 | 0); },
    brick: (x, y) => { fill(x, y, '#e0cdb6'); for (let r = 0; r < 4; r++) for (let i = -1; i < 3; i++) { const a = Math.max(0, i * 16 + r % 2 * 8), b = Math.min(32, i * 16 + r % 2 * 8 + 15); if (b > a) { g.fillStyle = sh('#bf5f43', (rn() - .5) * .3); g.fillRect(x + a, y + r * 8, b - a, 7); } } }, pave: (x, y) => { fill(x, y, '#8d8678'); for (let r = 0; r < 2; r++) for (let i = 0; i < 2; i++) { g.fillStyle = sh('#c3bba9', (rn() - .5) * .3); g.beginPath(); g.roundRect(x + i * 16 + 1, y + r * 16 + 1, 14, 14, 4); g.fill(); } },
    straw: (x, y) => { fill(x, y, '#dcb555'); for (let i = 0; i < 46; i++) { g.fillStyle = sh('#dcb555', (rn() - .5) * .6); g.fillRect(x + rn() * 31 | 0, y + rn() * 22 | 0, 1, 7 + rn() * 5); } }, tile: (x, y, h) => { fill(x, y, sh(h, -.35)); for (let r = 0; r < 4; r++) for (let i = -1; i < 4; i++) { const a = i * 8 + r % 2 * 4; g.save(); g.beginPath(); g.rect(x, y, Z, Z); g.clip(); g.fillStyle = sh(h, (rn() - .4) * .25); g.beginPath(); g.roundRect(x + a, y + r * 8, 7, 9, [0, 0, 4, 4]); g.fill(); g.restore(); } },
    glass: (x, y) => { fill(x, y, '#cdeefa'); g.fillStyle = '#ffffff'; g.fillRect(x, y, Z, 2); g.fillRect(x, y, 2, Z); g.fillRect(x + 30, y, 2, Z); g.fillRect(x, y + 30, Z, 2); g.fillRect(x + 7, y + 6, 2, 12); g.fillRect(x + 11, y + 6, 2, 7); }, cryst: (x, y) => { fill(x, y, '#8fdcff'); for (const [p, q] of [['#d8f5ff', [0, 0, 16, 0, 8, 20]], ['#6fc4f0', [16, 0, 32, 0, 32, 18, 20, 16]], ['#b9ecff', [8, 20, 20, 16, 16, 32, 0, 32]], ['#5fb0e6', [20, 16, 32, 18, 32, 32, 16, 32]]]) { g.fillStyle = p; g.beginPath(); for (let i = 0; i < q.length; i += 2) g.lineTo(x + q[i], y + q[i + 1]); g.fill(); } }, shr: (x, y) => { fill(x, y, '#3fd6c0'); g.fillStyle = '#e6fffa'; for (const [a, b, r] of [[8, 9, 4], [23, 7, 3], [17, 20, 5], [6, 25, 2.5], [27, 26, 3]]) { g.beginPath(); g.arc(x + a, y + b, r, 0, 7); g.fill(); } }
  };
  for (const b of BDEF) if (b) for (const s of [b.s, b.t]) if (!(s in TILES)) { TILES[s] = n; const [f, h] = s.split('#'), x = n % 8 * Z, y = (n >> 3) * Z; draw[f](x, y, h && '#' + h); n++; }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.magFilter = T.NearestFilter; t.cv = c; return t;
})();
const uvOf = (s, u, v) => { const n = TILES[s], e = .02; return [(n % 8 + e + u * (1 - 2 * e)) / 8, 1 - ((n >> 3) + e + (1 - v) * (1 - 2 * e)) / 8]; };
const FACES = [[1, 0, 0, [1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [-1, 0, 0, [0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [0, 1, 0, [0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], [0, -1, 0, [0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [0, 0, 1, [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [0, 0, -1, [1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]];
const UVS = [[0, 0], [1, 0], [1, 1], [0, 1]], AOK = [.56, .72, .87, 1];
function meshOf(a, top = HH) { // ブロックの見えている面だけを、1つの形にまとめる
  const out = { solid: [[], [], [], []], clear: [[], [], [], []], glow: [[], [], [], []] }, id = (x, y, z) => inLot(x, y, z) && y < top ? a[cellI(x, y, z)] : 0, UG = a.length > GND, full = (x, y, z) => { const v = id(x, y, z); return v && !BDEF[v].k || y < 0 && (UG ? y < top && !inLot(x, y, z) : x >= 0 && z >= 0 && x < HN && z < HN) ? 1 : 0; }, lo = !UG ? 0 : top <= 0 || a.indexOf(0, GND) >= 0 ? -UD : -1;
  const quad = (o, ps, n, s, sh) => { for (const i of ps.length === 3 ? [0, 1, 2] : sh && sh[0] + sh[2] < sh[1] + sh[3] ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3]) { o[0].push(...ps[i].map(v => v * HB)); o[1].push(...n); o[2].push(...uvOf(s, ...(ps.length === 3 ? [[0, 0], [1, 0], [0, 1]] : UVS)[i])); const k = sh ? sh[i] : 1; o[3].push(k, k, k); } };
  for (let y = lo; y < top; y++) for (let e = y < -1 ? UW : 0, z = -e; z < HN + e; z++) for (let x = -e; x < HN + e; x++) {
    const v = a[cellI(x, y, z)]; if (!v) continue; const B = BDEF[v];
    if (B.k === 'slope') { const R = ([px, py, pz]) => { let u = px - .5, w = pz - .5; for (let i = 0; i < B.r; i++) [u, w] = [-w, u]; return [x + u + .5, y + py, z + w + .5]; }, N = ([nx, ny, nz]) => { for (let i = 0; i < B.r; i++) [nx, nz] = [-nz, nx]; return [nx, ny, nz]; }, o = out.solid; quad(o, [[0, 0, 1], [1, 0, 1], [1, 1, 0], [0, 1, 0]].map(R), N([0, .707, .707]), B.s); quad(o, [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]].map(R), N([0, 0, -1]), B.s); quad(o, [[0, 0, 0], [0, 0, 1], [0, 1, 0]].map(R), N([-1, 0, 0]), B.s); quad(o, [[1, 0, 1], [1, 0, 0], [1, 1, 0]].map(R), N([1, 0, 0]), B.s); if (!full(x, y - 1, z)) quad(o, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]].map(R), [0, -1, 0], B.s); continue; }
    for (const [dx, dy, dz, ...c] of FACES) {
      const nx = x + dx, ny = y + dy, nz = z + dz; if (y === -1 && dy > 0 && top > 0 && B.c === 'a') continue; if (full(nx, ny, nz) || (B.k && id(nx, ny, nz) === v)) continue;
      const ao = B.k ? null : c.map(p => { const t = [p[0] * 2 - 1, p[1] * 2 - 1, p[2] * 2 - 1], ax = dx ? [[0, t[1], 0], [0, 0, t[2]]] : dy ? [[t[0], 0, 0], [0, 0, t[2]]] : [[t[0], 0, 0], [0, t[1], 0]], s1 = full(nx + ax[0][0], ny + ax[0][1], nz + ax[0][2]), s2 = full(nx + ax[1][0], ny + ax[1][1], nz + ax[1][2]); return AOK[s1 && s2 ? 0 : 3 - s1 - s2 - full(nx + ax[0][0] + ax[1][0], ny + ax[0][1] + ax[1][1], nz + ax[0][2] + ax[1][2])]; });
      quad(out[B.k || 'solid'], c.map(p => [x + p[0], y + p[1], z + p[2]]), [dx, dy, dz], dy > 0 ? B.t : B.s, ao);
    }
  }
  const g = grp(); for (const [k, [P, N, U, K]] of Object.entries(out)) if (P.length) { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); b.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); b.setAttribute('color', new T.Float32BufferAttribute(K, 3)); const o = new T.Mesh(b, k === 'glow' ? new T.MeshBasicMaterial({ map: ATL }) : new T.MeshLambertMaterial({ map: ATL, vertexColors: true, transparent: k === 'clear', opacity: k === 'clear' ? .5 : 1, depthWrite: k !== 'clear' })); o.castShadow = k === 'solid'; o.receiveShadow = k !== 'glow'; o.baked = true; g.add(o); } return g;
}

// ----- 家具と飾りの形（原点は置いたマスの床の中央） -----
function propMesh([k, , , , , e], hn, goods) {
  const g = grp(), W = 0x9a6a3e, D2 = 0x7a4f32, L2 = 0xc99a62, b = (...a) => add(g, 'box', ...a), c = (...a) => add(g, 'cyl', ...a), s = (...a) => add(g, 'ball', ...a);
  if (k === 'door') { b(D2, 0, .74, 0, .98, 1.5, .12); b(L2, 0, .72, .05, .8, 1.36, .06); for (const y of [.35, 1.1]) b(D2, 0, y, .09, .8, .07, .03); s(0xffcf5c, .28, .7, .12, .045); }
  if (k === 'window') { b(D2, 0, .5, 0, 1, 1, .12); b(glow(0xffe9a6), 0, .5, .05, .82, .82, .06); b(D2, 0, .5, .09, .05, .82, .03); b(D2, 0, .5, .09, .82, .05, .03); b(W, 0, .04, .16, 1.08, .08, .22); for (let i = 0; i < 4; i++) s([0xf5806a, 0xffd86b, 0xffffff][i % 3], -.33 + i * .22, .13, .18, .07); }
  if (k === 'table') { b(L2, 0, .5, 0, .95, .08, .8); for (const x of [-1, 1]) for (const z of [-1, 1]) b(D2, x * .38, .23, z * .3, .08, .46, .08); }
  if (k === 'chair') { b(L2, 0, .3, 0, .42, .06, .42); b(L2, 0, .56, -.18, .42, .46, .06); for (const x of [-1, 1]) for (const z of [-1, 1]) b(D2, x * .16, .14, z * .16, .05, .28, .05); }
  if (k === 'bed') { b(W, 0, .16, 0, .95, .2, 1.6); b(0xfff6e6, 0, .3, 0, .88, .14, 1.52); b(0x5f9ab0, 0, .34, .22, .92, .12, 1.1); s(0xffffff, 0, .42, -.55, .3, .09, .17); b(D2, 0, .42, -.8, .98, .66, .08); }
  if (k === 'shelf') { b(D2, 0, .8, -.05, .98, 1.6, .36); for (let y = 0; y < 3; y++) { b(0x4a3020, 0, .36 + y * .48, .05, .84, .38, .3); for (let i = 0; i < 6; i++) b([0xc8553d, 0x3f7fa6, 0xe0b34a, 0x5b8f56, 0x8a5a83][(i * 3 + y) % 5], -.33 + i * .13, .33 + y * .48 + (i % 3) * .015, .1, .1, .28 + (i % 3) * .03, .22); } }
  if (k === 'rug') { c(0xc8553d, 0, .015, 0, .85, .03, .6); c(0xf4e3c1, 0, .022, 0, .7, .03, .48); c(0x3f7f8c, 0, .028, 0, .52, .03, .34); }
  if (k === 'lamp') { c(0x4a5560, 0, .55, 0, .035, 1.1, .035); c(0x4a5560, 0, .03, 0, .13, .06, .13); s(glow(0xffe08a), 0, 1.2, 0, .12, .15, .12); add(g, 'cone', 0x4a5560, 0, 1.4, 0, .17, .14, .17); g.halo = [0xffb84a, 1.2, 1.7]; }
  if (k === 'oven') { b(0xb0a896, 0, .4, 0, .96, .8, .8); b(0x3a2a26, 0, .34, .4, .5, .42, .04); b(glow(0xff8a3a), 0, .26, .42, .36, .2, .03); b(0x8f887b, 0, .83, 0, 1.04, .08, .88); g.halo = [0xff8a3a, .35, 1, .5]; }
  if (k === 'barrel') { c(W, 0, .32, 0, .26, .62, .26); for (const y of [.14, .5]) c(0x5a6472, 0, y, 0, .275, .05, .275); c(L2, 0, .635, 0, .22, .02, .22); }
  if (k === 'pot') { c(0xb5613c, 0, .15, 0, .19, .3, .19); for (let i = 0; i < 6; i++) s(i % 2 ? 0x7fae4e : 0x98c763, Math.cos(i * 1.05) * .13, .42, Math.sin(i * 1.05) * .13, .12, .15, .12); for (let i = 0; i < 4; i++) s([0xffffff, 0xf59ab0, 0xffd86b][i % 3], Math.cos(i * 1.6) * .16, .56, Math.sin(i * 1.6) * .16, .06); }
  if (k === 'tree') { c(0x7f5636, 0, .45, 0, .08, .9, .08); s(0x79aa4a, 0, 1.2, 0, .5, .5, .5); s(0x92c05c, -.17, 1.45, .12, .32); s(0x9acb64, .2, 1.38, .16, .27); for (let i = 0; i < 5; i++) s(0xe2603a, Math.cos(i * 1.3) * .42, 1.05 + (i % 3) * .18, Math.sin(i * 1.3) * .42, .06); }
  if (k === 'fence') { for (const x of [-.2, .2]) b(L2, x, .3, 0, .09, .6, .09); for (const y of [.22, .44]) b(W, 0, y, 0, .5, .07, .05); }
  if (k === 'chim') { b(0xa9785a, 0, .45, 0, .46, .9, .46); b(0x8d5f45, 0, .93, 0, .56, .12, .56); for (const [y, r, a] of [[1.2, .12, .5], [1.45, .17, .35], [1.75, .22, .2]]) s(new T.MeshBasicMaterial({ color: 0xffffff }), (y - 1) * .15, y, 0, r); }
  if (k === 'stall') { b(L2, 0, .5, 0, 1.5, .1, .7); b(W, 0, .24, .3, 1.5, .48, .06); for (const x of [-.7, .7]) b(D2, x, .8, -.28, .08, 1.6, .08), b(D2, x, .8, .28, .08, 1.5, .08); for (let i = 0; i < 6; i++) b(i % 2 ? 0xfff6e6 : 0xd9563c, -.65 + i * .26, 1.6, 0, .26, .06, .95, .2); if (goods) goods.forEach((k, i) => { c(0xfff6e6, (i % 3 - 1) * .46, .56, i < 3 ? .17 : -.15, .17, .02, .14); const m = itemMesh(k); m.position.set((i % 3 - 1) * .46, .57, i < 3 ? .17 : -.15); m.scale.setScalar(.72); g.add(m); }); else { s(0xd98b3d, -.4, .62, 0, .14, .1, .14); s(0xe2603a, 0, .62, .05, .1); s(0x7fae4e, .38, .62, 0, .12); } }
  if (k === 'sign') { b(D2, 0, .55, 0, .09, 1.1, .09); b(L2, 0, 1, .05, 1.3, .5, .07); g.text = hn; }
  const base = () => { b(0xb9b2a4, 0, .13, 0, .42, .26, .42); b(0xd6cfc0, 0, .27, 0, .48, .05, .48); };
  if (FURN[k]) { b.g = g; FURN[k][2](b, c, s); if (FURN[k][3]) g.halo = FURN[k][3]; }
  if (k === 'case') { // ガラス戸の棚。中に9つまで並ぶ
    b(D2, 0, .06, 0, .98, .12, .5); b(W, 0, .86, -.22, .94, 1.5, .05); for (const x of [-.465, .465]) b(D2, x, .86, 0, .05, 1.5, .5); b(D2, 0, 1.63, 0, 1.04, .08, .56); for (const y of [.13, .62, 1.11]) b(L2, 0, y, 0, .9, .035, .44); b(0xffcf5c, 0, 1.63, .285, .3, .035, .02); b(glow(0xfff2c8), 0, 1.57, .1, .84, .02, .05);
    (e || []).forEach(([t, id], i) => { const m = propMesh([t, 0, 0, 0, 0, id]); m.scale.setScalar(t === 'fig' ? .43 : .47); m.position.set((i % 3 - 1) * .29, 1.13 - Math.floor(i / 3) * .49, .02); g.add(m); }); g.halo = [0xffe2a0, 1.2, 1.5, .2];
  }
  if (k === 'light') { const l = light(e); base(); c(new T.MeshBasicMaterial({ color: l.c2 }), 0, .32, 0, .15, .04, .15); add(g, 'cone', glow(l.c1), 0, .58, 0, .13, .42, .13); add(g, 'ball', glow(l.c1), 0, .45, 0, .135, .12, .135); add(g, 'cone', glow(0xffffff), 0, .52, .07, .06, .24, .06); c(0x8a5a34, 0, .84, 0, .11, .05, .11); g.halo = [l.c1, .55, 1.9]; }
  if (k === 'gem') { base(); const i = TRE.indexOf(e); if (i === 5) { add(g, 'cone', 0x5fa8b8, 0, .5, 0, .15, .28, .15); add(g, 'cyl', 0x5fa8b8, 0, .37, 0, .17, .05, .17); s(0xffe08a, 0, .33, 0, .05); add(g, 'tor', 0xe0b34a, 0, .68, 0, .05); halo(g, 0x7fe0ff, 0, .5, 0, 1); } if (GEM3[i]) GEM3[i](g, s); if (i === 6) { add(g, 'rock', 0x3a2420, 0, .42, 0, .16); s(glow(0xff7a3a), 0, .46, .1, .07); halo(g, 0xff7a3a, 0, .45, .05, 1.1); } if (i === 7) { c(0xe0b34a, 0, .33, 0, .12, .08, .12); add(g, 'cone', glow(0xffc24a), 0, .56, 0, .12, .4, .12); add(g, 'cone', glow(0xfff6d8), 0, .5, .03, .07, .25, .07); halo(g, 0xffe08a, 0, .55, 0, 2); } if (i === 0) { c(0xb5613c, 0, .42, 0, .13, .26, .13); for (let q = 0; q < 5; q++) s(0xf2c14e, Math.cos(q * 1.26) * .07, .62, Math.sin(q * 1.26) * .07, .03, .1, .03); } if (i === 1) add(g, 'rock', glow(0xff9a4a), 0, .46, 0, .18); if (i === 2) { add(g, 'cap', 0xffcf33, 0, .42, 0, .075, .26, .075, 0, 0, Math.PI / 2); for (const x of [-1, 1]) s(glow(0xff6f8a), x * .25, .42, 0, .05); } if (i === 3) { c(glow(0xcfe0ff), 0, .43, 0, .13, .26, .13); c(0x8a5a34, 0, .59, 0, .1, .07, .1); } if (i === 4) for (const [x, h, a] of [[0, .4, 0], [.1, .26, -.4], [-.1, .24, .4]]) add(g, 'cone', 0xf4f8ff, x, .3 + h / 2, 0, .09, h, .09, 0, 0, a); g.halo = [0xffd75e, .5, 1.2]; }
  if (k === 'fig') { base(); const m = mobMesh({ k: e }); m.scale.setScalar(.62); m.position.y = .3; g.add(m); }
  if (k === 'dish') { c(0xfff6e6, 0, .03, 0, .24, .04, .24); const m = itemMesh(e); m.position.y = .05; m.scale.setScalar(.85); g.add(m); }
  return g;
}
function propsMesh(list, hn, goods) { // 家具をまとめて軽くする。光と看板の文字だけ別に置く
  const g = grp(), f = grp(), b = grp(); let gi = 0; f.add(b); f.body = b; f.legs = []; let glowN = 0;
  for (const p of list) { const [k, x, y, z, r] = p, m = propMesh(p, hn, goods && k === 'stall' ? goods.slice(gi, gi += 6) : null); m.position.set((x + .5) * HB, y * HB, (z + .5) * HB); m.rotation.y = -r * Math.PI / 2; b.add(m); if (m.halo && glowN++ < 14) { const [c, hy, s, hz = 0] = m.halo; halo(g, c, m.position.x + Math.sin(m.rotation.y) * hz, m.position.y + hy, m.position.z + Math.cos(m.rotation.y) * hz, s); } if (m.text) { const t = plate(m.text); t.position.set(m.position.x, m.position.y + 1, m.position.z); t.rotation.y = m.rotation.y; t.translateZ(.09); g.add(t); } }
  if (list.length) g.add(bake(f)); return g;
}
function plate(text) { const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 256; c.height = 96; q.fillStyle = '#c99a62'; q.fillRect(0, 0, 256, 96); q.fillStyle = '#3a2418'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '700 44px "Zen Maru Gothic","Hiragino Maru Gothic ProN",sans-serif'; q.fillText(text, 128, 50, 240); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.Mesh(new T.PlaneGeometry(1.24, .46), new T.MeshLambertMaterial({ map: t })); }
const wipe = g => g.traverse(o => { if (!o.material) return; if (o.material.map && o.material.map !== haloT && o.material.map !== ATL) o.material.map.dispose(); o.material.dispose(); if (o.baked || o.geometry?.type === 'PlaneGeometry') o.geometry.dispose(); });

// ----- 丘の景色 -----
let hillBase = null;
function hillGround() {
  const g = grp(), [cx, cz] = HC, sh = new T.Shape(); sh.absellipse(0, 0, 31, 27, 0, Math.PI * 2); for (let i = 0; i < PER; i++) { const [x, z] = lotAt(i), a = x - cx, b = cz - z, q = new T.Path(); q.moveTo(a, b); q.lineTo(a, b - 8); q.lineTo(a + 8, b - 8); q.lineTo(a + 8, b); q.closePath(); sh.holes.push(q); } const m = new T.Mesh(new T.ShapeGeometry(sh, 40).rotateX(-Math.PI / 2), mat(0xa4c465)); m.position.set(cx, 0, cz); m.receiveShadow = true; g.add(m); const rim = new T.Mesh(new T.CylinderGeometry(1, .95, 1, 48, 1, true), mat(0xa9794f)); rim.position.set(cx, -1, cz); rim.scale.set(31, 2, 27); g.add(rim);
  for (const z of [-LOTZ * 1.5 + .1, -LOTZ / 2, LOTZ / 2, LOTZ * 1.5 - .1]) add(g, 'box', 0xecd6a6, cx, .006, cz + z, LOTX * 4, .03, 2.3); for (const x of [-LOTX * 2 + .2, 0, LOTX * 2 - .2]) add(g, 'box', 0xecd6a6, cx + x, .004, cz, 1.7, .03, LOTZ * 3); add(g, 'box', 0xecd6a6, cx, .008, cz - 21, 2.2, .03, 5);
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, x = cx + Math.cos(a) * 28.4, z = cz + Math.sin(a) * 24.4, s = .9 + (i * 7 % 5) * .12; if (Math.abs(x - cx) < 3 && z < cz) continue; add(g, 'cyl', 0x7f5636, x, .4 * s, z, .13 * s, .9 * s, .13 * s); if (i % 3) { add(g, 'ball', 0x79aa4a, x, 1.4 * s, z, .75 * s, .7 * s, .72 * s); add(g, 'ball', 0x92c05c, x - .25 * s, 1.75 * s, z + .15, .46 * s); } else for (const [y, r] of [[1, .75], [1.5, .6], [1.95, .42]]) add(g, 'cone', y > 1.4 ? 0x5f9a5a : 0x4f8850, x, y * s, z, r * s, .85 * s, r * s); }
  const f = grp(); f.body = grp(); f.add(f.body); f.legs = []; [...g.children].slice(2).forEach(o => f.body.add(o)); g.add(bake(f)); return g;
}
function lotBase(i, home) { const [x, z] = lotAt(i), g = grp(); g.position.set(x, 0, z); for (let k = 0; k < 9; k++) for (const [a, b] of [[k, 0], [k, 8], [0, k], [8, k]]) if (!(b === 8 && Math.abs(a - 4) < 1.5)) add(g, 'rock', k % 2 ? 0xc3bba9 : 0xaaa294, a, .05, b, .13, .1, .13); if (!home) { add(g, 'box', 0x7a4f32, 4, .4, 7.4, .09, .8, .09); const p = plate('空き地'); p.position.set(4, .75, 7.47); g.add(p); } const f = grp(), t = g.children.filter(o => o.geometry.type !== 'PlaneGeometry'); f.body = grp(); f.legs = []; f.add(f.body); t.forEach(o => f.body.add(o)); g.add(bake(f)); return g; }
function lotTop(i, h, a) { // 土地の表面。掘ったところは穴になる
  const [x, z] = lotAt(i), P = [], dirt = BID.get('a'), E = .05, at = (cx, cz) => !a || a[cellI(cx, -1, cz)] === dirt; for (let cz = 0; cz < HN; cz++) for (let cx = 0; cx < HN; cx++) { if (!at(cx, cz)) continue; let k = 1; while (cx + k < HN && at(cx + k, cz)) k++; const x0 = cx * HB - (cx ? 0 : E), x1 = (cx + k) * HB + (cx + k < HN ? 0 : E), z0 = cz * HB - (cz ? 0 : E), z1 = (cz + 1) * HB + (cz < HN - 1 ? 0 : E); P.push(x0, 0, z1, x1, 0, z1, x1, 0, z0, x0, 0, z1, x1, 0, z0, x0, 0, z0); cx += k; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, q) => q % 3 === 1 ? 1 : 0), 3)); const o = new T.Mesh(g, new T.MeshLambertMaterial({ color: h?.id === D.pid ? 0x98c25a : h ? 0x9abf5e : 0xb3c777 })); o.position.set(x, .03, z); o.receiveShadow = true; o.baked = true; return o;
}
function drawHome(h, i, top) { // 1軒を作り直す
  let v = HM.view.get(i); const stk = h ? stockOf(h.id).map(x => x.k) : [], key = h ? `${h.id}|${h.v}|${h.hn}|${top ?? ''}|${stk}` : 'empty'; if (v?.key === key) return v; const pk = h?.pk && `${h.pk}|${stk}`, keep = pk && v?.pk === pk ? v : null; if (v) { if (keep) { v.pm.removeFromParent(); v.bm.removeFromParent(); } HM.group.remove(v.g); wipe(v.g); }
  const g = grp(), [x, z] = lotAt(i); const bm = keep?.bm || lotBase(i, h), pm = keep?.pm || (h && propsMesh(top === undefined ? h.p : h.p.filter(p => p[2] < top), h.hn, stk)); g.add(bm); v = { key, g, h, a: null, mats: [], pk, bm, pm, top }; // 家具が同じなら使い回して軽くする
  if (h) { v.a = h.a || homeArr(h.b, h.u, h.id); const m = grp(); m.position.set(x, .03, z); m.add(meshOf(v.a, top), pm); g.add(m); m.traverse(o => { if (o.material) v.mats.push(o.material); }); }
  if (!(top <= 0)) g.add(v.gm = lotTop(i, h, v.a)); HM.group.add(g); HM.view.set(i, v); return v;
}
function refreshHill() { // 今いる丁目の12軒をそろえる
  if (!HM.on) return; const l = HM.page === COP ? coHomes() : homes().slice(HM.page * PER, HM.page * PER + PER); for (let i = 0; i < PER; i++) drawHome(l[i], i); HM.inside = HM.inIdx = null; hillSpots();
}
function hillSpots() {
  if (!HM.on) return; for (const s of HM.signs || []) { TS.remove(s); s.material.map.dispose(); s.material.dispose(); } HM.signs = []; spotsT = [{ id: 'back', x: HC[0], z: HC[1] - 22, r: 1.6 }, { id: 'guide', x: HC[0] + 2.6, z: HC[1] - 19, r: 1.4 }];
  HM.signs.push(sign('街へ戻る', HC[0], 2.2, HC[1] - 23.2), sign('丘の案内板', HC[0] + 2.6, 2, HC[1] - 19.8)); for (const [i, v] of HM.view) if (v.h) { const [x, z] = lotAt(i), mine = v.h.id === D.pid; spotsT.push({ id: v.h.co !== undefined ? 'co' : mine ? 'lot' : 'visit', x: x + 4, z: z + 8.7, r: 1.5, h: v.h }); HM.signs.push(sign(v.h.hn || `${v.h.by}の家`, x + 6.7, .75, z + 8.3)); }
}
function hillBack() { // 街を作り直したあとに呼ぶ
  HM.dark = false; HM.deep = null; for (const c of HM.group.children) c.visible = true; for (const q of HM.view.values()) { q.bm.visible = true; if (q.gm) q.gm.visible = true; }   if (!HM.on) return; if (!hillBase) { hillBase = hillGround(); add(hillBase, 'box', 0x7a4f32, HC[0] + 2.6, .7, HC[1] - 19.8, .12, 1.4, .12); add(hillBase, 'box', 0xa9743f, HC[0] + 2.6, 1.1, HC[1] - 19.75, 1.3, .8, .08); add(hillBase, 'box', 0xfff6e2, HC[0] + 2.6, 1.1, HC[1] - 19.7, 1.05, .6, .03); HM.group.add(hillBase); } TS.add(HM.group); HM.signs = []; refreshHill();
}
function toHill(id) { // 丘へ行く。id があればその人の家の前へ
  const r = id ? rankOf(id) : -1; HM.on = true; HM.page = r >= 0 ? Math.floor(r / PER) : HM.page === COP ? 0 : HM.page; for (const v of HM.view.values()) { HM.group.remove(v.g); wipe(v.g); } HM.view.clear(); solid = []; if (r >= 0) { const [x, z] = lotAt(r); me.position.set(x + 4, 0, z + 9.2); me.ang = Math.PI; } else { me.position.set(HC[0], 0, HC[1] - 19.5); me.ang = 0; }
  goal = null; camT.copy(me.position); buildTown(); townHud(); tell(true); SFX.floor(); if (!D.home) say('空いている土地がある。案内板で自分の土地をもらえる', 'good');
}
function toTown() { HM.on = false; TS.remove(HM.group); me.position.set(0, 0, 15.4); me.ang = Math.PI; goal = null; camT.copy(me.position); buildTown(); townHud(); tell(true); SFX.floor(); }

// ----- 家の中を歩く -----
const solidAt = (v, x, y, z) => { if (!inLot(x, y, z)) return y < 0; const q = v.a[cellI(x, y, z)]; return q && BDEF[q].c !== 'y'; };
function lotUnder(x, z) { if (HM.deep != null) { const v = HM.view.get(HM.deep); if (v?.a) return [v, ...lotAt(HM.deep), HM.deep]; HM.deep = null; } for (const [i, v] of HM.view) if (v.a) { const [lx, lz] = lotAt(i); if (x > lx - .3 && z > lz - .3 && x < lx + 8.3 && z < lz + 8.3) return [v, lx, lz, i]; } return null; }
function groundAt(x, z, y) { // 立てる高さ。壁なら null。1段なら登れる
  const L = lotUnder(x, z); if (!L) return 0; const [v, lx, lz] = L; let g = -UD * HB;
  for (const [a, b] of [[0, 0], [.2, 0], [-.2, 0], [0, .2], [0, -.2]]) { const cx = Math.floor((x + a - lx) / HB), cz = Math.floor((z + b - lz) / HB), max = Math.floor((y + .56) / HB); for (let k = max; k > -UD; k--) if (solidAt(v, cx, k - 1, cz)) { g = Math.max(g, k * HB); break; } }
  for (const [a, b] of [[0, 0], [.2, 0], [-.2, 0], [0, .2], [0, -.2]]) { const cx = Math.floor((x + a - lx) / HB), cz = Math.floor((z + b - lz) / HB), k = Math.round(g / HB); for (let j = k; j < k + 3; j++) if (solidAt(v, cx, j, cz)) return null; } return g;
}
function hillMove(p, ox, oz) {
  const nx = p.x, nz = p.z; p.x = ox; p.z = oz; let g = groundAt(nx, nz, p.y); if (g !== null) { p.x = nx; p.z = nz; } else if (groundAt(nx, oz, p.y) !== null) p.x = nx; else if (groundAt(ox, nz, p.y) !== null) p.z = nz;
  if (HM.deep != null) return; const a = (p.x - HC[0]) / 27, b = (p.z - HC[1]) / 23.4, e = Math.hypot(a, b); if (e > 1) { p.x = HC[0] + a / e * 27; p.z = HC[1] + b / e * 23.4; }
}
const clipP = new T.Plane(new T.Vector3(0, -1, 0), 0), TILT = Math.hypot(1, .77), tiltP = new T.Plane(new T.Vector3(0, -1 / TILT, .77 / TILT), 0); R.localClippingEnabled = true;
const southP = new T.Plane(new T.Vector3(0, 0, -1), 0);
function inHouse([v, lx, lz], was) { // 家の中か。16方向を見て、ほとんどが壁なら中。屋根があれば少しゆるめ、出入りでちらつかないよう差をつける
  const p = me.position, k0 = Math.round(p.y / HB), X = (p.x - lx) / HB, Z = (p.z - lz) / HB, on = (x, y, z) => solidAt(v, Math.floor(x), y, Math.floor(z)); if (p.y < -.3) return true; let n = 0, roof = false; for (let k = k0 + 3; k < HH && !roof; k++) roof = on(X, k, Z);
  for (let i = 0; i < 16; i++) { const c = Math.cos(i * .3927), s = Math.sin(i * .3927); for (let r = .5; r < 23; r += .5) { const x = X + c * r, z = Z + s * r; if (x < 0 || z < 0 || x >= HN || z >= HN) break; if (on(x, k0 + 1, z) || on(x, k0 + 2, z)) { n++; break; } } } return n >= (roof ? 10 : 12) - (was ? 3 : 0);
}
const UNDER = .6, isUnder = () => HM.on && (BM.on && BM.view === 'top' ? BM.cut <= 0 : HM.deep != null && me.position.y < -UNDER);
function deepStep() { // 地下にいるあいだは、その家の地下だけを見せる
  const p = me.position; if (!HM.on) HM.deep = null; else if (p.y > -.15) HM.deep = null; else if (HM.deep == null && p.y < -.2) { const L = lotUnder(p.x, p.z); if (L) HM.deep = L[3]; }
  const u = isUnder(), v = u ? HM.view.get(BM.on ? BM.i : HM.deep) : null; if (u) { for (const c of HM.group.children) c.visible = c === v?.g; if (v) { v.bm.visible = false; if (v.gm) v.gm.visible = false; } } else if (HM.dark) { for (const c of HM.group.children) c.visible = true; for (const q of HM.view.values()) { q.bm.visible = true; if (q.gm) q.gm.visible = true; } }
  if (!!HM.dark !== u) { HM.dark = u; if (u) { HM.sky = [TS.background.getHex(), tsun.intensity, themi.intensity]; TS.background.set(0x15101a); TS.fog.color.set(0x15101a); tsun.intensity = .5; themi.intensity = 1.35; if (!BM.on) say('自分の足音だけが聞こえる。ここは地下だ'); } else { TS.background.set(HM.sky[0]); TS.fog.color.set(HM.sky[0]); tsun.intensity = HM.sky[1]; themi.intensity = HM.sky[2]; } }
}
function hillStep(dt) { // 高さと、屋根の下に入ったときの透かし
  const p = me.position; if (!HM.on) { p.y = 0; return; } const g = groundAt(p.x, p.z, p.y) ?? p.y; p.y += (g - p.y) * Math.min(1, dt * 14); if (Math.abs(g - p.y) < .01) p.y = g; deepStep();
  const L = lotUnder(p.x, p.z), v = L && (HM.dark || inHouse(L, HM.inIdx === L[3])) ? L[0] : null; HM.inIdx = v ? L[3] : null;
  // 中にいる家は、目の高さより上の段を外して断面を見せる。地下はこれまでどおり水平に透かす
  const top = v && !HM.dark ? Math.max(1, Math.round(p.y / HB) + 2) : undefined; for (const [i, q] of [...HM.view]) if (q.h) { const want = q === v ? top : undefined; if (q.top !== want) drawHome({ ...q.h, a: q.a }, i, want); }
  HM.inside = v ? HM.view.get(L[3]) : null; clipP.constant = p.y + 1.15; tiltP.constant = (p.y - .25 - .77 * p.z) / TILT; southP.constant = p.z + .35;
  // 手前で視線をさえぎる家は、主人公より手前の、線より上だけを透かす（奥や横の壁は消さない）
  for (const [i, q] of HM.view) { if (!q.h) continue; const [lx, lz] = lotAt(i), c = q === HM.inside ? HM.dark ? 'flat' : '' : lz + 8 > p.z && lz - p.z < 9 && Math.abs(lx + 4 - p.x) < 4.6 ? 'tilt' : ''; if ((q.clip || '') !== c) { q.clip = c; for (const m of q.mats) { m.clippingPlanes = c === 'flat' ? [clipP] : c ? [tiltP, southP] : null; m.clipIntersection = c === 'tilt'; m.needsUpdate = true; } } } for (const s of HM.signs || []) s.visible = !v && !BM.on;
}
function nearProp() { const p = me.position, L = lotUnder(p.x, p.z); if (!L) return null; for (const q of L[0].h.p) if (q[0] === 'stall' && Math.abs(q[2] * HB - p.y) < 1.2 && Math.hypot(L[1] + (q[1] + .5) * HB - p.x, L[2] + (q[3] + .5) * HB - p.z) < 1.35) return { t: 'stall', q, h: L[0].h }; let b = null, bd = 1.05; for (const q of L[0].h.p) if ((q.length > 5 || q[0] === 'case') && Math.abs(q[2] * HB - p.y) < 1.2) { const d = Math.hypot(L[1] + (q[1] + .5) * HB - p.x, L[2] + (q[3] + .5) * HB - p.z); if (d < bd) { bd = d; b = { t: q[0] === 'case' ? 'case' : 'orn', q, h: L[0].h }; } } return b; }
const ornText = ([k, , , , , e, t], h) => { const w = t ? `${day(t)}、${h.by}が` : `${h.by}が`; return k === 'light' ? `「${light(e).n}」　${light(e).st}（${w}灯した）` : k === 'gem' ? `「${e}」（${w}${treAt(TRE.indexOf(e))}から持ち帰った宝）` : k === 'fig' ? `${MOBS[e].n}の置物（${w}飾った）` : `${ITEMS[e].n}（${w}置いた）`; };

// ----- 案内板と、家の様子 -----
Object.assign(VS, {
  guide() { const l = homes(); sheet(`${head('丘の案内板')}${D.home ? '' : `<div class="card"><b>自分の土地をもらう</b><p>はじめはテント暮らし。こはくをためて、小さな家、広い家へと育てていきます。</p><button data-rk="claim">土地とテントをもらう</button></div>`}<h3>丘の家（${l.length}軒）</h3>${l.length ? `<div class="list">${l.map((h, i) => `<button class="it" data-go="${esc(h.id)}"><span>${esc(h.hn || h.by + 'の家')}<small>${esc(h.by)}　${Math.floor(i / PER) + 1}丁目${h.id === D.pid ? '　あなたの家' : ''}　飾り${shown(h.p).length}つ${stallsOf(h) && stockOf(h.id).length ? `　お店に${stockOf(h.id).length}品` : ''}</small></span></button>`).join('')}</div>` : '<p class="how">まだ誰も住んでいません。最初の住人になれます。</p>'}`); SH.view = 'guide'; },
  visit() { const h = near?.h; if (!h) return; const o = shown(h.p); sheet(`${head(esc(h.hn || h.by + 'の家'))}<p>${esc(h.by)}さんの家。自由に中へ入って見てまわれます。</p>${o.length ? `<h3>飾ってある物（${o.length}）</h3><div class="tales">${o.map(p => `<div class="orn">${p[0] === 'light' ? flame(light(p[5])) : `<canvas width="${PX}" height="${PX}" data-th="D:${p[0]}:${esc(p[5])}"></canvas>`}<span>${esc(ornText(p, h))}</span></div>`).join('')}</div>` : '<p class="how">まだ飾りはないようです。</p>'}`); for (const c of $('sheet').querySelectorAll('[data-th]')) thumb(c.dataset.th, c); }
});
$('sheet').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || S) return; 
  if (b.dataset.go) { sheet(''); toHill(b.dataset.go); }
});

// ----- コレクションケース：9つ並べて、残りはしまっておく -----
const CS = { at: null, tab: 'light', n: 60 };
const colName = (k, e) => k === 'light' ? light(e).n : k === 'fig' ? `${MOBS[e].n}の置物` : e, colPic = (k, e) => k === 'light' ? flame(light(e)) : `<canvas width="${PX}" height="${PX}" data-th="D:${k}:${esc(e)}"></canvas>`;
function kept(k) { // まだどこにも飾っていない物
  if (k === 'light') { const u = new Set(shown(cleanProps(D.home?.p)).filter(p => p[0] === 'light').map(p => p[5])); return Object.keys(D.lights).filter(i => light(i) && !u.has(i)).reverse().map(i => ({ e: i, t: D.lights[i].t })); }
  if (k === 'fig') return FIG.filter(i => D.lights[`o.${i}`] && !usedOf('fig', i)).map(i => ({ e: i, t: D.lights[`o.${i}`].t })); return TRE.map(i => ({ e: i, n: D.tre.filter(x => x === i).length - usedOf('gem', i) })).filter(x => x.n > 0);
}
function caseView(q, h, stay) {
  const mine = h.id === D.pid, sc = stay ? $('sheet').firstElementChild.scrollTop : 0; CS.at = [q[1], q[2], q[3]]; if (mine) q = cleanProps(D.home.p).find(p => p[0] === 'case' && CS.at.every((v, i) => v === p[i + 1])) || q; CS.h = h; const l = q[5];
  const cell = i => l[i] ? `<${mine ? 'button data-co="' + i + '"' : 'div'}>${colPic(...l[i])}<span>${esc(colName(...l[i]))}</span></${mine ? 'button' : 'div'}>` : '<div class="slot">あき</div>'; let out = `${head(mine ? 'コレクションケース' : `${esc(h.by)}さんのケース`)}<h3>並べている物（${l.length} / ${CASEN}）</h3><div class="cgrid">${Array.from({ length: CASEN }, (_, i) => cell(i)).join('')}</div>`;
  if (mine) { const k = { light: kept('light'), gem: kept('gem'), fig: kept('fig') }, c = k[CS.tab]; out += `<h3>しまってある物</h3><p class="how">押すとケースに並びます。並べた物を押すと、ここに戻ります。</p><div class="ctab">${[['light', '灯'], ['gem', '宝'], ['fig', '置物']].map(([t, n]) => `<button data-ct="${t}" class="${t === CS.tab ? 'on' : ''}">${n} ${k[t].reduce((s, x) => s + (x.n || 1), 0)}</button>`).join('')}</div>${c.length ? `<div class="cgrid">${c.slice(0, CS.n).map(x => `<button data-ci="${esc(x.e)}">${colPic(CS.tab, x.e)}<span>${esc(colName(CS.tab, x.e))}</span>${x.n > 1 ? `<small>${x.n}</small>` : ''}</button>`).join('')}</div>${c.length > CS.n ? '<button data-cm="1">もっと見る</button>' : ''}` : '<p class="how">今は何もありません。</p>'}`; }
  sheet(out); $('sheet').firstElementChild.scrollTop = sc; for (const x of $('sheet').querySelectorAll('[data-th]')) thumb(x.dataset.th, x);
}
$('sheet').addEventListener('click', e => {
  const b = e.target.closest('button'), q = b?.dataset; if (!b || S || !(q.co || q.ci || q.ct || q.cm)) return; if (q.ct) { CS.tab = q.ct; CS.n = 60; } if (q.cm) CS.n += 90;
  if (q.co || q.ci) { const p = cleanProps(D.home.p), c = p.find(x => x[0] === 'case' && CS.at.every((v, i) => v === x[i + 1])); if (!c) return sheet(''); if (q.co) { c[5].splice(+q.co, 1); beep(420, .08, 'sine', .06, 300); } else { if (c[5].length >= CASEN) { say('このケースはいっぱいです'); beep(160, .09); return; } const x = kept(CS.tab).find(i => i.e === q.ci); if (!x) return; c[5].push([CS.tab, x.e, x.t || Date.now()]); tune([660, 880]); } D.home.p = p; D.home.v = Date.now(); save(); sendHome(); refreshHill(); autoTrials(); }
  caseView(['case', ...CS.at, 0, []], CS.h, true);
});

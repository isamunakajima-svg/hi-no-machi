// ===== キャラクターを作る画面 =====
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const MK = { on: false, tab: 'body', a: null, g: null, spin: .35, first: false, job: 0 };
const hexs = (list, names) => list.map((c, i) => [i, names?.[i] || `色${i + 1}`, c]), CN = ['青緑', '朱', '山吹', '若草', '青', '紫', '桃', '茶', '生成り', '墨'];
const human = a => a.type === 'human', animal = a => a.type === 'animal';
// k: 項目  o: 選択肢  c: 色で選ぶ  z: 見本の写し方（head 顔 / back 後ろ / full 全身）
const TABS = {
  body: ['すがた', [{ t: '種族', k: 'type', o: [['human', '人間'], ['animal', '動物']], z: 'full' }, { t: '動物の種類', k: 'kind', o: Object.entries(KINDS), z: 'head', if: animal }, { t: '毛の色', k: 'fur', o: [[0, '1'], [1, '2'], [2, '3']], z: 'head', if: animal }, { t: '髪型', k: 'hair', o: HAIRS, z: 'head', if: human }, { t: '髪の色', k: 'hairc', o: hexs(HAIRC, ['黒', 'こげ茶', '栗', '金茶', '金', '赤', '銀', '青', '桃']), c: 1, if: human }, { t: '肌の色', k: 'skin', o: hexs(SKINS), c: 1, if: human }]],
  face: ['顔', [{ t: '目の形', k: 'eye', o: EYEF, z: 'head' }, { t: '目の色', k: 'eyec', o: hexs(EYES, ['茶', '緑', '青', '紫', '琥珀', '赤']), c: 1, if: a => a.eye === 'round' || a.eye === 'sleepy' }, { t: '顔の飾り', k: 'glass', o: GLASS, z: 'head' }]],
  wear: ['服', [{ t: '服', k: 'wear', o: WEAR, z: 'full' }, { t: '服の色', k: 'c1', o: hexs(COLORS, CN), c: 1 }, { t: '2つ目の色', k: 'c2', o: hexs(COLORS, CN), c: 1 }]],
  item: ['小物', [{ t: '頭', k: 'head', get o() { return HEAD.filter(x => hatOk(x[0])); }, z: 'head' }, { t: '首', k: 'neck', o: NECK, z: 'full' }, { t: '背中', k: 'back', o: BACK, z: 'back' }, { t: '小物の色', k: 'c3', o: hexs(COLORS, CN), c: 1 }]]
};
const MS = new T.Scene(), PS = new T.Scene(), pcam = new T.PerspectiveCamera(24, 1, .1, 20), PX = 144, prt = new T.WebGLRenderTarget(PX, PX, { samples: 4 });
{
  MS.background = new T.Color(0xbfe0da); MS.add(new T.HemisphereLight(0xfff8ea, 0xa89a70, 1.7)); const l = new T.DirectionalLight(0xfff0cf, 2); l.position.set(-3, 5, 5); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.normalBias = .02; Object.assign(l.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 }); MS.add(l);
  add(MS, 'cyl', 0xa4c465, 0, -.1, 0, 1.5, .2, 1.5); add(MS, 'cyl', 0xa9794f, 0, -.35, 0, 1.4, .35, 1.4); add(MS, 'cyl', 0xecd6a6, 0, .004, 0, .8, .02, .8); for (let i = 0; i < 16; i++) { const q = i * .393; add(MS, 'cone', i % 2 ? 0x7fae4e : 0x8fc05a, Math.cos(q) * 1.25, .09, Math.sin(q) * 1.25, .04, .2 + (i % 3) * .05, .04); }
  PS.add(new T.HemisphereLight(0xfff8ea, 0xa89a70, 1.8)); const m = new T.DirectionalLight(0xfff0cf, 1.9); m.position.set(-3, 5, 5); PS.add(m);
}
const free = g => g.traverse(o => { if (o.material) o.material.dispose(); }); // 形は使い回すので、材質だけ片づける
const GAM = Uint8ClampedArray.from({ length: 256 }, (_, i) => { const v = i / 255; return 255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055); });
function photo(a, z, cv) { // 選択肢の見本を、実際のキャラクターで撮る
  const g = heroMesh(a); g.rotation.y = z === 'back' ? Math.PI - .5 : .3; PS.add(g); const y = z === 'head' ? .87 : .56, d = z === 'head' ? 1.85 : 2.65; pcam.position.set(0, y + .3, d); pcam.lookAt(0, y, 0);
  PS.background = null; R.setRenderTarget(prt); R.setClearColor(0x3d5a55, 1); R.clear(); R.render(PS, pcam); const px = new Uint8Array(PX * PX * 4); R.readRenderTargetPixels(prt, 0, 0, PX, PX, px); R.setRenderTarget(null); PS.remove(g); free(g);
  const x = cv.getContext('2d'), im = x.createImageData(PX, PX); for (let r = 0; r < PX; r++) for (let c = 0; c < PX; c++) { const s = ((PX - 1 - r) * PX + c) * 4, t = (r * PX + c) * 4; im.data[t] = GAM[px[s]]; im.data[t + 1] = GAM[px[s + 1]]; im.data[t + 2] = GAM[px[s + 2]]; im.data[t + 3] = 255; } x.putImageData(im, 0, 0);
}
function wearNow() { if (MK.g) { MS.remove(MK.g); free(MK.g); } MK.g = heroMesh({ ...MK.a, lamp: 1 }); MK.g.rotation.y = MK.spin; MS.add(MK.g); MK.hop = 1; D.draft = MK.a; save(); }
function drawTabs() {
  const a = MK.a, rows = TABS[MK.tab][1].filter(r => !r.if || r.if(a)), job = ++MK.job;
  $('mktabs').innerHTML = Object.entries(TABS).map(([k, [n]]) => `<button data-tab="${k}" aria-pressed="${k === MK.tab}" class="${k === MK.tab ? 'on' : ''}">${n}</button>`).join('');
  $('mkopts').innerHTML = rows.map(r => `<h3>${r.t}</h3><div class="${r.c ? 'sws' : 'pics'}">${r.o.map(([v, n, c]) => { const on = a[r.k] === v; return r.c ? `<button data-k="${r.k}" data-v="${v}" aria-label="${n}" aria-pressed="${on}" class="${on ? 'on' : ''}" style="--c:#${c.toString(16).padStart(6, '0')}"></button>` : `<button data-k="${r.k}" data-v="${v}" aria-pressed="${on}" class="${on ? 'on' : ''}"><canvas width="${PX}" height="${PX}"></canvas>${r.k === 'fur' ? '' : n}</button>`; }).join('')}</div>`).join('');
  const q = [...$('mkopts').querySelectorAll('.pics button')]; (function next() { if (job !== MK.job || !MK.on) return; for (let n = 0; n < 2 && q.length; n++) { const b = q.shift(), r = rows.find(x => x.k === b.dataset.k); photo({ ...a, [r.k]: r.k === 'fur' ? +b.dataset.v : b.dataset.v, ...(r.k === 'kind' ? { fur: 0 } : {}) }, r.z, b.firstChild); } if (q.length) requestAnimationFrame(next); })();
}
function randomA() { const p = l => l[Math.floor(Math.random() * l.length)][0], n = l => Math.floor(Math.random() * l.length); let c1 = n(COLORS), c2 = n(COLORS); if (c1 === c2) c2 = (c1 + 3) % COLORS.length; return { name: MK.a.name, type: Math.random() < .5 ? 'human' : 'animal', skin: n(SKINS), hair: p(HAIRS), hairc: n(HAIRC), kind: p(Object.entries(KINDS)), fur: Math.floor(Math.random() * 3), eye: p(EYEF), eyec: n(EYES), wear: p(WEAR), c1, c2, c3: n(COLORS), head: p(HEAD.filter(x => hatOk(x[0]))), glass: Math.random() < .6 ? 'none' : p(GLASS), neck: p(NECK), back: p(BACK) }; }
function maker(first) { // first: はじめて遊ぶとき
  sheet(''); Object.assign(MK, { on: true, first: !!first, tab: 'body', spin: .35 }); MK.a = { ...AVA0, ...(D.ava || D.draft || { ...AVA0, name: '' }) };
  $('hud').hidden = true; $('maker').hidden = false; $('mkh').textContent = first ? 'あなたの姿を決めよう' : '着替え'; $('mkcancel').hidden = !!first; $('mkok').textContent = first ? 'この姿で始める' : 'これにする'; $('mkname').value = MK.a.name; wearNow(); drawTabs(); $('mkopts').scrollTop = 0;
}
function closeMaker(ok) {
  if (ok) { MK.a.name = $('mkname').value.trim().slice(0, 8) || AVA0.name; D.ava = { ...MK.a }; SFX.lv(); } D.draft = null; save(); MK.on = false; MK.job++; $('maker').hidden = true; $('hud').hidden = false; buildTown(); townHud(); if (ok) { puff(me.position.x, me.position.z, 0xffd75e, 14, 1); if (!MK.first) say('着替えた'); tell(true); } hello();
}
function makerFrame(dt, t) {
  const g = MK.g, wide = innerWidth >= 760; MK.hop = Math.max(0, (MK.hop || 0) - dt * 3.2); if (!MK.drag && !calm) MK.spin += Math.sin(t * .5) * dt * .12; g.rotation.y = MK.spin; g.body.position.y = Math.sin(MK.hop * Math.PI) * .13; g.body.scale.y = 1 + Math.sin(t * 2.6) * .014;
  cam.position.set(0, 1.35, wide ? 4.1 : 5.5); cam.lookAt(0, .62, 0); const w = innerWidth, h = innerHeight; if (wide) cam.setViewOffset(w, h, 215, 0, w, h); else cam.setViewOffset(w, h, 0, h * .27, w, h); R.render(MS, cam);
}
$('maker').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.tab) { MK.tab = d.tab; drawTabs(); $('mkopts').scrollTop = 0; }
  if (d.k) { const num = typeof MK.a[d.k] === 'number'; MK.a = { ...MK.a, [d.k]: num ? +d.v : d.v, ...(d.k === 'kind' ? { fur: 0 } : {}) }; if (d.k === 'back') MK.spin = Math.PI - .6; else if (Math.cos(MK.spin) < .2) MK.spin = .35; beep(520, .06); wearNow(); const y = $('mkopts').scrollTop; drawTabs(); $('mkopts').scrollTop = y; $('mkopts').querySelector(`[data-k="${d.k}"][data-v="${d.v}"]`)?.focus({ preventScroll: true }); }
  if (b.id === 'mkrand') { MK.a = randomA(); MK.spin = .35; tune([440, 660]); wearNow(); drawTabs(); }
  if (b.id === 'mkok') closeMaker(true); if (b.id === 'mkcancel') closeMaker(false);
});
$('mkname').addEventListener('input', () => { MK.a.name = $('mkname').value; D.draft = MK.a; save(); });
$('view').addEventListener('pointerdown', e => { if (MK.on) { MK.drag = [e.clientX, MK.spin]; $('view').setPointerCapture(e.pointerId); } });
$('view').addEventListener('pointermove', e => { if (MK.on && MK.drag) MK.spin = MK.drag[1] + (e.clientX - MK.drag[0]) * .012; });
for (const t of ['pointerup', 'pointercancel']) $('view').addEventListener(t, () => { MK.drag = null; });

// ===== 他の人とつながる部分 =====
// つなぐ先は connect() の中だけに書いてある。将来 Firebase などに替えるときは、ここだけ直せばよい
const NET = { room: null, on: false, others: new Map(), first: 0, sent: 0, last: '', stamp: null, news: null };
const STAMPS = ['やあ！', 'ありがとう！', 'こっちだよ', '手伝って！', 'すごい！', 'またね！'];

// 届いたデータは他人が送った物なので、決めた値だけを通す
const pickV = (v, list, d) => list.some(([k]) => k === v) ? v : d, pickN = (v, n, d) => Number.isInteger(v) && v >= 0 && v < n ? v : d, num = (v, a, b, d = 0) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
const cleanName = s => (typeof s === 'string' ? s : '').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').trim().slice(0, 8) || AVA0.name;
const cleanAva = o => { const a = o && typeof o === 'object' ? o : {}, Z = AVA0; return { type: a.type === 'animal' ? 'animal' : 'human', skin: pickN(a.skin, SKINS.length, 0), hair: pickV(a.hair, HAIRS, Z.hair), hairc: pickN(a.hairc, HAIRC.length, 2), kind: Object.hasOwn(KINDS, String(a.kind)) ? a.kind : 'fox', fur: pickN(a.fur, 3, 0), eye: pickV(a.eye, EYEF, 'round'), eyec: pickN(a.eyec, EYES.length, 0), wear: pickV(a.wear, WEAR, 'tunic'), c1: pickN(a.c1, COLORS.length, 0), c2: pickN(a.c2, COLORS.length, 8), c3: pickN(a.c3, COLORS.length, 1), head: pickV(a.head, HEAD, 'none'), glass: pickV(a.glass, GLASS, 'none'), neck: pickV(a.neck, NECK, 'none'), back: pickV(a.back, BACK, 'none'), lit: light(a.lit) ? a.lit : 's.0' }; };

// たくさんの部品でできたキャラクターを、4つの形にまとめて軽くする
function bake(g) {
  g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true); const out = grp(), body = grp(); out.add(body); out.body = body; out.legs = [];
  const merge = (root, skip, home) => {
    const inv = home.matrixWorld.clone().invert(), sets = { lit: [[], [], []], flat: [[], [], []] };
    root.traverse(o => {
      if (!o.isMesh) return; for (let p = o; p; p = p.parent) if (skip.includes(p)) return;
      const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, m = inv.clone().multiply(o.matrixWorld), nm = new T.Matrix3().getNormalMatrix(m), v = new T.Vector3(), [P, N, K] = sets[o.material.isMeshBasicMaterial ? 'flat' : 'lit'], c = o.material.color, pa = q.attributes.position, na = q.attributes.normal;
      for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); K.push(c.r, c.g, c.b); }
      if (q !== o.geometry) q.dispose();
    });
    return Object.entries(sets).filter(([, [P]]) => P.length).map(([k, [P, N, K]]) => { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); b.setAttribute('color', new T.Float32BufferAttribute(K, 3)); const o = new T.Mesh(b, k === 'lit' ? new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide }) : new T.MeshBasicMaterial({ vertexColors: true })); o.castShadow = o.receiveShadow = k === 'lit'; o.baked = true; return o; });
  };
  merge(g.body, g.legs, g.body).forEach(o => body.add(o));
  for (const l of g.legs) { const n = grp(); n.position.copy(l.position); merge(l, [], l).forEach(o => n.add(o)); body.add(n); out.legs.push(n); }
  free(g); return out;
}
const unbake = g => g.traverse(o => { if (o.baked) { o.geometry.dispose(); o.material.dispose(); } });

function bubble(text) { // 吹き出し
  const c = document.createElement('canvas'), g = c.getContext('2d'), f = '700 38px "Zen Maru Gothic","Hiragino Maru Gothic ProN",sans-serif'; g.font = f; const w = Math.ceil(g.measureText(text).width) + 48; c.width = w; c.height = 86; g.font = f; g.fillStyle = '#fff6e6'; g.beginPath(); g.roundRect(0, 0, w, 66, 26); g.fill(); g.beginPath(); g.moveTo(w / 2 - 12, 64); g.lineTo(w / 2, 84); g.lineTo(w / 2 + 12, 64); g.fill(); g.fillStyle = '#3a2430'; g.textBaseline = 'middle'; g.fillText(text, 24, 35);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, fog: false })); s.scale.set(w / 86 * .62, .62, 1); s.renderOrder = 12; return s;
}
function talk(o, i) { // o: 話す人（自分なら me）
  if (o.bub) { TS.remove(o.bub); o.bub.material.map.dispose(); o.bub.material.dispose(); } o.bub = bubble(STAMPS[i]); o.bubT = 3.2; TS.add(o.bub);
}
function bubbleStep(o, x, y, z, dt) { if (!o.bub) return; o.bub.position.set(x, y, z); if ((o.bubT -= dt) <= 0) { TS.remove(o.bub); o.bub.material.map.dispose(); o.bub.material.dispose(); o.bub = null; } }

// ----- 自分の様子を送る -----
function tell(force) {
  if (!NET.room || !D.ava) return; const p = me ? me.position : { x: 0, z: 0 }, now = Date.now(); if (!force && now - NET.sent < 100) return;
  const { name, ...v } = D.ava, a = { ...v, lit: D.lit }, msg = { n: name, a, s: S ? S.depth : 0, p: [+p.x.toFixed(2), +p.z.toFixed(2), +(me?.ang || 0).toFixed(2), +(p.y || 0).toFixed(2), HM.on && HM.deep != null ? HM.deep + 1 : 0], h: HM.on ? HM.page + 1 : 0, e: NET.stamp, w: NET.news, q: errands(), i: D.pid, g: DU.net, l: nightMsg() }, key = JSON.stringify(msg); if (key === NET.last) return;
  NET.last = key; NET.sent = now; NET.room.presence(msg).catch(() => {});
}
function stamp(i) { NET.stamp = { i, t: Date.now() }; if (me) talk(me, i); beep(560, .08); beep(760, .1, 'triangle', .08, 760, .08); tell(true); }
function news(k, x) { NET.news = { k, x: x || '', t: Date.now() }; tell(true); } // 宝を持ち帰ったことなどを知らせる

// ----- 他の人の様子を受け取る -----
function hear(list) {
  const seen = new Set(), fresh = Date.now() - NET.first < 4000;
  for (const q of list) {
    if (q.sameTab || q.kind !== 'viewer') continue; const r = q.presence; if (!r || typeof r !== 'object' || !r.a) continue; seen.add(q.peer);
    relay(r.q); let o = NET.others.get(q.peer); const name = cleanName(r.n) + (q.isMe ? '（別の端末）' : ''), ava = cleanAva(r.a), look = JSON.stringify([name, ava]), at = Array.isArray(r.p) ? r.p : [], s = pickN(r.s, 11, 0);
    if (!o) { o = { name, s, x: 0, z: 0, e: r.e?.t, w: r.w?.t }; NET.others.set(q.peer, o); if (!fresh && !S) say(`${name}が街に来た`, 'good'); }
    if (o.look !== look) { dropBody(o); o.look = look; o.name = name; o.ava = ava; }
    const h = pickN(r.h, 500, 0); if (o.h !== h) { o.h = h; o.jump = true; } o.tx = num(at[0], -40, 40); o.tz = num(at[1], -12, 110); o.ty = num(at[3], -6, 9); o.d = pickN(at[4], 13, 0); o.ta = num(at[2], -7, 7); o.seenAt = q.updatedAt; o.pid = idOk(r.i) ? r.i : null; o.du = cleanDuel(r.g); nightHear(o, r.l);
    if (o.s !== s) { if (!S) { if (!o.s && s) say(`${name}が洞窟へ潜った`); } if (!s) o.jump = true; o.s = s; }
    if (r.e && Number.isFinite(r.e.t) && r.e.t !== o.e) { o.e = r.e.t; const i = pickN(r.e.i, STAMPS.length, -1); if (i >= 0) { o.say = i; if (!S && !o.s) beep(620, .08, 'sine', .05); } }
    if (r.w && Number.isFinite(r.w.t) && r.w.t !== o.w) { o.w = r.w.t; const x = Core.TREASURES.includes(r.w.x) ? r.w.x : '宝'; const m = { win: `${name}が「${x}」を持ち帰った！`, back: `${name}が洞窟から戻った`, lose: `${name}が洞窟で倒れて、運ばれてきた` }[String(r.w.k)]; if (m) say(m, r.w.k === 'win' ? 'good' : ''); }
  }
  for (const [id, o] of NET.others) if (!seen.has(id)) { dropBody(o); NET.others.delete(id); if (!S) say(`${o.name}が街を出た`); }
  duelHear(); if (!S && me) townHud();
}
function dropBody(o) { if (o.g) { TS.remove(o.g, o.tag); unbake(o.g); o.tag.material.map.dispose(); o.tag.material.dispose(); o.g = null; } if (o.bub) { TS.remove(o.bub); o.bub = null; } }
function othersBack() { for (const o of NET.others.values()) { if (o.g) TS.add(o.g, o.tag); o.bub = null; } } // 街を作り直したあとに戻す
function othersStep(dt, t, step) {
  const p = me.position; let made = 0;
  for (const o of [...NET.others.values()].sort((a, b) => Math.hypot(a.tx - p.x, a.tz - p.z) - Math.hypot(b.tx - p.x, b.tz - p.z)).map((o, i) => (o.near = i < 30, o))) { // 近い30人までを描く
    const show = !o.s && o.near && o.h === (HM.on ? HM.page + 1 : 0) && o.d === (HM.on && HM.deep != null ? HM.deep + 1 : 0); if (!show) { if (o.g) o.g.visible = o.tag.visible = false; if (o.bub) o.bub.visible = false; continue; }
    if (!o.g) { if (made++) continue; o.g = bake(heroMesh(o.ava)); o.g.scale.setScalar(1.2); o.g.position.set(o.tx, o.ty, o.tz); o.g.rotation.y = o.g.ang = o.ta; o.tag = sign(o.name, 0, 0, 0); o.tag.scale.multiplyScalar(.72); TS.add(o.g); }
    const g = o.g; g.visible = o.tag.visible = true; g.position.y += (o.ty - g.position.y) * Math.min(1, dt * 10); if (o.jump) { g.position.set(o.tx, o.ty, o.tz); o.jump = false; }
    const dx = o.tx - g.position.x, dz = o.tz - g.position.z, l = Math.hypot(dx, dz), on = l > .06; g.run = l > (g.run ? .7 : 1.05); if (l > 5) g.position.set(o.tx, o.ty, o.tz); else if (l > .004) { const k = Math.min(1, dt * Math.max(4.6 / l, 5)); g.position.x += dx * k; g.position.z += dz * k; }
    g.ang = on ? Math.atan2(dx, dz) : o.ta; step(g, on); o.tag.position.set(g.position.x, g.position.y + 1.92, g.position.z);
    if (o.say !== undefined) { talk(o, o.say); o.say = undefined; } if (o.bub) o.bub.visible = true; bubbleStep(o, g.position.x, g.position.y + 2.5, g.position.z, dt);
  }
  bubbleStep(me, p.x, p.y + 2.5, p.z, dt); tell();
}
const crowd = () => NET.on ? NET.others.size + 1 : 0;
function people() { // みんなの一覧とスタンプ
  const l = [...NET.others.values()];
  sheet(`<div class="h"><h2>スタンプ</h2><button class="x" data-close>閉じる</button></div>${window.FBUI ? '<div class="row"><button data-fbui>家族や友だちを招く</button></div>' : ''}<div class="stamps">${STAMPS.map((s, i) => `<button data-stamp="${i}">${s}</button>`).join('')}</div><h2>いま遊んでいる人（${l.length + 1}）</h2><div class="list">${[[`${D.ava?.name || ''}（あなた）`, 0], ...l.map(o => [o.name, o.s, Date.now() - o.seenAt > 90000, o.h])].map(([n, s, z, h]) => `<div class="it"><span>${esc(n)}<small>${s ? `洞窟の地下${s}階` : z ? '街でひと休み中' : h ? h === COP + 1 ? "みんなの現場" : `丘の${h}丁目` : '街にいる'}</small></span></div>`).join('')}</div>${l.length ? '' : '<p class="how">今は他に誰もいません。別の端末でもこのページを開くと、もう1人の自分が街に現れます。</p>'}`);
}
$('sheet').addEventListener('click', e => { const b = e.target.closest('[data-stamp]'); if (b && !S) { sheet(''); stamp(+b.dataset.stamp); } });
$('people').onclick = () => { if (!S) people(); };

// ----- 接続 -----
async function connect() {
  let room = null; try { room = await window.claude?.use?.('room'); } catch (e) {} if (!room) return; // つながらないときは、今まで通り1人で遊べる
  NET.room = room; NET.first = Date.now(); const off = () => { NET.on = false; NET.room = null; for (const o of NET.others.values()) dropBody(o); NET.others.clear(); $('people').hidden = true; if (!S && me) townHud(); };
  room.onPeers(c => hear(c.peers), off); let timer = 0;
  room.onConnection(ok => { clearTimeout(timer); timer = setTimeout(() => { if (!NET.room) return; NET.on = ok; $('people').hidden = !ok; if (!S && me) townHud(); }, ok ? 0 : 2500); }, off);
  NET.last = ''; tell(true);
}

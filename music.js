// ===== 音楽：録音した曲ではなく、その場で演奏する。場所と時刻で曲が変わり、同じ旋律が姿を変えて出てくる =====
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, midi = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
const score = s => s.trim().split('|').map(b => { let t = 0; return b.trim().split(/\s+/).map(x => { const [n, d] = x.split(':'), r = [t, +d, n === 'r' ? 0 : midi(n)]; t += +d; return r; }).filter(r => r[2]); }); // 「音名:拍数」を小節ごとに
const CHD = { '': [0, 4, 7], m: [0, 3, 7], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], '7': [0, 4, 7, 10], M9: [0, 4, 11, 14] }, chords = s => s.trim().split(/\s+/).map(x => { const m = /^([A-G][#b]?)(.*)$/.exec(x), r = midi(m[1] + '3'); return { r: r > 55 ? r - 12 : r, n: CHD[m[2]] }; });
// 街の旋律（灯の歌）
const A1 = 'E5:1.5 G5:.5 A5:1 G5:1 | E5:1 C5:1 E5:2 | F5:1.5 E5:.5 D5:1 C5:1 | D5:3 r:1', A2 = 'E5:1.5 G5:.5 A5:1 G5:1 | C6:1 B5:.5 A5:.5 E5:2 | F5:1 A5:1 G5:1 F5:1 | E5:1 D5:1 C5:2';
const TOWNM = score(`${A1} | ${A2} | A5:1.5 C6:.5 A5:1 F5:1 | G5:1.5 B5:.5 G5:1 D5:1 | G5:1 E5:1 B4:2 | C5:1 E5:1 A5:2 | A5:1 G5:.5 F5:.5 C5:2 | B4:1 D5:1 G5:2 | F5:1.5 E5:.5 D5:1 F5:1 | G5:2 D5:1 r:1 | ${A1} | ${A2}`), TOWNC = chords('C Am F G C Am Dm7 C F G Em Am F G Dm7 G C Am F G C Am Dm7 C');
const HILLM = score('D5:1 G5:1 A5:1 | A5:2 F#5:1 | G5:1 E5:1 B4:1 | E5:3 | D5:1 G5:1 B5:1 | C6:2 G5:1 | A5:1 B5:1 C6:1 | A5:3 | C6:1.5 B5:.5 G5:1 | B5:2 D5:1 | C6:1 A5:1 E5:1 | G5:3 | E5:1 G5:1 C6:1 | D6:1 A5:1 F#5:1 | G5:3 | r:3'), HILLC = chords('G D Em C G C Am D C G Am Em C D G G');
const SONGS = { // t:1分の拍数 b:1小節の拍数 up:移調 lead:旋律の楽器 s:伴奏の形
  day: { t: 96, b: 4, m: TOWNM, c: TOWNC, lead: 'flute', s: 'walk', v: .9 }, dusk: { t: 78, b: 4, m: TOWNM, c: TOWNC, up: -2, lead: 'pluck', s: 'roll', v: 1.45 }, night: { t: 62, b: 4, m: TOWNM, c: TOWNC, up: -4, lead: 'box', s: 'air', v: 1.3 },
  hill: { t: 112, b: 3, m: HILLM, c: HILLC, lead: 'flute', s: 'waltz', v: .85 }, hilln: { t: 88, b: 3, m: HILLM, c: HILLC, up: -3, lead: 'box', s: 'waltz', v: .75 },
  cave1: { t: 88, b: 4, m: score('r:1 B5:.5 D6:.5 B5:1 G5:1 | A5:1 F5:1 C5:2 | r:1 E5:.5 G5:.5 E5:1 C5:1 | D5:3 r:1 | r:1 G5:.5 B5:.5 E5:2 | G5:1 E5:1 C5:2 | E5:1 A5:1 C6:1 A5:1 | F#5:2 D5:2'), c: chords('G F C G Em C Am D'), lead: 'pluck', s: 'tip', v: 1.35 },
  cave2: { t: 72, b: 4, m: score('B4:2 E5:1 G5:1 | E5:4 | D5:2 G5:1 B5:1 | A5:4 | G5:2 F#5:1 E5:1 | C5:4 | E5:1 G5:1 C6:2 | B5:2 D#5:2'), c: chords('Em C G D Em Am C B'), lead: 'box', s: 'drip', v: 1.2 },
  cave3: { t: 58, b: 4, m: score('r:4 | E5:1.5 G5:.5 A5:2 | r:4 | G5:1 E5:1 C5:2 | r:4 | A5:1.5 C6:.5 A5:2 | r:4 | B5:4'), c: chords('FM9 CM7 Am7 FM7 Dm7 FM9 Am7 Em7'), lead: 'box', s: 'deep', v: .95 },
  long: { t: 126, b: 4, m: score('F5:1.5 A5:.5 Bb5:1 A5:1 | F5:1 D5:1 F5:2 | D5:1.5 F5:.5 Bb5:2 | G5:1 E5:1 C5:2 | F5:1.5 A5:.5 Bb5:1 A5:1 | D6:1 C6:.5 Bb5:.5 F5:2 | G5:1 Bb5:1 A5:1 G5:1 | A5:2 C#5:2'), c: chords('Dm Dm Bb C Dm Bb Gm A'), lead: 'horn', s: 'chase', v: .9 }
};
const MU = { ac: null, out: null, wet: null, bus: null, k: '', bar: {}, at: 0, ns: null };
function muSet(ac) { // 出口と、残響
  MU.ac = ac; const out = MU.out = ac.createGain(), lim = ac.createDynamicsCompressor(); out.gain.value = .55; lim.threshold.value = -14; lim.ratio.value = 5; out.connect(lim).connect(ac.destination);
  const n = ac.sampleRate * 2.2 | 0, ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let q = 0; for (let i = 0; i < n; i++) { q += ((Math.random() * 2 - 1) - q) * .35; d[i] = q * (1 - i / n) ** 3; } } const w = MU.wet = ac.createConvolver(); w.buffer = ir; w.connect(out);
  MU.ns = ac.createBuffer(1, ac.sampleRate * .2 | 0, ac.sampleRate); const d = MU.ns.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function muBus(v) { const a = MU.ac, g = a.createGain(), s = a.createGain(); g.gain.value = v; s.gain.value = .5; g.connect(MU.out); g.connect(s).connect(MU.wet); g.send = s; return g; }
const INS = { // 楽器 [波形と倍音, 立ち上がり, 減り方, 伸ばすか, 大きさ, こもり]
  flute: [[['sine', 1, 1], ['triangle', 2, .12]], .06, .25, 1, .12, 3200], box: [[['sine', 1, 1], ['sine', 3, .22], ['sine', 5.4, .06]], .004, 1.7, 0, .13, 7000], pluck: [[['triangle', 1, 1], ['sine', 2, .3]], .005, .65, 0, .15, 2400], horn: [[['sawtooth', 1, .5], ['triangle', 1, .7]], .04, .22, 1, .11, 1500],
  bass: [[['sine', 1, 1], ['triangle', 1, .45]], .012, .55, 0, .24, 700], pad: [[['triangle', 1, .6], ['sawtooth', 1.004, .16]], .9, 1.1, 1, .05, 900], str: [[['sawtooth', 1, .4], ['sawtooth', 1.006, .3]], .02, .12, 0, .085, 1300]
};
function voice(k, m, t, d, v = 1) {
  const [w, at, rel, hold, vol, cut] = INS[k], a = MU.ac, f = 440 * 2 ** ((m - 69) / 12), g = a.createGain(), l = a.createBiquadFilter(), end = t + (hold ? d + rel : Math.max(d * .4, .05) + rel); l.type = 'lowpass'; l.frequency.value = cut; const p = vol * v; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(p, t + at);
  if (hold) { g.gain.setValueAtTime(p, Math.max(t + at, t + d * .8)); g.gain.linearRampToValueAtTime(.0001, end); } else g.gain.exponentialRampToValueAtTime(.0004, end); l.connect(g).connect(MU.bus);
  for (const [ty, r, q] of w) { const o = a.createOscillator(), h = a.createGain(); o.type = ty; o.frequency.value = f * r; h.gain.value = q; if (k === 'flute') { o.detune.setValueAtTime(-18, t); o.detune.linearRampToValueAtTime(0, t + .09); for (let s = .35; s < d; s += .09) o.detune.linearRampToValueAtTime(Math.sin(s * 34) * 7, t + s); } o.connect(h).connect(l); o.start(t); o.stop(end + .02); }
}
function noise(t, len, vol, hz) { const a = MU.ac, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = MU.ns; f.type = 'highpass'; f.frequency.value = hz; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + len); s.connect(f).connect(g).connect(MU.bus); s.start(t); s.stop(t + len); }
function drum(t, v, f0 = 110) { const a = MU.ac, o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(42, t + .14); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + .28); o.connect(g).connect(MU.bus); o.start(t); o.stop(t + .3); }

function playBar(k, n, t, mood = 0) { // k番の曲の、n小節目をt秒から演奏する。mood：緊張の強さ0〜3
  const Q = SONGS[k], L = Q.m.length, i = n % L, turn = Math.floor(n / L), up = Q.up || 0, bt = 60 / Q.t, C = Q.c[i], ch = C.n.map(x => C.r + x + up), r = C.r + up - (C.r + up > 47 ? 12 : 0), at = b => t + b * bt + Math.random() * .008, hum = () => .86 + Math.random() * .24, tone = j => ch[j % ch.length] + 12 * Math.floor(j / ch.length);
  const s = Q.s, rest = s !== 'chase' && turn % 3 === 2 && i < L / 2; // 3回に1度、旋律は前半を休む
  if (!rest && !(s === 'chase' && mood < 1)) { const o = turn % 2 && s !== 'chase' ? ({ flute: 'pluck', pluck: 'flute', box: 'box' })[Q.lead] || Q.lead : Q.lead, oct = Q.lead === 'box' && s !== 'drip' ? 12 : 0; for (const [b, d, m] of Q.m[i]) voice(o, m + up + oct, at(b), d * bt * .94, hum()); }
  if (s === 'walk') { voice('bass', r, at(0), bt); voice('bass', r + 7, at(2), bt, .8); [1, 1.5, 3, 3.5].forEach((b, j) => { voice('pluck', tone(j % 3 + 1), at(b), bt * .5, .42 * hum()); voice('pluck', tone(j % 3), at(b), bt * .5, .34 * hum()); }); for (let b = 0; b < 4; b += .5) noise(at(b), .045, b % 1 ? .022 : .012, 6500); if (i % 8 === 7) voice('box', tone(4) + 12, at(3), bt, .4); }
  if (s === 'roll') { voice('bass', r, at(0), bt * 2, .8); ch.forEach(m => voice('pad', m, t, bt * 3.6, .7)); [0, 1, 2, 3, 2, 1].forEach((j, q) => voice('pluck', tone(j), at(.5 + q * .5), bt, .3 * hum())); }
  if (s === 'air') { voice('bass', r, at(0), bt * 3, .6); ch.forEach(m => voice('pad', m, t, bt * 3.8, .9)); [2, 4, 3].forEach((j, q) => voice('box', tone(j), at(1 + q), bt, .26 * hum())); }
  if (s === 'waltz') { voice('bass', r, at(0), bt, .9); for (const b of [1, 2]) { voice('pluck', tone(1), at(b), bt * .5, .38 * hum()); voice('pluck', tone(2), at(b), bt * .5, .34 * hum()); } if (i % 2) voice('pad', tone(0) + 12, t, bt * 2.7, .7); }
  if (s === 'tip') { [0, 1.5, 2].forEach((b, j) => voice('bass', r + [0, 7, 12][j], at(b), bt * .4, .75)); [.5, 1, 2.5, 3, 3.5].forEach((b, j) => voice('pluck', tone(j + 1), at(b), bt * .3, .27 * hum())); if (i % 2) noise(at(3), .06, .02, 5000); }
  if (s === 'drip') { ch.forEach(m => voice('pad', m, t, bt * 3.9, 1)); voice('bass', r, at(0), bt * 3, .6); for (let j = 0; j < 3; j++) { const b = Math.floor(Math.random() * 8) / 2, m = tone(3 + (Math.random() * 4 | 0)) + 12; voice('box', m, at(b), bt, .22); voice('box', m, at(b + .75), bt, .1); } }
  if (s === 'deep') { ch.forEach(m => voice('pad', m, t, bt * 4, 1.15)); voice('bass', r - (r > 40 ? 12 : 0), at(0), bt * 4, .8); for (let j = 0; j < 4; j++) if (Math.random() < .75) voice('box', tone(2 + (Math.random() * 5 | 0)) + 12, at(j + (Math.random() < .5 ? .5 : 0)), bt, .16 * hum()); }
  if (s === 'chase') { for (let b = 0; b < 4; b += .5) voice('str', r + (b === 1.5 || b === 3 ? 12 : b === 3.5 ? 7 : 0) + 12, at(b), bt * .3, (b % 2 ? .75 : 1.05)); voice('bass', r, at(0), bt * 2); ch.forEach(m => voice('pad', m, t, bt * 3.8, .75)); drum(at(0), .26); drum(at(2.5), .16); if (mood >= 1) { drum(at(1), .13, 190); drum(at(3), .15, 190); for (let b = .5; b < 4; b++) noise(at(b), .04, .026, 7000); } if (mood >= 2) { for (let j = 0; j < 8; j++) voice('pluck', tone([0, 1, 2, 3, 4, 3, 2, 1][j]) + 12, at(j * .5), bt * .3, .32); if (i % 4 === 3) for (let j = 0; j < 4; j++) drum(at(3 + j * .25), .1 + j * .03, 160); } }
  else if (mood) { for (let b = 0; b < 4; b++) drum(at(b), b ? .1 : .18); for (let b = 0; b < 4; b += .5) voice('str', r + 12, at(b), bt * .3, .5); } // 宝を取ったあとの、急ぎ足
  return Q.b * bt;
}
function scene() { // 今、流れる曲
  if (OP.on) return OP.list[OP.beat]?.m || 'night'; if (MK.on) return MU.k || 'day'; if (S) return S.over ? '' : inHouseF() ? 'long' : S.deep ? S.depth === 100 ? 'day' : ['cave1', 'cave2', 'cave3', 'cave2', 'hilln', 'cave3', 'cave1', 'night', 'cave3', 'cave3'][Core.zone(S)] : S.depth > 19 ? 'night' : S.depth > 15 ? 'hilln' : `cave${[1, 1, 2, 2, 3, 3, 3, 2, 2, 2, 2, 3, 3, 3, 3][S.depth - 1]}`; if (NG.on) return Date.now() - NG.t0 > NLEN * 1e3 ? '' : 'long'; const h = HOUR(), n = h >= 19 || h < 5; if (HM.on) return n ? 'hilln' : 'hill'; return n ? 'night' : h >= 16 ? 'dusk' : 'day';
}
const inHouseF = () => { const f = S && !S.over && F(); return !!f?.house?.on && f.mobs.some(m => m.hs && !m.nap); };
const moodNow = () => S && inHouseF() ? 1 : NG.on ? Math.min(2, Math.max(0, NG.wave)) : S && S.treasure ? 1 : 0;
function musicTick() {
  if (!AC || document.hidden) return; if (!MU.ac) { if (!D.snd || D.nomu) return; muSet(AC); } const now = AC.currentTime, k = D.snd && !D.nomu ? scene() : '';
  if (k !== MU.k) { const o = MU.bus; if (o) { o.gain.cancelScheduledValues(now); o.gain.setValueAtTime(o.gain.value, now); o.gain.linearRampToValueAtTime(0, now + 1.1); setTimeout(() => { o.disconnect(); o.send.disconnect(); }, 3500); } MU.bus = null; MU.k = k; MU.at = now + (o ? .7 : .15); if (k) { MU.bus = muBus(SONGS[k].v); if (k === 'long') MU.bar.long = 0; else MU.bar[k] = Math.ceil((MU.bar[k] || 0) / 8) * 8; } } // 同じ場所へ戻ったら、曲の区切りから続ける
  if (!k || AC.state !== 'running') return; if (MU.at < now) MU.at = now + .06; while (MU.at < now + .7) { MU.at += playBar(k, MU.bar[k], MU.at, moodNow()); MU.bar[k]++; }
}
setInterval(musicTick, 120);
document.addEventListener('visibilitychange', () => { if (!AC) return; if (document.hidden) AC.suspend(); else AC.resume().catch(() => {}); });
{ // 音のボタン：全部 → 音楽だけ消す → 全部消す
  const b = $('snd'), show = () => b.textContent = !D.snd ? '音 切' : D.nomu ? '曲 切' : '音 入'; b.onclick = () => { if (!D.snd) { D.snd = true; D.nomu = false; } else if (!D.nomu) D.nomu = true; else D.snd = false; show(); save(); musicTick(); say(!D.snd ? '音を全部消した' : D.nomu ? '音楽を消した。効果音は鳴る' : '音楽と効果音を鳴らす'); }; show();
}

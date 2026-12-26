// ===== 洞窟の画面・操作・音（街は town.js）=====
const $ = i => document.getElementById(i), T = window.THREE;
if (!T) { $('load').textContent = '3Dの部品を読み込めませんでした。電波のよい場所で開き直してください。'; throw new Error('three missing'); }
const { W, H, DIRS, ITEMS, MATS, MOBS, TRAPS, at } = Core;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ----- 保存（この端末の中だけ）-----
const KEY = 'chika3-v1';
let D = { store: ['stick', 'baguette', 'nemuri', 'hi'], rec: { dive: 0, win: 0, best: 0 }, tre: [], run: null, res: { wood: 1, stone: 0, crystal: 0, wheat: 2, shroom: 0 }, seeds: { kinoko: 0, nemuri: 0, hi: 0 }, plots: [], built: {}, orders: [], seen: 0, sky: 0, ava: null, snd: true, cam: 0 };
try { D = { ...D, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} };

// ----- 音 -----
let AC = null;
function beep(f, len = .09, type = 'triangle', vol = .09, to = f, wait = 0) {
  if (!D.snd || !AC) return;
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + wait;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + len);
}
const tune = a => a.forEach((f, i) => beep(f, .16, 'triangle', .09, f, i * .1));
const SFX = {
  hit: () => beep(220, .1, 'square', .06, 90), ouch: () => beep(150, .18, 'sawtooth', .07, 60), miss: () => beep(500, .07, 'sine', .04, 300),
  get: () => tune([660, 880]), eat: () => tune([330, 392, 494]), lv: () => tune([523, 659, 784, 1047]), treasure: () => tune([523, 523, 784, 1047, 1319]),
  trap: () => tune([300, 220, 160]), floor: () => tune([392, 330, 262]), win: () => tune([523, 659, 784, 659, 784, 1047]), lose: () => tune([330, 294, 262, 196]), die: () => beep(400, .2, 'triangle', .07, 80), throw: () => beep(300, .15, 'sine', .06, 700), fire: () => beep(120, .4, 'sawtooth', .07, 50)
};
addEventListener('pointerdown', () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); } catch (e) {} }, true);
addEventListener('keydown', () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); } catch (e) {} }, true);

// ----- 3Dの土台 -----
const R = new T.WebGLRenderer({ canvas: $('view'), antialias: true });
R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
// ===== 階ごとの見た目。下へ行くほど暗く、光る物が増える =====
// P: 床, 床の別色, 通路, 壁, 壁の上   vig: 画面のふちの暗さ   mote: 漂う光
const DEPTHS = [
  { bg: 0x6f6452, hemi: [0xfff8e8, 0x9a8a68, 1.45], sun: [0xffefc8, 1.9], lamp: [0xffd9a0, 2], P: [0xe0c99e, 0xd6bd90, 0xbfa47a, 0xa38c6d, 0xc2aa84], moss: 0x93b765, tuft: [0x7fb04e, 0xa3c965], ui: ['#3f4a42', '#26302c', '#e2603a'], vig: .3, mote: [0xfff3c4, .5] },
  { bg: 0x17363c, hemi: [0xc9efe4, 0x4a6a58, 1.05], sun: [0xd9f5e2, .95], lamp: [0xffd49a, 8], P: [0x86a893, 0x7b9d89, 0x628374, 0x4b6a63, 0x4f9465], tuft: [0x4fa86c, 0x7fe0b4], ui: ['#1d4346', '#0f292d', '#e2603a'], vig: .5, mote: [0x9dffe0, .7] },
  { bg: 0x080a20, hemi: [0x9fb0ff, 0x3a2a66, .72], sun: [0xa9b8ff, .42], lamp: [0xd4e6ff, 9], P: [0x4c6cab, 0x4462a0, 0x354e85, 0x232e66, 0x3b4a9c], tuft: [0x46f0d2, 0xff86cf], ui: ['#25275c', '#0f1033', '#d9468f'], vig: .62, mote: [0xa8f5ff, 1] },
  { bg: 0x06202c, hemi: [0x9fe8ff, 0x1a4a5a, .8], sun: [0xa0e0ff, .6], lamp: [0xd8f4ff, 9], P: [0x3f8a9a, 0x387e8e, 0x2b6474, 0x1d4656, 0x2f7f86], tuft: [0x4fe0d0, 0x9ff0ff], ui: ['#17414d', '#0a232c', '#e2603a'], vig: .58, mote: [0x9feaff, 1] }, // 地底湖の跡
  { bg: 0x200a0a, hemi: [0xffb890, 0x5a2a20, .78], sun: [0xffa070, .6], lamp: [0xffd0a0, 9], P: [0x8f5a4a, 0x845042, 0x6b3c32, 0x4a2826, 0x7a4034], tuft: [0xff8a3a, 0xffc24a], ui: ['#4a2420', '#260f0e', '#d9582a'], vig: .6, mote: [0xffb060, 1] }, // 火の眠る洞
  { bg: 0x0c0a22, hemi: [0xffe8b8, 0x4a3a6a, .9], sun: [0xffe0a0, .8], lamp: [0xfff0c8, 9], P: [0xc9b88a, 0xbcaa7c, 0x9c8a64, 0x6a5f7a, 0xd8b860], tuft: [0xffd86b, 0xfff2b0], ui: ['#3a2f52', '#1a1430', '#d9582a'], vig: .5, mote: [0xffe08a, 1] } // いちばん下
];
const ZN = d => S?.deep ? d >= 100 ? 17 : 6 + Math.min(9, (d - 1) / 10 | 0) : d < 3 ? 0 : d < 5 ? 1 : d < 8 ? 2 : d < 12 ? 3 : d < 16 ? 4 : d < 20 ? 16 : 5, HOT = () => [4, 11].includes(ZN(S.depth)), GLOW = [[], [], [], [0x5fe8ff, 0x9fd0ff, 0x7affd8], [0xff9a4a, 0xffd06a, 0xff6a5a], [0xffe08a, 0xfff2c0, 0xffb8e0]];
let L = DEPTHS[0];
const mat = (c, o = {}) => new T.MeshLambertMaterial({ color: c, flatShading: true, ...o }); // 面をはっきり見せる
function texture() { // 岩肌のむら
  const c = document.createElement('canvas'), n = c.width = c.height = 128, g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); let q = 7; const rn = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(40,40,70,${rn() * .09})`; g.beginPath(); g.ellipse(rn() * n, rn() * n, 3 + rn() * 18, 2 + rn() * 10, rn() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 5; i++) { g.strokeStyle = `rgba(40,40,70,${.08 + rn() * .12})`; g.lineWidth = 1.5; g.beginPath(); let x = rn() * n, y = rn() * n; g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += rn() * 34 - 17, y += rn() * 34 - 17); g.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
function wobble(g, a) { // 四角い箱を、ごつごつした岩の形にゆがめる
  const p = g.attributes.position, f = (x, y, z, k) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + k * 41.3) * 43758.5; return (v - Math.floor(v) - .5) * 2 * a; };
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 100) / 100); p.setXYZ(i, x + f(x, y, z, 1), y + f(x, y, z, 2) * .8, z + f(x, y, z, 3)); }
  g.computeVertexNormals(); return g;
}
const haloT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), a = g.createRadialGradient(32, 32, 0, 32, 32, 32); a.addColorStop(0, 'rgba(255,255,255,.9)'); a.addColorStop(.3, 'rgba(255,255,255,.3)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
// ----- 炎：その場で計算して描く。ゆらぎ、舌のような先、火の粉 -----
const FVS = 'uniform float t;varying vec2 u;void main(){u=uv;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);float sx=length(modelMatrix[0].xyz),sy=length(modelMatrix[1].xyz);c.xyz+=vec3(1.,0.,0.)*position.x*sx+normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)*position.y*sy;gl_Position=projectionMatrix*c;}';
const FFS = 'uniform float t;uniform vec3 a,b,k;varying vec2 u;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float m(vec2 p){return n(p)*.55+n(p*2.1+7.)*.28+n(p*4.3+3.)*.17;}'
  + 'void main(){vec2 p=vec2((u.x-.5)*2.,u.y);float y=p.y,w=m(vec2(p.x*1.3,y*1.5-t*1.15)),q=m(vec2(p.x*3.4+4.,y*3.2-t*2.3));p.x+=(w-.5)*1.15*y+sin(t*2.1+y*4.)*.05*y;float r=.62*pow(max(0.,1.-y*.98),.72)*smoothstep(-.12,.2,y);float e=1.-abs(p.x)/max(.001,r);e+=(q-.5)*(.45+y*1.5);e-=smoothstep(.45,1.,y)*.55;float s=smoothstep(.0,.42,e);if(s<.01)discard;float g=clamp(e*(1.18-y*.85),0.,1.2);vec3 c=mix(a*.62,a,smoothstep(.0,.3,g));c=mix(c,b,smoothstep(.22,.56,g));c=mix(c,k,smoothstep(.58,.98,g));c=mix(c,a*.55+vec3(.0,.03,.22),smoothstep(.13,.0,y)*.55*(1.-smoothstep(.0,.5,abs(p.x))));gl_FragColor=vec4(c*1.08,s*smoothstep(1.,.78,y)*smoothstep(-.01,.05,y));\n#include <colorspace_fragment>\n}';
const EVS = 'uniform float t,z;attribute vec4 s;varying float v;void main(){float l=fract(s.x+t*s.y),q=l*l;vec3 p=vec3((s.z-.5)*.35+sin(l*7.+s.w*20.)*.16*l+(s.z-.5)*l*.7,.18+l*1.75,(s.w-.5)*.3+cos(l*6.+s.z*20.)*.12*l);v=smoothstep(0.,.12,l)*(1.-q)*step(.12,fract(s.w*7.+floor(s.x+t*s.y)*.37));vec4 c=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*c;gl_PointSize=max(1.5,z*(.6+s.z*.8)*(1.-l*.6)/-c.z);}';
const EFS = 'uniform vec3 b;varying float v;void main(){float d=length(gl_PointCoord-.5);if(d>.5||v<.02)discard;gl_FragColor=vec4(mix(b,vec3(1.,.95,.8),smoothstep(.3,.0,d)),v*smoothstep(.5,.15,d));\n#include <colorspace_fragment>\n}';
const fireG = new T.PlaneGeometry(1, 1).translate(0, .5, 0), emberG = (() => { const g = new T.BufferGeometry(), s = []; for (let i = 0; i < 16; i++) s.push((i * .618) % 1, .2 + (i * .37 % 1) * .22, (i * .753) % 1, (i * .271 + .13) % 1); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(48), 3)); g.setAttribute('s', new T.Float32BufferAttribute(s, 4)); return g; })();
function fire(p, x, y, z, w, h, o = {}) { // o.a 外側の色 o.b 中ほど o.k 芯
  const g = grp(), c = v => new T.Color(v), un = { t: { value: 0 }, z: { value: 26 * h }, a: { value: c(o.a ?? 0xff4a12) }, b: { value: c(o.b ?? 0xffa51f) }, k: { value: c(o.k ?? 0xfff0b8) } }, off = Math.random() * 50, tick = () => { un.t.value = off + performance.now() / 1000 * (calm ? .25 : 1); };
  const f = new T.Mesh(fireG, new T.ShaderMaterial({ uniforms: un, vertexShader: FVS, fragmentShader: FFS, transparent: true, depthWrite: false })); f.scale.set(w, h, 1); f.onBeforeRender = tick; f.renderOrder = 7; f.frustumCulled = false; g.add(f);
  if (!calm && o.e !== 0) { const e = new T.Points(emberG, new T.ShaderMaterial({ uniforms: un, vertexShader: EVS, fragmentShader: EFS, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); e.scale.setScalar(h); e.frustumCulled = false; e.renderOrder = 8; g.add(e); } g.position.set(x, y, z); p.add(g); return g;
}
const halo = (p, c, x, y, z, s) => { const h = new T.Sprite(new T.SpriteMaterial({ map: haloT, color: c, blending: T.AdditiveBlending, depthWrite: false })); h.position.set(x, y, z); h.scale.setScalar(s); p.add(h); };
const glow = (c, a = 1) => new T.MeshBasicMaterial({ color: c, transparent: a < 1, opacity: a, depthWrite: a >= 1 });
const G = { box: new T.BoxGeometry(1, 1, 1), ball: new T.SphereGeometry(1, 10, 7), cone: new T.ConeGeometry(1, 1, 8), cyl: new T.CylinderGeometry(1, 1, 1, 10), cap: new T.CapsuleGeometry(1, 1, 3, 8), tor: new T.TorusGeometry(1, .18, 5, 12), rock: new T.DodecahedronGeometry(1, 0), hex: new T.CylinderGeometry(.86, 1, 1, 6) };
function add(p, g, m, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
  const o = new T.Mesh(G[g], m.isMaterial ? m : mat(m)); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz);
  o.castShadow = !o.material.isMeshBasicMaterial; o.receiveShadow = o.castShadow; p.add(o);
  return o;
}
const grp = () => new T.Group();
const eyes = (g, y, z, w = .1, s = .045) => { for (const k of [-1, 1]) { add(g, 'ball', glow(0x33202e), k * w, y, z, s, s * 1.3, s * .6); add(g, 'ball', glow(0xffffff), k * w + .015, y + .02, z + s * .5, s * .3); } };

function matMesh(k) {
  const g = grp();
  if (k === 'amb') { for (const [x, z, s, r] of [[0, 0, .15, 0], [.16, .07, .1, 1], [-.13, .09, .09, 2]]) add(g, 'rock', glow(r ? 0xffb23c : 0xffc65c), x, s * .8, z, s, s * .85, s, 0, r); halo(g, 0xffb040, 0, .2, 0, 1); }
  else if (k === 'wood') for (const [x, y, z] of [[-.09, .09, .08], [.1, .09, -.04], [0, .24, .02]]) { add(g, 'cyl', 0x8a5a34, x, y, z, .085, .56, .085, Math.PI / 2); add(g, 'cyl', 0xe2b984, x, y, z, .06, .575, .06, Math.PI / 2); }
  else if (k === 'stone') { const m = mat(0xb9b2a4, { flatShading: true }); add(g, 'rock', m, 0, .15, 0, .21, .17, .19); add(g, 'rock', m, .2, .09, .1, .11); add(g, 'rock', m, -.16, .08, .14, .09); }
  else if (k === 'crystal') { for (const [x, h, a] of [[0, .5, 0], [.12, .34, -.4], [-.11, .3, .45]]) add(g, 'cone', glow(0x86dcff), x, h / 2, 0, .075, h, .075, 0, 0, a); halo(g, 0x6fd0ff, 0, .25, 0, .9); }
  else { const c = { s_kinoko: 0x59d6c4, s_nemuri: 0x9b86e8, s_hi: 0xf4603c }[k]; add(g, 'ball', 0xcaa873, 0, .16, 0, .19, .17, .17); add(g, 'cone', 0xcaa873, 0, .33, 0, .1, .14, .1, Math.PI); add(g, 'tor', c, 0, .29, 0, .075, .075, .12, Math.PI / 2); add(g, 'ball', glow(c), 0, .17, .165, .06, .07, .02); }
  return g;
}
const shieldG = {}; // 盾の形。正面が＋z
const plank = (g, c, rim, n, r, y = 1) => { const G3 = shieldG[n] = shieldG[n] || new T.CylinderGeometry(1, .86, 1, n), p = add(g, G3, rim, 0, 0, 0, r, .05, r * y, Math.PI / 2, 0, 0); if (n < 9) p.rotation.y = 0; add(g, G3, c, 0, 0, .025, r * .84, .05, r * y * .84, Math.PI / 2, 0, 0); };
const SHIELDS = {
  lid: g => { plank(g, 0xb9c4cc, 0x8f9aa4, 16, .25); add(g, 'ball', 0x3a2a26, 0, 0, .1, .055); },
  wshield: g => { plank(g, 0xb98450, 0x7a4f32, 8, .27); add(g, 'box', 0x7a4f32, 0, 0, .06, .05, .44, .02); add(g, 'ball', 0xcfd8de, 0, 0, .08, .06, .06, .04); },
  ishield: g => { plank(g, 0xaebcc8, 0x5a6472, 6, .28, 1.12); add(g, 'box', 0xe8b53f, 0, 0, .06, .06, .46, .02); add(g, 'box', 0xe8b53f, 0, .05, .06, .4, .06, .02); },
  shell: g => { plank(g, 0x5f9a5a, 0xc9b88a, 6, .28); for (let i = 0; i < 7; i++) add(g, 'cone', i ? 0x4a7a4a : 0x7fb86a, i ? Math.cos(i * 1.05) * .14 : 0, i ? Math.sin(i * 1.05) * .14 : 0, .07, .075, .06, .075, Math.PI / 2); },
  cshield: g => { plank(g, glow(0x8fe0ff, .85), 0xe8f4ff, 6, .29, 1.15); add(g, 'cone', glow(0xffffff), 0, 0, .1, .1, .1, .12, Math.PI / 2); halo(g, 0x7fd0ff, 0, 0, .1, .9); },
  mirror: g => { plank(g, glow(0xe4f2ff), 0xe0b34a, 16, .28, 1.12); add(g, 'box', glow(0xffffff), -.06, .06, .058, .05, .3, .01, 0, 0, -.6); add(g, 'box', glow(0xffffff), .03, .02, .058, .025, .24, .01, 0, 0, -.6); },
  scale: g => { plank(g, 0x3f7a6a, 0xffc24a, 6, .29, 1.15); for (let r = 0; r < 3; r++) for (let i = -1; i < 2; i++) add(g, 'cone', (r + i) % 2 ? 0x5f9a86 : 0x4a8a76, i * .13 + (r % 2) * .06, .14 - r * .13, .07, .075, .14, .03, Math.PI * .92); },
  starsh: g => { plank(g, 0x2a2a6a, 0xc8b8ff, 12, .29); for (const [x, y, s] of [[0, .02, .06], [.13, .12, .025], [-.12, .1, .03], [.1, -.13, .03], [-.1, -.12, .022], [0, .18, .02]]) add(g, 'ball', glow(0xfff4c0), x, y, .07, s, s, .02); halo(g, 0xb0a8ff, 0, 0, .1, 1); },
  yshield: g => { plank(g, 0x3a3f8a, 0xe0b34a, 6, .3, 1.2); add(g, 'cone', glow(0xff9a3a), 0, .02, .08, .1, .28, .04); add(g, 'cone', glow(0xfff0b0), 0, -.02, .1, .05, .16, .03); halo(g, 0xffb050, 0, 0, .12, 1.4); },
  sunsh: g => { for (let i = 0; i < 10; i++) add(g, 'cone', 0xffb23c, Math.cos(i * .628) * .29, Math.sin(i * .628) * .29, 0, .06, .16, .04, 0, 0, i * .628 - Math.PI / 2); plank(g, glow(0xffd86b), 0xe08a2a, 12, .25); halo(g, 0xffc850, 0, 0, .1, 1.2); }
};
const blade = (g, c, len, w, guard, grip = 0x6b4027) => { add(g, 'box', c, -.12 + len / 2, .1, 0, len, .035, w); add(g, 'cone', c, -.12 + len + .06, .1, 0, w * .5, .14, .02, 0, 0, -Math.PI / 2); add(g, 'box', guard, -.16, .1, 0, .055, .08, .26); add(g, 'cyl', grip, -.27, .1, 0, .032, .2, .032, 0, 0, Math.PI / 2); add(g, 'ball', guard, -.39, .1, 0, .045); };
const GEAR3 = {
  kama: g => { add(g, 'cyl', 0x8a5a34, -.06, .1, 0, .032, .66, .032, 0, 0, Math.PI / 2); for (let i = 0; i < 6; i++) add(g, 'box', i < 5 ? 0xd7e2ea : 0xf0f6fa, .3 + Math.sin(i * .42) * .1, .1, .02 + i * .075, .14 - i * .018, .03, .1, 0, i * .32); add(g, 'tor', 0xe8b53f, .24, .1, 0, .05, .05, .1, 0, Math.PI / 2); },
  hammer: g => { add(g, 'cyl', 0x8a5a34, -.08, .12, 0, .038, .66, .038, 0, 0, Math.PI / 2); add(g, 'box', 0x8f9aa4, .28, .12, 0, .24, .24, .4); for (const k of [-1, 1]) add(g, 'box', 0x5a6472, .28, .12, k * .17, .27, .27, .07); },
  csword: g => { blade(g, glow(0x9fe8ff), .56, .1, 0xe8f4ff, 0x3a4a7c); halo(g, 0x7fd0ff, .2, .1, 0, .9); },
  fsword: g => { blade(g, 0xd9563c, .58, .11, 0xffc24a, 0x3a1c18); for (let i = 0; i < 4; i++) add(g, 'cone', glow(i % 2 ? 0xffd06a : 0xff8a3a), .02 + i * .14, .14, (i % 2 ? 1 : -1) * .05, .045, .15, .03, (i % 2 ? 1 : -1) * .7, 0, -.6); halo(g, 0xff8a3a, .25, .1, 0, 1); },
  msword: g => { blade(g, glow(0xfff4d0), .68, .1, 0xc9b8ff, 0x3a3060); add(g, 'tor', glow(0xffe9a0), -.16, .1, 0, .1, .1, .12, Math.PI / 2); halo(g, 0xe8d8ff, .25, .1, 0, 1.2); },
  whet: g => { add(g, 'box', 0x8f9aa4, 0, .09, 0, .42, .14, .2, 0, .4); add(g, 'box', 0xcfd8de, 0, .165, 0, .42, .03, .2, 0, .4); },
  oil: g => { add(g, 'cyl', 0xe0a040, 0, .15, 0, .13, .28, .13); add(g, 'cyl', 0xf6e2b0, 0, .16, 0, .135, .1, .135); add(g, 'cyl', 0x7a4f32, 0, .33, 0, .05, .1, .05); },
  moss: g => { for (const [x, z, q] of [[0, 0, .16], [.14, .05, .11], [-.13, .04, .12], [.02, -.13, .1]]) add(g, 'ball', q > .11 ? 0xb5603a : 0x8a7a3a, x, .07, z, q, .09, q); },
  fuse: g => { add(g, 'cyl', 0x5a4a6a, 0, .1, 0, .2, .18, .2); add(g, 'cone', glow(0xc78aff), .05, .33, 0, .1, .34, .1); add(g, 'cone', glow(0xffc24a), -.06, .29, .03, .08, .26, .08); halo(g, 0xc79aff, 0, .3, 0, 1); },
  spear: g => { add(g, 'cyl', 0x5a4a90, -.05, .1, 0, .026, .84, .026, 0, 0, Math.PI / 2); for (let i = 0; i < 4; i++) add(g, 'cone', glow(i % 2 ? 0xffe9a0 : 0xc8b8ff), .42, .1, 0, .05, i % 2 ? .12 : .24, .03, i * Math.PI / 2, 0, -Math.PI / 2); add(g, 'cone', glow(0xfff6d0), .5, .1, 0, .055, .26, .03, 0, 0, -Math.PI / 2); halo(g, 0xe0d0ff, .45, .1, 0, 1); },
  dsword: g => { blade(g, 0xf0e8d0, .7, .15, 0x8a3a3a, 0x3a2a2a); for (let i = 0; i < 4; i++) for (const k of [-1, 1]) add(g, 'cone', 0xd8ccb0, -.02 + i * .14, .1, k * .09, .03, .1, .02, k * Math.PI / 2); add(g, 'ball', glow(0xff6a4a), -.16, .13, 0, .045); },
  ysword: g => { blade(g, glow(0xffb08a), .68, .1, 0xffe08a, 0x7a3a5a); add(g, 'box', glow(0xfff4d0), .2, .1, 0, .6, .04, .03); add(g, 'tor', 0xffe08a, -.16, .1, 0, .11, .11, .2, Math.PI / 2); halo(g, 0xffb890, .25, .1, 0, 1.4); },
  lsword: g => { blade(g, glow(0xfff8e0), .76, .12, 0xe0b34a, 0x3a3f8a); for (let i = 0; i < 3; i++) add(g, 'cone', glow([0xff8a3a, 0xffc24a, 0xfff0b0][i]), .1 + i * .2, .15, 0, .05, .2, .04, 0, 0, -.7); add(g, 'ball', glow(0xffe08a), -.39, .1, 0, .06); halo(g, 0xffe0a0, .25, .1, 0, 1.7); },
  star: g => { add(g, 'box', 0xf8ecd0, 0, .08, 0, .26, .03, .4, 0, .4); for (let i = 0; i < 5; i++) add(g, 'cone', glow(0xffd84a), Math.sin(i * 1.257) * .06, .11, Math.cos(i * 1.257) * .06, .035, .1, .02, Math.PI / 2, 0, -i * 1.257); halo(g, 0xffe08a, 0, .2, 0, 1); },
  ice: g => { add(g, 'box', 0xdcecf8, 0, .08, 0, .26, .03, .4, 0, .4); for (let i = 0; i < 3; i++) add(g, 'box', glow(0x7ad0ff), 0, .11, 0, .2, .015, .03, 0, i * 1.047); halo(g, 0x9fe0ff, 0, .2, 0, 1); },
  life: g => { add(g, 'cyl', 0xe0b34a, 0, .08, 0, .14, .1, .14); add(g, 'cone', glow(0xff7a9a), 0, .32, 0, .13, .4, .13); add(g, 'cone', glow(0xfff0e0), 0, .26, .05, .07, .24, .07); halo(g, 0xff9ab0, 0, .3, 0, 1.4); },
  homef: g => { add(g, 'cyl', 0x7a4f32, 0, .06, 0, .15, .1, .15); add(g, 'cyl', glow(0xffe9a0, .75), 0, .24, 0, .13, .28, .13); add(g, 'cone', 0xd9603f, 0, .44, 0, .2, .14, .2); halo(g, 0xffd070, 0, .25, 0, 1.3); }
};
for (const k in SHIELDS) GEAR3[k] = (g, held) => { const q = grp(); SHIELDS[k](q); if (!held) { q.rotation.set(-.95, .4, 0); q.position.y = .17; } g.add(q); };
function itemMesh(k, held) {
  if (MATS[k]) return matMesh(k);
  const turn = held ? 0 : .5, g = grp(), crust = 0xd98b3d, pale = 0xffe2a8;
  if (k === 'maru' || k === 'chikara') { add(g, 'ball', crust, 0, .17, 0, .25, .17, .25); add(g, 'box', pale, 0, .32, 0, .26, .03, .04, 0, .6); if (k === 'chikara') for (let i = 0; i < 5; i++) add(g, 'ball', 0x7c4a2a, Math.cos(i * 1.3) * .14, .29, Math.sin(i * 1.3) * .14, .045); }
  else if (k === 'kinoko') { add(g, 'cyl', pale, 0, .13, 0, .11, .26, .11); add(g, 'ball', new T.MeshLambertMaterial({ color: 0x59d6c4, emissive: 0x1d7a70 }), 0, .27, 0, .25, .15, .25); for (let i = 0; i < 4; i++) add(g, 'ball', glow(0xeafff8), Math.cos(i * 1.6) * .15, .36, Math.sin(i * 1.6) * .15, .035); }
  else if (k === 'brioche') { add(g, 'cone', 0xc4752c, 0, .12, 0, .26, .3, .26, Math.PI); add(g, 'ball', 0xf0b04f, 0, .26, 0, .25, .14, .25); add(g, 'ball', 0xf6c066, 0, .42, 0, .11); }
  else if (k === 'baguette') { add(g, 'cap', crust, 0, .13, 0, .11, .3, .11, 0, turn, Math.PI / 2); for (let i = -1; i < 2; i++) add(g, 'box', pale, i * .15, .24, held ? 0 : -i * .08, .03, .02, .14, 0, .9); }
  else if (k === 'stick') { add(g, 'cap', 0xe2b06c, 0, .12, 0, .09, .24, .09, 0, turn, Math.PI / 2); add(g, 'cap', 0xb77b3e, 0, .12, 0, .045, .5, .045, 0, turn, Math.PI / 2); }
  else if (k === 'peel') { add(g, 'cyl', 0xb77b3e, -.12, .08, 0, .03, .6, .03, 0, 0, Math.PI / 2); add(g, 'box', 0xe2b06c, .27, .08, 0, .28, .05, .26); }
  else if (k === 'sword') { add(g, 'box', 0xd7e2ea, .1, .1, 0, .5, .03, .075); add(g, 'cone', 0xe6eef4, .41, .1, 0, .036, .13, .018, 0, 0, -Math.PI / 2); add(g, 'box', 0xaebcc8, .1, .1, 0, .48, .038, .02); add(g, 'box', 0xe8b53f, -.17, .1, 0, .05, .07, .24); add(g, 'cyl', 0x7c4a2a, -.27, .1, 0, .03, .18, .03, 0, 0, Math.PI / 2); }
  else if (GEAR3[k]) GEAR3[k](g, held);
  else { const c = { taiyo: 0xffb83a, yakuso: 0x7fce5b, nemuri: 0x9b86e8, warp: 0x54bfe0, hi: 0xf4603c }[k]; for (let i = 0; i < 5; i++) { const a = i * 1.257; add(g, 'ball', c, Math.cos(a) * .12, .18, Math.sin(a) * .12, .06, .2, .1, Math.sin(a) * .7, 0, -Math.cos(a) * .7); } add(g, 'ball', 0xfff3c9, 0, .28, 0, .06); }
  return g;
}
function mobMesh(m) {
  const g = grp(), b = grp(); g.add(b); g.body = b;
  const d = Math.min(3, S ? S.depth : 1), gl = [0xffe08a, 0x7fe8c8, 0x6ff0ff][d - 1];
  if (m.k === 'slime') { // 半透明の体の中に、光る芯
    const skin = new T.MeshLambertMaterial({ color: [0xfff6e6, 0xc9f5e2, 0xb9c8ff][d - 1], transparent: true, opacity: .84, emissive: [0x332a18, 0x1a4a40, 0x2a3a80][d - 1] });
    add(b, 'ball', glow(gl), 0, .2, -.02, .13); add(b, 'ball', skin, 0, .25, 0, .35, .27, .33); add(b, 'ball', skin, 0, .07, 0, .4, .07, .38); add(b, 'ball', glow(0xffffff), -.13, .43, .12, .06, .035, .04); eyes(b, .27, .31, .11, .052);
    for (const k of [-1, 1]) add(b, 'ball', glow(0xff9d9d), k * .21, .19, .27, .045, .03, .02); add(b, 'cone', [0x86bd5a, 0x4fc08a, 0xff86cf][d - 1], .03, .56, 0, .05, .16, .03, 0, 0, -.5); if (d > 1) halo(b, gl, 0, .3, 0, 1.2);
  }
  if (m.k === 'golem') { // 苔と水晶をまとった石の番人
    const [a1, a2, a3] = [[0xa89c86, 0xbdb097, 0x8d8270], [0x7e8f88, 0x93a49b, 0x687a74], [0x5a659c, 0x707cb8, 0x464f82]][d - 1], ms = [0x86b35c, 0x4f9e6a, 0x4a5ac0][d - 1], f = c => mat(c, { flatShading: true });
    add(b, 'rock', f(a1), 0, .5, 0, .4, .4, .33); add(b, 'rock', f(a2), 0, .98, .06, .26, .22, .24); add(b, 'rock', f(a3), 0, 1.07, .13, .23, .08, .2);
    g.fists = [-1, 1].map(k => { const h = grp(); h.position.set(k * .42, .72, .02); add(h, 'rock', f(a2), 0, 0, 0, .19); add(h, 'rock', f(a3), k * .07, -.27, .05, .14, .18, .14); add(h, 'rock', f(a1), k * .08, -.5, .1, .2, .18, .2); b.add(h); add(b, 'rock', f(a3), k * .19, .13, .03, .16, .16, .18); return h; });
    for (const k of [-1, 1]) add(b, 'ball', glow(gl), k * .1, .97, .27, .045, .055, .03); add(b, 'ball', glow(gl), 0, .55, .3, .09, .11, .04); halo(b, gl, 0, .55, .36, .5);
    add(b, 'ball', ms, -.2, .87, -.02, .2, .08, .18); add(b, 'ball', ms, .36, .86, 0, .16, .07, .15);
    for (const [x, h, a] of [[.12, .4, -.35], [-.05, .52, .1], [-.2, .3, .5]]) add(b, 'cone', glow(gl), x, 1.02, -.22, .07, h, .07, -.5, 0, a);
  }
  if (m.k === 'kage') { const o = shadowMesh({ big: 0, s: .62, b: 0, j: 1 }); o.eyes.forEach((e, i) => { e.scale.set(1.3, 1.2, 1); e.rotation.z = (i ? 1 : -1) * .36; }); b.add(o); }
  if (m.k === 'mimic') { // 口のある箱
    add(b, 'box', 0x8a5638, 0, .2, 0, .62, .36, .46); const l = grp(); l.position.set(0, .38, -.22); l.rotation.x = -.7; b.add(l); g.jaw = l; add(l, 'box', 0xa9693f, 0, .1, .23, .64, .18, .48); add(l, 'box', 0xffcf4d, 0, .1, .47, .14, .2, .04); add(b, 'box', glow(0x3a0f18), 0, .385, 0, .54, .02, .38); add(b, 'box', 0xe2607a, .05, .42, .2, .16, .05, .36, .25);
    for (let i = 0; i < 5; i++) { add(b, 'cone', 0xffffff, -.22 + i * .11, .44, .2, .035, .12, .03); add(l, 'cone', 0xffffff, -.22 + i * .11, -.02, .44, .035, .12, .03, Math.PI); } for (const k of [-1, 1]) { add(l, 'ball', glow(0xffe45a), k * .16, .23, .4, .06, .07, .04); add(l, 'ball', glow(0x1c1014), k * .16, .23, .44, .022, .05, .02); }
  }
  if (m.k === 'wisp') { add(b, 'ball', glow(0xff7a3a), 0, .55, 0, .27, .29, .27); add(b, 'ball', glow(0xffc85a), 0, .52, .04, .2, .21, .21); for (const [x, h, a] of [[0, .46, 0], [-.15, .3, .4], [.15, .32, -.4]]) add(b, 'cone', glow(0xff8a3a), x, .84, -.02, .11, h, .1, 0, 0, a); for (const k of [-1, 1]) add(b, 'ball', glow(0x3a1410), k * .09, .57, .22, .035, .055, .02); add(b, 'ball', glow(0x3a1410), 0, .44, .23, .05, .03, .02); halo(b, 0xff8a3a, 0, .55, 0, 2.4); }
  if (m.k === 'dragon') { // 地底の竜。まるっこいが、大きい
    const c1 = 0x3f7a6a, c2 = 0xe8d8a0, c3 = 0xffc24a; add(b, 'ball', c1, 0, .55, -.08, .4, .44, .42); add(b, 'ball', c2, 0, .5, .12, .29, .34, .28); add(b, 'ball', c1, 0, 1.1, .2, .27, .24, .28); add(b, 'ball', c1, 0, 1.02, .45, .19, .14, .2); limb(b, c1, [0, .3, -.4], [.12, .12, -.8], .13); limb(b, c1, [.12, .12, -.8], [.3, .16, -1.05], .07); add(b, 'cone', c3, .34, .2, -1.12, .08, .18, .06, -1.1);
    for (const k of [-1, 1]) { add(b, 'cone', c3, k * .15, 1.38, .06, .055, .28, .055, -.45, 0, -k * .25); add(b, 'ball', glow(0xffe45a), k * .14, 1.17, .4, .05, .06, .03); add(b, 'ball', glow(0x1c1014), k * .14, 1.17, .43, .018, .05, .02); add(b, 'cone', 0xffffff, k * .09, .93, .56, .025, .08, .025, Math.PI); add(b, 'ball', c1, k * .28, .13, .1, .15, .13, .2); limb(b, c1, [k * .34, .66, .12], [k * .44, .46, .32], .07); limb(b, c3, [k * .2, .85, -.28], [k * .62, 1.25, -.5], .04); add(b, 'box', 0xd9704a, k * .48, .98, -.42, .46, .5, .04, 0, k * .4, k * .75); }
    for (let i = 0; i < 4; i++) add(b, 'cone', c3, 0, 1.3 - i * .24, -.12 - i * .12, .06, .18, .06, -.6 - i * .15); halo(b, 0xffb050, 0, .7, 0, 2.2);
  }
  if (FOE3[m.k]) FOE3[m.k](b, g); if (MARK[m.k]) rune(b, ...MARK[m.k]); g.big = (MOBS[m.k].big || 1) * (m.boss ? 1.65 : 1); if (m.adv && !m.boss) add(g, 'tor', glow(TEAL, .55), 0, .02, 0, .42, .42, .16, Math.PI / 2); if (m.boss) { halo(b, 0xffd06a, 0, .7, -.3, 3.4); add(b, 'tor', glow(0xffd06a), 0, .03, 0, .62, .62, .3, Math.PI / 2); }
  return g;
}

// ----- ダンジョンの場面 -----
const pal = d => { const q = DEPTHS[ZN(d)], [floor, alt, path, side, top] = q.P; return { bg: q.bg, floor, alt, path, side, top }; };
const sc = new T.Scene(), cam = new T.PerspectiveCamera(44, 1, .1, 90); sc.fog = new T.Fog(0, 14, 30);
const hemi = new T.HemisphereLight(0xffffff, 0x8a6a80, 1.5); sc.add(hemi);
const sun = new T.DirectionalLight(0xffe9c9, 1.5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.002; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 }); sc.add(sun, sun.target);
const lamp = new T.PointLight(0xffb765, 11, 7.5, 1.6); sc.add(lamp);
const N = W * H, slab = (a, b) => new T.CylinderGeometry(a * Math.SQRT1_2, b * Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4), floorI = new T.InstancedMesh(slab(.93, 1), mat(0xffffff), N), wallI = new T.InstancedMesh(slab(.97, 1), mat(0xffffff), N), topI = new T.InstancedMesh(slab(.86, 1), mat(0xffffff), N), tuftI = new T.InstancedMesh(G.cone, mat(0xffffff), N * 3);
tuftI.receiveShadow = true;
const poolI = new T.InstancedMesh(G.box, new T.MeshBasicMaterial({ color: 0xffffff }), 400); poolI.frustumCulled = false; sc.add(poolI);
for (const m of [floorI, wallI, topI, tuftI]) { m.frustumCulled = false; m.receiveShadow = true; sc.add(m); } wallI.castShadow = true;
const things = grp(), actors = grp(), fx = grp(); sc.add(things, actors, fx);
let S = null, hero = null, mobs = new Map(), itemM = new Map(), fixed = [], parts = [], busy = 0, aim = null, held = null, auto = null, lastSeen = new Set();
const F = () => S.floors[S.depth - 1];

const O = new T.Object3D(), C = new T.Color();
function tiles() {
  const f = F(), P = pal(S.depth); let a = 0, b = 0, c = 0, w = 0; const hs = (x, y, k) => { const v = Math.sin(x * 12.99 + y * 78.23 + k * 37.7) * 43758.5; return v - Math.floor(v); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = at(x, y); if (!f.seen[i]) continue;
    const lit = Core.visible(f, S.p, x, y) ? 1 : S.depth === 1 ? .66 : .5, h = ((x * 73 + y * 151) % 11) / 11;
    if (f.t[i] === 3) { // 水や溶岩
      O.rotation.set(0, 0, 0); O.position.set(x, -.3, y); O.scale.set(1, .2, 1); O.updateMatrix(); poolI.setMatrixAt(w, O.matrix); poolI.setColorAt(w++, C.set(HOT() ? (x + y) % 2 ? 0xff7a2a : 0xf25a1e : [5, 14, 17].includes(ZN(S.depth)) ? 0xffe39a : (x + y) % 2 ? 0x57b8e0 : 0x4aa8d4).multiplyScalar(lit * (.9 + h * .2)));
    } else if (f.t[i]) {
      O.rotation.set(0, 0, 0); O.position.set(x, -.1, y); O.scale.set(.975, .2, .975); O.updateMatrix(); floorI.setMatrixAt(a, O.matrix);
      floorI.setColorAt(a++, C.set(f.t[i] === 2 ? P.path : (x + y) % 2 ? P.floor : P.alt).multiplyScalar(lit * (.93 + h * .1)));
      if (hs(x, y, 1) < .2) for (let k = 0; k < 3; k++) { // 足元の草。深い階では光る
        const z = .1 + hs(x, y, k + 2) * .14; O.position.set(x + .3 * (hs(x, y, 9) < .5 ? -1 : 1) + (k - 1) * .09, z / 2, y - .3 + hs(x, y, k + 5) * .12); O.scale.set(.032, z, .032); O.rotation.set(0, 0, (1 - k) * .35); O.updateMatrix(); tuftI.setMatrixAt(c, O.matrix); tuftI.setColorAt(c++, C.set(L.tuft[k % 2]).multiplyScalar(lit)); O.rotation.set(0, 0, 0);
      }
    } else {
      let edge = false; for (const [dx, dy] of DIRS) if (Core.walk(f, x + dx, y + dy)) edge = true;
      if (!edge) continue;
      const ht = [.62, .8, 1][Math.floor(h * 2.99)] * (Core.walk(f, x, y - 1) ? .5 : 1); // 手前の壁は低くして、主人公が隠れないようにする
      O.rotation.set(0, Math.floor(h * 4) * Math.PI / 2, 0);
      O.position.set(x, ht / 2 - .1, y); O.scale.set(1.04, ht + .2, 1.04); O.updateMatrix(); wallI.setMatrixAt(b, O.matrix); wallI.setColorAt(b, C.set(P.side).multiplyScalar(lit * (.86 + h * .28)));
      O.position.y = ht + .04; O.scale.set(1.04, .2, 1.04); O.updateMatrix(); topI.setMatrixAt(b, O.matrix); topI.setColorAt(b++, C.set(L.moss && hs(x, y, 3) < .34 ? L.moss : P.top).multiplyScalar(lit * (.88 + h * .2)));
    }
  }
  poolI.count = w; floorI.count = a; wallI.count = topI.count = b; tuftI.count = c;
  for (const m of [floorI, wallI, topI, tuftI, poolI]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}
function stairMesh(up) {
  const g = grp();
  if (up) { for (let i = 0; i < 4; i++) add(g, 'box', 0xf4e3c1, 0, .09 + i * .09, .3 - i * .2, .78, .18 + i * .18, .2); add(g, 'cyl', glow(0xfff0b8, .16), 0, 1.3, 0, .42, 2.6, .42); }
  else { add(g, 'box', glow(0x120a14), 0, .012, 0, .86, .02, .86); for (let i = 0; i < 3; i++) add(g, 'box', C.set(0xd9c7a8).multiplyScalar(1 - i * .28).getHex(), 0, .03 - i * .004, .3 - i * .24, .76, .03, .18); for (const k of [-1, 1]) add(g, 'box', 0xf4e3c1, k * .44, .1, 0, .08, .24, .9); }
  return g;
}
function treasureMesh() { const g = grp(); add(g, 'box', 0x9a5a34, 0, .17, 0, .6, .32, .42); add(g, 'cyl', 0xb46c3d, 0, .33, 0, .21, .6, .21, 0, 0, Math.PI / 2); for (const k of [-.22, 0, .22]) add(g, 'box', 0xffcf4d, k, .3, .02, .06, .5, .46); add(g, 'cyl', glow(0xffe48a, .2), 0, 1.5, 0, .4, 3, .4); return g; }
const priceTag = n => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 128; c.height = 56; g.fillStyle = '#3a2418ee'; g.beginPath(); g.roundRect(0, 0, 128, 56, 18); g.fill(); g.fillStyle = '#ffd27a'; g.font = '700 34px "Zen Maru Gothic","Hiragino Maru Gothic ProN",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 64, 30); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, fog: false })); s.scale.set(.62, .27, 1); s.position.set(0, .72, 0); return s; };
function keeperMesh() { // もぐら商人と荷物
  const g = grp(); add(g, 'box', 0x9a3f4a, 0, .02, 0, .98, .04, .98); add(g, 'box', 0xffcf6a, 0, .035, 0, .8, .03, .8); add(g, 'ball', 0x7a5a48, 0, .36, -.05, .26, .32, .23); add(g, 'ball', 0x8a6a56, 0, .72, 0, .22, .2, .2); add(g, 'cone', 0xf0a8a8, 0, .69, .26, .08, .17, .08, Math.PI / 2); for (const k of [-1, 1]) { add(g, 'cyl', glow(0x2a1c18), k * .09, .77, .185, .06, .02, .06, Math.PI / 2); add(g, 'tor', 0xe0b34a, k * .09, .77, .19, .065, .065, .1); add(g, 'ball', 0xf0a8a8, k * .2, .42, .16, .08, .06, .08); } add(g, 'box', 0x3f6fb5, 0, .34, .17, .32, .3, .06); add(g, 'cone', 0xd9563c, 0, .97, -.02, .19, .2, .19); add(g, 'ball', 0xa9743f, -.4, .28, -.28, .24, .27, .22); add(g, 'ball', 0xc08a52, .38, .22, -.3, .2, .21, .2); halo(g, 0xffc070, 0, .6, .1, 2.4); return g;
}
function altarMesh() { const g = grp(); for (const [r, y] of [[.48, .06], [.36, .18]]) add(g, 'hex', 0x8a86a4, 0, y, 0, r, .12, r); add(g, 'cyl', 0xa8a4c0, 0, .38, 0, .1, .3, .1); add(g, 'hex', 0x8a86a4, 0, .55, 0, .24, .08, .24); add(g, 'cone', glow(0x8ff0e0), 0, .8, 0, .12, .42, .12); add(g, 'cone', glow(0xffffff), 0, .73, .03, .06, .22, .06); halo(g, 0x6fe8d8, 0, .75, 0, 2.6); for (let i = 0; i < 5; i++) add(g, 'hex', 0x6f6b88, Math.cos(i * 1.257 + .3) * .62, .16 + (i % 3) * .08, Math.sin(i * 1.257 + .3) * .62, .07, .34 + (i % 3) * .16, .07); return g; }
const TC = { pit: 0x1a0f18, sleep: 0x9b86e8, warp: 0x54bfe0, spike: 0xd9dfe6, rust: 0xb5603a };
function trapMesh(k) { const g = grp(); add(g, 'cyl', glow(TC[k]), 0, .015, 0, .36, .03, .36); if (k === 'spike') for (let i = 0; i < 5; i++) add(g, 'cone', 0xf2f5f8, Math.cos(i * 1.257) * .2, .1, Math.sin(i * 1.257) * .2, .05, .22, .05); else add(g, 'tor', glow(0xffffff, .7), 0, .035, 0, .24, .24, .1, Math.PI / 2); return g; }

let sites = []; // 光る飾りの場所。近い物だけ本当に周りを照らす
function decor(x, y, h, d) { // 奥の岩の上に置く飾り
  const g = grp(), lit = (c, py, s) => { halo(g, c, 0, py, 0, s); sites.push({ x, y, c, py: .7 + py }); };
  const shroom = (c, s, cap) => { for (const [px, pz, k] of [[0, 0, 1], [.27, .14, .55], [-.23, .1, .42]]) { const q = s * k; add(g, 'cyl', d > 1 ? 0xd8eaf5 : 0xf5ead2, px * s, .3 * q, pz, .07 * q, .6 * q, .07 * q, 0, 0, px * -.5); add(g, 'ball', cap ? glow(c) : c, px * s, .62 * q, pz, .32 * q, .2 * q, .32 * q); add(g, 'cyl', cap ? glow(0xffffff, .55) : 0xf5ead2, px * s, .585 * q, pz, .27 * q, .03 * q, .27 * q); for (let i = 0; i < 4; i++) add(g, 'ball', glow(0xffffff), px * s + Math.cos(i * 1.7) * .17 * q, .75 * q, pz + Math.sin(i * 1.7) * .17 * q, .035 * q); } };
  const crystal = (c, s) => { for (const [px, pz, k, rz] of [[0, 0, 1, .05], [.17, .05, .62, -.45], [-.16, .06, .55, .5], [.04, .14, .4, -.1]]) { add(g, 'cone', glow(c), px * s, .4 * k * s, pz, .11 * s, .85 * k * s, .11 * s, 0, .5, rz); add(g, 'cone', glow(0xffffff, .8), px * s, .42 * k * s, pz + .05 * s, .035 * s, .6 * k * s, .035 * s, 0, 0, rz); } };
  const fern = (c1, c2, s) => { for (let i = 0; i < 7; i++) { const a = i * .9; add(g, 'cone', i % 2 ? c1 : c2, Math.cos(a) * .16 * s, .17 * s, Math.sin(a) * .16 * s, .055 * s, .5 * s, .03 * s, Math.sin(a) * .8, 0, -Math.cos(a) * .8); } };
  const spire = c => { const m = mat(c, { flatShading: true }); add(g, 'cone', m, 0, .3, 0, .2, .75, .18, 0, h * 9); add(g, 'cone', m, .22, .16, .06, .13, .42, .12, 0, h * 5, -.12); };
  if (DECO[d - 1]) { DECO[d - 1](g, h, lit); return g; }
  if (d === 1) {
    if (h < .3) { fern(0x7fb04e, 0xa3c965, 1.1); for (const [px, pz, c] of [[.12, .12, 0xfff6e0], [-.14, .05, 0xffc857], [.02, -.12, 0xf59a7a]]) { add(g, 'cyl', 0x7fb04e, px, .2, pz, .012, .4, .012); add(g, 'ball', c, px, .42, pz, .06, .045, .06); } }
    else if (h < .55) spire(0xb8a382); else if (h < .78) shroom(0xe07a4a, .8, false);
    else { const o = add(g, 'cone', new T.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: .17, depthWrite: false, blending: T.AdditiveBlending }), .3, 1.5, .8, 1.15, 4.6, .9, .12); o.castShadow = false; fern(0x8fc058, 0xb6d873, 1.2); }
  } else if (d === 2) {
    if (h < .3) fern(0x3f9a62, 0x62c088, 1.4); else if (h < .5) spire(0x5a7a72);
    else if (h < .8) { shroom(0x5fe8c4, .95, true); lit(0x4fe0b8, .5, 2.4); } else { crystal(0x8fd8ff, .75); lit(0x7ac8ff, .4, 2); }
  } else if (h < .4) { const c = d > 3 ? GLOW[ZN(d)][h < .2 ? 0 : 1] : h < .2 ? 0x46f0e0 : 0xff78c8; shroom(c, (d === 8 ? 1.7 : 1.25) + h, true); lit(c, .75, 3.6); }
  else if (h < .75) { const c = d > 3 ? GLOW[ZN(d)][h < .58 ? 1 : 2] : h < .58 ? 0x6fb4ff : 0xb489ff; crystal(c, 1.1); lit(c, .5, 3); }
  else { for (let i = 0; i < 5; i++) { const a = i * 1.26, px = Math.cos(a) * .18, pz = Math.sin(a) * .18, k = .5 + (i % 3) * .2; add(g, 'cyl', 0x4a6ac0, px, k / 2, pz, .02, k, .02); add(g, 'ball', glow(i % 2 ? 0x9dfff0 : 0xffd0f0), px, k, pz, .07); } lit(0x8ff0ff, .6, 2.4); }
  return g;
}
const spots = [0, 1, 2].map(() => { const l = new T.PointLight(0xffffff, 0, 5.5, 1.5); sc.add(l); return l; });
function glowNear() { // いちばん近い3つの光だけを光源にする
  const f = F(), near = sites.filter(q => f.seen[at(q.x, q.y)]).map(q => [Math.hypot(q.x - hero.position.x, q.y - hero.position.z), q]).sort((a, b) => a[0] - b[0]);
  spots.forEach((l, i) => { const q = near[i]; if (!q || q[0] > 9) { l.intensity = 0; return; } l.color.set(q[1].c); l.position.set(q[1].x, q[1].py + .5, q[1].y + .7); l.intensity = ZN(S.depth) > 1 ? 13 : 7; });
}
const motes = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(180).map(() => (Math.random() - .5) * 14), 3)), new T.PointsMaterial({ size: .13, map: haloT, color: 0x9dffe0, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); motes.frustumCulled = false; sc.add(motes);
function dress() { // 今いる階の色と明かりを反映する
  L = DEPTHS[ZN(S.depth)]; hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2] * .74; sun.color.set(L.sun[0]); sun.intensity = L.sun[1] * 1.55;
  lamp.color.set(L.lamp[0]).lerp(new T.Color(litColor()), .5); lamp.intensity = L.lamp[1]; motes.material.color.set(L.mote[0]); motes.material.opacity = L.mote[1];
  tuftI.material = ZN(S.depth) > 1 && ![6, 10, 17].includes(ZN(S.depth)) ? new T.MeshBasicMaterial({ color: 0xffffff }) : mat(0xffffff); skin(L);
}
const skin = q => { ['--plum', '--deep', '--red'].forEach((v, i) => document.documentElement.style.setProperty(v, q.ui[i])); document.documentElement.style.setProperty('--vig', q.vig); };
function loadFloor() {
  dress(); sites = [];
  const f = F(), P = pal(S.depth); sc.background = new T.Color(P.bg); sc.fog.color.set(P.bg);
  things.clear(); actors.clear(); mobs.clear(); itemM.clear(); fixed = []; lastSeen = new Set();
  const put = (g, p) => { g.position.set(p.x, 0, p.y); g.userData.p = p; things.add(g); fixed.push(g); return g; };
  if (!S.deep || S.depth === 1) put(stairMesh(true), f.up).scale.y = .35; if (f.rest) { const g = grp(); add(g, 'hex', 0xb0a890, 0, .07, 0, .44, .14, .44); for (let i = 0; i < 5; i++) add(g, 'cyl', i % 2 ? 0x4a2a20 : 0x5f3826, Math.cos(i * 1.257) * .12, .2, Math.sin(i * 1.257) * .12, .04, .32, .04, Math.sin(i * 1.257) * 1.1, 0, -Math.cos(i * 1.257) * 1.1); fire(g, 0, .14, 0, .7, 1.05); halo(g, 0xff9a4a, 0, .6, 0, 3); sites.push({ x: f.rest.x, y: f.rest.y, c: 0xffa050, py: 1 }); put(g, f.rest); } if (f.down) put(stairMesh(false), f.down); if (f.tre) put(treasureMesh(), f.tre).userData.tre = 1; if (f.camp) { const g = grp(); for (let i = 0; i < 4; i++) add(g, 'cap', 0x8a5a34, Math.cos(i * .8) * .12, .07, Math.sin(i * .8) * .12, .05, .3, .05, 0, i * .8, Math.PI / 2); add(g, 'cone', glow(0xff8a3a), 0, .28, 0, .15, .42, .15); add(g, 'cone', glow(0xffe08a), 0, .22, .05, .08, .26, .08); halo(g, 0xff9a4a, 0, .3, 0, 2.6); for (let i = 0; i < 7; i++) add(g, 'rock', 0xaaa493, Math.cos(i * .9) * .32, .05, Math.sin(i * .9) * .32, .08); sites.push({ x: f.camp.x, y: f.camp.y, c: 0xffa050, py: .8 }); put(g, f.camp); }
  for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) { const v = Math.sin(x * 12.99 + y * 78.23 + S.depth * 3.7) * 43758.5, h = v - Math.floor(v); if (h < .5 && !f.t[at(x, y)] && Core.walk(f, x, y + 1) && ![-1, 0, 1].some(k => Core.walk(f, x + k, y - 1))) put(decor(x, y, h / .5, ZN(S.depth) + 1), { x, y }).position.y = .72; }
  if (f.slab) put(slabMesh(), f.slab);
  if (f.shop) put(keeperMesh(), f.shop); if (f.altar) { const g = put(altarMesh(), f.altar); g.userData.altar = 1; if (!f.altar.used) sites.push({ x: f.altar.x, y: f.altar.y, c: 0x7ff0e0, py: .9 }); }
  f.traps.forEach(t => put(trapMesh(t.k), t).userData.trap = t);
  hero = heroMesh(); actors.add(hero); hero.position.set(S.p.x, 0, S.p.y); hero.to = hero.position.clone(); hero.wk = null; hero.ang = null;
  sync(true); camPos.copy(hero.position);
}
const hid = m => MOBS[m.k].inv && !m.slp && Core.cheb(m, S.p) > 1; // となりに来るまで見えない敵
function sync(snap) {
  const f = F(), p = S.p; tiles();
  for (const g of fixed) { const q = g.userData.p, t = g.userData.trap; g.visible = !!f.seen[at(q.x, q.y)] && !(t && !t.on) && !(g.userData.tre && !f.tre); if (g.userData.altar && f.altar.used) g.children.forEach(o => { if (o.material.transparent || o.material.isMeshBasicMaterial) o.visible = false; }); }
  const on = new Set();
  for (const o of f.items) { on.add(o.it.id); let g = itemM.get(o.it.id); if (!g) { g = itemMesh(o.it.k); g.scale.setScalar(1.25); if (o.price) g.add(priceTag(o.price)); itemM.set(o.it.id, g); things.add(g); } g.position.set(o.x, 0, o.y); g.visible = !!f.seen[at(o.x, o.y)]; }
  for (const [id, g] of itemM) if (!on.has(id)) { things.remove(g); itemM.delete(id); }
  hero.to.set(p.x, 0, p.y); if (snap) hero.position.copy(hero.to);
  aimAt(hero, p.dir);
  const w = p.inv.find(i => i.id === p.wep), wk = w ? w.k : null;
  if (hero.wk !== wk) { hero.wk = wk; hero.hand.clear(); if (wk) { const m = itemMesh(wk, 1); m.position.set(.27, -.1, 0); hero.hand.add(m); } }
  const sh = p.inv.find(i => i.id === p.shd)?.k || null; if (hero.sk !== sh) { hero.sk = sh; if (hero.shm) hero.shm.removeFromParent(); hero.shm = null; if (sh) { hero.shm = shieldOn(hero, sh); } }
  const live = new Set(), seenNow = new Set();
  for (const m of f.mobs) {
    live.add(m.id); let g = mobs.get(m.id); if (g && !!g.hide !== !!m.hide) { actors.remove(g); mobs.delete(m.id); g = null; }
    if (!g) { if (m.hide) { g = grp(); g.body = grp(); g.add(g.body); const q = itemMesh(m.hide); q.scale.setScalar(1.25); g.body.add(q); g.hide = 1; } else g = mobMesh(m); g.position.set(m.x, 0, m.y); g.to = g.position.clone(); g.k = m.k; mobs.set(m.id, g); actors.add(g); }
    const mx = m.x - g.to.x, mz = m.y - g.to.z; if (mx || mz) g.ang = Math.atan2(mx, mz); else if (m.al > 0 && !m.loot) g.ang = Math.atan2(p.x - m.x, p.y - m.y);
    const v = Core.visible(f, p, m.x, m.y) && !hid(m); if (snap || (!g.visible && v)) g.position.set(m.x, 0, m.y);
    g.to.set(m.x, 0, m.y); g.visible = m.hide ? !!f.seen[at(m.x, m.y)] : v; g.nap = !m.hide && (m.nap || m.slp > 0); if (v && !m.nap && !m.hide) seenNow.add(m.id);
    if (m.loot && !g.loot) { g.loot = itemMesh(m.loot.k); g.loot.position.set(0, .3, .42); g.body.add(g.loot); }
  }
  for (const [id, g] of mobs) if (!live.has(id)) { mobs.delete(id); if (g.visible && !snap) { g.dead = 1; fxs.push({ g, t: 0 }); } else actors.remove(g); }
  let fresh = false; for (const id of seenNow) if (!lastSeen.has(id)) fresh = true; lastSeen = seenNow;
  hud(); return fresh;
}
const shieldOn = (h, k) => { const m = itemMesh(k, 1); m.position.set(-.29, .36, .17); m.rotation.y = -.5; m.scale.setScalar(.78); h.body.add(m); return m; };
const saleHere = () => F().items.find(o => o.price && o.x === S.p.x && o.y === S.p.y), goAct = () => act({ a: saleHere() ? 'buy' : 'stairs' });
const aimAt = (g, d) => { const [x, y] = DIRS[d]; g.ang = Math.atan2(x, y); };

// ----- 演出 -----
const fxs = [], v3 = new T.Vector3();
function burst(x, y, c, n = 8, h = .4) { if (calm) n = 3; for (let i = 0; i < n; i++) { const m = add(fx, 'ball', glow(c), x, h, y, .04 + Math.random() * .05); parts.push({ m, t: 0, v: [(Math.random() - .5) * 3, 1.5 + Math.random() * 2, (Math.random() - .5) * 3] }); } }
function pop(x, y, s, c) { v3.set(x, 1.1, y).project(cam); const b = document.createElement('b'); b.textContent = s; b.style.cssText = `left:${(v3.x + 1) * 50}%;top:${(1 - v3.y) * 50}%;color:${c}`; $('pops').append(b); setTimeout(() => b.remove(), 800); }
const arcs = [];
function slash(g) { // 武器の軌跡
  const m = new T.Mesh(g.stab ? new T.PlaneGeometry(.22, g.wk ? 1.5 : .7) : new T.RingGeometry(.5, 1.2, 28, 1, -Math.PI / 2 - 1.25, 2.5), new T.MeshBasicMaterial({ color: 0xfff6d8, transparent: true, opacity: .75, side: T.DoubleSide, depthWrite: false }));
  const o = grp(); m.rotation.x = -Math.PI / 2; if (g.stab) m.position.z = g.wk ? 1.05 : .65; o.add(m); o.position.set(g.to.x, .46, g.to.z); o.rotation.y = g.ang; fx.add(o); arcs.push({ o, m, t: 0 });
}
const wait = ms => new Promise(r => setTimeout(r, ms));
const logs = [];
let said = 0;
function say(m, c) { said = Date.now(); logs.push([m, c || '']); if (logs.length > 4) logs.shift(); $('log').replaceChildren(...logs.map(([t, k], i) => { const p = document.createElement('p'); p.textContent = t; p.className = k + (i < logs.length - 2 ? ' old' : ''); return p; })); }
const who = id => id === 0 ? hero : mobs.get(id);
const RAYC = { fire: [0xf4603c, 0xffc04d], ice: [0x9fe0ff, 0xffffff], bolt: [0xffe95a, 0xffffff], star: [0xffe9a0, 0xc8b0ff], shot: [0x5a5a64, 0xffb04a], dew: [0x7fe0ff, 0xe0faff], thorn: [0x4a3c64, 0xc8b0ff], dark: [0x3a2a6a, 0x9a7af0], web: [0xf4f0ff, 0xd8d0f0], conf: [0xd89aff, 0xffd8ff], seal: [0xffa8d0, 0x9fe0ff] };
async function play(ev) {
  // 倒した敵の姿を演出が終わるまで残すため、場所の更新は最後に行う
  let stop = false, floor = false; const p = S.p;
  if (!ev.some(e => e.t === 'floor' || (e.t === 'warp' && e.id === 0))) { hero.to.set(p.x, 0, p.y); aimAt(hero, p.dir); }
  for (const e of ev) {
    const g = e.id !== undefined ? who(e.id) : null, vis = g && g.visible;
    if (e.t === 'log') { say(e.m, e.c); if (e.c) stop = true; }
    if (e.t === 'atk' && g && vis) { g.ang = Math.atan2(e.x - g.to.x, e.y - g.to.z); g.lunge = 1; g.lx = Math.sign(e.x - g.to.x); g.lz = Math.sign(e.y - g.to.z); if (e.id) actGo(g, 'hit');
      if (e.id === 0) { g.rotation.y = g.ang; g.swing = 1; g.stab = g.wk === 'peel' || !g.wk; setTimeout(() => slash(g), 90); beep(g.wk ? 700 : 420, .13, 'sine', .05, 180, .07); await wait(185); } else await wait(calm ? 90 : 170); if (e.id) actHit(g, e); }
    if (e.t === 'miss') { if (g) pop(g.to.x, g.to.z, 'ミス', '#d9c3c6'); SFX.miss(); await wait(90); stop = true; }
    if (e.t === 'hit') {
      stop = true;
      if (e.id === 0) { pop(hero.to.x, hero.to.z, e.n, '#ff8f78'); SFX.ouch(); setHp(e.hp); if (!calm) { $('flash').animate([{ opacity: .3 }, { opacity: 0 }], 260); shake = .16; } await wait(130); }
      else if (g) { if (vis) { pop(g.to.x, g.to.z, e.n, '#ffe08a'); burst(g.to.x, g.to.z, 0xffe2a8, 6); g.flash = 1; } SFX.hit(); await wait(110); }
    }
    if (e.t === 'die') { SFX.die(); if (vis) burst(g.to.x, g.to.z, 0xffffff, 12); }
    if (e.t === 'heal') { pop(hero.to.x, hero.to.z, '+' + e.n, '#a5e27f'); burst(hero.to.x, hero.to.z, 0x8ecb6b, 10); setHp(e.hp); await wait(150); }
    if (e.t === 'lv') { SFX.lv(); pop(hero.to.x, hero.to.z, e.s || 'レベルアップ', '#ffe08a'); burst(hero.to.x, hero.to.z, 0xffd257, 16); setHp(e.hp); await wait(250); }
    if (e.t === 'get') SFX.get();
    if (e.t === 'eat') { SFX.eat(); await wait(120); }
    if (e.t === 'steal') { SFX.trap(); await wait(120); }
    if (e.t === 'zzz' && g) { pop(g.to.x, g.to.z, e.s || 'ぐう', '#c9bbff'); await wait(150); }
    if (e.t === 'gap') await wait(120);
    if (e.t === 'trap') { SFX.trap(); burst(e.x ?? p.x, e.y ?? p.y, TC[e.k] || 0xffffff, 14, .1); shake = calm ? 0 : .1; await wait(260); }
    if (e.t === 'reveal') { sync(false); SFX.trap(); const q = mobs.get(e.id); if (q) { burst(q.to.x, q.to.z, 0xffcf4d, 12); q.lunge = 1; q.lx = q.lz = 0; } shake = calm ? 0 : .12; await wait(260); }
    if (e.t === 'alarm') { [330, 262, 330, 262, 196].forEach((h, i) => beep(h, .16, 'sawtooth', .07, h * .9, i * .11)); if (!calm) { $('flash').animate([{ opacity: .4 }, { opacity: 0 }, { opacity: .3 }, { opacity: 0 }], 700); shake = .2; } await wait(520); }
    if (e.t === 'flute') { if (g) actGo(g, 'play'); if (e.d) [110, 110, 146, 110, 146].forEach((h, i) => beep(h, .16, 'triangle', .16, 60, i * .12)); else [988, 1175, 988, 1319, 1175].forEach((h, i) => beep(h, .14, 'sine', .07, h, i * .1)); if (g && vis) pop(g.to.x, g.to.z, e.d ? 'ドン' : '♪', '#c9bbff'); await wait(420); }
    if (e.t === 'pull') { SFX.throw(); if (g && e.id && vis) { actGo(g, 'grab'); for (let i = 1; i < 6; i++) burst(g.to.x + (hero.to.x - g.to.x) * i / 6, g.to.z + (hero.to.z - g.to.z) * i / 6, 0x8a6a48, 2); await wait(120); } hero.to.set(e.x, 0, e.y); await wait(170); }
    if (e.t === 'dash' && g) { actGo(g, 'dash'); g.ang = Math.atan2(e.x - g.to.x, e.y - g.to.z); g.to.set(e.x, 0, e.y); beep(160, .2, 'sawtooth', .08, 90); if (vis) burst(e.x, e.y, 0xd8c8b0, 10); await wait(190); }
    if (e.t === 'mheal' && g && vis) { actGo(g, 'glow'); burst(g.to.x, g.to.z, 0x8ff0a8, 12); beep(660, .12, 'sine', .05, 880); await wait(130); }
    if (e.t === 'fuse' && g) { g.warn = e.w ? performance.now() : 0; if (g.puff) g.puff.scale.setScalar(1.45); if (vis) pop(g.to.x, g.to.z, '！', '#ffb23c'); [330, 440, 587].forEach((h, i) => beep(h, .1, 'square', .05, h, i * .08)); stop = true; await wait(240); }
    if (e.t === 'boom') { SFX.fire(); beep(80, .4, 'sawtooth', .14, 40); for (let i = 0; i < 4; i++) burst(e.x + (i % 2) * .5 - .25, e.y + (i >> 1) * .5 - .25, i % 2 ? 0xffc04d : 0xf4603c, 12); shake = calm ? 0 : .26; await wait(260); }
    if (e.t === 'rest') { stop = true; setTimeout(restView, 260); }
    if (e.t === 'slab') { stop = true; setTimeout(() => slabRead(e.d), 260); }
    if (e.t === 'altar') { stop = true; setTimeout(altarView, 260); }
    if (e.t === 'light') burst(hero.to.x, hero.to.z, 0x59d6c4, 24);
    if (e.t === 'treasure') { SFX.treasure(); burst(p.x, p.y, 0xffcf4d, 30); shake = calm ? 0 : .22; await wait(700); }
    if (e.t === 'warp') { if (g) burst(g.to.x, g.to.z, 0x54bfe0, 14); if (e.id === 0) { await wait(180); hero.to.set(p.x, 0, p.y); hero.position.copy(hero.to); burst(p.x, p.y, 0x54bfe0, 14); } }
    if (e.t === 'throw') { SFX.throw(); const m = itemMesh(e.k), a = e.sx === undefined ? hero.to : { x: e.sx, z: e.sy }; fx.add(m); const n = Math.max(Math.abs(e.x - a.x), Math.abs(e.y - a.z)) * 45 + 60, t0 = performance.now(); for (;;) { const q = Math.min(1, (performance.now() - t0) / n); m.position.set(a.x + (e.x - a.x) * q, .4 + Math.sin(q * Math.PI) * .5, a.z + (e.y - a.z) * q); m.rotation.y = q * 9; if (q >= 1) break; await wait(16); } fx.remove(m); }
    if (e.t === 'quake') { if (g) { if (g.puff) g.puff.scale.setScalar(1); actGo(g, 'quake'); await wait(200); } beep(60, .45, 'sawtooth', .16, 30); shake = calm ? 0 : .3; for (let i = 0; i < 14; i++) burst(e.x + Math.cos(i * .449) * e.r, e.y + Math.sin(i * .449) * e.r, i % 2 ? 0xd8c8a0 : 0x9a8a70, 3, .1); await wait(200); }
    if (e.t === 'fire' && g && vis) { g.ang = Math.atan2(e.x - g.to.x, e.y - g.to.z); actGo(g, 'cast'); await wait(calm ? 60 : 200); }
    if (e.t === 'fire') { SFX.fire(); const a = e.sx === undefined ? hero.to : { x: e.sx, z: e.sy }, n = 14, [c1, c2] = RAYC[e.c] || RAYC.fire; for (let i = 1; i <= n; i++) { if (e.short) burst(e.x, e.y, i % 2 ? c1 : c2, 2); else burst(a.x + (e.x - a.x) * i / n, a.z + (e.y - a.z) * i / n, i % 2 ? c1 : c2, 3); if (i % 3 === 0) await wait(20); } }
    if (e.t === 'floor') { floor = true; SFX.floor(); $('view').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }); await wait(170); loadFloor(); $('view').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, fill: 'forwards' }); }
  }
  if (floor) return true;
  return sync(false) || stop;
}
async function act(a) {
  if (busy || !S || S.over) return true;
  busy = 1; let stop = true;
  try {
    const ev = Core.act(S, a); if (!S.test) { watchCave(ev); trialCave(ev); } if (ev.some(e => e.t === 'floor')) $('go').hidden = true;
    if (!S.test) for (const e of ev) if (e.t === 'die' && MOBS[e.k]) { D.foe = D.foe || {}; if (!D.foe[e.k]) setTimeout(() => say(`${MOBS[e.k].n}の戦い方を、覚え書きに書いた`), 900); D.foe[e.k] = (D.foe[e.k] || 0) + 1; }
    D.run = S; save();
    stop = await play(ev);
    if (!ev.some(e => e.t === 'atk')) await wait(a.a === 'move' ? 95 : 40);
  } finally { busy = 0; }
  tell(); // 今いる階を他の人へ知らせる
  if (S.over) finish();
  else if (pend) { const [d, t] = pend; pend = null; if (held === null && !stop && performance.now() - t < 220) setTimeout(() => go(d), 0); }
  return stop;
}

// ----- 表示 -----
function setHp(v) { const p = S.p; $('hp').children[0].style.width = `calc(${v / p.mhp * 100}% - 6px)`; $('hp').children[1].textContent = `HP ${v} / ${p.mhp}`; }
function hud() {
  const p = S.p; setHp(p.hp); $('where').textContent = `地下${S.depth}階`; $('lv').textContent = `Lv${p.lv}　攻${Core.attack(S)}　守${Core.guard(S)}`;
  $('food').children[0].style.width = `calc(${p.food}% - 6px)`; $('food').children[1].textContent = `満腹 ${p.food}`;
  $('state').textContent = [S.treasure && `宝「${(S.tres?.length ? S.tres : [S.treasure]).join('」「')}」を運んでいる`, p.buff > 0 && `力こぶ あと${p.buff}`, p.poi > 0 && `毒 あと${p.poi}`, p.conf > 0 && `混乱 あと${p.conf}`, p.seal > 0 && `口封じ あと${p.seal}`].filter(Boolean).join('　');
  const st = Core.stairs(S), g = $('go'), sale = saleHere(); g.hidden = !st && !sale; g.textContent = sale ? `買う（${sale.price}こはく）` : { up: '階段を上がる', down: '階段を下りる', home: '街へ帰る' }[st] || '';
  $('bag').textContent = `持ち物 ${p.inv.length}/10`;
  const c = $('map').getContext('2d'), f = F(), z = 7; c.clearRect(0, 0, 238, 182);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (f.t[at(x, y)] && f.seen[at(x, y)]) { c.fillStyle = f.t[at(x, y)] === 3 ? HOT() ? '#e0672f' : '#4a9cc8' : f.t[at(x, y)] === 1 ? '#a5849a' : '#7a5a72'; c.fillRect(x * z, y * z, z, z); }
  const dot = (o, col, s = 4) => { c.fillStyle = col; c.beginPath(); c.arc(o.x * z + 3.5, o.y * z + 3.5, s, 0, 7); c.fill(); };
  const sn = o => o && f.seen[at(o.x, o.y)];
  f.items.forEach(o => sn(o) && dot(o, '#8fd8ff', 3)); f.traps.forEach(o => o.on && dot(o, '#2a1826', 3));
  for (const [o, col] of [[f.up, '#fff6e6'], [f.down, '#1b0f19'], [f.tre, '#ffcf4d'], [f.camp, '#ff9a4a'], [f.shop, '#e0647a'], [f.slab, '#c9b88a'], [f.rest, '#ffb23c'], [f.altar && !f.altar.used && f.altar, '#7ff0e0']]) if (sn(o)) { c.fillStyle = col; c.fillRect(o.x * z - 2, o.y * z - 2, 11, 11); c.strokeStyle = '#fff6e6'; c.lineWidth = 2; c.strokeRect(o.x * z - 2, o.y * z - 2, 11, 11); }
  f.mobs.forEach(m => m.hide ? sn(m) && dot(m, '#8fd8ff', 3) : Core.visible(f, p, m.x, m.y) && !hid(m) && dot(m, m.boss ? '#ffb23c' : '#ef5a3c')); dot(p, '#ffe08a', 5);
}
const RICON = { wood: '<path d="M5 22L22 9" stroke="#8a5a34" stroke-width="9" stroke-linecap="round"/><circle cx="23" cy="8.5" r="4" fill="#e2b984"/><path d="M10 28L26 17" stroke="#a06c40" stroke-width="7" stroke-linecap="round"/>', stone: '<path d="M4 24L8 12l9-5 10 7 1 11-8 3H8Z" fill="#b9b2a4"/><path d="M8 12l9 4 10-2-10-7ZM17 16l-1 12" fill="#d8d2c5" stroke="#8f887b" stroke-width="1"/>', crystal: '<path d="M16 2l6 9-6 19-6-19Z" fill="#86dcff"/><path d="M16 2v28l6-19Z" fill="#c9f1ff"/><path d="M7 14l4 5-3 9-4-8ZM25 14l-4 5 3 9 4-8Z" fill="#5fb6e6"/>', wheat: '<path d="M16 30V10" stroke="#c98f2e" stroke-width="2.4"/><g fill="#eebc4e"><ellipse cx="16" cy="6" rx="3" ry="5"/><ellipse cx="11" cy="11" rx="2.8" ry="5" transform="rotate(-28 11 11)"/><ellipse cx="21" cy="11" rx="2.8" ry="5" transform="rotate(28 21 11)"/><ellipse cx="11" cy="18" rx="2.8" ry="5" transform="rotate(-28 11 18)"/><ellipse cx="21" cy="18" rx="2.8" ry="5" transform="rotate(28 21 18)"/></g>', shroom: '<path d="M13 16h6l1 12h-8Z" fill="#e8f5ee"/><path d="M4 17a12 12 0 0 1 24 0Z" fill="#59d6c4"/><circle cx="12" cy="12" r="2" fill="#fff"/><circle cx="20" cy="11" r="2.3" fill="#fff"/>' };
const SEEDC = { mugi: '#eebc4e', yakuso: '#7fce5b', kinoko: '#59d6c4', nemuri: '#9b86e8', hi: '#f4603c' };
const swI = (b, g) => `<path d="M27 4l-2 7-12 12-4-4L21 7Z" fill="${b}"/><path d="M6 17l9 9M9 23l-5 5" stroke="${g}" stroke-width="3.5" stroke-linecap="round"/>`, shI = (a, b, m) => `<path d="M16 3l11 4v9c0 7-5 11-11 13C10 27 5 23 5 16V7Z" fill="${a}"/><path d="M16 7l7 2.5v6.5c0 5-3 7.5-7 9-4-1.5-7-4-7-9V9.5Z" fill="${b}"/>${m || ''}`;
const GICO = { spear: '<path d="M5 28L21 11" stroke="#6a5aa0" stroke-width="3.4" stroke-linecap="round"/><path d="M29 3l-3 10-4-1-1-4Z" fill="#ffe9a0"/><path d="M17 9l6 6" stroke="#c8b8ff" stroke-width="3" stroke-linecap="round"/>', dsword: swI('#f0e8d0', '#a84a42'), ysword: swI('#ffa888', '#ffe08a'), lsword: swI('#fff4d0', '#e0953a'), scale: shI('#ffc24a', '#3f7a6a', '<path d="M10 13l3 3 3-3 3 3 3-3M10 18l3 3 3-3 3 3 3-3" stroke="#8fc0aa" stroke-width="2" fill="none"/>'), starsh: shI('#c8b8ff', '#2a2a6a', '<path d="M16 9l1.8 4 4.2.4-3.200 2.800 1 4.200L16 18l-3.800 2.400 1-4.200L10 13.400l4.200-.4Z" fill="#fff4c0"/>'), yshield: shI('#e0b34a', '#3a3f8a', '<path d="M16 8c5 5 4 10 0 12-4-2-5-7 0-12Z" fill="#ff9a3a"/><path d="M16 13c2 2 2 5 0 6-2-1-2-4 0-6Z" fill="#fff0b0"/>'), star: '<rect x="7" y="3" width="18" height="26" rx="2" fill="#f8ecd0"/><path d="M16 8l2.200 5 5.300.500-4 3.500 1.200 5.200L16 19.400l-4.700 2.800 1.200-5.200-4-3.500 5.300-.500Z" fill="#f0b030"/>', ice: '<rect x="7" y="3" width="18" height="26" rx="2" fill="#dcecf8"/><path d="M16 8v16M9 12l14 8M23 12L9 20" stroke="#4aa8e0" stroke-width="2.6" stroke-linecap="round"/>', life: '<path d="M10 26h12l-2 4h-8Z" fill="#e0b34a"/><path d="M16 2c9 9 8 19 0 23C8 21 7 11 16 2Z" fill="#ff7a9a"/><path d="M16 12c4 4 4 9 0 11-4-2-4-7 0-11Z" fill="#fff0e0"/>', kama: '<path d="M8 28L18 12" stroke="#8a5a34" stroke-width="3.6" stroke-linecap="round"/><path d="M15 9C20 3 28 5 29 14c-4-5-8-5-12-2Z" fill="#d7e2ea"/>', hammer: '<path d="M7 28L18 14" stroke="#8a5a34" stroke-width="4" stroke-linecap="round"/><rect x="11" y="4" width="18" height="11" rx="2" fill="#8f9aa4" transform="rotate(38 20 9)"/>', csword: swI('#8fe0ff', '#e8f4ff'), fsword: swI('#ff7a4a', '#ffc24a'), msword: swI('#fff0b8', '#c9b8ff'),
  lid: '<circle cx="16" cy="17" r="12" fill="#8f9aa4"/><circle cx="16" cy="17" r="9" fill="#c4ced6"/><circle cx="16" cy="17" r="3" fill="#3a2a26"/>', wshield: shI('#7a4f32', '#b98450', '<path d="M16 7v18" stroke="#7a4f32" stroke-width="2"/>'), ishield: shI('#5a6472', '#aebcc8', '<path d="M16 7v18M9 14h14" stroke="#e8b53f" stroke-width="2.5"/>'), shell: '<path d="M16 3l11 7v12l-11 7L5 22V10Z" fill="#c9b88a"/><path d="M16 7l8 5v8l-8 5-8-5v-8Z" fill="#5f9a5a"/><path d="M16 11l5 3v5l-5 3-5-3v-5Z" fill="#8cc072"/>', cshield: shI('#e8f4ff', '#7fd0f0', '<path d="M16 7v18l7-16Z" fill="#c4f0ff"/>'), mirror: shI('#e0b34a', '#dcecf8', '<path d="M11 18l6-9M15 20l6-9" stroke="#fff" stroke-width="2"/>'), sunsh: '<path d="M16 1l3 6 6-3-1 6 7 2-5 4 5 5-7 1 1 7-6-3-3 5-3-5-6 3 1-7-7-1 5-5-5-4 7-2-1-6 6 3Z" fill="#ffb23c"/><circle cx="16" cy="16" r="7" fill="#ffe08a"/>',
  whet: '<path d="M3 20L22 8l7 5-19 12Z" fill="#cfd8de"/><path d="M3 20v4l7 5v-4ZM10 25v4l19-12v-4Z" fill="#8f9aa4"/>', oil: '<path d="M13 3h6v6l5 6v13H8V15l5-6Z" fill="#e0a040"/><path d="M8 17h16v6H8Z" fill="#f6e2b0"/><path d="M13 3h6v3h-6Z" fill="#7a4f32"/>', moss: '<circle cx="12" cy="19" r="8" fill="#b5603a"/><circle cx="21" cy="21" r="6.5" fill="#8a7a3a"/><circle cx="18" cy="13" r="5" fill="#c97a4a"/>', fuse: '<path d="M7 20h18l-3 9H10Z" fill="#5a4a6a"/><path d="M12 20C8 14 13 11 13 5c5 4 5 10 4 15Z" fill="#c78aff"/><path d="M18 20c-2-5 3-7 2-11 5 4 5 8 2 11Z" fill="#ffc24a"/>', homef: '<path d="M6 10L16 3l10 7Z" fill="#d9603f"/><rect x="9" y="10" width="14" height="15" rx="2" fill="#ffe9a0"/><path d="M16 23c-4-3-1-6 0-10 1 4 4 7 0 10Z" fill="#ff8a3a"/><rect x="7" y="25" width="18" height="4" rx="1.5" fill="#7a4f32"/>' };
const ICON = k => {
  if (RICON[k]) return `<svg viewBox="0 0 32 32" aria-hidden="true">${RICON[k]}</svg>`;
  if (k.startsWith('s_')) return `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 11C2 20 5 29 16 29s14-9 7-18Z" fill="#caa873"/><path d="M10 4h12l-3 7h-6Z" fill="#dcbd8a"/><ellipse cx="16" cy="20" rx="4" ry="5.5" fill="${SEEDC[k.slice(2)]}"/></svg>`;
  const K = ITEMS[k], c = { taiyo: '#ffb83a', kinoko: '#59d6c4', yakuso: '#7fce5b', nemuri: '#9b86e8', warp: '#54bfe0', hi: '#f4603c' }[k] || '#d98b3d';
  const s = K.c === 'herb' ? `<path d="M16 28C4 22 5 11 9 6c5 4 8 10 7 22Z" fill="${c}"/><path d="M16 28C28 22 27 11 23 6c-5 4-8 10-7 22Z" fill="${c}" opacity=".75"/>`
    : k === 'sword' ? '<path d="M27 4l-2 7-12 12-4-4L21 7Z" fill="#cfdce6"/><path d="M6 17l9 9M9 23l-5 5" stroke="#d9a236" stroke-width="3.5" stroke-linecap="round"/>'
    : GICO[k] ? GICO[k]
    : k === 'peel' ? '<path d="M5 28L17 16" stroke="#a9683a" stroke-width="4" stroke-linecap="round"/><rect x="15" y="4" width="13" height="14" rx="4" fill="#e2b06c" transform="rotate(45 21 11)"/>'
    : k === 'stick' ? '<path d="M4 28L28 4" stroke="#a9683a" stroke-width="4" stroke-linecap="round"/><path d="M10 22L22 10" stroke="#e2b06c" stroke-width="9" stroke-linecap="round"/>'
    : k === 'baguette' ? '<path d="M7 25L25 7" stroke="#d98b3d" stroke-width="10" stroke-linecap="round"/><path d="M9 19l5 4M14 14l5 4M19 9l5 4" stroke="#ffe2a8" stroke-width="2.4" stroke-linecap="round"/>'
    : k === 'kinoko' ? `<path d="M12 17h8v11h-8z" fill="#ffe2a8"/><path d="M3 18a13 12 0 0 1 26 0Z" fill="${c}"/><circle cx="11" cy="13" r="2" fill="#fff"/><circle cx="20" cy="11" r="2.4" fill="#fff"/>`
    : k === 'brioche' ? '<path d="M6 17h20l-4 11H10Z" fill="#c4752c"/><ellipse cx="16" cy="16" rx="12" ry="7" fill="#f0b04f"/><circle cx="16" cy="8" r="4.5" fill="#f6c066"/>'
    : `<ellipse cx="16" cy="18" rx="13" ry="9.5" fill="${c}"/><path d="M9 15l5-3M15 15l6-3" stroke="#ffe2a8" stroke-width="2.6" stroke-linecap="round"/>${k === 'chikara' ? '<circle cx="11" cy="20" r="2" fill="#7c4a2a"/><circle cx="19" cy="20" r="2" fill="#7c4a2a"/>' : ''}`;
  return `<svg viewBox="0 0 32 32" aria-hidden="true">${s}</svg>`;
};
const sheet = h => { SH.view = ''; $('sheet').hidden = !h; const b = $('sheet').firstElementChild; b.innerHTML = h || ''; b.scrollTop = 0; auto = held = null; };
const gname = i => Core.name(i), SKN = { reach: '2マス先に届く', wide: '3方向を斬る', stone: '石と土に1.5倍', crit: 'ときどき2倍', fire: 'ときどき火', sure: '必ず当たる', trap: 'わなを防ぐ', mirror: 'はね返す', sun: '早く回復', drain: '体力を吸う', ward: '火や氷を半分', calm: '毒や混乱を防ぐ' }; // 武器と盾の名前と、性能のひとこと
const gstat = i => { const K = ITEMS[i.k]; if (!Core.gear(i)) return ''; const v = (K.pow || K.def) + (i.u ? 0 : i.p || 0), sk = [K.sk, ...(i.s || [])].filter(Boolean).map(s => SKN[s]); return `${K.pow ? '攻撃' : '守り'}${i.u ? `${v}くらい。装備するとわかる` : Math.max(0, v)}${sk.length ? `・${sk.join('・')}` : ''}`; };
const FTIP = { slime: 'たたくと、ちぎれて増えることがある。火を使えば増えない。', rat: 'パンや道具を盗んで逃げる小さな鬼。パンを投げると、くわえて逃げていく。', golem: '力は強いが、2回に1回しか動かない。1歩下がりながら戦うと、たたかれにくい。石割りの大づちがよく効く。', bat: '祭りで使われた石の面。ふらふら飛んで、近づいたり離れたりする。通路で待つと戦いやすい。', kage: '2倍の速さで近づく。まぶしい光に弱く、光るキノコパンを食べると眠ってしまう。', beetle: '焼きしめた土がかたく、弱い武器では傷つかない。さび苔を投げると、もろくなる。石割りの大づちも効く。', wisp: 'まっすぐ並ぶと火をはく。ななめにずれて近づこう。火ふき草や火の剣は、逆に元気にしてしまう。', dragon: '火をはき、力もとても強い。さび苔で力を半分にするか、眠り草で足を止めよう。', slug: 'たたかれると、武器や盾がさびる。投げ物で倒すか、装備を外して戦う。甲羅の盾なら平気。', monkey: '離れていると石を投げてくる。物を投げても、受け止めて投げ返す。角を曲がって、近くで戦おう。', flute: '弱いが、笛で階じゅうの敵を起こす。見つけたら最初に倒したい。', mimic: '道具に化けている。気になる道具には、いらない物を投げてみよう。光るキノコパンでも見破れる。倒すと、よい装備を落とす。' };
function foesView() { const l = Object.entries(D.foe || {}).filter(([k]) => MOBS[k]); sheet(`<div class="h"><h2>敵の覚え書き</h2><button class="x" ${S ? 'data-bag' : 'data-close'}>${S ? '戻る' : '閉じる'}</button></div><p class="how">一度倒した敵の、戦い方がわかります（${l.length}/${Object.keys(MOBS).length}）。地の底で目をさました、古いものたちです。</p>${l.map(([k, n]) => `<div class="card foe"><canvas width="${PX}" height="${PX}" data-fo="${k}"></canvas><div><b>${MOBS[k].n}</b><small>${KIN(k)}　${n}回倒した</small><p>${FTIP[k]}${XTIP[k] ? `<br><b>深い階では</b>${XTIP[k]}` : ''}</p></div></div>`).join('')}`); for (const c of $('sheet').querySelectorAll('[data-fo]')) foePic(c.dataset.fo, c); }
function altarView() { if (!S || S.over || !F().altar || F().altar.used) return; sheet(`<div class="h"><h2>沈んだ祠</h2><button class="x" data-close>あとで</button></div><p>誰も知らない祠に、青い灯がともっている。願いを1つだけ聞いてくれそうだ。</p><div class="list">${[['体に灯を', '最大HPが10増えて、体力が全部戻る'], ['武具に灯を', '装備している武器と盾が+2になる'], ['道に灯を', 'この階が全部見えて、帰り火を1つもらえる']].map(([a, b], i) => `<button class="it" data-bless="${i}"${i === 1 && !S.p.wep && !S.p.shd ? ' disabled' : ''}><span>${a}<small>${b}</small></span></button>`).join('')}</div>`); }
function bag() {
  if (busy || !S || S.over) return; const p = S.p;
  const bg = Object.entries(S.bag || {});
  sheet(`<div class="h"><h2>持ち物</h2><button class="x" data-close>閉じる</button></div>${Object.keys(D.foe || {}).length ? '<div class="row"><button data-foes>敵の覚え書き</button></div>' : ''}${bg.length ? `<div class="chips">${bg.map(([k, n]) => `<span>${ICON(k)}${MATS[k]} ${n}</span>`).join('')}</div><p class="how">物資は街まで持ち帰ると使えます。</p>` : ''}${p.inv.length ? `<div class="list">${p.inv.map(i => `<button class="it${p.wep === i.id || p.shd === i.id ? ' on' : ''}" data-item="${i.id}">${ICON(i.k)}<span>${gname(i)}<small>${p.wep === i.id || p.shd === i.id ? '装備中。' : ''}${gstat(i) || (i.b ? '街から持ってきた' : '拾った物')}</small></span></button>`).join('')}</div>` : '<p>何も持っていない。床の道具は、上を歩くと拾える。</p>'}`);
}
function itemMenu(id) {
  const p = S.p, i = p.inv.find(o => o.id === id), K = ITEMS[i.k];
  const on = p.wep === id || p.shd === id, tool = K.c === 'tool', mates = i.k === 'fuse' ? p.inv.filter(o => Core.gear(o) && o.id !== p.wep && o.id !== p.shd && (ITEMS[o.k].c === 'shield' ? p.shd : p.wep)) : null;
  sheet(`<div class="h"><h2>${gname(i)}</h2><button class="x" data-bag>戻る</button></div><p>${K.d}</p>${gstat(i) ? `<p class="how">${gstat(i)}</p>` : ''}${mates ? mates.length ? `<h3>どれを溶かしこむ？</h3><p class="how">選んだ物はなくなり、装備中の${mates.some(o => ITEMS[o.k].c === 'shield') ? '武器や盾' : '武器'}に力が移ります。</p><div class="list">${mates.map(o => `<button class="it" data-do="use" data-id="${id}" data-to="${o.id}">${ICON(o.k)}<span>${gname(o)}<small>${gstat(o)}</small></span></button>`).join('')}</div>` : '<p class="how">今は使えません。装備している物のほかに、同じ種類の武器か盾がもう1つ必要です。</p>' : ''}<div class="row">${tool && !mates ? `<button class="p" data-do="use" data-id="${id}">使う</button>` : ''}${Core.gear(i) ? `<button class="p" data-do="equip" data-id="${id}">${on ? '外す' : '装備する'}</button>` : ''}${K.food || K.c === 'herb' ? `<button ${K.c === 'weapon' ? '' : 'class="p"'} data-do="use" data-id="${id}">食べる</button>` : ''}<button data-do="throw" data-id="${id}">投げる</button><button data-do="drop" data-id="${id}">置く</button>${F().shop?.in ? `<button data-do="sell" data-id="${id}">売る（${Math.round(Core.price(i) * .4 / 5) * 5}）</button>` : ''}</div>`);
}
$('sheet').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) { if (e.target === $('sheet') && !(S && S.over)) sheet(''); return; }
  if (b.dataset.close !== undefined) sheet('');
  if (b.dataset.bag !== undefined) bag(); if (b.dataset.foes !== undefined) foesView(); if (b.dataset.bless && S) { sheet(''); act({ a: 'bless', n: +b.dataset.bless }); }
  if (b.dataset.item) itemMenu(+b.dataset.item);
  if (b.dataset.do) {
    sheet(''); const id = +b.dataset.id;
    if (b.dataset.do === 'throw') { aim = id; $('aimt').textContent = 'どの方向へ投げる？'; $('aim').hidden = false; } else act({ a: b.dataset.do, id, to: +b.dataset.to || undefined });
  }
  if (b.dataset.keep) { settle(b.dataset.keep); }
  if (b.dataset.home !== undefined) settle(null);
});

function begin(s) { S = s; D.run = S; save(); document.body.classList.remove('intown'); $('hud').hidden = false; loadFloor(); resize(); }
const bagList = () => { const e = Object.entries(S.bag || {}); return e.length ? `<div class="chips">${e.map(([k, n]) => `<span>${ICON(k)}${MATS[k]} ${n}</span>`).join('')}</div>` : ''; };
const facts = () => `<div class="facts"><span><b>${S.p.lv}</b>レベル</span><span><b>${S.kills}</b>倒した敵</span><span><b>${S.turn}</b>ターン</span><span><b>${S.over.win ? '帰還' : '地下' + S.over.depth}</b>${S.over.win ? '結果' : '階で倒れた'}</span></div>`;
function finish() {
  const o = S.over, p = S.p; auto = held = null;
  if (o.win) {
    SFX.win();
    sheet(`<h2>${S.treasure ? `「${S.treasure}」を持ち帰った！` : '無事に街へ帰った'}</h2><p>${S.treasure ? '街のみんなが集まってきた。宝は家の前の台に飾られる。お礼に水晶をもらった。' : '宝はなかったが、命があれば何度でも潜れる。'}持ち物と物資は全部、倉庫に入る。</p>${bagList()}${facts()}<button class="big" data-home>街へ</button>`);
  } else {
    SFX.lose(); hero.fallen = 1; const own = p.inv.filter(i => i.b);
    sheet(`<h2>${o.cause}で倒れた</h2><p>${S.treasure ? `「${S.treasure}」は地下へ転がり落ちてしまった。` : ''}拾った物と物資は失った。${own.length ? '街から持ってきた物を1つだけ残せる。どれにする？' : '街から持ってきた物は、もう残っていなかった。'}</p>${facts()}${own.length ? `<div class="list">${own.map(i => `<button class="it" data-keep="${i.id}">${ICON(i.k)}<span>${gname(i)}${gstat(i) ? `<small>${gstat(i)}</small>` : ''}</span></button>`).join('')}</div>` : '<button class="big" data-home>街へ戻る</button>'}`);
  }
}
D.gear = Array.isArray(D.gear) ? D.gear : []; // プラスや特別な力の付いた武器と盾。何も付いていない物は、ふつうに倉庫へ
function stow(i) { if (Core.gear(i)) (D.gz ||= {})[i.k] = 1; if (Core.gear(i) && (i.p || i.s?.length)) { D.gear.push({ k: i.k, p: i.p || 0, s: i.s || [] }); D.gear = D.gear.slice(-30); } else D.store.push(i.k); }
function settle(keep) {
  if (!S) return; if (S.test) { town('cave'); return; }
  if (S.over.win) { S.p.inv.forEach(stow); D.store = D.store.slice(-60); const tr0 = S.treasure; bank(); S.treasure = tr0; if (S.deep) D.rec.bot = Math.max(D.rec.bot || 0, S.depth); else D.rec.deep = Math.max(D.rec.deep || 0, S.floors.length); D.rec.win++; } else if (keep) { const i = S.p.inv.find(o => o.id === +keep); if (i) stow(i); }
  const o = S.over.win, x = S.treasure, was = S; town('cave'); trialBack(was); if (o) spark('home', '洞窟から生きて帰った'); if (o && x) spark('gold', `「${x}」を持ち帰った`); news(o ? x ? 'win' : 'back' : 'lose', x); copyTell();
}
// ----- 操作 -----
async function go(d) {
  if (aim !== null) { const id = aim; aim = null; $('aim').hidden = true; held = null; return act({ a: 'throw', id, d }); }
  return act({ a: 'move', d });
}
async function loop() { // 押しっぱなしで歩き続ける。何か起きたら止まる
  if (loop.on) return; loop.on = 1;
  while (held !== null && $('sheet').hidden && S) { if (busy) { await wait(20); continue; } const stop = await go(held); if (stop) { held = null; } else await wait(4); }
  loop.on = 0;
}
let pend = null; // 動いている最中の入力も、直前のものだけ受け取る
const press = d => { if (!S) { held = d; return; } auto = null; if (busy) pend = [d, performance.now()]; held = d; loop(); };
$('pad').innerHTML = [7, 0, 1, 6, -1, 2, 5, 4, 3].map(d => d < 0 ? '<button class="c" data-w aria-label="その場で1回待つ">待つ</button>' : `<button data-d="${d}" aria-label="${['上', '右上', '右', '右下', '下', '左下', '左', '左上'][d]}"><svg viewBox="0 0 24 24" style="transform:rotate(${d * 45}deg)"><path d="M12 2.5l8 9h-5v9.5h-6v-9.5h-5Z"/></svg></button>`).join('');
$('pad').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); if (b.dataset.w !== undefined) { if (S) act({ a: 'wait' }); else useNear(); } else press(+b.dataset.d); });
$('pad').addEventListener('contextmenu', e => e.preventDefault());
$('pad').addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail === 0) !S ? 0 : b.dataset.w !== undefined ? act({ a: 'wait' }) : go(+b.dataset.d); });
for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, () => { held = null; });
async function rest() { // 敵が来るまで休む
  if (auto) { auto = null; return; } const me = auto = {}; for (let n = 0; n < 30 && auto === me && S && !S.over; n++) { if (S.p.hp >= S.p.mhp && n) break; if (await act({ a: 'wait' })) break; if ([...lastSeen].length) break; } if (auto === me) auto = null;
}
async function travel(x, y) { // 押した場所まで歩く
  const me = auto = {}; const f = F();
  while (auto === me && S && F() === f && !S.over) {
    const p = S.p, d = Core.flow({ ...f, t: f.t.map((v, i) => f.seen[i] && !f.traps.some(t => t.on && at(t.x, t.y) === i && !(t.x === x && t.y === y)) ? v : 0) }, { x, y }); let b = null, v = d[at(p.x, p.y)];
    DIRS.forEach(([dx, dy], i) => { const n = Core.walk(f, p.x + dx, p.y + dy) ? d[at(p.x + dx, p.y + dy)] : 999; if (n < v && Core.canStep(f, p.x, p.y, p.x + dx, p.y + dy)) { v = n; b = i; } });
    if (b === null || await act({ a: 'move', d: b })) break;
  }
  if (auto === me) auto = null;
}
const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0), hitP = new T.Vector3();
$('view').addEventListener('pointerdown', e => {
  if (!S || S.over || !$('sheet').hidden) return; if (auto) { auto = null; return; } if (busy) return;
  ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); if (!ray.ray.intersectPlane(plane, hitP)) return;
  const x = Math.round(hitP.x), y = Math.round(hitP.z), p = S.p, dx = x - p.x, dy = y - p.y; if (!dx && !dy) { if (aim === null) act({ a: 'wait' }); return; }
  const d = (Math.round(Math.atan2(dx, -dy) / (Math.PI / 4)) + 8) % 8;
  if (aim !== null || Math.max(Math.abs(dx), Math.abs(dy)) === 1) go(d); else if (x >= 0 && y >= 0 && x < W && y < H && F().seen[at(x, y)] && Core.walk(F(), x, y)) travel(x, y);
});
const keys = new Set(), KD = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], q: [-1, -1], e: [1, -1], z: [-1, 1], c: [1, 1] };
const keyDir = () => { let x = 0, y = 0; for (const k of keys) { x += KD[k][0]; y += KD[k][1]; } x = Math.sign(x); y = Math.sign(y); return DIRS.findIndex(([a, b]) => a === x && b === y); };
addEventListener('keydown', e => {
  if (!S || e.ctrlKey || e.metaKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === 'Escape') { if (aim !== null) { aim = null; $('aim').hidden = true; } else if (!S.over) sheet(''); return; }
  if (!$('sheet').hidden) { if (k === 'i' && !S.over) sheet(''); return; }
  if (KD[k]) { e.preventDefault(); if (e.repeat) return; keys.add(k); setTimeout(() => { const d = keys.size ? keyDir() : -1; if (d >= 0) press(d); else if (!keys.size) go(DIRS.findIndex(([a, b]) => a === KD[k][0] && b === KD[k][1])); }, 45); return; }
  if (e.target.closest('button') && (k === ' ' || k === 'Enter')) e.target.blur();
  if (k === ' ') { e.preventDefault(); act({ a: 'wait' }); } if (k === 'r') rest(); if (k === 'i') { e.preventDefault(); bag(); } if (k === 'Enter' && (saleHere() || Core.stairs(S))) { e.preventDefault(); goAct(); }
});
addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (keys.delete(k)) { if (!keys.size) held = null; else { const d = keyDir(); if (d >= 0 && held !== null) held = d; } } });
addEventListener('blur', () => keys.clear());
$('go').onclick = () => S ? goAct() : useNear(); $('rest').onclick = rest; $('bag').onclick = () => S ? bag() : storage();
$('aimx').onclick = () => { aim = null; $('aim').hidden = true; };
$('cam').onclick = () => { if (!S) return changeSky(); D.cam = (D.cam + 1) % 3; save(); };
const sndT = () => $('snd').textContent = D.snd ? '音 入' : '音 切'; $('snd').onclick = () => { D.snd = !D.snd; sndT(); save(); }; sndT();

// ----- 毎コマの描画 -----
const camPos = new T.Vector3(), CAMS = [[6.9, 6.3], [4.2, 6.6], [11.4, 6.4]]; let slow = 16, lastT = 0, low = 0, lowAt = 3000, glowT = 1, shake = 0, cH = 8.6, cZ = 6.6, last = 0;
function resize() { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
function turnTo(g, dt) { if (g.ang == null) return; let d = g.ang - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rotation.y += d * Math.min(1, dt * 18); }
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000; if (document.hidden) { lastT = now; return; }
  slow += ((now - lastT) - slow) * .05; lastT = now; // 動きが重い端末では、画質を自動で下げる
  if (slow > 34 && low < 2 && now - lowAt > 4000) { low++; lowAt = now; if (low === 1) R.setPixelRatio(Math.min(devicePixelRatio, 1.25)); else { R.setPixelRatio(1); spots.forEach(l => sc.remove(l)); sun.castShadow = tsun.castShadow = false; } resize(); }
  if (OP.on) { opFrame(dt, t); return; } if (!S) { townFrame(dt, t); return; }
  const move = g => {
    if (g.legs) { const w = g.position.distanceTo(g.to) > .06 ? Math.sin(t * 20) * .9 : 0; g.legs[0].rotation.x = w; g.legs[1].rotation.x = -w; }
    const d = v3.copy(g.to).sub(g.position), l = d.length(); if (l > .001) { const s = Math.min(1, dt * 11 / Math.max(l, .6)); g.position.add(d.multiplyScalar(Math.max(s, .08))); }
    turnTo(g, dt); const b = g.body, hop = l > .06 ? Math.abs(Math.sin(t * 16)) * .09 : 0;
    g.lunge = Math.max(0, (g.lunge || 0) - dt * 7); const L = Math.sin((g.lunge || 0) * Math.PI) * .42, ry = -g.rotation.y, lx = (g.lx || 0) * L, lz = (g.lz || 0) * L;
    b.position.set(lx * Math.cos(ry) + lz * Math.sin(ry), hop, -lx * Math.sin(ry) + lz * Math.cos(ry));
    const q = g.k === 'slime' ? Math.sin(t * 4 + g.to.x) * .07 : Math.sin(t * 3) * .02; b.scale.set(1 - q * .6, g.nap ? .72 + Math.sin(t * 2) * .04 : 1 + q, 1 - q * .6);
    if (g.arm) { // 振りかぶる→振りぬく→戻す
      g.swing = Math.max(0, (g.swing || 0) - dt * 2.9); const q = 1 - g.swing, ez = x => x * x * (3 - 2 * x), on = g.swing > 0;
      const w = !on ? 0 : q < .25 ? ez(q / .25) : q < .55 ? 1 - 2 * ez((q - .25) / .3) : -1 + ez((q - .55) / .45);
      if (g.stab) { g.arm.rotation.y = on ? -.35 : 0; g.arm.position.z = -w * .34; } else { g.arm.rotation.y = w * 1.55; g.arm.position.z = 0; }
      g.hand.rotation.z = on ? .75 - .7 * Math.min(1, q < .55 ? q * 4 : (1 - q) * 2.2) : .75; b.rotation.y = g.stab ? 0 : w * .4;
    }
    if (g.fists) { const up = Math.sin((g.lunge || 0) * Math.PI); g.fists.forEach((h, i) => { h.rotation.x = -up * 2.3 + (l > .06 ? Math.sin(t * 9 + i * 3) * .4 : 0); }); }
    g.flash = Math.max(0, (g.flash || 0) - dt * 6); if (g.flash) b.scale.multiplyScalar(1 + g.flash * .2);
    b.rotation.x = g.fallen ? -1.4 : 0; if (g.fallen) b.position.y = .15; if (g.big) b.scale.multiplyScalar(g.big); if (g.k && !g.hide) actFrame(g, b, dt, t, l);
  };
  move(hero); for (const g of mobs.values()) if (g.visible) move(g);
  for (let i = fxs.length - 1; i >= 0; i--) { const q = fxs[i]; q.t += dt * 4; q.g.scale.setScalar(Math.max(.01, 1 - q.t)); if (q.t >= 1) { actors.remove(q.g); fxs.splice(i, 1); } }
  for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.t += dt * 1.8; q.v[1] -= dt * 7; q.m.position.x += q.v[0] * dt; q.m.position.y = Math.max(.03, q.m.position.y + q.v[1] * dt); q.m.position.z += q.v[2] * dt; q.m.scale.multiplyScalar(1 - dt * 2.4); if (q.t >= 1) { fx.remove(q.m); q.m.material.dispose(); parts.splice(i, 1); } }
  for (let i = arcs.length - 1; i >= 0; i--) { const q = arcs[i]; q.t += dt * 5; q.m.material.opacity = .75 * (1 - q.t); if (q.t >= 1) { fx.remove(q.o); arcs.splice(i, 1); } }
  for (const g of itemM.values()) { g.position.y = .06 + Math.sin(t * 2.4 + g.position.x) * .04; g.rotation.y = t * .8; }
  camPos.lerp(hero.position, 1 - Math.pow(.001, dt)); const [h, z] = CAMS[D.cam] || CAMS[0], tall = innerWidth < innerHeight, k = tall ? 1.75 : 1; cH += (h * k - cH) * .12; cZ += (z * k - cZ) * .12;
  motes.position.set(camPos.x, .8 + Math.sin(t * .5) * .3, camPos.z); motes.scale.y = .16; motes.rotation.y = t * .04; if ((glowT += dt) > .25) { glowT = 0; glowNear(); }
  shake = Math.max(0, shake - dt * .6); const sx = (Math.random() - .5) * shake, sy = (Math.random() - .5) * shake;
  cam.position.set(camPos.x + sx, cH + sy, camPos.z + cZ); cam.lookAt(camPos.x + sx, .2, camPos.z);
  if (tall) cam.setViewOffset(innerWidth, innerHeight, 0, innerHeight * .03, innerWidth, innerHeight); else cam.clearViewOffset();
  sun.position.set(camPos.x - 5, 11, camPos.z + 4); sun.target.position.copy(camPos); lamp.position.set(hero.position.x, 1.5, hero.position.z + .5);
  sc.fog.near = cH + 5; sc.fog.far = cH + 20; R.render(sc, cam);
}

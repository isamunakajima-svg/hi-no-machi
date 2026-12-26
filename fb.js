// ===== Firebase とのつなぎ役 =====
// ゲーム本体は window.claude.use('room' | 'db' | 'user') だけを使う。同じ形の道具を Firebase Realtime Database で用意する
// worlds/{合言葉}/room = 今いる人、db = みんなの街の記録、lock = 同時書きこみの順番、saves = 自分のデータの控え
const FB = { db: null, uid: '', W: '', pend: 0, subs: new Set(), ok: false, ready: null };
const fbClean = v => JSON.parse(JSON.stringify(v)); // undefined は保存できないので落とす
const fbErr = e => { throw { code: /permission/i.test(`${e?.code} ${e?.message}`) || /invalid|failed/i.test(String(e?.message)) ? 'invalid_argument' : 'unavailable', message: String(e?.message || e) }; };
FB.start = (conf, world) => FB.ready = (async () => {
  if (!conf?.databaseURL || !world || !window.firebase) return false; firebase.initializeApp(conf); FB.db = firebase.database(); FB.W = `worlds/${world}`;
  if (conf.test) FB.uid = conf.test; else { const a = firebase.auth(); await new Promise(r => { const off = a.onAuthStateChanged(() => { off(); r(); }); }); if (!a.currentUser) await a.signInAnonymously(); FB.uid = a.currentUser.uid; }
  FB.db.ref('.info/connected').on('value', s => { FB.ok = !!s.val(); }); return true;
})().catch(e => { console.warn('firebase', e?.code || e?.message); return false; });

function fbDb() {
  const ref = p => FB.db.ref(`${FB.W}/${p}`), write = async f => { FB.pend++; try { return await f(); } catch (e) { fbErr(e); } finally { if (!--FB.pend) FB.subs.forEach(s => s()); } };
  const doc = p => ({
    set: v => write(() => ref(`db/${p}`).set(fbClean(v))), delete: () => write(() => ref(`db/${p}`).remove()),
    get: async () => { try { const s = await ref(`db/${p}`).get(), v = s.val(); return { exists: v !== null, data: () => v }; } catch (e) { fbErr(e); } },
    update: v => write(async () => { const s = await ref(`db/${p}`).get(); if (s.val() === null) throw Error('invalid: no document'); await ref(`db/${p}`).update(fbClean(v)); }),
    acquire: ({ holder, ttlMs }) => write(async () => { const now = Date.now(), r = await ref(`lock/${p.replaceAll('/', '~')}`).transaction(c => c && c.h !== holder && c.x > now && c.x < now + 6e4 ? undefined : { h: holder, x: now + ttlMs }, undefined, false); return { acquired: r.committed }; })
  });
  return { doc, collection: c => ({ onSnapshot(f, bad) { // まだ届いていない自分の書きこみがある間は fromCache とする
    let last = null; const emit = () => { if (last) f({ metadata: { fromCache: FB.pend > 0 }, docs: last }); }; FB.subs.add(emit);
    const r = ref(`db/${c}`), cb = r.on('value', s => { const v = s.val() || {}; last = Object.keys(v).filter(k => v[k] && typeof v[k] === 'object').map(k => ({ id: k, data: () => v[k] })); emit(); }, e => { FB.subs.delete(emit); bad?.(e); }); return () => { r.off('value', cb); FB.subs.delete(emit); }; } }) };
}

function fbRoom() { // 自分の様子は、変わった項目だけを送る。通信量をおさえるため、1秒に6回まで
  const id = `${FB.uid}_${Math.random().toString(36).slice(2, 7)}`, all = FB.db.ref(`${FB.W}/room`), me = all.child(id), P = new Map(), hs = []; let want = {}, sent = {}, at = 0, timer = 0, kick = 0, up = false;
  const peers = () => [...P.values()], fire = () => { if (!kick) kick = setTimeout(() => { kick = 0; hs.forEach(h => h({ peers: peers() })); }, 16); };
  const push = () => { timer = 0; if (!up) return; const d = {}; let n = 0; for (const k in want) { const v = JSON.stringify(want[k] ?? null); if (sent[k] !== v) { d[k] = sent[k] = v; n++; } } if (!n) return; at = Date.now(); me.update(d).catch(() => {}); };
  FB.db.ref('.info/connected').on('value', async s => { up = false; if (!s.val()) return; try { await me.onDisconnect().remove(); } catch (e) { return; } sent = {}; up = true; push(); });
  const take = s => { if (s.key === id) return; const v = s.val(), p = {}; if (!v || typeof v !== 'object') return; for (const k in v) { try { p[k] = JSON.parse(v[k]); } catch (e) {} } P.set(s.key, { peer: s.key, sameTab: false, isMe: s.key.startsWith(`${FB.uid}_`), kind: 'viewer', presence: p, updatedAt: Date.now() }); fire(); };
  addEventListener('pagehide', () => { me.remove().catch(() => {}); sent = {}; }); addEventListener('pageshow', e => { if (e.persisted) push(); });
  return { peers, presence: async m => { want = { ...want, ...m }; if (!timer) timer = setTimeout(push, Math.max(0, 165 - (Date.now() - at))); }, onPeers(h, bad) { hs.push(h); all.on('child_added', take, bad); all.on('child_changed', take); all.on('child_removed', s => { P.delete(s.key); fire(); }); fire(); }, onConnection: h => FB.db.ref('.info/connected').on('value', s => h(!!s.val())) };
}
window.claude = { use: async n => { if (!await FB.ready) return null; return n === 'db' ? FB.d ||= fbDb() : n === 'room' ? FB.r ||= fbRoom() : n === 'user' ? { can: async () => true } : null; } };

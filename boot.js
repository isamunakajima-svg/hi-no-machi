// ===== 起動：招待リンクを読み、自分のデータを確かめてから、ゲームを読みこむ =====
const BT = { save: 'chika3-v1', me: '', world: '', seen: '', at: 0, busy: false, err: false };
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const btKey = n => { const c = 'abcdefghjkmnpqrstuvwxyz23456789'; return Array.from(crypto.getRandomValues(new Uint8Array(n)), b => c[b % c.length]).join(''); }, btOk = (s, n) => typeof s === 'string' && s.length >= n && /^[a-z0-9]{1,60}$/.test(s);
// アプリとして入れる：iPhoneはアプリ用の保存場所が別なので、自分専用のアドレスのまま置いてもらう（manifestを付けると開始アドレスが置きかわり、データを引き継げない）
const btIOS = /iPhone|iPad/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1; let btAsk = null;
if (!btIOS) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'app.webmanifest'; document.head.append(l); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); btAsk = e; });
const btRef = () => FB.db.ref(`${FB.W}/saves/${BT.me}`);
(async () => {
  const h = new URLSearchParams(location.hash.slice(1)), w = h.get('w'), m = h.get('me'); if (btOk(w, 16)) lsSet('hi-w', w); BT.world = btOk(w, 16) ? w : lsGet('hi-w') || '';
  const own = lsGet('hi-me'); if (btOk(m, 24) && m !== own && (!own || !lsGet(BT.save) || confirm('このリンクは、別のキャラクターの物です。\nこの端末で、そのキャラクターに切り替えますか？\n（今のデータは控えに残ります）'))) { if (lsGet(BT.save)) lsSet('hi-old', JSON.stringify({ me: own, d: lsGet(BT.save) })); lsSet('hi-me', m); lsSet('hi-t', '0'); if (own) { try { localStorage.removeItem(BT.save); } catch (e) {} } }
  const ow = h.get('own'); if (btOk(ow, 16)) lsSet('hi-own', ow); // 作った人の鍵。アドレスからはすぐ消す
  BT.me = lsGet('hi-me') || btKey(26); lsSet('hi-me', BT.me); if (BT.world && !h.get('me')) history.replaceState(null, '', `#w=${BT.world}`); // ふだんのアドレスは招待リンクと同じ。自分専用の鍵は載せない
  FB.start(window.FB_CONFIG, BT.world); usStart();
  const limit = new Promise(r => setTimeout(r, 7000)); await Promise.race([limit, (async () => { if (!await FB.ready) return; try { const v = (await btRef().get()).val(); BT.checked = true; if (v && typeof v.d === 'string' && v.t > (+lsGet('hi-t') || 0) && v.d !== lsGet(BT.save)) { JSON.parse(v.d); lsSet(BT.save, v.d); lsSet('hi-t', String(v.t)); } } catch (e) { BT.err = true; } })()]);
  BT.seen = lsGet(BT.save) || ''; for (const f of window.GAME_FILES) { const s = document.createElement('script'); s.src = f; s.async = false; document.body.append(s); }
  setInterval(btSave, 5000); addEventListener('pagehide', () => btSave(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) btSave(true); });
})();
async function btSave(now) { // 変わったときだけ、30秒に1度、控えを送る
  const d = lsGet(BT.save); if (!d) return; if (d !== BT.seen) { BT.seen = d; BT.dirty = true; lsSet('hi-t', String(Date.now())); } if (!BT.dirty || BT.busy || !BT.checked || !now && Date.now() - BT.at < 30000 || d.length > 390000) return; if (!await FB.ready) return;
  BT.busy = true; BT.dirty = false; try { await btRef().set({ d, t: +lsGet('hi-t') || Date.now() }); BT.at = Date.now(); BT.err = false; } catch (e) { BT.dirty = true; BT.err = true; BT.at = Date.now(); } BT.busy = false;
}
const btLink = me => `${location.origin}${location.pathname}#w=${BT.world}${me ? `&me=${BT.me}` : ''}`;
async function btShare(url, text, b) { try { if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ title: '灯の街', text, url }); return; } await navigator.clipboard.writeText(url); b.textContent = 'コピーしました'; } catch (e) { if (e?.name !== 'AbortError') prompt('この文字をコピーしてください', url); } }
window.FBUI = { open() {
  const ios = btIOS, app = matchMedia('(display-mode: standalone)').matches || navigator.standalone, t = BT.at ? `${Math.max(1, Math.round((Date.now() - BT.at) / 60000))}分以内に保存済み` : BT.err ? '保存できていません。電波を確かめてください' : 'まもなく保存します';
  sheet(`${head('招待とデータ')}${US.own ? '<div class="card"><b>テストの記録</b><p>遊んだ時間、通信量、動きの軽さを、人ごとに見られます。この欄は、作った人にだけ見えます。</p><button data-us>記録を見る</button></div>' : ''}${BT.world ? `<div class="card"><b>家族や友だちを招く</b><p>リンクを開いた人が、同じ街に来られます。知っている人にだけ送ってください。</p><button data-fb="inv">招待リンクを送る</button></div><div class="card"><b>自分のデータ</b><p>${t}</p><p>${ios ? 'iPhoneは、しばらく開かないと記録を消すことがあります。下のボタンのあと、共有メニューから「ホーム画面に追加」を選ぶと安心です。' : '下のボタンのあと、ブラウザのメニューから「ホーム画面に追加」を選ぶと、いつでも続きから遊べます。'}</p>${app ? '' : `<button data-fb="home">${btAsk ? 'アプリとして入れる' : 'ホーム画面に置く準備をする'}</button>`}<button data-fb="mine">別の端末で続ける</button><p class="how">「別の端末で続ける」のリンクは、自分専用です。ほかの人に送ると、同じキャラクターになってしまいます。</p></div>` : '<p>今はひとりで遊んでいます。招待リンクから開くと、みんなの街に入れます。</p>'}${BT.world ? '<p class="how">いまはテスト中です。名前、遊んだ時間、通信量、端末の種類、動きの軽さ、エラーの内容が、ゲームを良くするために、作った人に届きます。</p>' : ''}${moveCard()}`);
} };
document.addEventListener('click', e => { const b = e.target.closest('[data-fbui],[data-fb]'); if (!b || b.disabled) return; const k = b.dataset.fb; if (b.dataset.fbui !== undefined) return FBUI.open(); if (k === 'inv') btShare(btLink(false), '「灯の街」で一緒に遊ぼう', b); if (k === 'mine') btShare(btLink(true), '灯の街（自分専用のリンク）', b); if (k === 'home' && btAsk) { btSave(true); const a = btAsk; btAsk = null; a.prompt(); return; } if (k === 'home') { btSave(true); history.replaceState(null, '', btLink(true)); b.textContent = '準備できました。メニューから追加してください'; b.disabled = true; } });

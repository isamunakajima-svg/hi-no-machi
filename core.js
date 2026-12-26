// ===== ゲームのルール（画面とは切り離してある）=====
const Core = (() => {
  const W = 34, H = 26, LAST = 20, HOARD = [3, 10, 20], DEEP = 100, SLABS = [2, 5, 8, 12, 16, 20]; // 宝のある階、石板のある階
  const eff = d => S?.deep ? 2.5 + d * .36 : d < 4 ? d : 3 + (d - 3) * .58, last = () => S?.deep ? DEEP : LAST; // 階の数字を「きびしさ」に直す。深い洞窟は、ゆるやかに長く続く
  const DIRS = [[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];
  const at = (x, y) => y * W + x;
  const rnd = n => Math.floor(Math.random() * n);
  const pick = a => a[rnd(a.length)];
  const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

  // c: 種類  food: 満腹度  pow: 攻撃力  def: 守り  w: 出やすさ  from: 何階から落ちているか  sk: 特別な力
  const ITEMS = {
    maru:    { n:'まるパン', c:'bread', food:50, w:5, d:'満腹度が50回復する。素朴でうまい。' },
    kinoko:  { n:'光るキノコパン', c:'bread', food:25, w:3, d:'満腹度25回復。この階の地図、道具、わなが全部見える。まぶしい光で、かげは眠り、化けた物は正体をあらわす。' },
    chikara: { n:'力こぶくるみパン', c:'bread', food:25, w:3, d:'満腹度25回復。40ターンの間、攻撃力が4上がる。' },
    brioche: { n:'ふわふわブリオッシュ', c:'bread', food:25, w:2, d:'満腹度25回復。HPが全部回復する。' },
    baguette:{ n:'コチコチバゲット', c:'weapon', pow:3, food:40, w:4, d:'攻撃力+3の武器。困ったら食べられる（満腹度40回復）。' },
    stick:   { n:'木のめん棒', c:'weapon', pow:2, w:5, d:'攻撃力+2の武器。手になじむ。' },
    peel:    { n:'窯の長ヘラ', c:'weapon', pow:3, sk:'reach', w:5, d:'攻撃力+3の武器。2マス先の敵にも届く。' },
    sword:   { n:'鉄の剣', c:'weapon', pow:6, w:3, d:'攻撃力+6の武器。鍛冶屋の自信作。' },
    kama:    { n:'三日月の鎌', c:'weapon', pow:5, sk:'wide', w:4, from:3, d:'攻撃力+5。正面と、その両どなりの敵をまとめて斬る。' },
    hammer:  { n:'石割りの大づち', c:'weapon', pow:8, sk:'stone', w:4, from:4, d:'攻撃力+8。石や土でできた敵には1.5倍きく。' },
    csword:  { n:'水晶の剣', c:'weapon', pow:11, sk:'crit', w:4, from:5, d:'攻撃力+11。5回に1回、2倍の一撃が出る。' },
    fsword:  { n:'火ふきの剣', c:'weapon', pow:14, sk:'fire', w:4, from:7, d:'攻撃力+14。ときどき火が噴き出して、追加で10ダメージ。' },
    msword:  { n:'月明かりの剣', c:'weapon', pow:19, sk:'sure', w:3, from:9, d:'攻撃力+19。決して空ぶりしない。' },
    lid:     { n:'鍋のふた', c:'shield', def:2, w:5, d:'守り+2の盾。台所から転がり落ちたらしい。' },
    wshield: { n:'木の盾', c:'shield', def:3, w:4, d:'守り+3の盾。軽くて扱いやすい。' },
    ishield: { n:'鉄の盾', c:'shield', def:5, w:3, from:2, d:'守り+5の盾。ずっしり頼もしい。' },
    shell:   { n:'甲羅の盾', c:'shield', def:6, sk:'trap', w:4, from:4, d:'守り+6。トゲ、落とし穴、さび水のわなが効かない。' },
    cshield: { n:'水晶の盾', c:'shield', def:9, w:4, from:5, d:'守り+9の盾。透きとおっていて、前がよく見える。' },
    mirror:  { n:'鏡の盾', c:'shield', def:10, sk:'mirror', w:4, from:7, d:'守り+10。受けたダメージの半分を、相手にはね返す。' },
    sunsh:   { n:'日だまりの盾', c:'shield', def:14, sk:'sun', w:3, from:9, d:'守り+14。体力が、いつもの3倍の速さで戻る。' },
    spear:   { n:'星くずの槍', c:'weapon', pow:22, sk:'reach', w:3, from:12, d:'攻撃力+22。2マス先の敵にも届く。' },
    dsword:  { n:'竜骨の大剣', c:'weapon', pow:27, sk:'crit', w:3, from:16, d:'攻撃力+27。5回に1回、2倍の一撃が出る。' },
    ysword:  { n:'夜明けの剣', c:'weapon', pow:34, sk:'drain', w:3, from:23, d:'攻撃力+34。あたえたダメージの一部で、体力が戻る。' },
    lsword:  { n:'灯守りの剣', c:'weapon', pow:42, sk:'sure', w:3, from:31, d:'攻撃力+42。決して空ぶりしない。' },
    scale:   { n:'竜うろこの盾', c:'shield', def:18, sk:'ward', w:3, from:14, d:'守り+18。火、氷、いかずちなど、離れた所からの力を半分にする。' },
    starsh:  { n:'星空の盾', c:'shield', def:22, sk:'calm', w:3, from:21, d:'守り+22。毒、混乱、しびれ、口封じにかからない。' },
    yshield: { n:'夜守りの盾', c:'shield', def:27, sk:'sun', w:3, from:29, d:'守り+27。体力が、いつもの3倍の速さで戻る。' },
    whet:    { n:'とぎ石', c:'tool', w:7, d:'装備している武器を+1する。まれに+3になる。' },
    oil:     { n:'みがき油', c:'tool', w:7, d:'装備している盾を+1する。まれに+3になる。' },
    moss:    { n:'さび苔', c:'tool', w:4, d:'使うと、装備している武器か盾が−1になってしまう。敵に投げると、力と守りが半分になる。' },
    fuse:    { n:'合わせ火', c:'tool', w:3, from:2, d:'装備している武器か盾に、同じ種類をもう1つ溶かしこむ。プラスの値と、特別な力を受け継ぐ。' },
    homef:   { n:'帰り火', c:'tool', w:3, from:4, d:'灯をともすと、どの階からでも、持ち物ごと街へ帰れる。' },
    star:    { n:'星の札', c:'tool', w:3, from:5, d:'見えている敵ぜんぶに、星を落とす。深い階ほど強い。' },
    ice:     { n:'氷の札', c:'tool', w:3, from:4, d:'見えている敵ぜんぶを、7ターンこおらせる。' },
    life:    { n:'命の灯', c:'tool', w:1.4, from:8, d:'持っているだけでよい。倒れたとき、1度だけ体力が全部戻る。' },
    yakuso:  { n:'薬草', c:'herb', w:11, d:'HPが18回復する。毒と混乱もなおる。' },
    taiyo:   { n:'太陽草', c:'herb', w:9, from:7, d:'HPが80回復して、最大HPが3増える。毒と混乱もなおる。' },
    nemuri:  { n:'眠り草', c:'herb', w:9, d:'敵に投げると10ターン眠らせる。自分で食べると自分が眠る。' },
    warp:    { n:'ワープ草', c:'herb', w:8, d:'食べると、この階のどこかへ飛ぶ。投げると敵を飛ばす。' },
    hi:      { n:'火ふき草', c:'herb', w:8, d:'食べると、向いている方向へ火をふく（16ダメージ）。投げても10ダメージ。' }
  };
  // 街で使う物資。持ち物の数には入らないが、倒れると失う
  const MATS = { amb:'こはく', wood:'木材', stone:'石材', crystal:'水晶', s_kinoko:'光るキノコの菌', s_nemuri:'眠り草の種', s_hi:'火ふき草の種' };
  const SEEDS = ['s_kinoko', 's_nemuri', 's_hi'];
  const MOBS = {
    slime: { n:'もちスライム', hp:7, atk:4, exp:3 },
    rat:   { n:'くすね小鬼', hp:7, atk:3, exp:4 },
    golem: { n:'石の番人', hp:24, atk:11, exp:14, slow:true, up:[6, 2.4, 3] },
    bat:   { n:'とび面', hp:14, atk:8, exp:9, flit:true, up:[4, 1.6, 3] },
    kage:  { n:'さまようかげ', hp:22, atk:11, exp:16, fast:true, up:[5, 2, 4] },
    beetle:{ n:'よろい土偶', hp:30, atk:16, exp:24, def:7, up:[6, 2.2, 5] },
    wisp:  { n:'火の玉', hp:28, atk:17, exp:28, breath:5, up:[6, 2.2, 6] },
    dragon:{ n:'地底の竜', hp:85, atk:27, exp:80, breath:4, up:[10, 3, 8] },
    slug:  { n:'さび粘菌', hp:20, atk:7, exp:12, up:[5, 1.6, 3] },
    monkey:{ n:'石なげ鬼', hp:22, atk:10, exp:18, stone:6, up:[5, 1.8, 4] },
    flute: { n:'笛ふき埴輪', hp:18, atk:6, exp:20, up:[4, 1.2, 5] },
    mimic: { n:'ものまね箱', hp:34, atk:15, exp:30, up:[7, 2.4, 4] },
    // ここから下は、階のきびしさに合わせて強さが決まる。g：[体力, 力, 経験値]の倍率
    mole:  { n:'つち鬼', g:[1, .9, 1], dbl:.3 },
    bee:   { n:'毒もや', g:[.6, .7, .9], flit:true, on:'poi' },
    boar:  { n:'石ぐるま', g:[1.2, 1.05, 1.1], charge:5 },
    leaf:  { n:'かくれ葉', g:[.8, 1.15, 1.1], inv:true },
    spore: { n:'ふらふらダケ', g:[.9, .7, .9], fixed:true, on:'conf', ray:[2, .4, .3, 'conf'] },
    frog:  { n:'ひきこみ泥', g:[1, .95, 1], pull:4 },
    snail: { n:'目ざめた化石', g:[1.2, 1, 1.2], slow:true, df:.5 },
    moth:  { n:'ふるい札', g:[.8, .7, 1], flit:true, on:'seal' },
    mother:{ n:'きのこの古母', g:[1.7, .7, 1.8], slow:true, spawn:'spore' },
    crab:  { n:'つるぎ食い', g:[1, 1, 1.1], df:.25, on:'disarm' },
    jelly: { n:'しびれアメーバ', g:[.8, .75, 1], flit:true, on:'stun' },
    puffer:{ n:'ふくれ泥', g:[.8, 1, 1.1], boom:1.7 },
    turtle:{ n:'いやし水がめ', g:[1.3, .7, 1.3], df:.35, slow:true, heal:true },
    eel:   { n:'いかずち銅鐸', g:[.95, .95, 1.2], ray:[6, .35, .7, 'bolt'] },
    hedge: { n:'とげ黒曜石', g:[1, .9, 1.1], counter:.3 },
    mantis:{ n:'二刀の骨武者', g:[.95, .95, 1.2], dbl:.45 },
    spider:{ n:'からまり糸玉', g:[.95, .9, 1.1], ray:[5, .3, 0, 'web'] },
    prism: { n:'ひかりの目', g:[.8, 1, 1.2], fixed:true, ray:[8, .5, .6, 'star'] },
    yuki:  { n:'つらら入道', g:[1.2, .95, 1.1], slow:true, ray:[6, .5, .6, 'ice'] },
    wolf:  { n:'こがらし小僧', g:[1, 1, 1.3], fast:true },
    pen:   { n:'すべる石棺', g:[.9, .9, 1.1], charge:6, on:'push' },
    sala:  { n:'火ふき土器', g:[1, 1, 1.2], fireb:true, ray:[4, .4, .7, 'fire'] },
    bomb:  { n:'パチパチ岩', g:[1.1, 1.05, 1.2], boom:2, slow:true },
    magma: { n:'とけ石スライム', g:[1.1, 1, 1], fireb:true, split:true },
    chick: { n:'よみがえり鬼火', g:[.8, .95, 1.3], fireb:true, revive:true, flit:true },
    cog:   { n:'はぐるま兵', g:[1.1, 1.05, 1.2], df:.4 },
    cannon:{ n:'からくり大砲', g:[1.1, 1.1, 1.3], fixed:true, ray:[9, .45, .8, 'shot'] },
    doll:  { n:'おどり埴輪', g:[.85, .85, 1.2], dbl:.25, on:'conf' },
    drum:  { n:'あばれ太鼓', g:[.9, .7, 1.4], drum:true },
    lantern:{ n:'灯くいちょうちん', g:[.85, .85, 1.1], flit:true, on:'hunger' },
    armor: { n:'からっぽの鎧', g:[1.1, 1.1, 1.4], df:.4, revive:true },
    ghost: { n:'壁ぬけおばけ', g:[.8, .95, 1.3], phase:true },
    cat:   { n:'こがね袋', g:[.8, .7, 1.2], fast:true, on:'amber' },
    book:  { n:'うたう本', g:[.8, .8, 1.3], on:'seal', ray:[4, .3, .2, 'seal'] },
    starl: { n:'まわる星盤', g:[1.05, 1, 1.4], fast:true, ray:[6, .2, .6, 'star'] },
    moon:  { n:'月の古鏡', g:[1, 1.05, 1.3], charge:5, on:'warp' },
    comet: { n:'ほうき星', g:[.9, 1.15, 1.4], charge:8, fireb:true },
    umbra: { n:'夜をまとう者', g:[1.4, 1.2, 1.8], on:'drain' },
    // 浅い階の、森の精
    acorn: { n:'どんぐりの精', g:[.75, .75, .8], charge:3 },
    sprout:{ n:'ふたばの精', g:[.7, .7, .75], gift:.45 },
    puff:  { n:'わたげの精', g:[.5, .6, .8], flit:true, on:'push' },
    dew:   { n:'つゆの精', g:[.7, .75, .9], ray:[4, .35, .6, 'dew'] },
    bell:  { n:'すずらんの精', g:[.7, .75, 1], on:'stun' },
    moss:  { n:'こけ玉の精', g:[1.1, .7, .9], regen:.08 },
    // 奥深くの、大きなもの
    oldtree:{ n:'うらみの古木', g:[1.8, 1.05, 2], big:1.4, slow:true, ray:[5, .35, 0, 'web'], spawn:'leaf' },
    giant: { n:'泥の大巨人', g:[2.1, 1.1, 2.4], big:1.45, slow:true, slam:[2, 1.3], pull:3 },
    idol:  { n:'四つ面の神像', g:[1.8, 1, 2.4], big:1.4, slow:true, df:.3, ray:[6, .35, .7, 'fire'], ray2:[6, .35, .7, 'bolt'] },
    gasha: { n:'がしゃ骨', g:[2, 1.1, 2.4], big:1.45, dbl:.35, slam:[1, 1.3] },
    maw:   { n:'底なしの口', g:[1.7, 1.15, 2.3], big:1.35, pull:5, on:'hunger', on2:'drain' },
    eyes:  { n:'千の目', g:[1.6, 1, 2.3], big:1.35, ray:[7, .3, .7, 'dark'], ray2:[5, .3, 0, 'conf'] }
  };
  // きびしい階（めやすは、洞窟の14階、底なしの洞窟の18階から）で増える、2つめの技
  const MORE = { golem:{ slam:[1, 1.2] }, bat:{ ray:[5, .3, .5, 'star'] }, kage:{ on2:'seal' }, beetle:{ slam:[1, 1.1] }, wisp:{ charge:4 }, dragon:{ slam:[1, 1.2] }, slug:{ on2:'poi' }, monkey:{ on2:'push' }, flute:{ ray2:[5, .25, .3, 'seal'] }, frog:{ on2:'conf' }, snail:{ charge:3 }, moth:{ ray2:[4, .3, 0, 'web'] }, mother:{ on2:'poi' }, crab:{ slam:[1, 1.1] }, jelly:{ ray:[4, .3, .5, 'bolt'] }, puffer:{ on2:'poi' }, turtle:{ ray:[4, .35, .6, 'ice'] }, eel:{ slam:[1, 1] }, hedge:{ ray:[5, .3, .6, 'thorn'] }, mantis:{ charge:4 }, spider:{ on2:'poi' }, prism:{ ray2:[6, .3, .5, 'conf'] }, yuki:{ slam:[2, 1] }, wolf:{ on2:'stun' }, pen:{ ray:[5, .3, .5, 'ice'] }, sala:{ counter:.25 }, bomb:{ ray:[4, .3, .5, 'fire'] }, magma:{ ray:[4, .3, .6, 'fire'] }, chick:{ ray:[4, .35, .6, 'fire'] }, cog:{ slam:[1, 1.2] }, cannon:{ on2:'push' }, doll:{ ray:[3, .3, 0, 'conf'] }, drum:{ slam:[2, .8] }, lantern:{ ray:[4, .3, .6, 'fire'] }, armor:{ charge:5 }, ghost:{ on2:'conf' }, cat:{ pull:3 }, book:{ ray2:[4, .3, .4, 'conf'] }, starl:{ on2:'stun' }, moon:{ ray:[6, .3, .6, 'star'] }, comet:{ ray:[5, .3, .6, 'fire'] }, umbra:{ ray:[5, .3, .5, 'dark'], pull:4 } };
  const ADV = Object.fromEntries(Object.keys(MORE).map(k => [k, { ...MOBS[k], ...MORE[k] }])), kd = m => m.adv && ADV[m.k] || MOBS[m.k];
  const TREASURES = ['古代麦の種', '光る窯石', '王さまのめん棒', '月色の酵母', '地底湖の塩', '水底の鐘', '眠る火種', 'はじまりの灯', // 0〜4は3階、5と6は10階、7は20階
    '根っこの冠', '笑うきのこ', '湖の真珠', '虹のプリズム', 'とけない雪', '火山の心臓', '止まらない時計', '沈んだ街の表札', '落ちてきた星', '夜明けの種']; // 8〜17は、底なしの洞窟の10階ごと
  // どの敵が、どこに出るか。m：洞窟の[最初の階, 最後の階, 出やすさ]　z：底なしの洞窟の[最初の層, 最後の層]（1層は10階）
  const WHERE = {
    slime:{ m:[4, 7, 2], z:[0, 1] }, rat:{ m:[4, 8, 2], z:[0, 1] }, golem:{ m:[4, 20, 1.3], z:[3, 6] }, bat:{ m:[4, 12, 2], z:[0, 3] }, kage:{ m:[5, 20, 2.4], z:[7, 9] }, beetle:{ m:[8, 20, 1.8], z:[3, 5] }, wisp:{ m:[11, 19, 2], z:[5, 7] }, dragon:{ m:[15, 20, 1.6], z:[5, 9] }, slug:{ m:[4, 12, 1.4], z:[1, 2] }, monkey:{ m:[5, 14, 1.6], z:[1, 3] }, flute:{ m:[7, 20, 1], z:[0, 8] },
    mole:{ m:[4, 8, 2.4], z:[0, 0] }, bee:{ m:[4, 9, 2], z:[0, 1] }, boar:{ m:[6, 11, 2], z:[0, 1] }, leaf:{ m:[5, 10, 1.8], z:[0, 1] }, spore:{ m:[6, 12, 1.4], z:[1, 1] }, frog:{ m:[8, 13, 2], z:[1, 2] }, snail:{ m:[8, 13, 1.6], z:[1, 2] }, moth:{ m:[9, 14, 1.4], z:[1, 1] }, mother:{ m:[10, 13, .8], z:[1, 1] },
    crab:{ m:[9, 14, 2], z:[2, 2] }, jelly:{ m:[9, 14, 1.8], z:[2, 2] }, puffer:{ m:[10, 15, 1.6], z:[2, 2] }, turtle:{ m:[11, 15, 1.2], z:[2, 2] }, eel:{ m:[11, 15, 1.4], z:[2, 2] }, spider:{ m:[8, 14, 1.6], z:[3, 4] }, hedge:{ m:[12, 17, 1.8], z:[3, 3] }, mantis:{ m:[13, 18, 2], z:[3, 4] }, prism:{ z:[3, 3] },
    yuki:{ z:[4, 4] }, wolf:{ m:[16, 19, 1.8], z:[4, 5] }, pen:{ z:[4, 4] }, sala:{ m:[13, 19, 2], z:[5, 5] }, bomb:{ m:[14, 19, 1.5], z:[5, 5] }, magma:{ m:[14, 19, 1.4], z:[5, 5] }, chick:{ z:[5, 6] }, cog:{ z:[6, 6] }, cannon:{ z:[6, 6] }, doll:{ z:[6, 7] }, drum:{ m:[14, 19, .9], z:[6, 6] },
    lantern:{ m:[16, 20, 1.6], z:[7, 7] }, armor:{ m:[17, 20, 1.8], z:[7, 9] }, ghost:{ m:[16, 20, 1.6], z:[7, 9] }, cat:{ m:[9, 17, 1], z:[7, 8] }, book:{ m:[17, 20, 1.1], z:[7, 7] }, starl:{ z:[8, 9] }, moon:{ z:[8, 8] }, comet:{ z:[8, 9] }, umbra:{ z:[9, 9] },
    acorn:{ m:[4, 5, 1], z:[0, 0] }, sprout:{ m:[4, 6, 1.4], z:[0, 0] }, puff:{ m:[4, 7, 1.8], z:[0, 0] }, dew:{ m:[4, 8, 2], z:[0, 1] }, bell:{ m:[4, 9, 2], z:[0, 1] }, moss:{ m:[4, 8, 1.8], z:[0, 1] },
    oldtree:{ m:[13, 18, .9], z:[3, 4] }, giant:{ m:[15, 20, .9], z:[4, 6] }, idol:{ z:[5, 8] }, gasha:{ m:[18, 20, .7], z:[6, 8] }, maw:{ z:[7, 9] }, eyes:{ z:[7, 9] }
  };
  const LORDS = [['mole', '根の国の大鬼'], ['mother', '森の大いなる母'], ['crab', '湖の大剣ぐい'], ['mantis', '百本刀の骨武者'], ['yuki', '万年氷の大入道'], ['dragon', '火口の古竜'], ['cog', '時計塔の番人'], ['armor', '名を忘れた騎士'], ['starl', '天をまわす大星盤'], ['umbra', 'いちばん長い夜']]; // 底なしの洞窟の、9のつく階にいる主
  const TRAPS = { pit:'落とし穴', sleep:'眠りガス', warp:'ワープの床', spike:'トゲ', rust:'さび水' };
  const lvNeed = l => Math.round(3.2 * (l - 1) * (l + 1) + 20 * Math.max(0, l - 30) ** 2); // レベルlに必要な経験値

  let S = null, ev = [];
  const log = (m, c) => ev.push({ t:'log', m, c });
  const F = () => S.floors[S.depth - 1];
  const uid = () => ++S.seq;
  const newItem = (k, b, g) => ({ id: uid(), k, b: !!b, ...(g ? { p: g.p || 0, s: g.s?.slice() } : {}) });
  const gear = it => ['weapon', 'shield'].includes(ITEMS[it.k]?.c), plusT = it => it.u ? '？' : it.p ? (it.p > 0 ? '+' : '−') + Math.abs(it.p) : ''; // u：装備するまで、プラスがわからない
  const name = it => MATS[it.k] || ITEMS[it.k].n + plusT(it);
  const mn = m => m.boss || MOBS[m.k].n;
  const found = (k, d) => { const it = newItem(k); if (gear(it)) { const r = Math.random(); it.p = r < .14 ? -1 - rnd(2) : r < .5 ? 0 : r < .8 ? 1 : r < .94 ? 2 : 3; if (it.p > 0) it.p += rnd(1 + (d / 3 | 0)); it.u = 1; } return it; };
  const has = (it, s) => !!it && (ITEMS[it.k].sk === s || !!it.s?.includes(s));

  let genD = 1;
  function randomKind(only) {
    const d = S ? genD : 1, w = k => { const K = ITEMS[k], f = K.from || 1; return d < f || only && K.c !== 'weapon' && K.c !== 'shield' ? 0 : K.pow || K.def ? K.w * (d - f > 4 ? .15 : d - f > 2 ? .5 : 1) : K.w; }; // 深い階では、弱い武器と盾は出にくくなる
    const ks = Object.keys(ITEMS); let r = Math.random() * ks.reduce((a, k) => a + w(k), 0);
    return ks.find(k => (r -= w(k)) < 0) || 'yakuso';
  }

  // ----- 階をつくる -----
  function gen(depth, opt) {
    const e = genD = eff(depth), deep = !!S?.deep, rest = deep && depth % 10 === 0, end = last();
    const t = Array(W * H).fill(0), rm = Array(W * H).fill(-1), cells = [];
    const order = [...Array(9).keys()].sort(() => Math.random() - .5), small = new Set(order.slice(0, 1 + rnd(3)));
    for (let c = 0; c < 9; c++) {
      const cx = c % 3, cy = (c / 3) | 0, s = small.has(c);
      const w = s ? 1 : 4 + rnd(5), h = s ? 1 : 3 + rnd(4);
      const r = { x: cx * 11 + 1 + rnd(10 - w), y: cy * 8 + 1 + rnd(8 - h), w, h, s };
      cells.push(r);
      for (let y = r.y; y < r.y + h; y++) for (let x = r.x; x < r.x + w; x++) { t[at(x, y)] = s ? 2 : 1; if (!s) rm[at(x, y)] = c; }
    }
    const dig = (x, y) => { if (!t[at(x, y)]) t[at(x, y)] = 2; };
    const join = (a, b, hor) => {
      const A = cells[a], B = cells[b];
      if (hor) {
        const x0 = A.x + A.w, x1 = B.x - 1, y0 = A.y + rnd(A.h), y1 = B.y + rnd(B.h), m = x0 + rnd(x1 - x0 + 1);
        for (let x = x0; x <= m; x++) dig(x, y0);
        for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) dig(m, y);
        for (let x = m; x <= x1; x++) dig(x, y1);
      } else {
        const y0 = A.y + A.h, y1 = B.y - 1, x0 = A.x + rnd(A.w), x1 = B.x + rnd(B.w), m = y0 + rnd(y1 - y0 + 1);
        for (let y = y0; y <= m; y++) dig(x0, y);
        for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) dig(x, m);
        for (let y = m; y <= y1; y++) dig(x1, y);
      }
    };
    const edges = [];
    for (let c = 0; c < 9; c++) { if (c % 3 < 2) edges.push([c, c + 1, true]); if (c < 6) edges.push([c, c + 3, false]); }
    const par = [...Array(9).keys()], root = i => par[i] === i ? i : root(par[i]);
    edges.sort(() => Math.random() - .5).forEach(([a, b, h]) => {
      if (root(a) !== root(b)) { par[root(a)] = root(b); join(a, b, h); } else if (Math.random() < .3) join(a, b, h);
    });
    if (depth > 1) cells.forEach((r, c) => { if (r.s || r.w < 6 || r.h < 5 || Math.random() < .4) return; const x0 = r.x + 2, y0 = r.y + 2, w = r.w - 4, h = r.h - 4; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) t[at(x0 + x, y0 + y)] = 3; }); // 部屋のまん中の水たまり。まわりは必ず歩ける
    const f = { t, rm, seen: Array(W * H).fill(0), items: [], mobs: [], traps: [], tre: null, up: null, down: null, spawn: 0 };
    const used = new Set();
    const spot = (not = -1, only = -1) => {
      for (;;) {
        const x = rnd(W), y = rnd(H), i = at(x, y);
        if (t[i] === 1 && !used.has(i) && rm[i] !== not && (only < 0 || rm[i] === only)) { used.add(i); return { x, y }; }
      }
    };
    f.up = spot();
    const start = rm[at(f.up.x, f.up.y)], d = flow(f, f.up);
    let far = -1, best = -1;
    cells.forEach((r, c) => { if (!r.s && c !== start) { const v = d[at(r.x, r.y)]; if (v > best) { best = v; far = c; } } });
    const goal = spot(-1, far);
    if (rest || !deep && HOARD.includes(depth)) f.tre = goal; if (depth < end) f.down = f.tre ? spot(start) : goal; if (rest) { f.calm = 1; f.rest = { ...spot(start), used: 0 }; }
    for (let i = 0; i < (depth < 4 ? 5 : 6); i++) f.items.push({ ...spot(), it: found(randomKind(), e) });
    if (depth > 1 && Math.random() < .55) f.items.push({ ...spot(), it: found(randomKind(true), e) });
    if (!deep && [6, 10, 13, 17].includes(depth) || deep && depth % 10 === 5) f.items.push({ ...spot(), it: newItem('homef') }); // 帰り道が長いので、必ず1つ落ちている
    if (deep ? depth % 3 : depth === 2 || depth > 3) f.items.push({ ...spot(), it: newItem('maru') }); // 確実に落ちている食べ物はここだけ
    for (const m of [['wood', 'wood', 'stone', pick(['wood', 'stone'])], ['stone', 'wood', 'crystal', pick(SEEDS)], ['crystal', 'crystal', 'stone', pick(SEEDS)]][Math.min(3, depth) - 1]) f.items.push({ ...spot(), it: newItem(m) });
    if (depth === 2 && opt.camp) f.camp = { ...spot(start), used: 0 }; // 工務店が建てた休憩所
    // 特別な部屋：同じ階に2つまで
    const free = cells.map((r, c) => c).filter(c => !cells[c].s && c !== start && c !== far && cells[c].w * cells[c].h >= 16).sort(() => Math.random() - .5), into = c => { for (let n = 0; n < 300; n++) { const r = cells[c], x = r.x + rnd(r.w), y = r.y + rnd(r.h), i = at(x, y); if (t[i] === 1 && !used.has(i)) { used.add(i); return { x, y }; } } return null; };
    if (depth > 1 && free.length && (opt.shop || rest || Math.random() < .2)) { const c = free.pop(), k = into(c); f.shop = { c, ...k }; for (let i = 0; i < 5; i++) { const q = into(c); if (!q) break; const it = i ? found(i < 3 ? pick(['whet', 'oil', 'yakuso', 'maru', 'warp', 'fuse', 'brioche']) : randomKind(true), e + 1) : newItem(depth > 3 ? 'homef' : 'brioche'); it.u = 0; if (it.p < 0) it.p = 0; f.items.push({ ...q, it, price: price(it) }); } }
    if (!deep && SLABS.includes(depth)) f.slab = spot(start); // 古い石板
    if (depth > 3 && free.length && (opt.altar || Math.random() < (deep ? .1 : .13))) { const q = into(free.pop()); if (q) f.altar = { ...q, used: 0 }; }
    if (depth > 2 && !rest && free.length && (opt.house || Math.random() < .13)) { const c = free.pop(); f.house = { c, on: 0 }; for (let i = 0; i < Math.min(8, 4 + (e >> 1)); i++) { const q = into(c); if (q) addMob(f, depth, q, true).hs = 1; } for (let i = 0; i < 6; i++) { const q = into(c); if (q) f.items.push({ ...q, it: found(randomKind(i < 2), e + 1) }); } }
    for (let i = 0; i < 2 + rnd(3); i++) f.items.push({ ...spot(), it: { ...newItem('amb'), n: 10 + rnd(12 + e * 9 | 0) + (e * 4 | 0) } });
    if (depth > 3 && !rest && Math.random() < Math.min(.5, .28 + e * .02)) { const m = addMob(f, depth, spot(start), true, 'mimic'); m.hide = pick(['whet', 'fuse', 'brioche', 'sword', 'cshield', 'homef']); }
    if (!rest) for (let i = 0; i < Math.min(9, 3 + depth); i++) {
      const p = spot(start), ks = [...(depth < end && !(deep && depth % 10 === 9) ? ['pit'] : []), 'sleep', 'warp', 'spike', ...(depth > 2 ? ['rust'] : [])];
      f.traps.push({ ...p, k: pick(ks), on: 0 });
    }
    if (!rest) for (let i = 0; i < Math.min(8, 3 + depth); i++) addMob(f, depth, spot(start), Math.random() < .45);
    const L = deep && depth % 10 === 9 ? LORDS[depth / 10 | 0] : !deep && depth === 19 ? ['dragon', '火守りの古竜'] : null; if (L) { const q = into(far) || spot(start), m = addMob(f, depth, q, true, L[0]); m.boss = L[1]; if (MORE[m.k]) m.adv = 1; m.hp = m.mhp = Math.round(m.hp * 2.6); m.atk = Math.round(m.atk * 1.15); }
    return f;
  }
  const price = it => { const K = ITEMS[it.k]; return Math.round((K.pow || K.def ? 30 + (K.pow || K.def) * 26 + Math.max(0, it.p || 0) * 40 : { maru: 40, brioche: 90, kinoko: 80, chikara: 90, yakuso: 45, nemuri: 50, warp: 70, hi: 60, whet: 120, oil: 120, moss: 40, fuse: 280, homef: 220 }[it.k] || 60) / 10) * 10; };
  function addMob(f, depth, p, nap, kind) {
    const r = Math.random();
    const deep = !!S?.deep, e = eff(depth), z = Math.min(9, (depth - 1) / 10 | 0), pool = l => { const t = l.reduce((a, [, w]) => a + w, 0); let q = r * t; return (l.find(([, w]) => (q -= w) < 0) || l[0])[0]; };
    const k = kind || (deep ? pool(Object.entries(WHERE).filter(([, w]) => z >= w.z[0] && z <= w.z[1]).map(([k, w]) => [k, k === 'flute' ? .6 : k === 'mother' ? .5 : MOBS[k].big ? .75 : w.z[0] === z ? 1.6 : 1])) : depth < 4 ? pool([[['slime', 4], ['sprout', 3], ['acorn', 2.5]], [['slime', 2.5], ['sprout', 1.5], ['acorn', 1.8], ['puff', 1.6], ['rat', 1.8], ['golem', 1]], [['slime', 1.3], ['puff', 1.5], ['dew', 1.8], ['moss', 1.4], ['rat', 1.6], ['bat', .7], ['slug', 1.1], ['golem', 1.3]]][depth - 1]) : pool(Object.entries(WHERE).filter(([, w]) => w.m && depth >= w.m[0] && depth <= w.m[1]).map(([k, w]) => [k, w.m[2]])));
    const K = MOBS[k], m = { id: uid(), k, x: p.x, y: p.y, hp: Math.round(K.g ? K.g[0] * (6 + e * 5.2) : K.hp + (K.up ? Math.max(0, e - K.up[2]) * K.up[0] : (e - 1) * 3)), def: Math.round(K.df ? K.df * (2 + e * 1.1) : K.def || 0), nap: !!nap, slp: 0, al: 0, loot: null };
    if (e >= 9 && MORE[k]) m.adv = 1; m.mhp = m.hp; m.atk = Math.round(K.g ? K.g[1] * (3 + e * 2.1) : K.atk + (K.up ? Math.max(0, e - K.up[2]) * K.up[1] : (e - 1) * (deep ? 1.8 : 1))); f.mobs.push(m); return m;
  }

  // ----- 位置と距離 -----
  const walk = (f, x, y) => x >= 0 && y >= 0 && x < W && y < H && f.t[at(x, y)] > 0 && f.t[at(x, y)] < 3; // 3：水や溶岩。歩けないが、向こうは見えるし、物も飛びこえる
  const over = (f, x, y, nx, ny) => { const o = (a, b) => a >= 0 && b >= 0 && a < W && b < H && f.t[at(a, b)] > 0; return o(nx, ny) && (x === nx || y === ny || (o(nx, y) && o(x, ny))); };
  const canStep = (f, x, y, nx, ny) => walk(f, nx, ny) && (x === nx || y === ny || (walk(f, nx, y) && walk(f, x, ny)));
  function flow(f, g) {
    const d = Array(W * H).fill(999), q = [[g.x, g.y]]; d[at(g.x, g.y)] = 0;
    for (let i = 0; i < q.length; i++) {
      const [x, y] = q[i], v = d[at(x, y)] + 1;
      for (const [dx, dy] of DIRS) if (canStep(f, x, y, x + dx, y + dy) && d[at(x + dx, y + dy)] > v) { d[at(x + dx, y + dy)] = v; q.push([x + dx, y + dy]); }
    }
    return d;
  }
  // 部屋の中は部屋全体、通路では1マス先まで見える
  function visible(f, p, x, y) {
    if (Math.max(Math.abs(x - p.x), Math.abs(y - p.y)) <= 1) return true;
    const r = f.rm[at(p.x, p.y)];
    if (r < 0) return false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (x + dx >= 0 && x + dx < W && y + dy >= 0 && y + dy < H && f.rm[at(x + dx, y + dy)] === r) return true;
    return false;
  }
  function look() {
    const f = F(), p = S.p;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (visible(f, p, x, y)) f.seen[at(x, y)] = 1;
  }
  const mobAt = (f, x, y) => f.mobs.find(m => m.x === x && m.y === y);
  function freeSpot(f, away) {
    for (let n = 0; n < 500; n++) {
      const x = rnd(W), y = rnd(H);
      if (f.t[at(x, y)] === 1 && !mobAt(f, x, y) && !(S.p.x === x && S.p.y === y) && (!away || (cheb({ x, y }, S.p) > 7 && !visible(f, S.p, x, y)))) return { x, y };
    }
    return null;
  }
  function dropItem(f, x, y, it) {
    const d = flow(f, { x, y }), c = [], ok = i => walk(f, i % W, (i / W) | 0);
    d.forEach((v, i) => { if (v < 6 && ok(i)) c.push([v, i]); }); if (!c.length) f.t.forEach((v, i) => { if (ok(i)) c.push([cheb({ x: i % W, y: (i / W) | 0 }, { x, y }), i]); }); // 水の上や壁の中なら、いちばん近い床へ
    c.sort((a, b) => a[0] - b[0]);
    const same = (o, i) => o && at(o.x, o.y) === i;
    const g = c.find(([, i]) => !f.items.some(o => same(o, i)) && !same(f.up, i) && !same(f.down, i) && !same(f.tre, i) && !same(f.camp, i) && !same(f.altar, i) && !same(f.slab, i) && !same(f.rest, i) && !same(f.shop, i) && !f.traps.some(o => o.on && same(o, i)));
    if (g) f.items.push({ x: g[1] % W, y: (g[1] / W) | 0, it });
  }

  // ----- 主人公 -----
  const weapon = () => S.p.inv.find(i => i.id === S.p.wep);
  const shield = () => S.p.inv.find(i => i.id === S.p.shd), guard = () => shield() ? Math.max(0, ITEMS[shield().k].def + (shield().p || 0)) : 0;
  const lose = it => { const p = S.p; p.inv = p.inv.filter(o => o !== it); if (p.wep === it.id) p.wep = null; if (p.shd === it.id) p.shd = null; };
  const pack = f => { if (Array.isArray(f.t)) { f.t = f.t.join(''); f.seen = f.seen.join(''); f.rm = f.rm.map(v => v + 1).join(''); } }, unpack = f => { if (typeof f.t === 'string') { f.t = [...f.t].map(Number); f.seen = [...f.seen].map(Number); f.rm = [...f.rm].map(v => v - 1); } }; // 離れた階は、小さくたたんでおく
  const enter = d => { const o = S.floors[S.depth - 1]; S.depth = d; if (S.floors[d - 1]) unpack(S.floors[d - 1]); else { S.floors[d - 1] = 0; S.floors[d - 1] = gen(d, S.opt || {}); } if (o && o !== S.floors[d - 1]) { if (S.deep) S.floors[S.floors.indexOf(o)] = 0; else pack(o); } };
  const attack = () => 3 + S.p.lv + (weapon() ? Math.max(0, ITEMS[weapon().k].pow + (weapon().p || 0)) : 0) + (S.p.buff > 0 ? 4 : 0);
  function hurt(n, cause, from) {
    const p = S.p; p.hp = Math.max(0, p.hp - n);
    ev.push({ t:'hit', id: 0, n, hp: p.hp, from });
    if (p.hp <= 0 && !S.over) { const l = p.inv.find(i => i.k === 'life'); if (l) { lose(l); p.hp = p.mhp; p.poi = p.conf = 0; ev.push({ t:'light' }, { t:'heal', n: p.mhp, hp: p.hp }); log('命の灯が燃えつきて、体力が全部戻った！', 'good'); return; } }
    if (p.hp <= 0 && !S.over) { S.over = { win: false, cause, depth: S.depth }; ev.push({ t:'over' }); }
  }
  function heal(n) { const p = S.p, v = Math.min(n, p.mhp - p.hp); p.hp += v; ev.push({ t:'heal', n: v, hp: p.hp }); return v; }
  function eat(n) { S.p.food = Math.min(100, S.p.food + n); }
  function damageMob(m, n, by) {
    const f = F(); if (m.hide) reveal(m); if (by === 'fire' && (m.k === 'wisp' || MOBS[m.k].fireb)) { m.hp = Math.min(m.mhp, m.hp + n); m.al = 12; m.nap = false; return log(`${mn(m)}は、火を吸って元気になった！`, 'bad'); } m.hp -= n; m.nap = false; m.slp = 0; m.al = 12;
    ev.push({ t:'hit', id: m.id, n });
    if (m.hp <= 0 && kd(m).revive && !m.rv) { m.rv = 1; m.hp = Math.ceil(m.mhp * .4); m.slp = 3; ev.push({ t:'zzz', id: m.id }); return log(`${mn(m)}は倒れたが、また起き上がろうとしている！`, 'bad'); }
    if (m.hp <= 0) {
      f.mobs = f.mobs.filter(o => o !== m); S.kills++;
      ev.push({ t:'die', id: m.id, k: m.k });
      log(`${mn(m)}を倒した${m.boss ? '！！' : ''}`, m.boss ? 'good' : ''); if (m.boss) { genD = eff(S.depth) + 3; dropItem(f, m.x, m.y, newItem('life')); dropItem(f, m.x, m.y, found(randomKind(true), genD)); dropItem(f, m.x, m.y, { ...newItem('amb'), n: Math.round(200 + eff(S.depth) * 40) }); } if (m.k === 'mimic') dropItem(f, m.x, m.y, (genD = eff(S.depth) + 2, found(randomKind(true), genD)));
      if (m.loot) { dropItem(f, m.x, m.y, m.loot); log(`盗まれた${name(m.loot)}を落とした`, 'good'); }
      if (MOBS[m.k].gift && Math.random() < MOBS[m.k].gift) dropItem(f, m.x, m.y, newItem(pick(['yakuso', 'yakuso', 'nemuri', 'hi', 'warp']))); else if (m.k === 'golem') { dropItem(f, m.x, m.y, newItem('stone')); if (Math.random() < .5) dropItem(f, m.x, m.y, newItem('crystal')); }
      else if (m.k === 'rat' && S.depth > 1 && Math.random() < .4) dropItem(f, m.x, m.y, newItem('crystal'));
      else if (Math.random() < (m.k === 'dragon' ? 1 : S.depth > 3 ? .16 : .12)) { genD = eff(S.depth); dropItem(f, m.x, m.y, found(randomKind(m.k === 'dragon'), genD)); }
      const p = S.p; const e = eff(S.depth), K = MOBS[m.k]; p.exp += Math.round((K.g ? K.g[2] * (6 + e * 3.2) : K.exp * (1 + Math.max(0, e - 3) * .12)) * (m.boss ? 6 : 1));
      while (p.exp >= lvNeed(p.lv + 1)) { p.lv++; p.mhp += 5; p.hp += 5; log(`レベル${p.lv}に上がった！`, 'good'); ev.push({ t:'lv', hp: p.hp }); }
    } else if ((m.k === 'slime' || MOBS[m.k].split) && !m.boss && by !== 'fire' && m.hp >= 2 && f.mobs.length < 12 && Math.random() < .28) {
      const c = DIRS.map(([dx, dy]) => [m.x + dx, m.y + dy]).filter(([x, y]) => canStep(f, m.x, m.y, x, y) && !mobAt(f, x, y) && !(S.p.x === x && S.p.y === y));
      if (c.length) {
        const [x, y] = pick(c), h = m.hp >> 1; m.hp -= h;
        f.mobs.push({ ...m, id: uid(), x, y, hp: h, loot: null });
        log(`${mn(m)}がちぎれて増えた！`, 'bad');
      }
    }
  }
  function reveal(m) { m.hide = null; m.nap = false; m.al = 15; ev.push({ t:'reveal', id: m.id }); log('道具じゃない！ ものまね箱だ！', 'bad'); }
  function swing(m) {
    ev.push({ t:'atk', id: 0, x: m.x, y: m.y });
    const w = weapon(); if (Math.random() < .07 && !has(w, 'sure') && !m.nap && !m.slp) { ev.push({ t:'miss', id: m.id }); log('空ぶり…'); return; }
    let n = attack() * (.85 + Math.random() * .3); if (has(w, 'stone') && (['golem', 'beetle', 'bomb', 'cog', 'cannon', 'snail', 'armor', 'magma', 'boar', 'hedge', 'sala', 'turtle', 'flute', 'doll', 'pen', 'idol'].includes(m.k))) n *= 1.5; if (has(w, 'crit') && Math.random() < .2) { n *= 2; log('水晶がきらめいた！ 2倍の一撃！', 'good'); }
    n -= m.def || 0; if (has(w, 'fire') && m.k !== 'wisp' && Math.random() < .3) { ev.push({ t:'fire', x: m.x, y: m.y, short: 1 }); n = Math.max(1, n) + 10; }
    n = Math.max(1, Math.round(n)); damageMob(m, n); if (has(w, 'drain') && S.p.hp < S.p.mhp) S.p.hp = Math.min(S.p.mhp, S.p.hp + Math.ceil(n * .12)); if (kd(m).counter && !S.over && m.hp > 0) { log('とがった石が、手にささった！', 'bad'); hurt(Math.max(1, Math.round(cut(m.atk) * kd(m).counter)), `${mn(m)}のトゲ`, m.id); }
  }
  function stepOn() {
    const f = F(), p = S.p;
    const k = f.items.findIndex(o => o.x === p.x && o.y === p.y);
    if (k >= 0 && f.items[k].price) log(`${name(f.items[k].it)}　${f.items[k].price}こはく。手持ちは${S.bag?.amb || 0}`);
    else if (k >= 0) {
      const o = f.items[k];
      if (MATS[o.it.k]) { f.items.splice(k, 1); S.bag = S.bag || {}; S.bag[o.it.k] = (S.bag[o.it.k] || 0) + (o.it.n || 1); ev.push({ t:'get' }); log(`${name(o.it)}を${o.it.n ? o.it.n + 'こ' : ''}手に入れた`, 'good'); }
      else if (p.inv.length >= 10) log(`持ち物がいっぱい。${name(o.it)}は拾えない`, 'bad');
      else { f.items.splice(k, 1); p.inv.push(o.it); ev.push({ t:'get' }); log(`${name(o.it)}を拾った`, 'good'); }
    }
    if (f.tre && f.tre.x === p.x && f.tre.y === p.y) {
      S.treasure = S.deep ? TREASURES[7 + S.depth / 10] : pick(S.depth === 3 ? TREASURES.slice(0, 5) : S.depth < 20 ? TREASURES.slice(5, 7) : TREASURES.slice(7, 8)); (S.tres = S.tres || []).push(S.treasure); f.tre = null; if (S.depth === last() || !S.deep && S.depth === 10) dropItem(f, p.x, p.y, newItem('homef')); ev.push({ t:'treasure' });
      log(`宝「${S.treasure}」を手に入れた！`, 'good'); if (!S.deep) { log('地下がざわめきはじめた…急いで街へ！', 'bad'); S.floors.forEach(g => { if (g) g.mobs.forEach(m => m.nap = false); }); }
    }
    if (f.slab && f.slab.x === p.x && f.slab.y === p.y) ev.push({ t:'slab', d: S.depth });
    if (f.rest && f.rest.x === p.x && f.rest.y === p.y) ev.push({ t:'rest' });
    if (f.altar && !f.altar.used && f.altar.x === p.x && f.altar.y === p.y) ev.push({ t:'altar' });
    if (f.camp && !f.camp.used && f.camp.x === p.x && f.camp.y === p.y) { f.camp.used = 1; heal(999); eat(20); log('休憩所でひと息ついた。体力が全部戻った', 'good'); }
    const tr = f.traps.find(o => o.x === p.x && o.y === p.y);
    if (tr) {
      const safe = has(shield(), 'trap');
      if (tr.on && Math.random() < .5) { log(`${TRAPS[tr.k]}は動かなかった`); return; }
      tr.on = 1; ev.push({ t:'trap', k: tr.k });
      if (tr.k === 'sleep') { log('眠りガスだ！…ぐう', 'bad'); p.slp = 4; }
      if (tr.k === 'spike') { if (safe) log('トゲを、甲羅の盾がはじいた', 'good'); else { log('トゲがささった！', 'bad'); hurt(3 + Math.round(eff(S.depth) * 1.2), 'トゲのわな'); } }
      if (tr.k === 'rust') { const s = shield(); if (safe) log('さび水を、甲羅の盾がはじいた', 'good'); else if (s && (s.p || 0) > -5) { s.p = (s.p || 0) - 1; log(`さび水だ！ 盾がさびて、${name(s)}になった`, 'bad'); } else log('さび水をかぶった。冷たい！'); }
      if (tr.k === 'warp') { log('足元が光って飛ばされた！'); warpMe(); }
      if (tr.k === 'pit') {
        log('落とし穴！ 下の階へ落ちた', 'bad'); enter(S.depth + 1); if (!safe) hurt(3, '落とし穴');
        const q = freeSpot(F()); p.x = q.x; p.y = q.y; ev.push({ t:'floor' }); return 'moved';
      }
    }
  }
  function warpMe() { const q = freeSpot(F()); if (q) { S.p.x = q.x; S.p.y = q.y; ev.push({ t:'warp', id: 0 }); } }

  function useTool(it, to) { // 強くする道具。使えないときは減らない
    const p = S.p, w = weapon(), s = shield(), up = g => { const n = Math.random() < .1 ? 3 : 1, o = name(g); g.p = Math.min(20, (g.p || 0) + n); lose(it); ev.push({ t:'lv', hp: p.hp, s: `+${n}` }); log(`${o}が、${name(g)}になった！`, 'good'); return true; };
    if (it.k === 'whet') return w ? up(w) : (log('武器を装備していないと使えない', 'bad'), false);
    if (it.k === 'oil') return s ? up(s) : (log('盾を装備していないと使えない', 'bad'), false);
    if (it.k === 'moss') { const g = w && s ? pick([w, s]) : w || s; if (!g) { log('装備がないので、何も起きそうにない'); return false; } g.p = Math.max(-5, (g.p || 0) - 1); lose(it); ev.push({ t:'trap', k:'rust' }); log(`さびてしまった… ${name(g)}`, 'bad'); return true; }
    if (it.k === 'fuse') { const x = p.inv.find(o => o.id === to), g = x && (ITEMS[x.k].c === 'shield' ? s : w); if (!x || !gear(x) || !g || g === x) return false; const n = Math.max(0, x.p || 0), sk = [...new Set([...(g.s || []), ...(x.s || []), ITEMS[x.k].sk].filter(q => q && q !== ITEMS[g.k].sk))].slice(-3), o = name(x); lose(x); lose(it); g.p = Math.min(20, (g.p || 0) + n); g.s = sk; ev.push({ t:'lv', hp: p.hp, s: '合成' }, { t:'fire', x: p.x, y: p.y, short: 1 }); log(`${o}を溶かしこんで、${name(g)}になった！`, 'good'); return true; }
    if (it.k === 'life') { log('持っているだけで、倒れたときに助けてくれる'); return false; }
    if (it.k === 'star' || it.k === 'ice') { const l = F().mobs.filter(m => !m.hide && visible(F(), p, m.x, m.y)); if (!l.length) { log('近くに敵がいない'); return false; } lose(it); ev.push({ t:'light' }); log(it.k === 'star' ? '星がふりそそいだ！' : 'あたりがこおりついた！', 'good'); for (const m of l) { ev.push({ t:'fire', x: m.x, y: m.y, short: 1, c: it.k }); if (it.k === 'ice') { m.slp = 7; m.nap = false; } else damageMob(m, Math.round(20 + eff(S.depth) * 5), 'star'); } return true; }
    if (it.k === 'homef') { lose(it); S.over = { win: true, depth: 0 }; log('帰り火が、街までの道を照らした', 'good'); ev.push({ t:'over' }); return true; }
    return false;
  }
  function useItem(it) {
    const p = S.p, K = ITEMS[it.k];
    lose(it); ev.push({ t:'eat' }, { t:'used', k: it.k });
    if (K.food) { eat(K.food); log(`${K.n}を食べた。満腹度${p.food}`, 'good'); } else log(`${K.n}を食べた`);
    if (it.k === 'baguette') log('歯がじんじんする');
    if (it.k === 'kinoko') { F().seen.fill(1); F().traps.forEach(t => t.on = 1); log('お腹が光って、この階が全部見えた！', 'good'); for (const m of F().mobs) { if (m.k === 'mimic' && m.hide) { m.hide = null; m.al = 0; ev.push({ t:'reveal', id: m.id }); } if (m.k === 'kage' && cheb(m, p) < 10) { m.slp = 15; m.nap = false; ev.push({ t:'zzz', id: m.id }); } } ev.push({ t:'light' }); }
    if (it.k === 'chikara') { p.buff = 40; log('力がわいてきた！', 'good'); }
    if (it.k === 'brioche') heal(999);
    if (it.k === 'yakuso') { heal(18); p.poi = p.conf = 0; }
    if (it.k === 'taiyo') { p.mhp += 3; heal(80); p.poi = p.conf = 0; }
    if (it.k === 'nemuri') { p.slp = 5; log('眠ってしまった…', 'bad'); }
    if (it.k === 'warp') warpMe();
    if (it.k === 'hi') {
      const [dx, dy] = DIRS[p.dir], f = F(); let x = p.x, y = p.y, n = 0; const hits = [];
      while (n < 8 && over(f, x, y, x + dx, y + dy)) { x += dx; y += dy; n++; const m = mobAt(f, x, y); if (m) hits.push(m); }
      ev.push({ t:'fire', x, y }); log('火をふいた！'); hits.forEach(m => damageMob(m, 16, 'fire'));
    }
  }
  function throwItem(it, d) {
    const p = S.p, f = F(), K = ITEMS[it.k], [dx, dy] = DIRS[d]; p.dir = d;
    lose(it);
    let x = p.x, y = p.y, m = null;
    for (let n = 0; n < 8 && over(f, x, y, x + dx, y + dy) && !m; n++) { x += dx; y += dy; m = mobAt(f, x, y); }
    ev.push({ t:'throw', k: it.k, x, y }, { t:'used', k: it.k }); log(`${name(it)}を投げた`);
    if (m && m.hide) reveal(m);
    if (m && m.k === 'monkey' && !m.nap && !m.slp && cheb(m, p) > 1) { ev.push({ t:'throw', k: it.k, sx: m.x, sy: m.y, x: p.x, y: p.y }); log('石なげ鬼が受け止めて、投げ返してきた！', 'bad'); hurt(cut(6 + eff(S.depth)), '投げ返された物', m.id); return dropItem(f, p.x, p.y, it); }
    if (!m) return dropItem(f, x, y, it);
    const mn = m.boss || MOBS[m.k].n;
    if (K.c === 'weapon') { dropItem(f, x, y, it); return damageMob(m, Math.max(1, 4 + K.pow + (it.p || 0))); }
    if (K.c === 'shield') { dropItem(f, x, y, it); return damageMob(m, 3); }
    if (it.k === 'moss') { m.atk = Math.ceil(m.atk / 2); m.def = 0; m.nap = false; ev.push({ t:'trap', k:'rust', x, y }); return log(`${mn}はさびついて、力と守りが半分になった`, 'good'); }
    if (K.c === 'tool') { log(`${mn}には、何も起きなかった`); return dropItem(f, x, y, it); }
    if (K.c === 'bread') {
      if (['golem', 'wisp', 'beetle', 'bomb', 'magma', 'cog', 'cannon', 'doll', 'armor', 'ghost', 'book', 'prism', 'comet', 'umbra', 'bat', 'flute', 'boar', 'snail', 'moth', 'turtle', 'eel', 'hedge', 'spider', 'pen', 'sala', 'chick', 'drum', 'starl', 'moon', 'moss', 'idol', 'gasha', 'eyes', 'oldtree'].includes(m.k)) { log(`${mn}はパンに興味がない`); return dropItem(f, x, y, it); }
      if (m.k === 'rat' && !m.loot) { m.loot = it; m.nap = false; return log(`${mn}はパンをくわえて逃げだした`); }
      m.slp = m.boss ? 3 : 8; m.nap = false; return log(`${mn}はパンを夢中で食べている`, 'good');
    }
    if (it.k === 'nemuri') { m.slp = m.boss ? 4 : 10; ev.push({ t:'zzz', id: m.id }); return log(`${mn}は眠った`, 'good'); }
    if (it.k === 'warp') { const q = freeSpot(f, true) || freeSpot(f); m.x = q.x; m.y = q.y; m.al = 0; ev.push({ t:'warp', id: m.id }); return log(`${mn}をどこかへ飛ばした`, 'good'); }
    if (it.k === 'hi') { ev.push({ t:'fire', x, y, short: 1 }); return damageMob(m, 10, 'fire'); }
    if (it.k === 'yakuso' || it.k === 'taiyo') { m.hp = m.mhp; m.nap = false; return log(`${mn}が元気になってしまった`, 'bad'); }
  }

  // ----- 敵の番 -----
  const cut = atk => Math.max(1, Math.round(atk * (.8 + Math.random() * .4) * .945 ** guard())); // 守り1ごとに、約5.5%ずつ軽くなる
  function mobTurn(m, dm, step) { // step：速い敵の、2回目の動き。近づくだけで、たたかない
    const f = F(), p = S.p, K = kd(m), d = cheb(m, p);
    if (m.hide) return; if (m.slp > 0) { m.slp--; return; }
    if (m.nap) { if (d <= 4 && Math.random() < .3) { m.nap = false; m.al = 8; } return; }
    if (m.bf > 0) m.bf--; if (K.slow && (m.tick = !m.tick)) return;
    const sees = visible(f, m, p.x, p.y);
    if (sees) m.al = 9; else if (m.al > 0) m.al--;
    const opts = DIRS.map(([dx, dy]) => ({ x: m.x + dx, y: m.y + dy })).filter(q => canStep(f, m.x, m.y, q.x, q.y) && !mobAt(f, q.x, q.y) && !(q.x === p.x && q.y === p.y));
    const go = (val) => { if (!opts.length) return; opts.sort((a, b) => val(a) - val(b)); const v = val(opts[0]), b = opts.filter(o => val(o) === v); const q = pick(b); m.x = q.x; m.y = q.y; };
    const NM = mn(m), pw = m.atk * (m.bf > 0 ? 1.3 : 1);
    if (K.regen && !step && m.hp < m.mhp && m.al > 0) m.hp = Math.min(m.mhp, m.hp + Math.ceil(m.mhp * K.regen));
    if (m.wd && !step) { m.wd = 0; const [q, w] = K.slam; ev.push({ t:'quake', id: m.id, x: m.x, y: m.y, r: q }); if (d <= q) { log(`${NM}の大技が当たった！`, 'bad'); hurt(cut(pw * w), `${NM}の大技`, m.id); if (!S.over && Math.random() < .5) touch(m, 'push'); } else log(`${NM}の大技をかわした！`, 'good'); return; }
    if (K.slam && !step && m.al > 0 && sees && d <= K.slam[0] && Math.random() < .28) { m.wd = 1; ev.push({ t:'fuse', id: m.id, w: 1 }); log(`${NM}が力をためている！ ${K.slam[0] + 1}歩はなれよう！`, 'bad'); return; }
    if (K.phase && m.al > 0 && !step) { const w = walk(f, m.x, m.y); if (!(w && d === 1 && canStep(f, m.x, m.y, p.x, p.y))) { const c = DIRS.map(([dx, dy]) => ({ x: m.x + dx, y: m.y + dy })).filter(q => q.x > 0 && q.y > 0 && q.x < W - 1 && q.y < H - 1 && !mobAt(f, q.x, q.y) && !(q.x === p.x && q.y === p.y)), v = q => cheb(q, p) + (walk(f, q.x, q.y) ? 0 : cheb(q, p) < 2 ? 1.5 : .1) + Math.random() * .05; if (c.length) { const q = c.sort((a, b) => v(a) - v(b))[0]; m.x = q.x; m.y = q.y; } return; } }
    if (m.loot) { if (Math.random() < .28) return; if (d < 12) go(q => -dm[at(q.x, q.y)]); return; }
    if (K.breath && !step && sees && m.al > 0 && d > 1 && d <= K.breath && Math.random() < .4) { // まっすぐ並ぶと火をはく
      const dx = p.x - m.x, dy = p.y - m.y; if (!dx || !dy || Math.abs(dx) === Math.abs(dy)) { let x = m.x, y = m.y, ok = true; while (ok && !(x === p.x && y === p.y)) { const nx = x + Math.sign(dx), ny = y + Math.sign(dy); ok = over(f, x, y, nx, ny); x = nx; y = ny; } if (ok) { ev.push({ t:'fire', id: m.id, sx: m.x, sy: m.y, x: p.x, y: p.y }); log(`${K.n}が火をはいた！`, 'bad'); hurt(cut(m.atk * .7), `${K.n}の火`, m.id); return; } }
    }
    if (m.k === 'flute' && !step && sees && m.al > 0) { // 弱いが、放っておくと仲間を呼ぶ
      if (Math.random() < .3) { const l = f.mobs.filter(o => o !== m && !o.hide && (o.nap || o.al < 5)).slice(0, 4); l.forEach(o => { o.nap = false; o.al = 25; }); ev.push({ t:'flute', id: m.id }); log(l.length ? 'ピーヒョロロ… 笛の音で、階じゅうの敵が目をさました！' : 'ピーヒョロロ… 笛の音がひびいた', 'bad'); return; }
      if (d < 4) { go(q => -dm[at(q.x, q.y)]); return; }
    }
    if (K.stone && !step && sees && m.al > 0 && d > 1 && d <= K.stone && Math.random() < .5) { // まっすぐ並ぶと石を投げる
      const dx = p.x - m.x, dy = p.y - m.y; if (!dx || !dy || Math.abs(dx) === Math.abs(dy)) { let x = m.x, y = m.y, ok = true; while (ok && !(x === p.x && y === p.y)) { const nx = x + Math.sign(dx), ny = y + Math.sign(dy); ok = over(f, x, y, nx, ny) && !(mobAt(f, nx, ny)); x = nx; y = ny; } if (ok) { ev.push({ t:'throw', k:'stone', sx: m.x, sy: m.y, x: p.x, y: p.y }); if (Math.random() < .2) { ev.push({ t:'miss', id: 0 }); return; } hurt(cut(m.atk * .6), `${K.n}の石`, m.id); return; } }
    }
    if (m.al > 0 && !step && sees) {
      const dx = p.x - m.x, dy = p.y - m.y, line = d > 1 && (!dx || !dy || Math.abs(dx) === Math.abs(dy)), sx = Math.sign(dx), sy = Math.sign(dy), clear = by => { let x = m.x, y = m.y; while (x + sx !== p.x || y + sy !== p.y) { if (!over(f, x, y, x + sx, y + sy) || by && (!canStep(f, x, y, x + sx, y + sy) || mobAt(f, x + sx, y + sy))) return null; x += sx; y += sy; } return (by ? canStep : over)(f, x, y, p.x, p.y) ? { x, y } : null; };
      for (const RY of [K.ray, K.ray2]) if (RY && line && d <= RY[0] && Math.random() < RY[1] && clear()) { const [, , q, c] = RY; ev.push({ t:'fire', id: m.id, sx: m.x, sy: m.y, x: p.x, y: p.y, c }); log(`${NM}${{ fire:'が火をはいた！', ice:'が氷を飛ばした！', bolt:'のいなずま！', star:'が光を放った！', shot:'の砲撃！', web:'が糸を飛ばした！', conf:'が胞子をまいた！', seal:'の声が、口にからみつく！', dew:'がしずくを飛ばした！', thorn:'がとげを飛ばした！', dark:'の目が、闇を放った！' }[c]}`, 'bad'); if (q) hurt(cut(pw * q * (has(shield(), 'ward') ? .5 : 1)), `${NM}の${{ fire:'火', ice:'氷', bolt:'いなずま', star:'光', shot:'砲撃', dew:'しずく', thorn:'とげ', dark:'闇' }[c] || '攻撃'}`, m.id); if (!S.over) touch(m, { ice: Math.random() < .3 && 'stun', bolt: Math.random() < .25 && 'stun', web:'web', conf:'conf', seal:'seal' }[c]); return; }
      if (K.pull && line && d <= K.pull && Math.random() < .5) { const q = { x: m.x + sx, y: m.y + sy }; if (clear(true) && !mobAt(f, q.x, q.y)) { p.x = q.x; p.y = q.y; ev.push({ t:'pull', id: m.id, x: p.x, y: p.y }); log(`${NM}の手に、引きよせられた！`, 'bad'); return; } }
      if (K.charge && line && d <= K.charge && Math.random() < .6) { const q = clear(true); if (q) { m.x = q.x; m.y = q.y; ev.push({ t:'dash', id: m.id, x: q.x, y: q.y }); log(`${NM}が突っこんできた！`, 'bad'); hurt(cut(pw * 1.2), `${NM}の体当たり`, m.id); if (!S.over) touch(m, K.on || 'push'); return; } }
      if (K.heal) { const o = f.mobs.filter(q => q !== m && cheb(q, m) < 6 && q.hp < q.mhp * .8)[0]; if (o && Math.random() < .6) { o.hp = Math.min(o.mhp, o.hp + Math.ceil(o.mhp * .3)); ev.push({ t:'mheal', id: o.id }); log(`${NM}が、${mn(o)}の傷をいやした`, 'bad'); return; } }
      if (K.drum && Math.random() < .35) { const l = f.mobs.filter(q => q !== m && cheb(q, m) < 7 && !(q.bf > 0)); if (l.length) { l.forEach(q => { q.bf = 8; q.nap = false; q.al = 12; }); ev.push({ t:'flute', id: m.id, d: 1 }); log('ドンドコドン！ 太鼓の音で、まわりの敵が力づいた！', 'bad'); return; } }
      if (K.spawn && f.mobs.length < 11 && Math.random() < .16) { const q = opts[0]; if (q) { const c = addMob(f, S.depth, q, false, K.spawn); c.hp = c.mhp = Math.ceil(c.hp * .6); c.al = 9; ev.push({ t:'mheal', id: m.id }); log(`${NM}から、${MOBS[K.spawn].n}が生まれた！`, 'bad'); return; } }
      if (K.boom && d === 1) { if (!m.fz) { m.fz = 1; ev.push({ t:'fuse', id: m.id }); log(`${NM}が、大きくふくらんだ！ 離れよう！`, 'bad'); return; } }
    }
    if (m.fz && !step) { ev.push({ t:'boom', id: m.id, x: m.x, y: m.y }, { t:'die', id: m.id, k: '' }); f.mobs = f.mobs.filter(o => o !== m); log(`${NM}がはじけた！`, 'bad'); for (const o of [...f.mobs]) if (cheb(o, m) < 2 && !o.hide) damageMob(o, Math.round(m.atk * 1.5), 'boom'); if (d < 2) hurt(cut(m.atk * K.boom), `${NM}の爆発`, m.id); return; }
    if (K.flit && Math.random() < .4) { if (opts.length) { const q = pick(opts); m.x = q.x; m.y = q.y; } return; }
    if (m.al > 0 && d === 1 && canStep(f, m.x, m.y, p.x, p.y)) {
      if (step) return;
      ev.push({ t:'atk', id: m.id, x: p.x, y: p.y });
      if (Math.random() < .1) { ev.push({ t:'miss', id: 0 }); return; }
      if (m.k === 'rat' && Math.random() < .4) {
        const c = p.inv.filter(i => i.id !== p.wep && i.id !== p.shd);
        if (c.length) { m.loot = pick(c); p.inv = p.inv.filter(i => i !== m.loot); ev.push({ t:'steal', id: m.id }); log(`${name(m.loot)}を盗まれた！ 倒せば取り返せる`, 'bad'); return; }
      }
      const n = cut(pw); hurt(n, NM, m.id); if (!S.over && K.on) touch(m, K.on, n); if (!S.over && K.on2) touch(m, K.on2, n); if (!S.over && K.dbl && Math.random() < K.dbl) { ev.push({ t:'atk', id: m.id, x: p.x, y: p.y }); log(`${NM}の、すばやい2回目！`, 'bad'); hurt(cut(pw * .8), NM, m.id); } if (m.k === 'slug' && !S.over && Math.random() < .5) { const s = shield(), g = s && weapon() ? pick([s, weapon()]) : s || weapon(); if (has(s, 'trap')) log('甲羅の盾が、ねばねばをはじいた', 'good'); else if (g && (g.p || 0) > -5) { g.p = (g.p || 0) - 1; ev.push({ t:'trap', k:'rust' }); log(`ねばねばで、${name(g)}にさびてしまった！`, 'bad'); } } if (has(shield(), 'mirror') && !S.over) { log('鏡の盾がはね返した！', 'good'); damageMob(m, Math.max(1, Math.round(n / 2))); }
      return;
    }
    if (K.fixed) return;
    if (m.al > 0) { const here = dm[at(m.x, m.y)]; const o = opts.filter(q => dm[at(q.x, q.y)] <= here); if (o.length) { opts.length = 0; opts.push(...o); go(q => dm[at(q.x, q.y)]); } return; }
    if (m.gx == null || (m.x === m.gx && m.y === m.gy) || Math.random() < .03) { const g = freeSpot(f); if (!g) return; m.gx = g.x; m.gy = g.y; }
    const w = flow(f, { x: m.gx, y: m.gy }); go(q => w[at(q.x, q.y)]);
  }
  function touch(m, k, n) { // たたかれたとき、おまけに起きること
    const p = S.p, f = F(); if (!k) return; if (['poi', 'conf', 'stun', 'seal', 'web'].includes(k) && has(shield(), 'calm')) { if (Math.random() < .5) log('星空の盾が、悪い力をはらった', 'good'); return; }
    const luck = q => Math.random() < q;
    if (k === 'poi' && luck(.45)) { p.poi = 12; log('毒がまわった！ じわじわ体力が減る。薬草でなおる', 'bad'); }
    if (k === 'conf' && luck(.45)) { p.conf = 6; log('頭がくらくらする！ 思った向きに歩けない', 'bad'); }
    if (k === 'stun' && luck(.35)) { p.slp = Math.max(p.slp, 1); p.why = 1; log('しびれて動けない！', 'bad'); }
    if (k === 'web' && p.slp < 1) { p.slp = 2; p.why = 1; log('糸がからんで動けない！', 'bad'); }
    if (k === 'seal' && luck(.45)) { p.seal = 8; log('口がむずむずする！ しばらく、食べたり札を使ったりできない', 'bad'); }
    if (k === 'hunger') { p.food = Math.max(0, p.food - 7); log('灯を食べられて、お腹がすいた', 'bad'); }
    if (k === 'drain') { m.hp = Math.min(m.mhp, m.hp + (n || 0)); ev.push({ t:'mheal', id: m.id }); }
    if (k === 'disarm' && p.wep && luck(.3)) { const w = weapon(); p.wep = null; log(`${name(w)}を、はじき落とされた！ 持ち物から装備しなおそう`, 'bad'); ev.push({ t:'steal', id: m.id }); }
    if (k === 'amber' && S.bag?.amb && luck(.7)) { const g = Math.ceil(S.bag.amb * .15); S.bag.amb -= g; if (!S.bag.amb) delete S.bag.amb; m.loot = { ...newItem('amb'), n: g }; ev.push({ t:'steal', id: m.id }); log(`こはくを${g}こ盗まれた！ 倒せば取り返せる`, 'bad'); }
    if (k === 'warp' && luck(.35)) { log('月の光に飛ばされた！', 'bad'); warpMe(); }
    if (k === 'push') { const dx = Math.sign(p.x - m.x), dy = Math.sign(p.y - m.y); let c = 0; while (c < 3 && canStep(f, p.x, p.y, p.x + dx, p.y + dy) && !mobAt(f, p.x + dx, p.y + dy)) { p.x += dx; p.y += dy; c++; } if (c) { ev.push({ t:'pull', id: 0, x: p.x, y: p.y }); log('はね飛ばされた！', 'bad'); } }
  }
  function endTurn() {
    const p = S.p;
    do {
      S.turn++;
      const f = F();
      if (S.turn % (S.depth < 4 && !S.deep ? 3 : 5) === 0) { if (p.food > 0) { p.food--; if (p.food === 20) log('お腹がすいてきた', 'bad'); if (p.food === 0) log('お腹がぺこぺこで倒れそうだ！', 'bad'); } }
      if (p.food === 0) hurt(1, '空腹'); else { p.reg = (p.reg || 0) + p.mhp / 130 * (has(shield(), 'sun') ? 3 : 1); while (p.reg >= 1) { p.reg--; if (p.hp < p.mhp) p.hp++; } }
      if (p.poi > 0) { p.poi--; if (p.poi % 2) { const n = Math.min(p.hp - 1, 1 + Math.round(p.mhp * .015)); if (n > 0) hurt(n, '毒'); } } if (p.conf > 0 && --p.conf === 0) log('頭がすっきりした'); if (p.seal > 0 && --p.seal === 0) log('口がきくようになった');
      if (p.buff > 0 && --p.buff === 0) log('くるみパンの力が切れた');
      if (S.over) break;
      const dm = flow(f, p);
      for (const m of [...f.mobs]) if (!S.over && f.mobs.includes(m)) { mobTurn(m, dm); if (MOBS[m.k].fast && !S.over && f.mobs.includes(m)) mobTurn(m, dm, true); }
      const rush = S.treasure && !S.deep; if (!f.calm && ++f.spawn >= (rush ? 16 : 45)) { f.spawn = 0; if (f.mobs.length < (rush ? 9 : 7)) { const q = freeSpot(f, true); if (q) addMob(f, S.depth, q).al = rush ? 30 : 0; } }
      if (p.slp > 0) { p.slp--; ev.push({ t:'zzz', id: 0, s: p.why ? '！？' : 0 }); ev.push({ t:'gap' }); }
      else { p.why = 0; break; }
    } while (!S.over);
    look(); rooms();
  }
  function rooms() { // 特別な部屋に入ったときのこと
    const f = F(), p = S.p, r = f.rm[at(p.x, p.y)]; if (S.over) return;
    if (f.house && !f.house.on && r === f.house.c) { f.house.on = 1; ev.push({ t:'alarm' }); log('しまった！ かげのすみかだ！', 'bad'); f.mobs.forEach(m => { if (m.hs) { m.nap = Math.random() < .35; m.al = 20; } }); }
    if (f.shop && r === f.shop.c !== !!f.shop.in) { f.shop.in = r === f.shop.c; if (f.shop.in) log(f.shop.met ? 'もぐら商人「また来たね。ゆっくり見てって」' : 'もぐら商人「おや、お客さん。洞窟で拾ったこはくで買えるよ。いらない物も買い取るよ」', 'good'); f.shop.met = 1; }
  }

  // ----- 行動。起きたことの一覧を返す -----
  function act(s, a) {
    S = s; ev = []; const p = S.p, f = F(); if (S.over) return ev;
    let spent = true;
    if (a.a === 'move') {
      if (p.conf > 0 && Math.random() < .45) a = { a:'move', d: rnd(8) };
      const [dx, dy] = DIRS[a.d], nx = p.x + dx, ny = p.y + dy; p.dir = a.d;
      const ok = canStep(f, p.x, p.y, nx, ny); let m = ok && mobAt(f, nx, ny);
      if (m && m.hide) { reveal(m); hurt(cut(m.atk), mn(m), m.id); if (!S.over) endTurn(); return ev; } // 道具だと思って踏みだすと、かまれる
      if (ok && !m && has(weapon(), 'reach') && canStep(f, nx, ny, nx + dx, ny + dy)) { m = mobAt(f, nx + dx, ny + dy); if (m && m.hide) m = null; }
      if (m) { swing(m); if (has(weapon(), 'wide')) for (const k of [1, 7]) { const [sx, sy] = DIRS[(a.d + k) % 8], o = canStep(f, p.x, p.y, p.x + sx, p.y + sy) && mobAt(f, p.x + sx, p.y + sy); if (o && o !== m) swing(o); } }
      else if (ok) { p.x = nx; p.y = ny; if (stepOn() === 'moved') { look(); return ev; } }
      else spent = false;
    } else if (a.a === 'use') {
      const it = p.inv.find(i => i.id === a.id); if (p.seal > 0) { log(`口がきかなくて、使えない（あと${p.seal}ターン）`, 'bad'); return ev; } if (ITEMS[it.k].c === 'tool') spent = useTool(it, a.to); else useItem(it);
    } else if (a.a === 'equip') {
      const it = p.inv.find(i => i.id === a.id); sl = ITEMS[it.k].c === 'shield' ? 'shd' : 'wep'; p[sl] = p[sl] === it.id ? null : it.id; const q = it.u; if (p[sl]) it.u = 0;
      log(p[sl] ? `${name(it)}を装備した${q ? it.p > 0 ? '。いい出来だ！' : it.p < 0 ? '。少し傷んでいる…' : '' : ''}` : `${name(it)}を外した`, q && it.p > 0 ? 'good' : ''); ev.push({ t:'get' });
    } else if (a.a === 'throw') {
      throwItem(p.inv.find(i => i.id === a.id), a.d);
    } else if (a.a === 'drop') {
      const it = p.inv.find(i => i.id === a.id); lose(it);
      dropItem(f, p.x, p.y, it); log(`${name(it)}を置いた`);
    } else if (a.a === 'buy') {
      const o = f.items.find(q => q.price && q.x === p.x && q.y === p.y); spent = false; if (!o) return ev; const g = S.bag?.amb || 0;
      if (g < o.price) log(`こはくが${o.price - g}足りない`, 'bad'); else if (p.inv.length >= 10) log('持ち物がいっぱいだ', 'bad'); else { S.bag.amb -= o.price; if (!S.bag.amb) delete S.bag.amb; f.items = f.items.filter(q => q !== o); p.inv.push(o.it); ev.push({ t:'get' }); log(`${name(o.it)}を買った。もぐら商人「まいど！」`, 'good'); }
    } else if (a.a === 'sell') {
      const it = p.inv.find(i => i.id === a.id); spent = false; if (!it || !f.shop?.in) return ev; const g = Math.round(price(it) * .4 / 5) * 5; lose(it); S.bag = S.bag || {}; S.bag.amb = (S.bag.amb || 0) + g; ev.push({ t:'get' }); log(`${name(it)}を${g}こはくで売った`, 'good');
    } else if (a.a === 'rest') {
      spent = false; if (!f.rest || f.rest.used) return ev; f.rest.used = 1; heal(9999); p.poi = p.conf = p.seal = 0; eat(50); log('踊り場の灯で、ゆっくり休んだ', 'good');
    } else if (a.a === 'bless') {
      spent = false; if (!f.altar || f.altar.used) return ev; f.altar.used = 1; ev.push({ t:'lv', hp: p.hp, s: '祝福' });
      if (a.n === 0) { p.mhp += 10; heal(999); log('沈んだ祠の灯が、体にしみこんだ。最大HPが10増えた', 'good'); }
      if (a.n === 1) { for (const g of [weapon(), shield()]) if (g) g.p = Math.min(20, (g.p || 0) + 2); log('武器と盾が、灯をまとって+2になった', 'good'); }
      if (a.n === 2) { f.seen.fill(1); f.traps.forEach(t => t.on = 1); dropItem(f, p.x, p.y, newItem('homef')); log('この階の道が、全部見えた。足元に帰り火がともっている', 'good'); }
    } else if (a.a === 'stairs') {
      const st = stairs(S); if (!st) return ev;
      if (st === 'home') { S.over = { win: true, depth: 0 }; ev.push({ t:'over' }); return ev; }
      enter(S.depth + (st === 'down' ? 1 : -1));
      const g = F(), q = st === 'down' ? g.up : g.down; const b = mobAt(g, q.x, q.y);
      p.x = q.x; p.y = q.y; if (b) { const z = freeSpot(g); b.x = z.x; b.y = z.y; }
      log(`地下${S.depth}階`); ev.push({ t:'floor' }); look(); return ev;
    }
    if (spent) endTurn();
    return ev;
  }
  function stairs(s) {
    const f = s.floors[s.depth - 1], p = s.p;
    if (f.up.x === p.x && f.up.y === p.y) return s.depth === 1 ? 'home' : s.deep ? null : 'up'; // 底なしの洞窟は、下りるだけの一本道
    if (f.down && f.down.x === p.x && f.down.y === p.y) return 'down';
    return null;
  }
  function start(pack, opt = {}) {
    S = { v: 1, seq: 0, depth: 1, turn: 0, kills: 0, treasure: null, bag: {}, over: null, floors: [], opt: { camp: opt.camp }, tres: [], p: null }; if (opt.deep) S.deep = 1; ev = [];
    enter(1); // 階は、初めて足を踏み入れたときに作る
    const inv = pack.map(k => typeof k === 'string' ? newItem(k, true) : newItem(k.k, true, k)), u = S.floors[0].up;
    S.p = { x: u.x, y: u.y, dir: 4, hp: 22 + (opt.hp || 0), mhp: 22 + (opt.hp || 0), lv: 1, exp: 0, food: 100, buff: 0, slp: 0, inv, wep: null, shd: null };
    const w = inv.find(i => ITEMS[i.k].c === 'weapon'); if (w) S.p.wep = w.id; const sd = inv.find(i => ITEMS[i.k].c === 'shield'); if (sd) S.p.shd = sd.id;
    look(); return S;
  }
  return { W, H, DIRS, ITEMS, MATS, TREASURES, MOBS, TRAPS, at, act, start, stairs, visible, canStep, walk, flow, cheb, lvNeed, LAST, DEEP, SLABS, MORE, WHERE, LORDS, eff: s => { S = s; return eff(s.depth); }, zone: s => s.deep ? Math.min(9, (s.depth - 1) / 10 | 0) : -1, mn, add: (s, k, p) => { S = s; return addMob(F(), s.depth, p, false, k); }, gear, name, has, price, guard: s => { S = s; return guard(); }, attack: s => { S = s; return attack(); } };
})();

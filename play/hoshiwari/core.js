// core.js : ほしわりの決まり。画面なしでも動く(試験と、つり合いの計算に使う)
(function (root) {
'use strict';
// 大わざ: ときどき仲間が1匹光る。つつくと出る。力は、みんなの何秒ぶんか
const SKILL = { kotsu: { x: 8, n: 12 }, don: { x: 9.5, n: 1 }, kira: { gain: 12 }, tsumu: { x: 8.5, n: 4 }, moku: { x: 8.5, n: 10 }, pachi: { crack: 4 }, fuu: { x: 9.5, n: 3 }, ruri: { all: 2, t: 9 } }, SKT = 46;
const VER = 2, tr = (t, ...a) => root.T ? root.T(t, ...a) : t.replace(/\{(\d)\}/g, (m, i) => a[i]);
// 仲間。n: 何番目の星にいるか, t: 何秒に1回働くか, pat: 割り方
const KID = {
  kotsu: { name: 'コツ', max: 5, n: 0, t: 1.0, base: .8, c0: 120, pat: 'peck', does: 'くちばしのかなづちで、コツコツ割る', col: '#ff8a5c' },
  don:   { name: 'ドン', max: 3, n: 2, t: 3.2, base: 8, c0: 1800, pat: 'stomp', does: 'おなかの太鼓で、大きくへこませる', col: '#c4845c' },
  kira:  { name: 'キラ', max: 3, n: 3, t: 0, base: 0, c0: 5200, pat: 'none', does: '結晶の光で、かけらをふやす', col: '#b274ce' },
  tsumu: { name: 'ツム', max: 4, n: 5, t: 2.4, base: 95, c0: 52000, pat: 'drill', does: 'くるくる回って、まっすぐ穴をあける', col: '#5868ac' },
  moku:  { name: 'モク', max: 3, n: 7, t: 4.2, base: 900, c0: 640000, pat: 'bolt', does: '小さな雷を、あちこちに落とす', col: '#f6cec4' },
  pachi: { name: 'パチ', max: 3, n: 8, t: 0, base: 0, c0: 1.8e6, pat: 'none', does: 'しっぽの灯で、光るひびを見つける', col: '#4aa49e' },
  fuu:   { name: 'フウ', max: 3, n: 10, t: 2.8, base: 2.6e4, c0: 2.2e7, pat: 'slash', does: '風にのって、すうっと切る', col: '#ff808a' },
  ruri:  { name: 'ルリ', max: 3, n: 12, t: 0, base: 0, c0: 2.4e8, pat: 'none', does: '片めがねで見ぬいて、みんなを強くする', col: '#405496' },
};
// 星の中の宝。村に置かれて、ずっと効く
const ITEM = { lamp: { name: '星の灯', n: 1, does: 'みんなの力 ×1.5', all: 1.5 }, tent: { name: 'しまのテント', n: 4, does: '仲間の力 ×2', kid: 2 }, mill: { name: '風車', n: 6, does: 'かけら ×2', val: 2 }, pond: { name: '月の泉', n: 9, does: '光るひびの力 ×2', crack: 2 }, bell: { name: '夕焼けの鐘', n: 11, does: 'タップの力 ×3', tap: 3 } };
// 星のかたち。1つおきに、とくべつな形の星が落ちてくる
const KIND = {
  star:   { name: 'ふつうの星', does: '' },
  heart:  { name: 'ハートの星', does: '仲間がはりきる。力 ×1.5', kid: 1.5 },
  moon:   { name: '三日月の星', does: '光るひびが1つ多く出る', crack: 1 },
  ring:   { name: 'わっかの星', does: 'かけら ×1.5', val: 1.5 },
  gem:    { name: '宝石の星', does: 'かたいけれど、かけら ×2.5', hp: 1.5, val: 2.5 },
  flower: { name: '花の星', does: 'タップの力 ×2', tap: 2 },
};
const KSEQ = ['heart', 'moon', 'ring', 'gem', 'flower'], kindOf = n => n >= 2 && n % 2 === 0 ? KSEQ[(n / 2 - 1) % 5] : 'star';
// 夜空。はじめての深さの星を割るたびに、空に1つ灯る。星座がそろうと、ずっと効く
const SKY = [['kotsu', 5, 3], ['don', 5, 3], ['kira', 6, 2], ['tsumu', 6, 3], ['moku', 6, 3], ['pachi', 7, 2], ['fuu', 7, 3], ['ruri', 8, 2]]; let acc = 0; for (const q of SKY) { q[3] = acc; acc += q[1]; } const SKYN = acc;
const KIDS = Object.keys(KID), ITEMS = Object.keys(ITEM), AT = {}; for (const k of KIDS) AT[KID[k].n] = k; for (const k of ITEMS) AT[ITEM[k].n] = k;
const UP = {
  hammer: { name: 'ハンマー', c0: 80, q: 1.22, at: 0 },
  bag:    { name: 'かけらのつぼ', c0: 500, q: 1.55, at: 1 },
  crack:  { name: 'ひびのめがね', c0: 2400, q: 2.1, at: 2 },
};
const UPS = Object.keys(UP), KQ = 1.21;
// 願い(星空にかえすともらえる)で覚えること。ずっと残る
const WISH = {
  strong: { name: 'まっすぐな力', more: 2.2, cost: [2, 5, 12, 28, 65, 150, 350, 800], d: l => tr('みんなの力 ×{0} → ×{1}', fmt(2 ** l), fmt(2 ** (l + 1))) },
  shard:  { name: 'きらめく砂', more: 2.6, cost: [2, 7, 24, 80, 260], d: l => tr('かけら ×{0} → ×{1}', fmt(2 ** l), fmt(2 ** (l + 1))) },
  start:  { name: '道具のしたく', cost: [3, 14, 60], d: l => tr('はじめから、仲間とハンマーがLv{0} → Lv{1}', l * 10 || 1, (l + 1) * 10) },
  helper: { name: '手ばやい買いもの', cost: [2, 9], d: l => tr('「自動」が {0}倍 → {1}倍 速くなる。まかせるのは、持っているかけらの {2}% → {3}% より安い物まで', [1, 3, 8][l], [1, 3, 8][l + 1], SHARE[l] * 100, SHARE[l + 1] * 100) },
  hold:   { name: '長いおるすばん', cost: [3, 9], d: l => tr('閉じている間も割れる時間 {0}時間 → {1}時間', [2, 6, 12][l], [2, 6, 12][l + 1]) },
  crack2: { name: 'ふたごのひび', cost: [5, 40], d: l => tr('光るひびが、いちどに {0}つ → {1}つ', 1 + l, 2 + l) },
};
// わかれ道: 深くもぐると出る二択。「自動」は選ばない。星空にかえすと、また選べる。旅の途中でも、星を1つ割るごとに1回だけ変えられる
const WAY = [[4, 'hand', 'pals'], [7, 'glow', 'burst'], [10, 'sand', 'comet'], [13, 'deep', 'rich']];
const WAYS = {
  hand:  { name: '手の道', pic: 'hammer', does: 'たたくたび、仲間みんなの0.15秒ぶんも割れる', tap: .15 },
  pals:  { name: '仲間の道', pic: 'kotsu', does: '仲間の力 ×1.8。見ているだけでも強い', kid: 1.8 },
  glow:  { name: 'ひびの道', pic: 'crack', does: '光るひびをたたくたび、仲間みんなの3秒ぶんも割れる', crack: 3 },
  burst: { name: 'わざの道', pic: 'don', does: '大わざが、半分の時間で光る。力は2.5倍', skill: 2.5 },
  sand:  { name: '砂の道', pic: 'bag', does: 'いつでも、かけら ×1.5', val: 1.5 },
  comet: { name: '流れ星の道', pic: 'star', does: '流れ星が、2倍よく来る', met: .5 },
  deep:  { name: 'ふかい道', pic: 'tsumu', does: '星がやわらかい。はやくもぐれるけれど、かけら ×0.75', hp: .6, val: .75 },
  rich:  { name: 'ゆたかな道', pic: 'box', does: '星がかたい。時間はかかるけれど、かけら ×3', hp: 1.6, val: 3 },
};
const SHARE = [.1, .2, .35];   // 「自動」にまかせるのは、持っているかけらの何割より安い物か
const TU = Object.assign({ A: 60, B: 7.2, C: 300, D: 4.1, WP: 1.5, WA: .06, B2: 5.4, F: 1.5, WX: 1.32 }, root.TUNE); const hp = n => TU.A * Math.pow(TU.B, Math.min(n, 12)) * Math.pow(TU.B2, Math.max(0, n - 12)) * Math.pow(TU.F, WAY.filter(w => n >= w[0]).length), worthOf = n => TU.C * Math.pow(TU.D, n);
const radius = n => Math.min(19, 11 + n * .6), dbl = l => l * Math.pow(2, Math.floor(l / 10));
const newState = () => ({ ver: VER, at: Date.now(), made: Date.now(), play: 0, n: 0, best: 0, shard: 0, run: 0, ever: 0, up: {}, lv: {}, has: {}, wish: 0, wishEver: 0, w: {}, runs: 0, star: { hp: 1, seed: 1 + (Math.random() * 1e6 | 0) }, auto: { on: false, kid: true, tool: true, own: 0 }, way: {}, wayOld: {}, wayN: -1, seen: {}, opt: {}, ex: { day: 0, n: 0, t: 0 }, stat: { taps: 0, buys: 0, stars: 0, crack: 0, combo: 0 } });
class Game {
  constructor(s) { this.s = s || newState(); this.ev = []; this.ver = 0; this.star = null; this.kt = {}; this.combo = 0; this.comboT = 0; this.fever = null; this.live = false; this.ready = null; this.skT = SKT * .6; this.next = 50; this.sync(); }
  sync() { this.H = hp(this.s.n) * (this.kind().hp || 1) * this.way('hp'); this.W = worthOf(this.s.n); this.ver++; }
  up(k) { return this.s.up[k] || 0; } lv(k) { return this.s.lv[k] || 0; } w(k) { return this.s.w[k] || 0; } has(k) { return !!this.s.has[k]; }
  kind() { return KIND[kindOf(this.s.n)]; }
  // わかれ道。way(効き目の名前) はかけ算の数(なければ1)、way(名前, 0) は足し算の数
  way(e, d) { for (const i in this.s.way) { const v = WAYS[this.s.way[i]][e]; if (v) return v; } return d === undefined ? 1 : d; }
  fork() { for (let i = 0; i < WAY.length; i++) if (this.s.n >= WAY[i][0] && !this.s.way[i]) return i; return -1; }   // まだ選んでいない、いちばん手前のわかれ道
  canTurn() { return this.s.wayN !== this.s.stat.stars; }
  choose(i, k) { const s = this.s, W = WAY[i]; if (!W || !W.includes(k, 1) || s.n < W[0] && !s.way[i] || s.way[i] === k) return false; if (s.way[i]) { if (!this.canTurn()) return false; s.wayN = s.stat.stars; } s.way[i] = k; this.skT = Math.min(this.skT, this.skP()); this.next = Math.min(this.next, 130 * this.way('met')); this.sync(); return true; }
  skP() { return SKT * (this.way('skill', 0) ? .5 : 1); }
  sky(k) { const q = SKY.find(q => q[0] === k); return this.s.best >= q[3] + q[1] ? q[2] : 1; }
  // ---- 強さ ----
  all() { let m = Math.pow(2, this.w('strong')) * (1 + TU.WA * this.s.wishEver); if (this.has('lamp')) m *= ITEM.lamp.all; m *= 1 + .25 * this.lv('ruri') * this.sky('ruri'); return m; }
  tapP() { return (1 + this.up('hammer')) * Math.pow(2, Math.floor(this.up('hammer') / 10)) * this.all() * (this.has('bell') ? ITEM.bell.tap : 1) * (this.kind().tap || 1); }
  kidP(k) { const K = KID[k]; return K.t ? K.base * dbl(this.lv(k)) * this.all() * (this.has('tent') ? ITEM.tent.kid : 1) * this.way('kid') * this.sky(k) * (this.kind().kid || 1) : 0; }   // 1秒あたり
  count(k) { return this.has(k) ? Math.min(KID[k].max, 1 + Math.floor(this.lv(k) / 10)) : 0; }   // 村に見えている数。10レベルごとに1匹ふえる
  dps() { let d = 0; for (const k of KIDS) if (this.has(k)) d += this.kidP(k); return d; }
  val() { return (1 + .4 * this.up('bag')) * Math.pow(2, this.w('shard')) * (this.has('mill') ? ITEM.mill.val : 1) * (1 + .2 * this.lv('kira') * this.sky('kira')) * (this.kind().val || 1) * this.way('val'); }
  crackX() { return (4 + this.up('crack')) * (this.has('pond') ? ITEM.pond.crack : 1) * (1 + .12 * this.lv('pachi') * this.sky('pachi')); }
  crackN() { return this.s.seen.crack || this.s.n >= 1 || this.s.runs ? 1 + this.w('crack2') + (this.kind().crack || 0) : 0; }
  mul() { return (this.fever ? this.fever.x : 1) * (this.s.ex.t > 0 ? 2 : 1); }
  // ---- 買う ----
  cost(k) { return UP[k] ? Math.ceil(UP[k].c0 * Math.pow(UP[k].q, this.up(k))) : Math.ceil(KID[k].c0 * Math.pow(KQ, this.lv(k) - 1)); }
  can(k) { return UP[k] ? this.s.stat.stars >= UP[k].at || this.s.n >= UP[k].at || this.s.runs > 0 : this.has(k); }
  list() { return UPS.concat(KIDS).filter(k => this.can(k)); }
  buy(k) { const c = this.cost(k); if (!this.can(k) || this.s.shard < c) return false; this.s.shard -= c; if (UP[k]) this.s.up[k] = this.up(k) + 1; else this.s.lv[k] = this.lv(k) + 1; this.s.stat.buys++; this.s.seen['b_' + k] = 1; this.ver++; return true; }
  // まとめ買い。mode: 1, 10, 'max' → 買う数と値段。足りなければ、10は10個ぶん、maxは1個ぶんの値段を見せる
  bulk(k, mode) { const c = this.cost(k), q = UP[k] ? UP[k].q : KQ, sum = n => { let t = 0, l = UP[k] ? this.up(k) : this.lv(k) - 1; const c0 = UP[k] ? UP[k].c0 : KID[k].c0; for (let i = 0; i < n; i++) t += Math.ceil(c0 * Math.pow(q, l + i)); return t; }; if (mode === 1 || !mode) return { n: 1, c }; if (mode === 10) { const n = 10 - (UP[k] ? this.up(k) : this.lv(k)) % 10; return { n, c: sum(n) }; } let n = Math.max(1, Math.floor(Math.log(this.s.shard * (q - 1) / c + 1) / Math.log(q))); n = Math.min(500, n); while (n > 1 && sum(n) > this.s.shard) n--; return { n, c: sum(n) }; }
  buyN(k, mode) { const b = this.bulk(k, mode); if (this.s.shard < b.c) return 0; let i = 0; while (i < b.n && this.buy(k)) i++; return i; }
  // 買うとどう変わるか: [前, 後] と、かけらの入りの増え方
  view(k) { const g = this; if (k === 'hammer') return [tr('タップ'), () => g.tapP()]; if (k === 'bag' || k === 'kira') return [tr('かけら'), () => g.val(), '×']; if (k === 'crack' || k === 'pachi') return [tr('光るひびの力'), () => g.crackX(), '×']; if (k === 'ruri') return [tr('みんなの力'), () => g.all(), '×']; return [tr('毎秒'), () => g.kidP(k)]; }
  income() { const p = this.dps() * (1 + this.way('tap', 0) * 1.6 + this.way('crack', 0) * .15) + this.tapP() * 1.6 * (1 + (this.crackN() ? .12 * (this.crackX() - 1) : 0)); return p * this.W / this.H * this.val(); }   // 毎秒およそ1.6回のタップとして
  plan(k, n) { n = n || 1; const id = k + n; const c = this.plans && this.plans.v === this.ver ? this.plans : (this.plans = { v: this.ver, i: this.income() }); if (c[id]) return c[id]; const [l, f, x] = this.view(k), o = UP[k] ? this.s.up : this.s.lv, a = f(), v = o[k]; o[k] = (v || 0) + n; const b = f(), i = this.income(); if (v === undefined) delete o[k]; else o[k] = v; return c[id] = { label: l, a, b, x: x || '', gain: i - c.i }; }
  best(ok) { let b = null, bv = Infinity; const inc = this.income(); for (const k of this.list()) { if (ok && !ok(k)) continue; const c = this.cost(k), g = this.plan(k).gain; if (!(g > 0)) continue; const v = c / g + Math.max(0, c - this.s.shard) / inc * 2; if (v < bv) { bv = v; b = k; } } return b; }
  // 「自動」は雑用だけ: 一度は自分で買ったことのある物を、持っているかけらに比べて安いときだけ買う。大きな買いものと、はじめての物と、わかれ道は、人が選ぶ
  share() { return SHARE[this.w('helper')] || SHARE[SHARE.length - 1]; }
  autoCan(k, x) { const s = this.s; return !!((UP[k] ? s.auto.tool : s.auto.kid) && s.seen['b_' + k] && this.cost(k) <= s.shard * this.share() * (x || 1)); }
  picks() { const s = this.s; return s.auto.on && this.autoOk() ? this.list().filter(k => this.cost(k) <= s.shard && !this.autoCan(k, 1.6)) : []; }   // いま買えて、自動が買わない物(もうすぐ自動が買う物は、よばない)
  autoStep(dt) { const s = this.s; if (!s.auto.on || !this.autoOk()) return 0; this.at = (this.at || 0) - dt; if (this.at > 0) return 0; const sp = [1, 3, 8][this.w('helper')] || 8, k = this.want = this.best(k => this.autoCan(k)); if (!k) { this.at = .15; return 0; } this.at = 1 / sp; let n = 0; do { if (!this.buy(k)) break; n++; } while (n < 5 * sp && this.cost(k) < s.shard * .02); if (n) this.ev.push(['auto', k, n]); return n; }
  autoOk() { return this.s.runs > 0 || !!this.s.auto.own; }   // はじめて星空にかえした、ごほうび。own: 0.5までに使えていた人は、そのまま
  // ---- 割る ----
  what() { const k = AT[this.s.n]; return k && !this.has(k) ? k : null; }      // いまの星の中身。もう会った子なら、ごほうびの箱
  // 力 p を星に当てる。戻り値はへった割合
  damage(p) { const s = this.s, f = Math.min(s.star.hp, p * this.mul() / this.H); s.star.hp -= f; if (s.star.hp < 1e-9) s.star.hp = 0; return f; }
  earn(f) { const v = f * this.W * this.val() * this.mul(); this.gain(v); return v; }
  gain(v) { const s = this.s; s.shard += v; s.run += v; s.ever += v; }
  tap(crack) { const s = this.s; s.stat.taps++; this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 1.3; s.stat.combo = Math.max(s.stat.combo, this.combo); const cm = 1 + Math.min(1, Math.floor(this.combo / 10) * .1); if (crack) s.stat.crack++; this.skT -= crack ? 1.5 : .3; const p = this.tapP() * cm * (crack ? this.crackX() : 1) + this.dps() * cm * (this.way('tap', 0) + (crack ? this.way('crack', 0) : 0)); const f = this.damage(p); return { f, v: this.earn(f), cm }; }
  over() { return this.s.star.hp <= .06; }
  // 星が割れた。中身が仲間か宝になる
  crackOpen() { const s = this.s, rest = s.star.hp; s.star.hp = 0; this.earn(rest); const k = this.what(); let bonus = 0; if (k) { s.has[k] = 1; if (KID[k]) s.lv[k] = Math.max(this.lv(k), 1, this.w('start') * 10); } else { bonus = this.W * this.val() * .6; this.gain(bonus); } s.stat.stars++; const kd = kindOf(s.n), fresh = s.n + 1 > s.best, shape = s.seen['k_' + kd] = (s.seen['k_' + kd] || 0) + 1; s.n++; s.best = Math.max(s.best, s.n); const con = fresh ? SKY.find(q => q[3] + q[1] === s.best) : null; s.star = { hp: 1, seed: 1 + (Math.random() * 1e6 | 0) }; this.sync(); return { k, bonus, fresh, con: con && con[0], shape }; }
  step(dt) { // 働く仲間の順番。ev に ['work', だれ, 力] を積む
    const s = this.s; s.play += dt; if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) { this.comboT = 0; if (this.combo >= 10) this.ev.push(['combo0', this.combo]); this.combo = 0; } } if (s.ex.t > 0) s.ex.t = Math.max(0, s.ex.t - dt); if (this.fever) { this.fever.t -= dt; if (this.fever.t <= 0) { this.fever = null; this.ev.push(['fever0']); } }
    if (this.hold > 0) this.hold -= dt; else for (const k of KIDS) { const K = KID[k]; if (!K.t || !this.has(k)) continue; this.kt[k] = (this.kt[k] === undefined ? K.t * .6 : this.kt[k]) - dt; if (this.kt[k] <= 0) { const T = K.t / this.count(k); this.kt[k] += T; if (this.kt[k] < 0) this.kt[k] = 0; this.ev.push(['work', k, this.kidP(k) * T]); } }
    if (this.live && !this.ready && !(this.hold > 0) && (s.n >= 2 || s.runs) && this.has('kotsu')) { this.skT -= dt; if (this.skT <= 0) { const L = KIDS.filter(k => this.has(k)), M = L.length > 1 ? L.filter(k => k !== this.lastSk) : L; this.ready = M[Math.floor(Math.random() * M.length)]; this.ev.push(['ready', this.ready]); } }
    this.autoStep(dt); if (this.live) { this.next -= dt; if (this.next <= 0 && !this.meteor) { this.next = (70 + Math.random() * 60) * this.way('met'); this.meteor = { t: 9 }; this.ev.push(['meteor']); } if (this.meteor) { this.meteor.t -= dt; if (this.meteor.t <= 0) { this.meteor = null; this.ev.push(['meteor0']); } } }
  }
  // 光った仲間の大わざを使う。{k, pw: 1発の力, n: 何発, v: すぐもらえるかけら}
  skill() { const k = this.ready; if (!k || !this.has(k)) { this.ready = null; return null; } const K = SKILL[k], s = this.s, X = this.way('skill'), o = { k, n: K.n || 0, pw: 0, v: 0, crack: K.crack ? K.crack + (X > 1 ? 3 : 0) : 0 }; this.ready = null; this.lastSk = k; this.skT = this.skP(); s.stat.skill = (s.stat.skill || 0) + 1; if (K.x) o.pw = (this.dps() + this.tapP() * 1.6) * K.x * X / K.n; if (K.gain) { o.v = Math.max(20, this.income() * K.gain * X) * this.mul(); this.gain(o.v); } if (K.all) this.boost(K.all, K.t * (X > 1 ? 2 : 1)); return o; }
  boost(x, t) { const f = this.fever; this.fever = f ? { x: Math.max(f.x, x), t: Math.min(40, f.t + t * (x < f.x ? .5 : 1)) } : { x, t }; }
  catchMeteor() { if (!this.meteor) return 0; this.meteor = null; this.boost(3, 15); const v = Math.max(100, this.income() * 20); this.gain(v); return v; }
  // 閉じていた間。星をいくつも割り進める(仲間の力だけ)
  away(sec, min) { const s = this.s, lim = [2, 6, 12][this.w('hold')] * 3600; let t = Math.min(sec, lim); const d = this.dps() * .6; const out = { sec: t, v: 0, stars: 0, got: [] }; if (!(d > 0) || t < (min === undefined ? 60 : min)) return out; const v0 = s.ever; let g = 0; while (t > 0 && g++ < 60) { const need = Math.max(0, s.star.hp - .06) * this.H / d; if (need > t || this.what()) { const f = Math.min(Math.max(0, s.star.hp - .10), t * d / this.H); s.star.hp -= f; this.earn(f); break; } this.earn(s.star.hp - .06); s.star.hp = .06; t -= need; const r = this.crackOpen(); out.stars++; if (r.k) out.got.push(r.k); } out.v = s.ever - v0; this.ver++; return out; }   // まだ会っていない子の星は、起きる所を見のがさないよう、割る手前で待つ
  // ---- 星空にかえす ----
  wishGain() { const m = this.s.n - 8; return m < 1 ? 0 : Math.floor(Math.pow(m, TU.WP) * 1.5 * Math.pow(TU.WX, Math.max(0, m - 4))); }
  back() { const g = this.wishGain(); if (!g) return 0; const s = this.s; s.wish += g; s.wishEver += g; s.runs++; s.n = 0; s.shard = 0; s.run = 0; s.wayOld = s.way; s.way = {}; s.wayN = -1; s.star = { hp: 1, seed: 1 + (Math.random() * 1e6 | 0) }; this.fresh(); return g; }
  fresh() { const s = this.s, l = this.w('start') * 10; s.up = l ? { hammer: l } : {}; for (const k of KIDS) if (this.has(k)) s.lv[k] = Math.max(1, l); this.kt = {}; this.fever = null; this.ready = null; this.skT = SKT * .6; this.sync(); }
  wishCost(k) { const c = WISH[k].cost, l = this.w(k); return l < c.length ? c[l] : WISH[k].more ? Math.ceil(c[c.length - 1] * Math.pow(WISH[k].more, l - c.length + 1)) : undefined; }
  buyWish(k) { const c = this.wishCost(k); if (c === undefined || this.s.wish < c) return false; this.s.wish -= c; this.s.w[k] = this.w(k) + 1; if (k === 'start') { const l = this.w('start') * 10; this.s.up.hammer = Math.max(l, this.up('hammer')); for (const q of KIDS) if (this.has(q)) this.s.lv[q] = Math.max(l, this.lv(q)); } this.ver++; return true; }
}
// ---- 保存 ----
const num = (v, d) => typeof v === 'number' && isFinite(v) ? Math.max(0, v) : d, MIGRATE = { 0: o => { o.ver = 1; return o; },
  1: o => { o.ver = 2; const st = o.stat || {}, a = o.auto = Object.assign({ on: false, kid: true, tool: true }, o.auto), S = o.seen = o.seen || {}; if (o.runs > 0 || a.on || o.n >= 4 && st.buys >= 12) a.own = 1; for (const k in o.up || {}) if (o.up[k] > 0) S['b_' + k] = 1; for (const k in o.lv || {}) if (o.lv[k] > 1) S['b_' + k] = 1; if (o.runs > 0) for (const k of UPS.concat(KIDS.filter(k => o.has && o.has[k]))) S['b_' + k] = 1; return o; } };   // 版が上がるたびに、ここへ1つずつ足す
const pack = s => JSON.parse(JSON.stringify(s));
function load(o) { try { if (!o || typeof o !== 'object' || !o.star) return null; let v = num(o.ver, 0); if (v > VER) return { newer: true }; o = pack(o); while (v < VER) { o = MIGRATE[v](o); v++; } const s = newState(); for (const k of Object.keys(s)) if (o[k] !== undefined && o[k] !== null && typeof o[k] === typeof s[k]) s[k] = typeof s[k] === 'object' ? Object.assign(s[k], o[k]) : o[k]; for (const k of ['play', 'n', 'best', 'shard', 'run', 'ever', 'wish', 'wishEver', 'runs', 'at', 'made']) s[k] = num(s[k], 0); s.n = Math.min(400, Math.floor(s.n)); for (const k of ['day', 'n', 't']) s.ex[k] = num(s.ex[k], 0); s.ex.t = Math.min(600, s.ex.t); for (const [m, L] of [[s.up, UP], [s.lv, KID], [s.w, WISH], [s.has, Object.assign({}, KID, ITEM)]]) for (const k of Object.keys(m)) { if (!L[k]) delete m[k]; else m[k] = Math.floor(num(m[k], 0)); } for (const k of KIDS) if (s.has[k]) s.lv[k] = Math.max(1, s.lv[k] || 1); for (const m of [s.way, s.wayOld]) for (const i in m) if (!WAY[i] || WAY[i].indexOf(m[i], 1) < 0) delete m[i]; if (!(typeof s.wayN === 'number' && isFinite(s.wayN))) s.wayN = -1; s.star.hp = Math.min(1, num(s.star.hp, 1)) || 1; s.star.seed = num(s.star.seed, 1) || 1; return s; } catch (e) { return null; } }
// ---- 数の書き方 ----
let U = ['', '万', '億', '兆', '京', '垓', '𥝱', '穣', '溝', '澗', '正', '載', '極'], UG = 4; const setUnits = (l, g) => { U = l; UG = g; };
function fmt(v, d, sci) { if (!isFinite(v)) return '∞'; if (v < 0) return '-' + fmt(-v, d, sci); if (v < 1e4) { const k = d === undefined ? (v < 10 ? 1 : 0) : d; if (v >= 1000) return Math.floor(v).toLocaleString('en-US'); const t = (Math.floor(v * 10 ** k + 1e-6) / 10 ** k).toFixed(k); return k ? t.replace(/\.?0+$/, '') : t; } if (sci) return v.toExponential(2).replace('e+', 'e'); let i = Math.floor(Math.log10(v) / UG + 1e-9); if (i >= U.length) return v.toExponential(2).replace('e+', 'e'); let m = v / Math.pow(10, i * UG); return (m >= 1000 ? Math.floor(m).toString() : m >= 100 ? (Math.floor(m * 10) / 10).toFixed(1) : (Math.floor(m * 100) / 100).toFixed(2)) + U[i]; }
const api = { WAY, WAYS, SHARE, SKILL, setUnits, VER, TU, KIND, KSEQ, kindOf, SKY, SKYN, KID, KIDS, ITEM, ITEMS, AT, UP, UPS, WISH, Game, newState, pack, load, fmt, hp, worthOf, radius }; root.Core = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

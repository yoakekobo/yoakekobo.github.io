// star.js : 割れる星。ボクセルの塊を作り、たたいた所から近い順にはがす。画面とnodeで同じ決まり
(function (root) {
'use strict';
const hash = root.vhash || require('./gfx.js').hash;
const CRUST = 1, MID = 2, INNER = 3, VEIN = 4, BASE = 8;
// 星ごとの色: [外, 中, 奥, 光る筋]
const SKIN = [
  [[122, 92, 128], [196, 108, 108], [255, 178, 104], [255, 226, 130]], [[84, 98, 146], [122, 142, 190], [186, 210, 226], [255, 190, 110]], [[150, 84, 74], [214, 116, 78], [255, 196, 112], [255, 240, 170]], [[74, 108, 112], [104, 160, 146], [196, 226, 168], [255, 214, 120]],
  [[112, 78, 132], [176, 102, 160], [250, 158, 176], [255, 224, 150]], [[96, 82, 88], [160, 124, 112], [236, 190, 150], [120, 230, 214]], [[150, 72, 98], [226, 104, 108], [255, 186, 142], [255, 236, 160]], [[62, 74, 118], [96, 96, 164], [172, 138, 208], [255, 206, 140]],
  [[206, 182, 146], [236, 208, 146], [255, 234, 160], [255, 252, 220]], [[56, 112, 128], [92, 176, 178], [170, 240, 220], [255, 246, 200]], [[196, 118, 138], [246, 176, 176], [255, 226, 170], [255, 240, 190]], [[178, 62, 88], [240, 104, 116], [255, 176, 150], [255, 236, 190]],
];
const KSKIN = { heart: 11, moon: 8, gem: 9, flower: 10, ring: 1 };
// 形のちがう星。中が正、外が負
const SHAPE = {
  heart(u, v, w) { const a = Math.abs(u) * 1.02, b = v * 1.12 + .10; return 1 - Math.hypot(Math.hypot(a, b - .60 * Math.sqrt(a)) / .92, w / .66); },
  moon(u, v, w) { return Math.min(1 - Math.hypot(u, v, w * 1.35) / 1.12, (Math.hypot(u - .52, v - .30, w * .55) - .66) / .55); },
  ring(u, v, w) { const c = .92, s = .39, x = u * c + v * s, y = v * c - u * s, r = Math.hypot(x, w); return Math.max(1 - Math.hypot(u, v, w) / .84, (1 - Math.hypot((r - 1.0) / .22, y / .12)) * .5); },
  gem(u, v, w) { const t = v > 0 ? v * .95 : -v * .82; return Math.min(1 - (Math.max(Math.abs(u), Math.abs(w), (Math.abs(u) + Math.abs(w)) * .72) * 1.12 + t * .92), (.62 - v) * 1.2); },
  flower(u, v, w) { const m = .60 + .50 * Math.abs(Math.cos(Math.atan2(u, v) * 2.5)), d = Math.hypot(u, v); return Math.max(1 - Math.hypot(d / m, w / .50), (1 - Math.hypot(u, v, w * .62) / .42) * .7); },
};
function noise(x, y, z, s) { const f = Math.floor, X = f(x), Y = f(y), Z = f(z), u = x - X, v = y - Y, w = z - Z, m = (a, b, t) => a + (b - a) * t * t * (3 - 2 * t), h = (i, j, k) => hash(X + i + s * 17, Y + j, Z + k); return m(m(m(h(0, 0, 0), h(1, 0, 0), u), m(h(0, 1, 0), h(1, 1, 0), u), v), m(m(h(0, 0, 1), h(1, 0, 1), u), m(h(0, 1, 1), h(1, 1, 1), u), v), w); }
class Star {
  constructor(o) { // o: {R, seed, skin, body: ボクセルの形(中で眠っている)}
    const R = this.R = o.R, N = this.N = Math.ceil(R * 2.5 + 3), c = this.c = N / 2 - .5; this.nx = this.ny = this.nz = N; const d = this.d = new Uint8Array(N * N * N), sd = this.seed = o.seed || 1, F = SHAPE[o.shape]; this.shape = o.shape; this.skin = o.skin || 0; const S = SKIN[this.skin % SKIN.length];
    this.pal = [null, [...S[0], 0, .13], [...S[1], 0, .10], [...S[2], 90, .08], [...S[3], 235, .05], [40, 30, 40], [255, 250, 220, 255, 0], [0, 0, 0]]; this.total = 0; this.gone = 0; this.veins = 0;
    for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x - c) / R, v = (y - c) / R, w = (z - c) / R, r = Math.hypot(u, v, w); if (r > 1.4) continue; const n = noise(u * 2.1 + 9, v * 2.1 + 9, w * 2.1 + 9, sd), n2 = noise(u * 5 + 40, v * 5 + 40, w * 5 + 40, sd); const th = Math.atan2(u, v) / 1.25664, tip = Math.abs(th - Math.round(th)), rm = .66 + .56 * Math.pow(Math.max(0, 1 - tip * 2), 1.25), e = Math.hypot(Math.hypot(u, v) / rm, w / .74); const s = (F ? F(u, v, w) : 1 - e) + (F ? .45 : 1) * ((n - .5) * .13 + (n2 - .5) * .07); if (s < 0) continue; const q = s * R * .8; let m = q < 1.7 + n2 * 1.2 ? CRUST : q < R * .42 + n * 1.6 ? MID : INNER; const g = Math.abs(noise(u * 2.6 + 3, v * 2.6 + 70, w * 2.6 + 5, sd + 3) - .5); if (g < .026 && n2 > .42) m = VEIN; d[x + N * (y + N * z)] = m; }
    const b = this.body = o.body; if (b) { const ox = this.ox = Math.round(c - (b.nx - 1) / 2), oy = this.oy = Math.round(c - (b.ny - 1) / 2), oz = this.oz = Math.round(c - (b.nz - 1) / 2); for (let i = 1; i < b.pal.length; i++) this.pal[BASE + i] = b.pal[i]; for (let z = 0; z < b.nz; z++) for (let y = 0; y < b.ny; y++) for (let x = 0; x < b.nx; x++) { const m = b.d[x + b.nx * (y + b.ny * z)]; if (m) { const i = x + ox + N * (y + oy + N * (z + oz)); if (i >= 0 && i < d.length) d[i] = BASE + m; } } }
    for (let i = 0; i < d.length; i++) if (d[i] && d[i] < BASE) { this.total++; if (d[i] === VEIN) this.veins++; } this.dirty = new Set();
  }
  get(x, y, z) { return this.at(x, y, z); }
  at(x, y, z) { const N = this.N; return x < 0 || y < 0 || z < 0 || x >= N || y >= N || z >= N ? 0 : this.d[x + N * (y + N * z)]; }
  // 光線が最初に当たる所
  cast(o, dir, max) { const N = this.N; let t0 = 0, t1 = max || 1e3; for (let a = 0; a < 3; a++) { const i = 1 / (dir[a] || 1e-9); let n = (0 - o[a]) * i, f = (N - o[a]) * i; if (n > f) [n, f] = [f, n]; t0 = Math.max(t0, n); t1 = Math.min(t1, f); } if (t0 >= t1) return null; const p = [0, 1, 2].map(a => o[a] + dir[a] * (t0 + 1e-4)), v = p.map(q => Math.floor(q)), st = dir.map(q => q > 0 ? 1 : -1), dl = dir.map(q => Math.abs(1 / (q || 1e-9))), tm = [0, 1, 2].map(a => ((st[a] > 0 ? v[a] + 1 - p[a] : p[a] - v[a])) * dl[a]); let n = [0, 0, 0]; for (let i = 0; i < N * 4; i++) { const m = this.at(v[0], v[1], v[2]); if (m) return { x: v[0], y: v[1], z: v[2], m, n }; const a = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : tm[1] < tm[2] ? 1 : 2; v[a] += st[a]; tm[a] += dl[a]; n = [0, 0, 0]; n[a] = -st[a]; if (v[a] < 0 || v[a] >= N) return null; } return null; }
  // 点(x,y,z)に近い順に n こはがす。line を渡すと、その向きに細長くはがす
  hit(x, y, z, n, line) {
    const N = this.N, d = this.d, out = []; n = Math.min(Math.floor(n), this.total - this.gone); if (n <= 0) return out; let r = Math.max(2, Math.cbrt(n * .5) * 1.25 + 1), L = []; for (; ;) { L = []; const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(N - 1, Math.ceil(x + r)), y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(N - 1, Math.ceil(y + r)), z0 = Math.max(0, Math.floor(z - r)), z1 = Math.min(N - 1, Math.ceil(z + r)); for (let k = z0; k <= z1; k++) for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const q = i + N * (j + N * k), m = d[q]; if (!m || m >= BASE) continue; let a = i - x, b = j - y, c = k - z, e; if (line) { const t = a * line[0] + b * line[1] + c * line[2]; e = Math.hypot(a - t * line[0], b - t * line[1], c - t * line[2]) * 1.9 + Math.abs(t) * .22; } else e = Math.hypot(a, b, c); e += (hash(i, j, k + 7) - .5) * .9; if (e <= r * (line ? 1 : .97)) L.push(Math.floor(e * 512) * 262144 + q); } if (L.length >= n || r > N * 2) break; r *= 1.35; }
    L.sort((a, b) => a - b); if (L.length > n) L.length = n; for (const v of L) { const q = v % 262144; this.take(q, out); } return out;
  }
  take(q, out) { const N = this.N, m = this.d[q]; if (!m || m >= BASE) return; this.d[q] = 0; this.gone++; const x = q % N, y = (q / N | 0) % N, z = q / (N * N) | 0; out.push(x, y, z, m); this.touch(x, y, z); }
  touch(x, y, z) { const K = 16; for (const [a, b, c] of [[x, y, z], [x - 1, y - 1, z - 1], [x + 1, y + 1, z + 1], [x - 1, y, z], [x + 1, y, z], [x, y - 1, z], [x, y + 1, z], [x, y, z - 1], [x, y, z + 1]]) if (a >= 0 && b >= 0 && c >= 0 && a < this.N && b < this.N && c < this.N) this.dirty.add((a >> 4) + 8 * ((b >> 4) + 8 * (c >> 4))); }
  // 中の子につながっていない塊は、まとめて落ちる
  loose() { const N = this.N, d = this.d, seen = this.seen && this.seen.length === d.length ? this.seen.fill(0) : (this.seen = new Uint8Array(d.length)), st = this.st || (this.st = new Int32Array(d.length)); let n = 0; for (let i = 0; i < d.length; i++) if (d[i] >= BASE) { seen[i] = 1; st[n++] = i; } if (!n) { let b = -1, bd = 1e9; for (let i = 0; i < d.length; i++) if (d[i]) { const x = i % N - this.c, y = (i / N | 0) % N - this.c, z = (i / (N * N) | 0) - this.c, e = x * x + y * y + z * z; if (e < bd) { bd = e; b = i; } } if (b < 0) return []; seen[b] = 1; st[n++] = b; }
    const N2 = N * N; while (n) { const i = st[--n], x = i % N, y = (i / N | 0) % N, z = i / N2 | 0; if (x > 0 && d[i - 1] && !seen[i - 1]) { seen[i - 1] = 1; st[n++] = i - 1; } if (x < N - 1 && d[i + 1] && !seen[i + 1]) { seen[i + 1] = 1; st[n++] = i + 1; } if (y > 0 && d[i - N] && !seen[i - N]) { seen[i - N] = 1; st[n++] = i - N; } if (y < N - 1 && d[i + N] && !seen[i + N]) { seen[i + N] = 1; st[n++] = i + N; } if (z > 0 && d[i - N2] && !seen[i - N2]) { seen[i - N2] = 1; st[n++] = i - N2; } if (z < N - 1 && d[i + N2] && !seen[i + N2]) { seen[i + N2] = 1; st[n++] = i + N2; } }
    const out = []; for (let i = 0; i < d.length; i++) if (d[i] && !seen[i]) this.take(i, out); return out; }
  // 表面のどこか1点(カメラの向き dir 側)
  surface(rnd, dir) { for (let t = 0; t < 40; t++) { const a = rnd() * 6.283, s = rnd() * 1.5 - .6, q = Math.sqrt(Math.max(0, 1 - Math.min(1, s * s))); let v = [q * Math.cos(a), s > 1 ? 1 : s, q * Math.sin(a)]; if (dir && v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2] < .35) continue; const h = this.cast([this.c + .5 + v[0] * this.N, this.c + .5 + v[1] * this.N, this.c + .5 + v[2] * this.N], [-v[0], -v[1], -v[2]]); if (h && h.m < BASE) return h; } return this.rest(rnd); }
  // 外からまっすぐ中心を見ても当たらない所(中の子のうしろ、下のほう)にだけ残っているときは、残りを1つずつ探す。ここで見のがすと、仲間が割るのをやめてしまう
  rest(rnd) { const d = this.d, N = this.N, L = d.length; if (this.gone >= this.total) return null; const o = Math.floor(rnd() * L); let b = -1; for (let i = 0; i < L; i++) { const q = (o + i) % L; if (!d[q] || d[q] >= BASE) continue; const x = q % N, y = (q / N | 0) % N, z = q / (N * N) | 0; if (b < 0) b = q; if (!this.at(x + 1, y, z) || !this.at(x - 1, y, z) || !this.at(x, y + 1, z) || !this.at(x, y - 1, z) || !this.at(x, y, z + 1) || !this.at(x, y, z - 1)) { b = q; break; } } if (b < 0) return null; const x = b % N, y = (b / N | 0) % N, z = b / (N * N) | 0, v = [x - this.c, y - this.c, z - this.c], a = v.map(Math.abs), k = a.indexOf(Math.max(...a)), n = [0, 0, 0]; n[k] = Math.sign(v[k]) || 1; return { x, y, z, n, m: d[b] }; }
  left() { return this.total - this.gone; }
}
root.Star = Star; root.STARC = { KSKIN, SHAPE, CRUST, MID, INNER, VEIN, BASE, SKIN }; if (typeof module !== 'undefined' && module.exports) module.exports = { Star, KSKIN, SHAPE, CRUST, MID, INNER, VEIN, BASE, SKIN };
})(typeof globalThis !== 'undefined' ? globalThis : this);

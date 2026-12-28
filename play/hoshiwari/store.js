// store.js : 記録をしまう。この端末(localStorage)と、ページ自身のデータ置き場(端末どうしの受けわたし)の両方。
(function (root) {
'use strict';
const KEY = 'hoshiwari.save', BAK = 'hoshiwari.bak';
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } } };
// アプリの中では、端末のファイルにも同じ記録を置く(画面の部品の記録が消えても、もどせるように)
const app = () => root.HoshiApp && root.HoshiApp.save ? root.HoshiApp : null;
class Store {
  constructor() { this.dev = Math.random().toString(36).slice(2, 10); this.doc = null; this.busy = false; this.paused = false; this.state = 'local'; this.lastPush = 0; this.known = 0; this.onOther = null; addEventListener('storage', e => { if (e.key !== KEY || !e.newValue || !this.ready) return; try { const o = JSON.parse(e.newValue); if (o.s !== this.dev) { this.paused = true; if (this.onOther) this.onOther(null); } } catch (x) {} }); }
  read() { const A = app(), L = [[KEY, ls.get(KEY)], [KEY, A && A.load(false)], [BAK, ls.get(BAK)], [BAK, A && A.load(true)]]; if (A) { const at = t => { try { return JSON.parse(t).t || 0; } catch (e) { return -1; } }; if (at(L[1][1]) > at(L[0][1])) L.unshift(L.splice(1, 1)[0]); } for (const [k, t] of L) { if (!t) continue; try { const o = JSON.parse(t); this.known = o.known || 0; this.base = o.base || 0; return { data: o.data, bak: k === BAK }; } catch (e) { ls.set(KEY + '.broken', t); } } return null; }
  write(data) { const t = JSON.stringify({ data, known: this.known, base: this.base || 0, s: this.dev, t: Date.now() }), A = app(); let k = ls.set(KEY, t); if (A) k = A.save(t) || k; return this.ok = k; }
  backup() { const t = ls.get(KEY); if (t) { try { JSON.parse(t); ls.set(BAK, t); } catch (e) {} } }
  // ページのデータ置き場につなぐ。なければ、この端末だけで動く
  async link(claude) {
    if (!claude || !claude.use) return null; const lim = (p, ms) => Promise.race([p, new Promise((_, n) => setTimeout(() => n(new Error('time')), ms))]);
    try { const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return null; const id = await lim(user.id(), 15000); if (!id) return null; this.doc = db.doc('data/users/' + id + '/save');
      // 手もとの写し(fromCache)は古いかもしれないので、置き場から確かめた最初の答えだけを使う
      let got, lost; const firstSnap = new Promise((y, n) => { got = y; lost = n; });
      this.doc.onSnapshot(s => { if (s.metadata && s.metadata.fromCache) return; got(s); if (!s.exists || !this.ready) return; const d = s.data(); if (d.dev !== this.dev && (d.rev || 0) > this.known) { this.paused = true; if (this.onOther) this.onOther(d); } }, e => { lost(e); this.state = 'wait'; });
      const snap = await lim(firstSnap, 20000); this.state = 'cloud'; return { remote: snap.exists ? snap.data() : null };
    } catch (e) { this.doc = null; return null; }
  }
  adopt(d) { this.known = d.rev || 0; this.paused = false; try { return JSON.parse(d.data); } catch (e) { return null; } }
  async push(data, force) {                     // 1分に1度と、離れるとき
    if (!this.doc || this.busy || this.paused || !this.ready) return; const now = Date.now(); if (!force && now - this.lastPush < 60000) return; this.busy = true; this.lastPush = now; const rev = this.known + 1;
    try { await this.doc.set({ v: 1, rev, dev: this.dev, at: now, play: Math.round(data.play), data: JSON.stringify(data) }); this.known = Math.max(this.known, rev); this.base = data.play; this.state = 'cloud'; const r = ls.get(KEY); if (r) try { const o = JSON.parse(r); if (o.s === this.dev) ls.set(KEY, JSON.stringify(Object.assign(o, { known: this.known, base: this.base }))); } catch (e) {} } catch (e) { this.state = 'wait'; } this.busy = false;
  }
}
const enc = o => { const b = new TextEncoder().encode(JSON.stringify(o)); let s = ''; for (const c of b) s += String.fromCharCode(c); return 'HOSHI1.' + btoa(s); };
const dec = t => { try { t = String(t).trim().replace(/\s+/g, ''); if (t.startsWith('HOSHI1.')) t = t.slice(7); const s = atob(t), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return JSON.parse(new TextDecoder().decode(b)); } catch (e) { return null; } };
root.Store = Store; root.SaveCode = { enc, dec };
})(globalThis);

{
  const $ = s => document.querySelector(s), air = $('.air'), sun = $('#sun'), cv = $('#stars'), g = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)');
  // 空の色: 夜、夜ふけ、明けはじめ、朝焼け、朝 [上, 中, 下]
  const SKY = [['#10112c', '#1d1a42', '#3a2858'], ['#17132f', '#38203f', '#6b2f3f'], ['#5b3a63', '#a85d7a', '#e39a80'], ['#a98391', '#e3b182', '#f3cf92'], ['#b89a98', '#ecc79a', '#ecccb4']];
  const at = ['#film', '#sabi', '#hoshi', '#yoake', '#more'].map(s => $(s)), hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), C = SKY.map(r => r.map(hex)), mix = (a, b, t) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join() + ')';
  const ticks = [...document.querySelectorAll('.clock a')], secs = ticks.map(a => $(a.getAttribute('href')));
  let stars = [], p = 0;
  function size() { const k = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * k; cv.height = innerHeight * k; g.setTransform(k, 0, 0, k, 0, 0); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; stars = Array.from({ length: Math.round(innerWidth * innerHeight / 6500) }, () => [r() * innerWidth, r() * r() * innerHeight * .95, r() < .12 ? 3 : 2, r()]); sky(); }
  function sky() {
    const tops = at.map(e => e.offsetTop), y = scrollY + innerHeight * .15; let i = 0; while (i < tops.length - 2 && y >= tops[i + 1]) i++; const t = Math.max(0, Math.min(1, (y - tops[i]) / (tops[i + 1] - tops[i]))); p = i + t;
    const a = C[i], b = C[i + 1]; air.style.background = `linear-gradient(${mix(a[0], b[0], t)},${mix(a[1], b[1], t)} 55%,${mix(a[2], b[2], t)})`;
    const up = Math.max(0, Math.min(1, (p - 1.6) / 1.4)); sun.style.opacity = up; sun.style.translate = `0 ${100 - up * (50 + 57 * innerHeight / sun.offsetWidth)}%`;
    document.body.classList.toggle('day', p > 2.72);
    const mid = scrollY + innerHeight * .5; let k = 0; secs.forEach((e, j) => { if (mid >= e.offsetTop) k = j; }); ticks.forEach((e, j) => { e.classList.toggle('on', j === k); j === k ? e.setAttribute('aria-current', 'true') : e.removeAttribute('aria-current'); });
    draw(performance.now());
  }
  function draw(t) { g.clearRect(0, 0, innerWidth, innerHeight); const v = Math.max(0, 1 - p / 2.5); if (!v) return; g.fillStyle = '#fff3d6'; for (const [x, y, w, r] of stars) { g.globalAlpha = v * (.35 + .5 * r + (still.matches ? 0 : .15 * Math.sin(t / 900 + r * 40))); g.fillRect(x, y, w, w); } }
  let last = 0; const loop = t => { if (t - last > 90 && p < 2.5) { last = t; draw(t); } requestAnimationFrame(loop); }; if (!still.matches) requestAnimationFrame(loop);
  addEventListener('scroll', sky, { passive: true }); addEventListener('resize', size); addEventListener('load', size); size();
  const film = $('#film'), b = $('[data-film]'); b.addEventListener('click', () => { const v = document.createElement('video'); v.src = b.dataset.film; v.controls = v.playsInline = v.autoplay = true; v.setAttribute('aria-label', b.dataset.name); film.append(v); film.classList.add('playing'); film.scrollIntoView(); v.play().catch(() => {}); v.addEventListener('ended', () => { v.remove(); film.classList.remove('playing'); b.focus({ preventScroll: true }); }); });
}

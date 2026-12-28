{ // どの見た目でも使う動き: 動画は押してから読みこむ。ほしわりは、押すとその場で開く
  document.querySelectorAll('.film button').forEach(b => b.addEventListener('click', () => {
    const v = document.createElement('video'); v.src = b.dataset.src; v.controls = true; v.playsInline = true; v.autoplay = true; v.setAttribute('aria-label', b.dataset.name);
    b.parentElement.replaceChildren(v); v.focus(); v.play().catch(() => {});
  }));
  const d = document.getElementById('game');
  if (d) {
    const f = d.querySelector('iframe'), shut = () => { f.src = 'about:blank'; };
    document.querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); f.src = b.getAttribute('href'); d.showModal(); }));
    d.querySelector('button').addEventListener('click', () => d.close()); d.addEventListener('close', shut);
  }
}

(function () {
  var r = document.getElementById('reader'); if (!r) return;
  var pgs = Array.prototype.slice.call(r.querySelectorAll('.pg')), n = pgs.length, i = 0, mode = 'scroll';
  var count = document.getElementById('rcount');
  function show() {
    pgs.forEach(function (p, k) { p.style.display = (mode === 'scroll' || k === i) ? '' : 'none'; });
    r.classList.toggle('single', mode === 'single');
    count.textContent = mode === 'single' ? 'стр. ' + i + ' / ' + (n - 1) + (i === 0 ? ' (обложка)' : '') : n - 1 + ' стр. + обложка';
  }
  function go(d) { i = Math.max(0, Math.min(n - 1, i + d)); show(); if (mode === 'single') r.scrollIntoView({ block: 'start' }); }
  document.querySelectorAll('[data-mode]').forEach(function (b) {
    b.addEventListener('click', function () {
      mode = b.dataset.mode;
      document.querySelectorAll('[data-mode]').forEach(function (x) { x.classList.toggle('on', x === b); });
      show();
    });
  });
  document.getElementById('rprev').addEventListener('click', function () { go(-1); });
  document.getElementById('rnext').addEventListener('click', function () { go(1); });
  document.addEventListener('keydown', function (ev) {
    if (mode !== 'single') return;
    if (ev.key === 'ArrowRight') go(1); if (ev.key === 'ArrowLeft') go(-1);
  });
  pgs.forEach(function (p, k) { p.addEventListener('click', function () { if (mode === 'single') go(1); }); });
  show();
})();

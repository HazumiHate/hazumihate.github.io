// «Последнее видео» на главной: подтягивает data/latest.json (его обновляет GitHub Actions раз в день).
// Без JS / при ошибке остаётся статический блок, собранный при публикации.
(function () {
  var box = document.querySelector('.panel.latest');
  if (!box) return;
  var base = new URL('../data/latest.json', document.currentScript.src);
  fetch(base, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (v) {
    if (!v || !v.id) return;
    var player = box.querySelector('.player'), h = box.querySelector('.vt'), meta = box.querySelector('.muted');
    if (!player || player.dataset.id === v.id) return;
    player.classList.remove('playing');
    player.dataset.id = v.id;
    player.innerHTML = '<img src="https://i.ytimg.com/vi/' + encodeURIComponent(v.id) + '/hqdefault.jpg" alt=""><button class="play" aria-label="Смотреть"></button>';
    h.textContent = v.title;
    var d = new Date(v.published), when = '';
    if (!isNaN(d)) when = d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Moscow' }) + ' · ';
    meta.textContent = when;
    var a = document.createElement('a');
    a.className = 'lnk'; a.target = '_blank'; a.rel = 'noopener';
    a.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(v.id);
    a.textContent = 'открыть на YouTube ↗';
    meta.appendChild(a);
  }).catch(function () {});
})();

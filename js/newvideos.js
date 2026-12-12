// Новые серии на странице игры: дописывает в список эпизодов видео из data/new-videos.json,
// которых ещё нет в статической сборке (их находит GitHub Actions по RSS канала).
// game.js дожидается window.siteNew, поэтому подключать этот скрипт нужно ДО game.js.
(function () {
  var list = document.querySelector('.eplist ol');
  var slug = (location.pathname.match(/\/games\/([^\/]+)\/?/) || [])[1];
  if (!list || !slug) { window.siteNew = Promise.resolve(); return; }
  var base = new URL('../data/new-videos.json', document.currentScript.src);
  var gt = document.querySelector('h1.gt'), game = gt ? gt.textContent : '';
  function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
  function fmt(iso) {
    var d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Moscow' }).replace(' г.', '');
  }
  function clean(t) {
    var seps = [' | ', ' – ', ' - '];
    for (var i = 0; i < seps.length; i++) if (game && t.indexOf(game + seps[i]) === 0) return t.slice(game.length + seps[i].length);
    return t;
  }
  window.siteNew = fetch(base, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j || !j.videos) return;
    var have = {};
    Array.prototype.forEach.call(list.querySelectorAll('.ep'), function (b) { have[b.dataset.id] = 1; });
    var mine = j.videos.filter(function (v) { return v.game === slug && !have[v.id]; })
      .sort(function (a, b) { return a.published < b.published ? -1 : 1; });
    if (!mine.length) return;
    var n = list.querySelectorAll('.ep').length;
    mine.forEach(function (v, i) {
      var li = document.createElement('li');
      li.innerHTML = '<button class="ep" data-id="' + esc(v.id) + '" data-title="' + esc(v.title).replace(/"/g, '&quot;') +
        '" data-date="' + fmt(v.published) + '"><img loading="lazy" src="https://i.ytimg.com/vi/' + encodeURIComponent(v.id) +
        '/hqdefault.jpg" alt=""><span class="en">' + (v.episode || n + i + 1) + '</span><span class="et">' + esc(clean(v.title)) +
        '<small>' + fmt(v.published) + ' <b class="newb">новое</b></small></span></button>';
      list.appendChild(li);
    });
    var h3 = document.querySelector('.eplist h3');
    if (h3) h3.textContent = 'Эпизоды (' + list.querySelectorAll('.ep').length + ')';
  }).catch(function () {});
})();

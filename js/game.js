(window.siteNew || Promise.resolve()).then(function () {
  var box = document.getElementById('main-player');
  var eps = Array.prototype.slice.call(document.querySelectorAll('.ep'));
  if (!box || !eps.length) return;
  var title = document.getElementById('now-title'), meta = document.getElementById('now-meta'), yt = document.getElementById('now-yt');
  var cur = 0;
  function poster(id) {
    box.classList.remove('playing');
    box.innerHTML = '<img src="https://i.ytimg.com/vi/' + id + '/hqdefault.jpg" alt=""><button class="play" aria-label="Смотреть"></button>';
  }
  function select(i, play) {
    cur = Math.max(0, Math.min(eps.length - 1, i));
    var b = eps[cur], id = b.dataset.id;
    eps.forEach(function (x) { x.classList.remove('on'); });
    b.classList.add('on');
    title.textContent = b.dataset.title;
    meta.textContent = 'Эпизод ' + (cur + 1) + ' из ' + eps.length + ' · ' + b.dataset.date;
    yt.href = 'https://www.youtube.com/watch?v=' + id;
    if (play) window.loadPlayer(box, id); else poster(id);
    history.replaceState(null, '', '#' + id);
    document.getElementById('prev').disabled = cur === 0;
    document.getElementById('next').disabled = cur === eps.length - 1;
  }
  eps.forEach(function (b, i) {
    b.addEventListener('click', function () {
      select(i, true);
      if (window.innerWidth < 900) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
  box.addEventListener('click', function () { if (!box.classList.contains('playing')) window.loadPlayer(box, eps[cur].dataset.id); });
  document.getElementById('prev').addEventListener('click', function () { select(cur - 1, true); });
  document.getElementById('next').addEventListener('click', function () { select(cur + 1, true); });
  var h = location.hash.slice(1), start = 0;
  eps.forEach(function (b, i) { if (b.dataset.id === h) start = i; });
  select(start, false);
  var on = eps[start];
  if (on && on.scrollIntoView && start > 0) on.parentNode.parentNode.parentNode.scrollTop = on.offsetTop - 60;
});

// Вкладки групп Shorts
(function () {
  var tabs = document.querySelectorAll('.tab[data-tab]'), secs = document.querySelectorAll('.sec');
  function show(id) {
    secs.forEach(function (s) { s.style.display = s.dataset.sec === id ? '' : 'none'; });
    tabs.forEach(function (t) { t.classList.toggle('on', t.dataset.tab === id); });
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { show(t.dataset.tab); }); });
  if (tabs.length) show(tabs[0].dataset.tab);
})();

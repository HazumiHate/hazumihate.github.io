(function () {
  var tabs = document.querySelectorAll('.tab[data-tab]'), secs = document.querySelectorAll('.sec'), q = document.getElementById('q');
  var cur = tabs.length ? tabs[0].dataset.tab : null;
  function apply() {
    var term = (q.value || '').trim().toLowerCase();
    secs.forEach(function (s) {
      var show = term ? true : s.dataset.sec === cur;
      var any = 0;
      s.querySelectorAll('.card').forEach(function (c) {
        var ok = !term || c.dataset.title.indexOf(term) > -1;
        c.style.display = ok ? '' : 'none'; if (ok) any++;
      });
      s.style.display = (show && any) ? '' : 'none';
    });
    tabs.forEach(function (t) { t.classList.toggle('on', !term && t.dataset.tab === cur); });
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { cur = t.dataset.tab; q.value = ''; apply(); }); });
  q.addEventListener('input', apply);
  apply();
})();

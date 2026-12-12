// Ленивая загрузка плеера YouTube (youtube-nocookie): iframe создаётся только по клику.
window.loadPlayer = function (box, id) {
  box.dataset.id = id;
  box.classList.add('playing');
  box.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) +
    '?autoplay=1&rel=0" title="YouTube" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
};
document.querySelectorAll('.player:not(#main-player)').forEach(function (b) {
  b.addEventListener('click', function () { if (!b.classList.contains('playing')) window.loadPlayer(b, b.dataset.id); });
});

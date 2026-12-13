/* 移动端导航：把桌面横排菜单折叠成抽屉，避免手机上无入口 */
(function () {
  var nav = document.querySelector('.nav');
  if (!nav) return;
  var links = nav.querySelector('.nav-links');
  var inner = nav.querySelector('.nav-in');
  if (!links || !inner) return;

  var btn = document.createElement('button');
  btn.className = 'nav-burger';
  btn.type = 'button';
  btn.setAttribute('aria-label', '打开菜单');
  btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = '<span></span><span></span><span></span>';
  inner.appendChild(btn);

  function close() {
    nav.classList.remove('nav-open');
    document.body.classList.remove('nav-locked');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', '打开菜单');
  }
  function open() {
    nav.classList.add('nav-open');
    document.body.classList.add('nav-locked');
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-label', '关闭菜单');
  }

  btn.addEventListener('click', function () {
    nav.classList.contains('nav-open') ? close() : open();
  });

  links.addEventListener('click', function (e) {
    if (e.target.closest('a')) close();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
  });

  var mq = window.matchMedia('(min-width: 901px)');
  (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(function (ev) {
    if (ev.matches) close();
  });
})();
/* rebuilt 20261214b */

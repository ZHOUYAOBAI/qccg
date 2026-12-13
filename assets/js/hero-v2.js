/* HERO V2 · 首屏动效（倒计时 / 声场视差） */
(function () {
  "use strict";

  /* 主题曲征稿倒计时 */
  var cd = document.querySelector("[data-cd]");
  if (cd) {
    var end = new Date("2026-12-31T23:59:59+08:00").getTime();
    var pad = function (n) { return n < 10 ? "0" + n : "" + n; };
    var tick = function () {
      var left = end - Date.now();
      if (left <= 0) { cd.textContent = "已截止"; return; }
      var d = Math.floor(left / 86400000);
      var h = Math.floor((left % 86400000) / 3600000);
      var m = Math.floor((left % 3600000) / 60000);
      var s = Math.floor((left % 60000) / 1000);
      cd.textContent = d + " 天 " + pad(h) + ":" + pad(m) + ":" + pad(s);
      setTimeout(tick, 1000);
    };
    tick();
  }

  /* 声场环轻微跟随指针，背景推镜保持独立动画 */
  var hero = document.querySelector(".hero");
  var orbit = document.querySelector(".hero-orbit");
  var glow = document.querySelector(".hero-glow");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (hero && orbit && !reduce) {
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
    var loop = function () {
      cx += (tx - cx) * 0.07;
      cy += (ty - cy) * 0.07;
      orbit.style.transform = "translateY(-50%) translate3d(" + (cx * 26).toFixed(2) + "px," + (cy * 18).toFixed(2) + "px,0)";
      if (glow) glow.style.transform = "translate3d(" + (cx * -18).toFixed(2) + "px," + (cy * -12).toFixed(2) + "px,0)";
      raf = (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) ? requestAnimationFrame(loop) : null;
    };
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
  }
})();
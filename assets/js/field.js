(function(){
  "use strict";
  var $ = function(s,c){return (c||document).querySelector(s)};
  var $$ = function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
  var clamp = function(v,a,b){a=a===undefined?0:a;b=b===undefined?1:b;return Math.min(b,Math.max(a,v))};
  var lerp = function(a,b,t){return a+(b-a)*t};
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(pointer:fine)").matches;

  /* ---------- 载入 ---------- */
  var loader = $("#loader"), loaderNum = $("#loaderNum"), loaderBar = $("#loaderBar");
  var p = 0, t0 = performance.now(), DUR = 1250;
  function tickLoad(now){
    var k = clamp((now - t0) / DUR);
    var e = 1 - Math.pow(1 - k, 3);
    p = Math.round(e * 100);
    if(loaderNum) loaderNum.textContent = ("00" + p).slice(-3);
    if(loaderBar) loaderBar.style.width = p + "%";
    if(k < 1){ requestAnimationFrame(tickLoad); }
    else { finishLoad(); }
  }
  function finishLoad(){
    document.body.classList.add("ready");
    if(loader) loader.classList.add("done");
    setTimeout(function(){ if(loader) loader.style.display = "none"; }, 1100);
  }
  requestAnimationFrame(tickLoad);
  setTimeout(function(){ if(!document.body.classList.contains("ready")) finishLoad(); }, 3200);

  /* ---------- 进度条 / 导航 ---------- */
  var bar = $("#progressBar"), nav = $("#nav");
  function updateProgress(){
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if(bar) bar.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
    if(nav) nav.classList.toggle("solid", y > 40);
  }
  updateProgress();

  /* ---------- 出现动画 ---------- */
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if(en.isIntersecting){ en.target.classList.add("in"); io.unobserve(en.target); }
    });
  }, {threshold:.16, rootMargin:"0px 0px -8% 0px"});
  $$(".reveal").forEach(function(el){ io.observe(el); });

  /* ---------- 数字滚动 ---------- */
  function countUp(el){
    var target = parseFloat(el.getAttribute("data-count")) || 0;
    var suffix = el.getAttribute("data-suffix") || "";
    var start = performance.now(), dur = 1500;
    function step(now){
      var k = clamp((now - start) / dur);
      var v = Math.round(target * (1 - Math.pow(1 - k, 3)));
      el.innerHTML = v + '<small>' + suffix + '</small>';
      if(k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var cio = new IntersectionObserver(function(es){
    es.forEach(function(en){ if(en.isIntersecting){ countUp(en.target); cio.unobserve(en.target); } });
  }, {threshold:.5});
  $$("[data-count]").forEach(function(el){ cio.observe(el); });

  /* ---------- 自定义光标 + 磁性 ---------- */
  if(fine){
    var dot = $(".cur"), ring = $(".cur-ring");
    var mx = window.innerWidth/2, my = window.innerHeight/2, rx = mx, ry = my;
    document.addEventListener("pointermove", function(e){
      mx = e.clientX; my = e.clientY;
      if(dot) dot.style.transform = "translate3d(" + (mx) + "px," + (my) + "px,0) translate(-50%,-50%)";
    });
    (function loop(){
      rx = lerp(rx, mx, .16); ry = lerp(ry, my, .16);
      if(ring) ring.style.transform = "translate3d(" + rx + "px," + ry + "px,0) translate(-50%,-50%)";
      requestAnimationFrame(loop);
    })();
    $$("a,button,.step,.zone-panel").forEach(function(el){
      el.addEventListener("pointerenter", function(){ document.body.classList.add("cur-grow"); });
      el.addEventListener("pointerleave", function(){ document.body.classList.remove("cur-grow"); });
    });
    $$("[data-mag]").forEach(function(el){
      el.addEventListener("pointermove", function(e){
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - r.left - r.width/2) / r.width;
        var dy = (e.clientY - r.top - r.height/2) / r.height;
        el.style.transform = "translate(" + (dx*14) + "px," + (dy*10) + "px)";
      });
      el.addEventListener("pointerleave", function(){ el.style.transform = ""; });
    });
  }

  /* ---------- 移动菜单 ---------- */
  var burger = $("#burger"), menu = $("#menu");
  function closeMenu(){ document.body.classList.remove("menu-open"); if(burger) burger.setAttribute("aria-expanded","false"); document.body.style.overflow = ""; }
  if(burger){
    burger.addEventListener("click", function(){
      var open = document.body.classList.toggle("menu-open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      document.body.style.overflow = open ? "hidden" : "";
    });
  }
  if(menu) $$("a", menu).forEach(function(a){ a.addEventListener("click", closeMenu); });

  /* ---------- 首屏粒子声场 ---------- */
  (function heroField(){
    var cv = $("#heroField"); if(!cv) return;
    var ctx = cv.getContext("2d");
    var W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
    var parts = [], mouse = {x:.7, y:.5}, mAct = 0;
    function size(){
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * DPR; cv.height = H * DPR;
      ctx.setTransform(DPR,0,0,DPR,0,0);
      parts = [];
      var n = window.innerWidth < 800 ? 26 : 54;
      for(var i=0;i<n;i++){
        parts.push({x:Math.random()*W, y:Math.random()*H, r:Math.random()*1.6+.4,
          vx:(Math.random()-.5)*.18, vy:(Math.random()-.5)*.18, a:Math.random()*.5+.2});
      }
    }
    size();
    window.addEventListener("resize", size);
    window.addEventListener("pointermove", function(e){
      mouse.x = e.clientX / window.innerWidth;
      mouse.y = e.clientY / window.innerHeight;
      mAct = 1;
    });
    var start = performance.now();
    var heroVisible = true;
    function draw(now){
      if(!heroVisible){ return; }
      var t = (now - start) / 1000;
      mAct *= .96;
      ctx.clearRect(0,0,W,H);
      var cx = W * (window.innerWidth < 900 ? .5 : .74);
      var cy = H * .52;
      var base = Math.min(W,H) * .19;

      if(!reduce){
        // 环
        for(var r=0;r<3;r++){
          ctx.beginPath();
          ctx.arc(cx, cy, base + r*base*.42, 0, Math.PI*2);
          ctx.strokeStyle = "rgba(217,255,61," + (0.09 - r*0.02) + ")";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        // 声场条
        var N = window.innerWidth < 800 ? 64 : 120;
        for(var i=0;i<N;i++){
          var ang = (i/N) * Math.PI*2 + t*.08;
          var wob = Math.sin(i*.31 + t*2.2) * .5 + .5;
          var wob2 = Math.sin(i*.11 - t*1.3) * .5 + .5;
          var len = base * (.12 + wob*.5) * (.6 + wob2*.7) + mAct*22;
          var r0 = base*1.02, r1 = r0 + len;
          var x0 = cx + Math.cos(ang)*r0, y0 = cy + Math.sin(ang)*r0;
          var x1 = cx + Math.cos(ang)*r1, y1 = cy + Math.sin(ang)*r1;
          ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1);
          var g = ctx.createLinearGradient(x0,y0,x1,y1);
          g.addColorStop(0, "rgba(18,224,140,.5)");
          g.addColorStop(1, wob > .6 ? "rgba(240,196,106,.16)" : "rgba(217,255,61,.10)");
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
        // 粒子
        for(var k=0;k<parts.length;k++){
          var pt = parts[k];
          pt.x += pt.vx; pt.y += pt.vy;
          if(pt.x < 0) pt.x = W; if(pt.x > W) pt.x = 0;
          if(pt.y < 0) pt.y = H; if(pt.y > H) pt.y = 0;
          var dx = (pt.x - cx), dy = (pt.y - cy);
          var dist = Math.sqrt(dx*dx + dy*dy) || 1;
          var pull = Math.max(0, 1 - dist/(base*3.2));
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI*2);
          ctx.fillStyle = "rgba(255,255,255," + (pt.a * .5 + pull*.35) + ")";
          ctx.fill();
        }
        // 十字刻度
        ctx.strokeStyle = "rgba(255,255,255,.10)";
        ctx.beginPath();
        ctx.moveTo(cx-base*1.7, cy); ctx.lineTo(cx-base*.9, cy);
        ctx.moveTo(cx+base*.9, cy); ctx.lineTo(cx+base*1.7, cy);
        ctx.stroke();
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
    new IntersectionObserver(function(es){
      es.forEach(function(en){
        if(en.isIntersecting && !heroVisible){ heroVisible = true; requestAnimationFrame(draw); }
        heroVisible = en.isIntersecting;
      });
    }, {threshold:.02}).observe(cv);
  })();

  /* ---------- 横向创区 ---------- */
  var pin = $("#zonesPin"), track = $("#zoneTrack");
  var zoneNow = $("#zoneNow"), zoneBar = $("#zoneBar");
  var zState = { x: 0 };
  function zoneUpdate(){
    if(!pin || !track) return;
    var wide = window.innerWidth > 900;
    if(!wide || reduce){
      track.style.transform = "none";
      if(zoneBar) zoneBar.style.width = "100%";
      if(zoneNow) zoneNow.textContent = "01";
      return;
    }
    var rect = pin.getBoundingClientRect();
    var total = pin.offsetHeight - window.innerHeight;
    var prog = clamp(-rect.top / (total || 1));
    var maxX = track.scrollWidth - window.innerWidth;
    zState.x = -prog * maxX;
    track.style.transform = "translate3d(" + zState.x + "px,0,0)";
    var idx = Math.round(prog * 4) + 1;
    if(zoneNow) zoneNow.textContent = ("0" + idx).slice(-2);
    if(zoneBar) zoneBar.style.width = (prog * 100) + "%";
  }

  /* ---------- 百城球体 ---------- */
  (function globe(){
    var cv = $("#globe"); if(!cv) return;
    var ctx = cv.getContext("2d");
    var W=0,H=0,R=0,CX=0,CY=0,DPR=Math.min(window.devicePixelRatio||1,2);
    var cities = [
      {n:"长沙", la:28.2, lo:112.9, hot:true},{n:"武汉", la:30.6, lo:114.3, hot:true},
      {n:"成都", la:30.7, lo:104.1, hot:true},{n:"漳州", la:24.5, lo:117.6, hot:true},
      {n:"昆明", la:25.0, lo:102.7, hot:true},{n:"深圳", la:22.5, lo:114.1, hot:true},
      {n:"北京", la:39.9, lo:116.4},{n:"上海", la:31.2, lo:121.5},{n:"台北", la:25.0, lo:121.5},
      {n:"香港", la:22.3, lo:114.2},{n:"新加坡", la:1.35, lo:103.8},{n:"吉隆坡", la:3.1, lo:101.7},
      {n:"东京", la:35.7, lo:139.7},{n:"首尔", la:37.5, lo:127.0},{n:"悉尼", la:-33.9, lo:151.2},
      {n:"伦敦", la:51.5, lo:-0.1},{n:"巴黎", la:48.9, lo:2.35},{n:"纽约", la:40.7, lo:-74.0},
      {n:"洛杉矶", la:34.05, lo:-118.2},{n:"多伦多", la:43.7, lo:-79.4},{n:"圣保罗", la:-23.5, lo:-46.6},
      {n:"迪拜", la:25.2, lo:55.3},{n:"莫斯科", la:55.8, lo:37.6},{n:"约翰内斯堡", la:-26.2, lo:28.0}
    ];
    var tilt = -0.42, ang = 0;
    function size(){
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W*DPR; cv.height = H*DPR;
      ctx.setTransform(DPR,0,0,DPR,0,0);
      R = Math.min(W,H)*.38; CX = W/2; CY = H/2;
    }
    size(); window.addEventListener("resize", size);
    function proj(la, lo){
      var phi = (90 - la) * Math.PI/180;
      var th = (lo + ang) * Math.PI/180;
      var x = Math.sin(phi) * Math.cos(th);
      var y = Math.cos(phi);
      var z = Math.sin(phi) * Math.sin(th);
      var y2 = y*Math.cos(tilt) - z*Math.sin(tilt);
      var z2 = y*Math.sin(tilt) + z*Math.cos(tilt);
      return {x:x, y:y2, z:z2};
    }
    function drawGlobe(now){
      var t = now/1000;
      if(!reduce) ang = t * 9;
      ctx.clearRect(0,0,W,H);
      // 球体
      var sph = ctx.createRadialGradient(CX - R*.22, CY - R*.28, R*.05, CX, CY, R*1.02);
      sph.addColorStop(0, "rgba(18,224,140,.16)");
      sph.addColorStop(.62, "rgba(18,224,140,.05)");
      sph.addColorStop(1, "rgba(217,255,61,.03)");
      ctx.beginPath(); ctx.arc(CX,CY,R,0,Math.PI*2); ctx.fillStyle = sph; ctx.fill();
      // 外圈
      ctx.beginPath(); ctx.arc(CX,CY,R,0,Math.PI*2);
      ctx.strokeStyle = "rgba(217,255,61,.34)"; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.arc(CX,CY,R*1.06,0,Math.PI*2);
      ctx.strokeStyle = "rgba(217,255,61,.12)"; ctx.stroke();
      ctx.beginPath(); ctx.arc(CX,CY,R*1.13,0,Math.PI*2);
      ctx.strokeStyle = "rgba(255,255,255,.08)"; ctx.stroke();

      // 经纬
      var i, j;
      for(i=-180;i<180;i+=20){
        var prev = null;
        for(j=-88;j<=88;j+=4){
          var pt = proj(j, i);
          var sx = CX + pt.x*R, sy = CY - pt.y*R;
          if(prev && pt.z > -0.25){
            ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(sx, sy);
            ctx.strokeStyle = "rgba(217,255,61," + (pt.z > 0 ? .22 : .055) + ")";
            ctx.lineWidth = 1; ctx.stroke();
          }
          prev = {x:sx, y:sy};
        }
      }
      for(i=-80;i<=80;i+=20){
        var pv = null;
        for(j=-180;j<=180;j+=4){
          var pt2 = proj(i, j);
          var sx2 = CX + pt2.x*R, sy2 = CY - pt2.y*R;
          if(pv && pt2.z > -0.25){
            ctx.beginPath(); ctx.moveTo(pv.x, pv.y); ctx.lineTo(sx2, sy2);
            ctx.strokeStyle = "rgba(255,255,255," + (pt2.z > 0 ? .14 : .045) + ")";
            ctx.lineWidth = 1; ctx.stroke();
          }
          pv = {x:sx2, y:sy2};
        }
      }
      // 城市点
      var front = [];
      for(i=0;i<cities.length;i++){
        var c = cities[i], q = proj(c.la, c.lo);
        if(q.z <= 0) continue;
        var x = CX + q.x*R, y = CY - q.y*R;
        var rad = c.hot ? 3.2 : 1.9;
        var a = .3 + q.z*.65;
        ctx.beginPath(); ctx.arc(x,y,rad + (c.hot?Math.sin(t*2+i)*.6:0),0,Math.PI*2);
        ctx.fillStyle = c.hot ? "rgba(217,255,61," + (0.55 + q.z*.45) + ")" : "rgba(243,243,236," + a + ")";
        ctx.fill();
        if(c.hot){
          ctx.beginPath(); ctx.arc(x,y,rad*3.4,0,Math.PI*2);
          ctx.strokeStyle = "rgba(217,255,61,.16)"; ctx.lineWidth = 1; ctx.stroke();
          front.push({x:x,y:y,n:c.n});
        }
      }
      // 连线：昆明到各创区
      var base = cities[4];
      var bp = proj(base.la, base.lo);
      if(bp.z > 0){
        var bx = CX + bp.x*R, by = CY - bp.y*R;
        for(i=0;i<front.length;i++){
          if(front[i].x === bx && front[i].y === by) continue;
          var mx2 = (bx + front[i].x)/2, my2 = (by + front[i].y)/2;
          var dx = front[i].x - bx, dy = front[i].y - by;
          var cx2 = mx2 - dy*.22, cy2 = my2 + dx*.22;
          ctx.beginPath();
          ctx.moveTo(bx,by);
          ctx.quadraticCurveTo(cx2, cy2, front[i].x, front[i].y);
          var pulse = (Math.sin(t*1.6 + i*.8)*.5 + .5);
          ctx.strokeStyle = "rgba(18,224,140," + (0.08 + pulse*.16) + ")";
          ctx.lineWidth = 1; ctx.stroke();
        }
      }
      // 标注重点城市
      ctx.font = "500 10px 'Noto Sans SC',sans-serif";
      for(i=0;i<front.length;i++){
        if(front[i].n !== "昆明" && front[i].n !== "长沙" && front[i].n !== "武汉") continue;
        ctx.fillStyle = "rgba(217,255,61,.75)";
        ctx.fillText(front[i].n, front[i].x + 7, front[i].y - 6);
      }
      if(!reduce) requestAnimationFrame(drawGlobe);
    }
    var gVisible = false, gRunning = false;
    function gFrame(now){
      if(!gVisible){ gRunning = false; return; }
      drawGlobe(now);
      if(reduce){ gRunning = false; return; }
      requestAnimationFrame(gFrame);
    }
    new IntersectionObserver(function(es){
      es.forEach(function(en){
        gVisible = en.isIntersecting;
        if(gVisible && !gRunning){ gRunning = true; requestAnimationFrame(gFrame); }
      });
    }, {threshold:.05}).observe(cv);
  })();

  /* ---------- 卡片 3D 倾斜 ---------- */
  if(fine){
    $$("[data-tilt]").forEach(function(card){
      card.addEventListener("pointermove", function(e){
        var r = card.getBoundingClientRect();
        var dx = (e.clientX - r.left)/r.width - .5;
        var dy = (e.clientY - r.top)/r.height - .5;
        card.style.transform = "perspective(900px) rotateY(" + (dx*9) + "deg) rotateX(" + (-dy*9) + "deg) translateY(-4px)";
      });
      card.addEventListener("pointerleave", function(){ card.style.transform = ""; });
    });
  }

  /* ---------- 作品悬停图 ---------- */
  var hov = $("#hoverImg");
  if(hov && fine){
    var hImg = hov.querySelector("img");
    var rows = $$(".track-row");
    rows.forEach(function(row){
      row.addEventListener("pointerenter", function(){
        if(hImg) hImg.src = row.getAttribute("data-img");
        hov.classList.add("on");
      });
      row.addEventListener("pointerleave", function(){ hov.classList.remove("on"); });
    });
    var hx = 0, hy = 0, tx = 0, ty = 0;
    document.addEventListener("pointermove", function(e){
      tx = e.clientX; ty = e.clientY;
    });
    (function follow(){
      hx = lerp(hx, tx, .18); hy = lerp(hy, ty, .18);
      var tiltY = clamp((tx - hx) * .6, -12, 12);
      hov.style.top = "0"; hov.style.left = "0";
      hov.style.marginLeft = "0";
      hov.style.transform = "translate3d(" + hx + "px," + hy + "px,0) translate(-50%,-50%) rotate(" + (tiltY*.6 - 2) + "deg) scale(" + (hov.classList.contains("on") ? 1 : .85) + ")";
      requestAnimationFrame(follow);
    })();
  }

  /* ---------- 倒计时 ---------- */
  var target = new Date("2026-12-31T23:59:59+08:00").getTime();
  var cdD = $("#cdD"), cdH = $("#cdH"), cdM = $("#cdM"), cdS = $("#cdS");
  function pad(v, n){ var s = String(Math.max(0, v)); while(s.length < n) s = "0" + s; return s; }
  var lastSec = -1;
  function tickCount(){
    var diff = target - Date.now();
    if(diff < 0) diff = 0;
    var d = Math.floor(diff/86400000);
    var h = Math.floor(diff%86400000/3600000);
    var m = Math.floor(diff%3600000/60000);
    var s = Math.floor(diff%60000/1000);
    if(cdD) cdD.textContent = pad(d,3);
    if(cdH) cdH.textContent = pad(h,2);
    if(cdM) cdM.textContent = pad(m,2);
    if(cdS) cdS.textContent = pad(s,2);
    if(s !== lastSec && cdS){
      lastSec = s;
      var cell = cdS.parentNode;
      cell.classList.add("flash");
      setTimeout(function(){ cell.classList.remove("flash"); }, 260);
    }
  }
  tickCount(); setInterval(tickCount, 1000);

  /* ---------- 时钟 ---------- */
  var clock = $("#clock");
  function tickClock(){
    if(!clock) return;
    try{
      clock.textContent = new Date().toLocaleTimeString("zh-CN", {timeZone:"Asia/Shanghai", hour12:false});
    }catch(e){
      var d2 = new Date();
      clock.textContent = pad(d2.getHours(),2) + ":" + pad(d2.getMinutes(),2) + ":" + pad(d2.getSeconds(),2);
    }
  }
  tickClock(); setInterval(tickClock, 1000);
  var year = $("#year"); if(year) year.textContent = new Date().getFullYear();

  /* ---------- 跑马灯复制 ---------- */
  $$(".ticker-track").forEach(function(tr){
    tr.innerHTML = tr.innerHTML + tr.innerHTML;
  });

  /* ---------- 滚动驱动 ---------- */
  var ticking = false;
  function onScroll(){
    updateProgress();
    zoneUpdate();
    ticking = false;
  }
  window.addEventListener("scroll", function(){
    if(!ticking){ ticking = true; requestAnimationFrame(onScroll); }
  }, {passive:true});
  window.addEventListener("resize", function(){ zoneUpdate(); });
  zoneUpdate();

  /* ---------- 背景音乐：循环 + 渐强进入 ---------- */
  var bgmBtn = $("#sound"), bgmTxt = $("#soundTxt"), bgmEl = $("#bgm");
  if(bgmEl && bgmBtn){
    var BGM_VOL = .38;            // 目标音量：能听见但不压过人声内容
    var BGM_FADE = 7000;          // 进站渐强时长（7 秒从 0 推到目标音量）
    var BGM_KEY = "qccg-bgm-muted";
    var bgmFade = null, bgmUnlocked = false, bgmGestureAt = -1e9;

    bgmEl.loop = true;
    bgmEl.volume = 0;
    bgmEl.muted = true;           // 静音起播：绕过浏览器有声自动播放拦截

    function bgmFadeTo(target, ms){
      clearInterval(bgmFade);
      var from = bgmEl.volume, t0 = performance.now();
      bgmFade = setInterval(function(){
        var k = clamp((performance.now() - t0) / Math.max(1, ms));
        var e = k * k * (3 - 2 * k);            // smoothstep，起手更柔
        bgmEl.volume = clamp(from + (target - from) * e);
        if(k >= 1){ bgmEl.volume = clamp(target); clearInterval(bgmFade); bgmFade = null; }
      }, 40);
    }
    function bgmMark(on){
      bgmBtn.classList.toggle("on", on);
      bgmBtn.setAttribute("aria-pressed", on ? "true" : "false");
      if(bgmTxt) bgmTxt.textContent = on ? "SOUND ON" : "SOUND OFF";
    }
    function bgmPlay(){
      var p = bgmEl.play();
      return p && p.then ? p.then(function(){ return true; }).catch(function(){ return false; }) : Promise.resolve(true);
    }

    bgmEl.addEventListener("playing", function(){ bgmMark(!bgmEl.muted); });
    bgmEl.addEventListener("pause", function(){ bgmMark(false); });

    // 首次交互：同步解除静音并开始渐强（不依赖 play() 的 Promise 时序）
    function bgmUnlock(){
      bgmGestureAt = performance.now();
      if(bgmUnlocked) return;
      bgmUnlocked = true;
      if(sessionStorage.getItem(BGM_KEY) === "1") return;
      bgmEl.muted = false;
      var p = bgmPlay();
      bgmFadeTo(BGM_VOL, BGM_FADE);
      bgmMark(true);
      if(p && p.catch){
        p.catch(function(){ bgmEl.muted = true; bgmEl.volume = 0; bgmMark(false); });
      }
    }
    ["pointerdown","touchstart","keydown","wheel","scroll"].forEach(function(t){
      window.addEventListener(t, bgmUnlock, {capture:true, passive:true});
    });

    bgmBtn.addEventListener("click", function(){
      var justWoke = performance.now() - bgmGestureAt < 700;
      if(!bgmEl.paused && !bgmEl.muted && !justWoke){        // 关：淡出后暂停
        sessionStorage.setItem(BGM_KEY, "1");
        bgmUnlocked = true;
        bgmFadeTo(0, 800);
        setTimeout(function(){
          if(bgmEl.volume <= .02){ bgmEl.pause(); bgmEl.muted = true; bgmMark(false); }
        }, 860);
        return;
      }
      if(justWoke && !bgmEl.paused && !bgmEl.muted) return;  // 手势刚唤醒，忽略这次点击
      sessionStorage.removeItem(BGM_KEY);                    // 开：重新渐强
      bgmEl.muted = false;
      bgmPlay();
      bgmFadeTo(BGM_VOL, 2200);
      bgmMark(true);
    });

    if(sessionStorage.getItem(BGM_KEY) !== "1"){ bgmPlay(); } // 进站即静音起播，首次交互后渐强
    bgmMark(false);
  }

  /* ---------- 锚点平滑（兼容） ---------- */
  $$('a[href^="#"]').forEach(function(a){
    a.addEventListener("click", function(e){
      var id = a.getAttribute("href");
      if(id.length < 2) return;
      var el = document.querySelector(id);
      if(!el) return;
      e.preventDefault();
      closeMenu();
      var top = el.getBoundingClientRect().top + window.pageYOffset - (nav ? nav.offsetHeight + 14 : 80);
      window.scrollTo({top: top, behavior: reduce ? "auto" : "smooth"});
    });
  });
})();

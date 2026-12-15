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

  /* ---------- 自定义光标：丝滑墨线 + 音符掉落 ---------- */
  if(fine && !reduce){
    document.documentElement.classList.add("has-ink-cur");
    var inkC = $("#inkCur"), icx = inkC ? inkC.getContext("2d") : null;
    var IC_DPR = Math.min(window.devicePixelRatio || 1, 2);
    function inkSize(){
      if(!inkC) return;
      inkC.width = window.innerWidth * IC_DPR;
      inkC.height = window.innerHeight * IC_DPR;
      if(icx) icx.setTransform(IC_DPR, 0, 0, IC_DPR, 0, 0);
    }
    inkSize();
    window.addEventListener("resize", inkSize);

    /* 手感参数 */
    var CFG = {
      trail: 340,      /* 墨线保留时长 ms */
      width: 9.0,      /* 尾部最宽 */
      ease: 15,        /* 指针跟随平滑系数，越小越顺、越跟手慢 */
      gap: 36,         /* 每隔多少像素撒一个音符 */
      maxNotes: 30,
      ttlMin: .55,
      ttlMax: .88
    };

    var LIME = [217,255,61], GOLD = [240,196,106];
    var LIME_HI = [238,255,150], GOLD_HI = [252,214,132];

    var P0 = { x: window.innerWidth/2, y: window.innerHeight/2 };  /* 真实指针 */
    var S  = { x: P0.x, y: P0.y, vx: 0, vy: 0, sp: 0 };             /* 平滑后的笔尖 */
    var PT = [], NT = [], SPAWN = { x: 0, y: 0, has: false };
    var LAST = performance.now(), LM = 0, HOT = false, HOT_T = 0;

    function icMove(e){ P0.x = e.clientX; P0.y = e.clientY; LM = performance.now(); }
    document.addEventListener("pointermove", icMove, {passive: true});
    document.addEventListener("mousemove", icMove, {passive: true});
    document.addEventListener("pointerdown", function(){ for(var i = 0; i < 3; i++) icNote(1); }, {passive: true});

    function easeOutCubic(t){ return 1 - Math.pow(1 - t, 3); }
    function smoothstep(t){ return t * t * (3 - 2 * t); }

    function icNote(boost){
      var k = boost || 0;
      var back = PT.length > 4 ? PT[Math.max(0, PT.length - 2 - (Math.random() * 6 | 0))] : null;
      var ox = (back ? back.x : S.x) + (Math.random() - .5) * 10;
      var oy = (back ? back.y : S.y) + (Math.random() - .5) * 10;
      var gold = HOT || Math.random() < .16;
      NT.push({
        x: ox, y: oy,
        vx: S.vx * .10 + (Math.random() - .5) * (70 + k * 190),
        vy: S.vy * .10 - 58 - Math.random() * (68 + k * 90),
        g: 200 + Math.random() * 130,
        rot: (Math.random() - .5) * .9,
        rv: (Math.random() - .5) * 1.5,
        life: 0,
        ttl: CFG.ttlMin + Math.random() * (CFG.ttlMax - CFG.ttlMin),
        size: 16 + Math.random() * 5,
        c: gold ? GOLD : LIME,
        c2: gold ? GOLD_HI : LIME_HI,
        wob: Math.random() * 6.2832
      });
      if(NT.length > CFG.maxNotes) NT.shift();
    }

    function icNotePath(n, alpha, grow){
      var sc = n.size / 16 * (0.5 + 0.5 * grow);
      var hot = alpha > .55;
      icx.save();
      icx.translate(n.x, n.y);
      icx.rotate(n.rot);
      icx.scale(sc, sc);
      icx.globalAlpha = alpha;
      icx.fillStyle = "rgb(" + (hot ? n.c2 : n.c).join(",") + ")";
      icx.fillRect(2.0, -12.2, 2.4, 19.8);
      icx.beginPath();
      icx.ellipse(-2.4, 6.6, 6.6, 3.5, -.36, 0, 6.2832);
      icx.fill();
      icx.globalAlpha = alpha * .45;
      icx.shadowColor = "rgba(" + n.c.join(",") + ",.85)";
      icx.shadowBlur = 9;
      icx.beginPath();
      icx.ellipse(-2.4, 6.6, 6.6, 3.5, -.36, 0, 6.2832);
      icx.fill();
      icx.shadowBlur = 0;
      icx.restore();
    }

    (function icLoop(now){
      requestAnimationFrame(icLoop);
      if(!icx) return;
      var dt = Math.min(50, now - LAST); LAST = now;
      var dts = dt / 1000;

      /* 指针低通，笔尖永远走在指针后面一点点 */
      var kf = 1 - Math.exp(-CFG.ease * dts);
      var nx = S.x + (P0.x - S.x) * kf, ny = S.y + (P0.y - S.y) * kf;
      S.vx = (nx - S.x) / dts; S.vy = (ny - S.y) / dts;
      S.sp = Math.hypot(S.vx, S.vy);
      S.x = nx; S.y = ny;

      if(now - HOT_T > 120){
        HOT_T = now;
        var hit = document.elementFromPoint(P0.x, P0.y);
        HOT = !!(hit && hit.closest && hit.closest("a,button,.step,.zone-panel,[data-mag]"));
      }

      var moving = (now - LM) < 130;

      /* 采样：每个动画帧取一次平滑后的笔尖，点距均匀，线就不会抖 */
      if(moving) PT.push({ x: S.x, y: S.y, t: now });
      while(PT.length && now - PT[0].t > CFG.trail) PT.shift();
      while(PT.length > 30) PT.shift();

      /* 沿路径撒音符 */
      if(S.sp > 80 && PT.length > 4){
        if(!SPAWN.has){ SPAWN.x = S.x; SPAWN.y = S.y; SPAWN.has = true; }
        var d = Math.hypot(S.x - SPAWN.x, S.y - SPAWN.y);
        if(d > CFG.gap){
          icNote(0);
          SPAWN.x = S.x; SPAWN.y = S.y;
        }
      } else if(S.sp < 30){
        SPAWN.has = false;
      }

      icx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      var idleFade = clamp(1 - (now - LM - 60) / 300, 0, 1);

      /* 墨线：单条连续色带（无接缝），外加一层柔光和笔尖微光 */
      if(PT.length > 2 && idleFade > 0){
        var nPts = PT.length;
        var head = PT[nPts - 1], tail = PT[0];
        function ribbon(mul, wf, ofs){
          var L = [], R = [];
          for(var q = 0; q < nPts; q++){
            var f2 = q / (nPts - 1);
            var hw = (.3 + CFG.width * Math.pow(f2, 2) * wf) * mul + ofs;
            var pa = PT[Math.max(0, q - 1)], pb = PT[Math.min(nPts - 1, q + 1)];
            var dx2 = pb.x - pa.x, dy2 = pb.y - pa.y, dl2 = Math.hypot(dx2, dy2) || 1;
            var nx2 = -dy2 / dl2, ny2 = dx2 / dl2;
            L.push({ x: PT[q].x + nx2 * hw, y: PT[q].y + ny2 * hw });
            R.push({ x: PT[q].x - nx2 * hw, y: PT[q].y - ny2 * hw });
            if(q > 0){ /* 相邻点之间用二次曲线连顺 */ }
          }
          icx.beginPath();
          icx.moveTo(L[0].x, L[0].y);
          for(var i2 = 1; i2 < nPts; i2++){
            var mx = (L[i2-1].x + L[i2].x) / 2, my = (L[i2-1].y + L[i2].y) / 2;
            icx.quadraticCurveTo(L[i2-1].x, L[i2-1].y, mx, my);
          }
          icx.lineTo(head.x, head.y);
          for(var i3 = nPts - 1; i3 >= 1; i3--){
            var mx2 = (R[i3-1].x + R[i3].x) / 2, my2 = (R[i3-1].y + R[i3].y) / 2;
            icx.quadraticCurveTo(R[i3].x, R[i3].y, mx2, my2);
          }
          icx.lineTo(R[0].x, R[0].y);
          icx.closePath();
        }

        icx.save();
        icx.globalCompositeOperation = "lighter";
        icx.globalAlpha = idleFade;

        /* 外层柔光 */
        var gh = icx.createLinearGradient(tail.x, tail.y, head.x, head.y);
        gh.addColorStop(0,   "rgba(90,200,60,0)");
        gh.addColorStop(.45, "rgba(140,235,80,.045)");
        gh.addColorStop(.82, "rgba(190,255,90,.10)");
        gh.addColorStop(1,   "rgba(220,255,140,.16)");
        ribbon(1, 2.4, 5.5);
        icx.fillStyle = gh;
        icx.filter = "blur(6px)";
        icx.fill();
        icx.filter = "none";

        /* 主体 */
        var gb = icx.createLinearGradient(tail.x, tail.y, head.x, head.y);
        gb.addColorStop(0,   "rgba(150,240,80,0)");
        gb.addColorStop(.35, "rgba(190,255,92,.12)");
        gb.addColorStop(.75, "rgba(226,255,130,.34)");
        gb.addColorStop(1,   "rgba(250,255,214,.72)");
        ribbon(1, 1, 0);
        icx.fillStyle = gb;
        icx.fill();

        /* 亮芯 */
        var gc = icx.createLinearGradient(tail.x, tail.y, head.x, head.y);
        gc.addColorStop(0,   "rgba(255,255,230,0)");
        gc.addColorStop(.6,  "rgba(250,255,210,.16)");
        gc.addColorStop(1,   "rgba(255,255,240,.55)");
        ribbon(.34, 1, 0);
        icx.fillStyle = gc;
        icx.fill();

        /* 笔尖微光 */
        var bloom = icx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 20);
        bloom.addColorStop(0, "rgba(250,255,215," + (.14 * idleFade).toFixed(3) + ")");
        bloom.addColorStop(.5, "rgba(210,255,110," + (.06 * idleFade).toFixed(3) + ")");
        bloom.addColorStop(1, "rgba(180,255,80,0)");
        icx.fillStyle = bloom;
        icx.beginPath(); icx.arc(head.x, head.y, 20, 0, 6.2832); icx.fill();

        icx.restore();
      }

      /* 音符：0.1s 长出来，后半程按 smoothstep 化开 */
      for(var j = NT.length - 1; j >= 0; j--){
        var n = NT[j];
        n.life += dts;
        if(n.life >= n.ttl){ NT.splice(j, 1); continue; }
        n.vy += n.g * dts;
        n.vx *= (1 - .9 * dts);
        n.vy *= (1 - .28 * dts);
        n.x += n.vx * dts + Math.sin(n.life * 2.2 + n.wob) * .35;
        n.y += n.vy * dts;
        n.rot += n.rv * dts;
        var grow = easeOutCubic(clamp(n.life / .11, 0, 1));
        var outT = clamp((n.life - n.ttl * .42) / (n.ttl * .58), 0, 1);
        icNotePath(n, grow * (1 - smoothstep(outT)), grow);
      }
    })(performance.now());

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
    var waves = [], lastSig = 0;   // 起音冲击波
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
      var B = window.__BEAT || null;
      var live = !!(B && B.live);
      var push = live ? (B.push || 0) : 0;   // 跟鼓点走的包络：跳起有劲，落下干净
      var hit  = live ? (B.hit  || 0) : 0;   // 起音瞬间的 0→1 冲击
      var base = Math.min(W,H) * .19 * (1 + push * .11);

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
          // 有声时：整体随包络撑起 + 频谱逐根起伏 + 起音瞬间一根箭
          var spec = (live && B.bands) ? B.bands[3 + ((i / N) * 96 | 0)] / 255 : 0;
          var len = base * (.12 + wob*.5) * (.6 + wob2*.7) * (1 + push*.5 + spec*.95 + hit*.6)
                  + mAct*22 + push*base*.5 + hit*base*.35;
          var r0 = base*1.02, r1 = r0 + len;
          var x0 = cx + Math.cos(ang)*r0, y0 = cy + Math.sin(ang)*r0;
          var x1 = cx + Math.cos(ang)*r1, y1 = cy + Math.sin(ang)*r1;
          ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1);
          var g = ctx.createLinearGradient(x0,y0,x1,y1);
          g.addColorStop(0, "rgba(18,224,140," + (.5 + hit*.3).toFixed(2) + ")");
          g.addColorStop(1, wob > .6
            ? "rgba(240,196,106," + (.16 + spec*.34).toFixed(2) + ")"
            : "rgba(217,255,61," + (.10 + hit*.32).toFixed(2) + ")");
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.1 + hit*1.0 + spec*.5;
          ctx.stroke();
        }
        // 冲击波：一拍一圈，780ms 内扩散到 2.4 倍
        var sig = live ? (B.kickSig || 0) : 0;
        if(sig !== lastSig){ lastSig = sig; if(live && waves.length < 3) waves.push(now); }
        for(var w=waves.length-1;w>=0;w--){
          var age = (now - waves[w]) / 780;
          if(age >= 1 || age < 0){ waves.splice(w,1); continue; }
          var rr = base * (.9 + age * 2.4);
          ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI*2);
          ctx.strokeStyle = "rgba(217,255,61," + (.20 * (1-age)).toFixed(3) + ")";
          ctx.lineWidth = 1 + (1-age) * 1.6;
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
    if(cdD) cdD.textContent = pad(d, d>=100?3:2);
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

  /* ---------- 背景音乐：进站即响 + 渐强 ---------- */
  var bgmBtn = $("#sound"), bgmTxt = $("#soundTxt"), bgmEl = $("#bgm");
  if(bgmEl && bgmBtn){
    var BGM_VOL   = .46;   // 目标音量
    var BGM_FADE  = 2200;  // 进站渐强：2.2 秒起手就听得见
    var BGM_WAKE  = 700;   // 首次手势唤醒后的渐强
    var BGM_KEY   = "qccg-bgm-muted";
    var bgmFade = null, bgmUnlocked = false, bgmGestureAt = -1e9, bgmTries = 0;

    bgmEl.loop = true;
    bgmEl.preload = "auto";
    bgmEl.volume = 0;
    bgmEl.muted = false;          // 先试有声自动播放；被拦再静音占位并轮询解锁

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
    function bgmOn(){
      bgmUnlocked = true;
      bgmFadeTo(BGM_VOL, bgmEl.volume > .01 ? BGM_FADE : BGM_WAKE);
      bgmMark(true);
      bgmBtn.classList.remove("hint");
      audioTap();
    }
    function bgmHint(on){
      bgmBtn.classList.toggle("hint", !!on);
      if(on) setTimeout(function(){ bgmBtn.classList.remove("hint"); }, 9000);
    }
    /* ---------- 音频分析：起音检测 + 分频段竖条，让动效踩在鼓点上 ---------- */
    var BEAT = window.__BEAT = {bass:0, low:0, mid:0, high:0, bassS:0, energy:0, push:0, hit:0,
                                bands:null, live:false, kickSig:0, flux:0, avgFlux:0, avg:0};
    var actx = null, analyser = null, freqData = null, tapSrc = null, beatRaf = 0;
    var waveBars = null, prevSpec = null, prevT = 0, glowEl = null, lastGlow = -1;
    var BAR_IDX = [];   // 12 根竖条各管一段频率
    (function(){
      for(var i = 0; i < 12; i++){
        BAR_IDX.push(Math.round(2 + Math.pow(i / 11, 1.55) * 94));
      }
    })();
    var barAvg = [];    // 每根竖条的慢速均值，用来自适应增益
    for(var bi = 0; bi < 12; bi++) barAvg.push(0);
    function audioTap(){
      if(analyser || !bgmEl) return;
      try{
        var AC = window.AudioContext || window.webkitAudioContext;
        if(!AC) return;
        actx = new AC();
        tapSrc = actx.createMediaElementSource(bgmEl);
        analyser = actx.createAnalyser();
        analyser.fftSize = 1024;                // 512 个频段，低频更细，起音更准
        analyser.smoothingTimeConstant = .6;
        analyser.minDecibels = -94;
        tapSrc.connect(analyser);
        analyser.connect(actx.destination);
        freqData = new Uint8Array(analyser.frequencyBinCount);
        waveBars = document.querySelectorAll(".wave i");
        if(!beatRaf) beatRaf = requestAnimationFrame(audioTick);
      }catch(e){ analyser = null; }
    }
    function audioTick(){
      if(!analyser) return;
      if(actx.state === "suspended") actx.resume();
      analyser.getByteFrequencyData(freqData);
      var n = freqData.length, i, now = performance.now();
      var dt = prevT ? Math.min(.06, (now - prevT) / 1000) : .016;
      prevT = now;

      var bass = 0; for(i = 1;  i <= 9;  i++) bass += freqData[i]; bass /= 9 * 255;
      var low  = 0; for(i = 1;  i <= 18; i++) low  += freqData[i]; low  /= 18 * 255;
      var mid  = 0; for(i = 10; i <= 44; i++) mid  += freqData[i]; mid  /= 35 * 255;
      var high = 0; for(i = 60; i <= 120; i++) high += freqData[i]; high /= 61 * 255;
      var en   = 0; for(i = 1;  i <  n;   i++) en   += freqData[i]; en   /= (n - 1) * 255;

      BEAT.bass = bass; BEAT.low = low; BEAT.mid = mid; BEAT.high = high;
      BEAT.energy = en; BEAT.bands = freqData;
      BEAT.live = !bgmEl.paused && !bgmEl.muted && bgmEl.volume > .01;

      // 慢速均值（半衰约 1.2 秒），用来判断“这一下比平时狠多少”
      var kSlow = 1 - Math.pow(.5, dt / 1.2);
      BEAT.avg = (BEAT.avg || 0) + (bass - (BEAT.avg || 0)) * kSlow;

      // 起音检测：低频正向通量（spectral flux）。只看“涨”，不看“落”，才不会把尾音当鼓点
      var flux = 0;
      for(i = 1; i <= 18; i++){
        var d = freqData[i] - (prevSpec ? prevSpec[i] : 0);
        if(d > 0) flux += d;
      }
      flux /= 18 * 255;
      flux *= 0.0167 / Math.max(.008, dt);      // 归一化到 60fps，换设备也不飘
      if(!prevSpec) prevSpec = new Uint8Array(n);
      for(i = 1; i <= 18; i++) prevSpec[i] = freqData[i];
      BEAT.avgFlux = (BEAT.avgFlux || 0) + (flux - (BEAT.avgFlux || 0)) * kSlow;
      BEAT.flux = flux;

      var thr = Math.max(.010, (BEAT.avgFlux || 0) * 1.15);
      var rising = flux > (BEAT._lastFlux || 0);
      BEAT._lastFlux = flux;
      BEAT._cool = Math.max(0, (BEAT._cool || 0) - dt);
      var onset = flux > thr && rising && bass > .15 && BEAT.live && BEAT._cool <= 0;

      // 包络：起音 1 帧到顶，约 120ms 落光；push 再慢一点，形成“跳—落”的层次
      BEAT.hit  = (BEAT.hit  || 0) * Math.pow(.5, dt / 0.12);
      BEAT.push = (BEAT.push || 0) * Math.pow(.5, dt / 0.30);
      if(onset){
        BEAT.hit = 1;
        BEAT.kickSig = (BEAT.kickSig || 0) + 1;
        BEAT.avgFlux = Math.max(flux * .8, BEAT.avgFlux || 0);   // 一拍之后抬基线，压掉余振重复计数
        BEAT._cool = .13;                                        // 130ms 冷却，进来一串鼓点也不会连成糊
      }
      var punch = (bass / Math.max(.09, (BEAT.avg || 0) * 1.12) - .82) * 2.0;
      punch = punch > 1 ? 1 : (punch < 0 ? 0 : punch);
      if(BEAT.live) BEAT.push = Math.max(BEAT.push, punch * .9 + bass * .16, BEAT.hit);

      // bassS 保留给别处用：快攻慢放
      var tgt = BEAT.live ? Math.max(BEAT.push, bass * .5) : 0;
      BEAT.bassS += (tgt - BEAT.bassS) * (1 - Math.pow(.5, dt / (tgt > BEAT.bassS ? .05 : .18)));

      // 首屏光晕随拍呼吸（直接写内联，别为一行样式多传一个文件）
      if(!glowEl) glowEl = document.querySelector(".hero-glow");
      if(glowEl){
        var op = .88 + BEAT.push * .45;
        if(Math.abs(op - lastGlow) > .012){ lastGlow = op; glowEl.style.opacity = op.toFixed(3); }
      }

      // 12 根竖条：各管一段频率，各自归一化，起音即到顶
      if(waveBars && waveBars.length){
        if(BEAT.live){
          if(!document.body.classList.contains("audio-live")) document.body.classList.add("audio-live");
          for(i = 0; i < waveBars.length; i++){
            var idx = BAR_IDX[i % BAR_IDX.length];
            var v = freqData[idx] / 255;
            barAvg[i] = (barAvg[i] || 0) + (v - (barAvg[i] || 0)) * (1 - Math.pow(.5, dt / 1.6));
            var rel = v / Math.max(.055, barAvg[i] * 1.08 + .02);
            var norm = (rel - .7) * 1.5 + v * .55;
            norm = norm > 1 ? 1 : (norm < 0 ? 0 : norm);
            var cur = parseFloat(waveBars[i].dataset.h || 4);
            var next = Math.max(norm * 22, cur * Math.pow(.5, dt / 0.17));
            if(BEAT.hit > .5) next = Math.max(next, norm * 22, BEAT.hit * 4 + norm * 14);
            waveBars[i].dataset.h = next.toFixed(1);
            waveBars[i].style.height = Math.min(22, Math.max(4, next)).toFixed(1) + "px";
          }
        }else if(document.body.classList.contains("audio-live")){
          // 音乐停下：交还给 CSS 呼吸
          document.body.classList.remove("audio-live");
          for(i = 0; i < waveBars.length; i++){ waveBars[i].style.height = ""; waveBars[i].dataset.h = ""; }
          lastGlow = -1; if(glowEl) glowEl.style.opacity = "";
        }
      }
      beatRaf = requestAnimationFrame(audioTick);
    }

    bgmEl.addEventListener("playing", function(){ bgmMark(!bgmEl.muted); });
    bgmEl.addEventListener("pause", function(){ bgmMark(false); });

    // 缓冲就绪后再补一次静音起播：先让音频跑起来，首个手势只负责“解除静音”，出声零延迟
    function bgmMutedWarm(){
      if(bgmUnlocked || sessionStorage.getItem(BGM_KEY) === "1") return;
      if(!bgmEl.paused) return;
      bgmEl.muted = true; bgmEl.volume = 0;
      bgmPlay();
    }
    bgmEl.addEventListener("loadeddata", bgmMutedWarm);
    bgmEl.addEventListener("canplay", bgmMutedWarm);

    // 静音占位已起播时，持续尝试解除静音：一旦浏览器放行（站点权限 / 媒体参与度达标）立即有声
    function bgmRetry(){
      if(bgmUnlocked || bgmTries++ > 40) return;          // 首屏 20 秒内每 500ms 试一次
      setTimeout(function(){
        if(bgmUnlocked) return;
        if(sessionStorage.getItem(BGM_KEY) === "1") return;
        if(!document.hidden) bgmEl.muted = false;
        bgmPlay().then(function(ok){
          if(ok){ bgmOn(); }
          else { bgmEl.muted = true; bgmRetry(); }
        });
      }, 500);
    }

    // 首次交互：立刻有声（浏览器要求至少一次用户激活）
    function bgmUnlock(){
      bgmGestureAt = performance.now();
      if(sessionStorage.getItem(BGM_KEY) === "1") return;
      if(bgmUnlocked && !bgmEl.paused && !bgmEl.muted) return;
      bgmEl.muted = false;
      bgmPlay();
      bgmOn();
    }
    ["pointerdown","pointerup","mousedown","touchstart","touchend","keydown","wheel","scroll"].forEach(function(t){
      window.addEventListener(t, bgmUnlock, {capture:true, passive:true});
    });
    // 切回标签页时再试一次（部分浏览器在重新聚焦后放行）
    document.addEventListener("visibilitychange", function(){
      if(!document.hidden && !bgmUnlocked) bgmRetry();
    });

    bgmBtn.addEventListener("click", function(){
      var justWoke = performance.now() - bgmGestureAt < 900;
      if(!bgmEl.paused && !bgmEl.muted && !justWoke){        // 关：淡出后暂停
        sessionStorage.setItem(BGM_KEY, "1");
        bgmUnlocked = true;
        bgmFadeTo(0, 600);
        setTimeout(function(){
          if(bgmEl.volume <= .02){ bgmEl.pause(); bgmEl.muted = true; bgmMark(false); }
        }, 660);
        return;
      }
      if(justWoke && !bgmEl.paused && !bgmEl.muted) return;  // 手势刚唤醒，忽略这次点击
      sessionStorage.removeItem(BGM_KEY);                    // 开：重新渐强
      bgmEl.muted = false;
      bgmPlay();
      bgmOn();
    });

    // 进站即试有声起播
    if(sessionStorage.getItem(BGM_KEY) === "1"){
      bgmEl.muted = true; bgmEl.volume = 0; bgmPlay(); bgmMark(false);
    }else{
      bgmEl.muted = false; bgmEl.volume = 0;
      bgmPlay().then(function(ok){
        if(ok) bgmOn();
        else { bgmEl.muted = true; bgmEl.volume = 0; bgmPlay(); bgmMark(false); bgmHint(true); bgmRetry(); }
      });
      bgmMark(false);
    }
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

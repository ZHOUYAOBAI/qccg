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
      var kick = live ? (B.pulse || 0) : 0;  // 脉冲本体：低频包络 + 起音加成
      var env  = live ? (B.env  || 0) : 0;   // 能量包络：整首歌的起伏挂在它身上
      var base = Math.min(W,H) * .162 * (1 + env * .085 + kick * .03);

      if(!reduce){
        // 呼吸光晕：跟着能量连续收放，不是一拍一炸
        var hg = ctx.createRadialGradient(cx, cy, base * .1, cx, cy, base * 2.15);
        hg.addColorStop(0, "rgba(18,224,140," + (.025 + env * .045).toFixed(3) + ")");
        hg.addColorStop(1, "rgba(18,224,140,0)");
        ctx.fillStyle = hg;
        ctx.beginPath(); ctx.arc(cx, cy, base * 1.95, 0, Math.PI*2); ctx.fill();
        // 环
        for(var r=0;r<3;r++){
          ctx.beginPath();
          ctx.arc(cx, cy, base + r*base*.42, 0, Math.PI*2);
          ctx.strokeStyle = "rgba(217,255,61," + (0.05 - r*0.011 + env*0.075 + kick*0.10).toFixed(3) + ")";
          ctx.lineWidth = 0.8 + env*0.5 + kick*0.5;
          ctx.stroke();
        }
        // 声场条
        var SV = (live && B.specV) ? B.specV : null, SNV = SV ? SV.length : 0;
        var N = window.innerWidth < 800 ? 48 : 72;
        for(var i=0;i<N;i++){
          var ang = (i/N) * Math.PI*2 + t*.02;
          var wob = Math.sin(i*.31 + t*2.2) * .5 + .5;
          // 有声时：长度主要跟能量包络走（连续起伏），频谱逐根添细节，起音再补一记尖
          // 环形频谱：左边低频、右边高频，左右镜像。每根射线的长度就是它那一段的电平，
          // 所以整圈轮廓就是当下这段音乐的形状，一帧一变
          var uu = i / N, band = (uu < .5 ? uu * 2 : (1 - uu) * 2) * (SNV - 1);
          var bi2 = band | 0, fr = band - bi2;
          var sv0 = SV ? (SV[bi2] * (1 - fr) + SV[Math.min(SNV - 1, bi2 + 1)] * fr) : 0;
          var len = base * (.05 + sv0 * .55 + wob * .012) * (1 + kick * .18) + mAct * 6;
          if(len > base * .66) len = base * .66;        // 收着点，别冲出画面
          var r0 = base*1.02, r1 = r0 + len;
          var x0 = cx + Math.cos(ang)*r0, y0 = cy + Math.sin(ang)*r0;
          var x1 = cx + Math.cos(ang)*r1, y1 = cy + Math.sin(ang)*r1;
          ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1);
          var g = ctx.createLinearGradient(x0,y0,x1,y1);
          g.addColorStop(0, "rgba(18,224,140," + (.22 + env*.20 + kick*.22).toFixed(2) + ")");
          g.addColorStop(1, (sv0 > .82 || wob > .82)
            ? "rgba(240,196,106," + (.07 + sv0*.30 + env*.06 + kick*.10).toFixed(2) + ")"
            : "rgba(217,255,61," + (.06 + hit*.12 + env*.10 + kick*.18).toFixed(2) + ")");
          ctx.strokeStyle = g;
          ctx.lineWidth = 0.8 + kick*0.5 + sv0*1.1;
          ctx.stroke();
        }
        // 冲击波：一拍一圈，780ms 内扩散到 2.4 倍
        var sig = live ? (B.kickSig || 0) : 0;
        if(sig !== lastSig){ lastSig = sig; if(live && waves.length < 3) waves.push(now); }
        for(var w=waves.length-1;w>=0;w--){
          var age = (now - waves[w]) / 620;
          if(age >= 1 || age < 0){ waves.splice(w,1); continue; }
          var rr = base * (.94 + age * 2.1);
          ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI*2);
          ctx.strokeStyle = "rgba(217,255,61," + (.17 * (1-age) * (1-age)).toFixed(3) + ")";
          ctx.lineWidth = 0.7 + (1-age) * 1.1;
          ctx.stroke();
        }
        // 底部整幅频谱：从画面下沿长出来，最直白的那种“跟着歌跳”
        if(live && B.specV && B.specV.length){
          var sv = B.specV, sn = sv.length, bw = W / sn, qi, hh;
          for(qi = 0; qi < sn; qi++){
            hh = sv[qi] * H * .062;
            if(hh < .4) continue;
            ctx.fillStyle = "rgba(18,224,140," + (.05 + sv[qi] * .22).toFixed(3) + ")";
            ctx.fillRect(qi * bw + bw * .24, H - hh, Math.max(1, bw * .52), hh);
          }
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

  /* ---------- 背景音乐：进站即播、曲尾渐弱、无缝循环 ---------- */
  var bgmBtn = $("#sound"), bgmTxt = $("#soundTxt"), bgmEl = $("#bgm");
  if(bgmEl && bgmBtn){
    var BGM_VOL  = .46;    // 目标音量
    var BGM_KEY  = "qccg-bgm-muted";
    var TAIL     = 2.4;    // 曲尾渐弱时长（秒）
    var bgmWant  = 0;      // 用户期望音量（0 或 BGM_VOL）
    var bgmCur   = 0;      // 实际输出音量
    var tailMul  = 1;      // 曲尾渐弱系数
    var fastRamp = 0;      // >0：用快速收敛（首次手势、点按钮，200ms 内有声）
    var bgmUnlocked = false, bgmGestureAt = -1e9, bgmTries = 0, bgmLoopAt = 0;
    var FADE = 1.6, fadeT = 0, fadeDur = 1.6, lastWant = 0;   // 渐入时长
    var bgmMode = "idle";                         // idle / armed(静音走带) / live(出声)
    var BGM_DIAG = /[?&]diag=1/.test(location.search), diagAt = 0;
    var bgmUserOff = false, bgmTryN = 0, bgmHinted = false;

    if(window.__bgmEarlyTakeover) window.__bgmEarlyTakeover();   // 接管 head 里那个早期元素
    bgmEl.loop = false;          // 循环自己接管，要留出渐弱的时间
    bgmEl.preload = "auto";
    if(bgmEl.paused){            // 还没起跑（或 head 里那次被挡了）才重置，别把已经在跑的打断
      bgmEl.volume = 0;
      bgmEl.muted = false;
      try{ bgmEl.load(); }catch(e){}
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
    function bgmSilentStart(){
      if(!bgmEl.paused) return;
      bgmEl.muted = false;
      bgmEl.volume = 0;
      bgmPlay();
    }

    // 音量只有一个出口：曲尾渐弱、点按钮开关、首次手势唤醒，全在这里合流，
    // 不会互相抢着写 volume（上一版"点了要等好久"就是渐强和静音起播在打架）
    var bgmLast = performance.now();
    function bgmTick(){
      var now = performance.now();
      var dt = Math.min(.12, Math.max(.001, (now - bgmLast) / 1000));
      bgmLast = now;
      var dur = bgmEl.duration;
      if(!bgmEl.paused && isFinite(dur) && dur > 0){
        var rem = dur - bgmEl.currentTime;
        tailMul = rem <= TAIL ? Math.max(0, rem / TAIL) : Math.min(1, tailMul + dt / .4);
        // 走到底就回卷：tailMul 已经把它压到 0，重开时自然从 0 渐起
        if(rem < .05 && now - bgmLoopAt > 600){
          bgmLoopAt = now;
          try{ bgmEl.currentTime = 0; }catch(e){}
          tailMul = 1; bgmCur = 0; fadeT = 0;
          bgmPlay();
        }
      }else{
        tailMul = 1;
      }
      // 渐入：从静音匀到目标音量（开站 1.6s / 点按钮 .45s），出声是"渐入"不是"蹦出来"
      if(bgmWant > .04 && lastWant <= .04) fadeT = 0;
      lastWant = bgmWant;
      if(bgmWant > .04) fadeT = Math.min(fadeDur, fadeT + dt);
      var fx = fadeT / fadeDur;
      fx = fx >= 1 ? 1 : fx * fx * (3 - 2 * fx);
      fastRamp = Math.max(0, fastRamp - dt);
      var tau = fastRamp > 0 ? .05 : .1;
      bgmCur += (bgmWant * tailMul * fx - bgmCur) * (1 - Math.pow(.5, dt / tau));
      var v = bgmCur < .003 ? 0 : bgmCur;
      if(Math.abs(bgmEl.volume - v) > .004) bgmEl.volume = v;
    }
    // 用定时器而不是 rAF：切到别的标签页时 rAF 会被冻结，音乐会卡在渐弱里不放
    setInterval(bgmTick, 60);
    // 诊断：?diag=1 把真实状态写进标签标题（不改动任何播放行为）
    setInterval(function(){
      if(!BGM_DIAG) return;
      var now = performance.now();
      if(now - diagAt < 400) return;
      diagAt = now;
      document.title = "BGM " + bgmMode + " v" + bgmEl.volume.toFixed(2) +
        (bgmEl.paused ? " PAUSED" : " PLAY") + (bgmEl.muted ? " MUTED" : "");
    }, 250);

    // 出声：走带已在跑，把音量放开，1.6s 渐入
    function bgmOn(fast){
      if(bgmUserOff) return;
      bgmUnlocked = true;
      bgmWant = BGM_VOL;
      fadeDur = fast ? .45 : FADE;                  // 开站慢进、点了快进
      if(fast) fastRamp = .8;
      bgmMark(true);
      bgmBtn.classList.remove("hint");
      bgmArm();                                      // 能解锁才接分析链路，不能就先只管出声
      if(bgmEl.paused) bgmPlay();
    }
    /* 起播三级台阶，避免"打开没声、等半天才吞吞吐吐出一句"：
       ① 静音起播（浏览器默认一定放行）→ 立刻试着解除静音，放开就 1.6s 渐入，
          也就是"一打开直接渐入到音乐"；
       ② 解除静音被策略挡回 → 静音走带（时间照走、缓冲照做），等第一次手势瞬间接上；
       ③ 连静音都不放行 → 每 320ms 重试，放行即起。 */
    function bgmBoot(){
      if(bgmUserOff || bgmMode === "live") return;
      if(!bgmEl.paused){ bgmEscalate(); return; }
      bgmEl.muted = true;
      bgmEl.volume = 0;
      bgmPlay().then(function(ok){
        if(ok) bgmEscalate(false); else bgmTryAgain();
      });
    }
    // 退守：静音走带（时间照走、缓冲照做），等下一次手势
    function bgmHold(){
      bgmMode = "armed";
      bgmWant = 0; bgmCur = 0; fadeT = 0; lastWant = 0;
      bgmEl.muted = true; bgmEl.volume = 0;
      bgmMark(false);
      if(!bgmHinted){ bgmHinted = true; bgmHint(true); }
      bgmPlay();
    }
    function bgmEscalate(fast){
      if(bgmUserOff || bgmMode === "live") return;
      bgmEl.muted = false;
      bgmMode = "live";
      bgmOn(!!fast);                                 // 乐观放开，立刻开始渐入
      bgmPlay().then(function(){
        setTimeout(function(){
          if(!bgmEl.paused) return;                  // 正常出声
          bgmHold();                                 // 被策略掐了，退回静音等手势
        }, 220);
      });
    }
    function bgmTryAgain(){
      if(bgmUserOff || bgmMode === "live") return;
      if(bgmTryN++ > 16){ bgmMark(false); if(!bgmHinted){ bgmHinted = true; bgmHint(true); } return; }
      setTimeout(bgmBoot, 320);
    }
    // 接分析链路：上下文可能 suspended（浏览器要求先有手势）。
    // 不解锁就不接，让 <audio> 直接出声；一旦解锁立刻接上，频谱就活了
    function bgmArm(){
      if(analyser) return;
      try{
        if(!actx){
          var AC = window.AudioContext || window.webkitAudioContext;
          if(!AC) return;
          actx = new AC();
        }
      }catch(e){ return; }
      if(actx.state === "running"){ audioTap(); return; }
      var pr = null;
      try{ pr = actx.resume(); }catch(e){}
      if(pr && pr.then){
        pr.then(function(){ if(actx.state === "running") audioTap(); }).catch(function(){});
      }
    }
    function bgmOff(){
      bgmWant = 0; fastRamp = .4;
      bgmMark(false);
    }
    function bgmHint(on){
      bgmBtn.classList.toggle("hint", !!on);
      if(on) setTimeout(function(){ bgmBtn.classList.remove("hint"); }, 9000);
    }
    /* ---------- 音频分析：起音检测 + 分频段竖条，让动效踩在鼓点上 ---------- */
    var BEAT = window.__BEAT = {bass:0, low:0, mid:0, high:0, bassS:0, energy:0, push:0, hit:0, kick:0,
                                z:0, audible:false, beatAt:0, pulse:0, bump:0, period:0, tick:0, os:0,
                                bands:null, live:false, kickSig:0, flux:0, avgFlux:0, avg:0};
    var IOI = [];       // 最近几次真实起音的间隔（秒），用来估拍长
    var HIST = [];      // 脉冲历史，用来做同步补偿
    var SYNC = (function(){
      var m = /[?&]sync=(-?\d+)/.exec(location.search);
      var v = m ? parseInt(m[1], 10) : parseInt(localStorage.getItem("qccg-sync") || "0", 10);
      return isNaN(v) ? 0 : clamp(v, -400, 400);
    })();
    function syncToast(msg){
      var el = document.getElementById("qccg-sync-tip");
      if(!el){
        el = document.createElement("div");
        el.id = "qccg-sync-tip";
        el.style.cssText = "position:fixed;left:18px;bottom:18px;z-index:9999;padding:8px 14px;border-radius:999px;" +
          "background:rgba(12,12,12,.86);border:1px solid rgba(217,255,61,.35);color:#d9ff3d;" +
          "font:600 12px/1 'Noto Sans SC',sans-serif;letter-spacing:.04em;pointer-events:none;" +
          "transition:opacity .25s ease";
        document.body.appendChild(el);
      }
      el.textContent = msg;
      el.style.opacity = 1;
      clearTimeout(el._h);
      el._h = setTimeout(function(){ el.style.opacity = 0; }, 1500);
    }
    if(fine){
      window.addEventListener("keydown", function(e){
        if(e.key !== "[" && e.key !== "]") return;
        SYNC = clamp(SYNC + (e.key === "]" ? 20 : -20), -400, 400);
        try{ localStorage.setItem("qccg-sync", String(SYNC)); }catch(err){}
        syncToast("同步补偿 " + (SYNC > 0 ? "+" : "") + SYNC + " ms");
      });
    }
    function strike(str){
      if(str > (BEAT.kick || 0)) BEAT.kick = str;
      if(str > (BEAT.hit  || 0)) BEAT.hit  = str;
      BEAT.kickSig = (BEAT.kickSig || 0) + 1;
    }
    var actx = null, analyser = null, freqData = null, tapSrc = null, beatRaf = 0;
    var waveBars = null, prevSpec = null, prevLog = null, LOG = null, prevT = 0, glowEl = null, lastGlow = -1;
    // 频谱条：56 根，按对数分频各管一段频率。它直接映射每个频段的瞬时能量，
    // 所以“跟不跟音乐”是一眼能看出来的事 —— 不需要踩点，声音一动它就动
    var BANDS = [], WAVE_N = window.innerWidth < 800 ? 14 : 20, MAXH = 40, CAPS = [];
    function buildWave(){
      var w = document.querySelector(".wave");
      if(!w) return null;
      if(!document.getElementById("qccg-wave-css")){
        var st = document.createElement("style");
        st.id = "qccg-wave-css";
        st.textContent = ".wave i{position:relative}" +
          ".wave i em{position:absolute;left:0;width:100%;height:1px;background:rgba(217,255,61,.8);opacity:0}";
        document.head.appendChild(st);
      }
      var sr = (actx && actx.sampleRate) || 44100;
      var binHz = sr / ((analyser && analyser.fftSize) || 1024);
      var bins = freqData ? freqData.length : 512;
      var f0 = 50, f1 = 4000, html = "", i;
      BANDS = []; CAPS = [];
      for(i = 0; i < WAVE_N; i++){
        var a0 = f0 * Math.pow(f1 / f0, i / WAVE_N), b0 = f0 * Math.pow(f1 / f0, (i + 1) / WAVE_N);
        var ia = Math.max(1, Math.floor(a0 / binHz)), ib = Math.min(bins - 2, Math.max(ia, Math.floor(b0 / binHz)));
        BANDS.push([ia, ib]); CAPS.push(0);
        html += "<i><em></em></i>";
      }
      w.innerHTML = html;
      w.style.cssText = "height:" + MAXH + "px;gap:5px;margin-left:16px;margin-bottom:-8px";
      var els = w.querySelectorAll("i"), bwid = window.innerWidth < 800 ? "4px" : "5px";
      for(i = 0; i < els.length; i++) els[i].style.width = bwid;
      return els;
    }
    function audioTap(){
      if(analyser || !bgmEl) return;
      try{
        if(!actx){
          var AC = window.AudioContext || window.webkitAudioContext;
          if(!AC) return;
          actx = new AC();
        }
        // 关键：AudioContext 没解锁时一旦把 <audio> 接进图里，声音会被整条静音，
        // 表现出来就是“打开没声、点一下才有”——所以没 running 之前绝不建 source
        if(actx.state !== "running") return;
        tapSrc = actx.createMediaElementSource(bgmEl);
        analyser = actx.createAnalyser();
        analyser.fftSize = 1024;                // 512 个频段，低频更细，起音更准
        analyser.smoothingTimeConstant = .35;   // 平滑调轻一点，鼓点的起手才不糊
        analyser.minDecibels = -94;
        tapSrc.connect(analyser);
        analyser.connect(actx.destination);
        freqData = new Uint8Array(analyser.frequencyBinCount);
        waveBars = buildWave();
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
      BEAT.live = !bgmEl.paused && bgmEl.readyState > 2;      // 只要在走带就有数据，静音也照样能踩拍
      BEAT.audible = !bgmEl.paused && !bgmEl.muted && bgmEl.volume > .04;

      // 全带能量，先减掉 1.4 秒基线再按标准差压到 0~1。
      // 这首曲子的母带很平（响度基本恒定），直接拿绝对能量会一直卡在中间不动；
      // 取“比刚才响多少”才看得到起伏，也才不受系统音量影响
      var hi = BEAT.hiE || en, lo = BEAT.loE || en;
      hi = en > hi ? en : hi + (en - hi) * (1 - Math.pow(.5, dt / 4.0));
      lo = en < lo ? en : lo + (en - lo) * (1 - Math.pow(.5, dt / 3.0));
      BEAT.hiE = hi; BEAT.loE = lo;
      var enN = clamp((en - lo) / Math.max(.012, hi - lo), 0, 1);
      BEAT.enN = enN; BEAT.esd = hi - lo;
      var eTgt = BEAT.live ? enN : 0;
      var eCur = BEAT.env || 0;
      BEAT.env = eCur + (eTgt - eCur) * (1 - Math.pow(.5, dt / (eTgt > eCur ? .05 : .26)));

      // 慢速均值（半衰约 1.2 秒），用来判断“这一下比平时狠多少”
      var kSlow = 1 - Math.pow(.5, dt / 1.2);
      BEAT.avg = (BEAT.avg || 0) + (bass - (BEAT.avg || 0)) * kSlow;

      // 起音强度：全带（约 40Hz–7kHz）每个 bin 先做 log 压缩，再累加正向增量。
      // 压缩是为了让弱的一下（踩镲、钢琴、人声咬字）不被强拍埋掉；
      // 只用“涨”不用“落”，尾音和混响就不会被当成拍。
      // 全部频段都算进来，是因为这条曲子的低频是铺底和声，鼓点反而不重 ——
      // 只盯低频会把“和声的起伏”当成拍，耳朵听到的却是旋律和打击，自然对不上
      if(!LOG) LOG = new Float32Array(n);
      for(i = 1; i < n; i++) LOG[i] = Math.log(1 + freqData[i] / 255 * 7);
      var flux = 0, bmax = Math.min(180, n - 1);
      if(prevLog){
        for(i = 1; i <= bmax; i++){
          var d0 = LOG[i] - prevLog[i];
          if(d0 > 0) flux += d0;
        }
      }
      flux /= bmax;
      flux *= 0.0167 / Math.max(.008, dt);      // 归一化到 60fps，换设备也不飘
      if(!prevLog) prevLog = new Float32Array(n);
      prevLog.set(LOG);

      // 帧间取峰：判定用“上一帧”，只有它比前后两帧都高才算这一拍。
      // 代价是 16ms 延迟，换来的是真正的峰而不是爬坡中的任意一帧
      var F = BEAT._F || (BEAT._F = [0,0,0,0]);
      F[3] = F[2]; F[2] = F[1]; F[1] = F[0]; F[0] = flux;
      var fa = F[1];
      // 滚动均值 + 标准差（约 0.7 秒），z 分数自适应每一段的响度，不用固定阈值
      var kz = 1 - Math.pow(.5, dt / 1.2);
      BEAT._m = (BEAT._m || 0) + (fa - (BEAT._m || 0)) * kz;
      BEAT._v = (BEAT._v || 0) + (fa * fa - (BEAT._v || 0)) * kz;
      var sd = Math.sqrt(Math.max(1e-6, (BEAT._v || 0) - (BEAT._m || 0) * (BEAT._m || 0)));
      var z = (fa - (BEAT._m || 0)) / (sd + .0016);
      var zNow = (flux - (BEAT._m || 0)) / (sd + .0016);   // 当前帧，连续脉冲用它，少一帧延迟
      BEAT.flux = fa; BEAT.avgFlux = BEAT._m || 0; BEAT.z = z;

      BEAT._cool = Math.max(0, (BEAT._cool || 0) - dt);
      // 连续的起音强度（不是布尔量），用它的绝对大小决定这一下推多高
      var os = clamp(z, 0, 5);
      BEAT.os = os;
      var onset = os > 1.0 && F[1] > F[0] && F[1] >= F[2] && BEAT.live && BEAT._cool <= 0;

      // 三层包络：kick 是这一拍的骨头（85ms 落光），hit 稍长，push 是整口气
      BEAT.hit  = (BEAT.hit  || 0) * Math.pow(.5, dt / 0.12);
      BEAT.push = (BEAT.push || 0) * Math.pow(.5, dt / 0.30);
      BEAT.kick = (BEAT.kick || 0) * Math.pow(.5, dt / 0.085);
      if(onset){
        strike(clamp(.55 + os * .16, .55, 1));
        BEAT._cool = .10;                        // 100ms 冷却，一串鼓点不会连成糊
        BEAT._v *= 1.12;                         // 轻轻抬一下方差，压掉同一拍的余振
        var iv = BEAT.beatAt ? (now - BEAT.beatAt) / 1000 : 0;
        if(iv > .28 && iv < 1.15){ IOI.push(iv); if(IOI.length > 8) IOI.shift(); }
        BEAT.beatAt = now;
        BEAT._fresh = true;
      }

      // 跟拍：用真实起音的间隔估这一个乐段的拍长，漏检的那一拍按周期补上。
      // 只补节奏内的空档，速度一乱就停，不猜。
      var period = 0;
      if(IOI.length >= 3){
        var srt = IOI.slice().sort(function(a,b){ return a - b; });
        period = srt[srt.length >> 1];
        var dev = 0;
        for(i = 0; i < IOI.length; i++) dev += Math.abs(IOI[i] - period);
        dev /= IOI.length;
        if(dev > period * .22 || period < .16 || period > 1.2) period = 0;
      }
      BEAT.period = period;
      var punch = (bass / Math.max(.09, (BEAT.avg || 0) * 1.12) - .82) * 2.0;
      punch = punch > 1 ? 1 : (punch < 0 ? 0 : punch);
      if(BEAT.live) BEAT.push = Math.max(BEAT.push, punch * .85 + bass * .14, BEAT.hit * .9);

      // 主导脉冲：低频包络本身。连续、不丢拍、没有抖动，
      // 30ms 起 130ms 落 —— 每一记鼓都推得起来，也不会拖成糊
      var bRatio = bass / Math.max(.10, (BEAT.avg || 0) * 1.0);
      var bTgt = BEAT.live ? clamp((bRatio - 1.00) * 1.9, 0, 1) : 0;
      BEAT.bump += (bTgt - BEAT.bump) * (1 - Math.pow(.5, dt / (bTgt > BEAT.bump ? .03 : .13)));
      // tick：跟着“每一记听得见的起音”走，115ms 落光。它负责咔的那一下
      var tTgt = BEAT.live ? clamp((zNow - 1.05) * .95, 0, 1) : 0;   // 只让超过 +1σ 的起音推得起来
      BEAT.tick = Math.max((BEAT.tick || 0) * Math.pow(.5, dt / 0.115), tTgt);
      // pulse 只由起音构成：两记之间必须落回接近 0，
      // 否则一层低频的底噪会把所有“咔”都垫高，看起来就成了没踩点地来回晃
      var pRaw = Math.max(BEAT.tick, BEAT.kick * .9);
      BEAT.pulse = pRaw;
      // 同步补偿：耳机/蓝牙有输出延迟时，把画面整体往后推 SYNC 毫秒
      if(SYNC){
        HIST.push({t: now, v: pRaw});
        while(HIST.length > 2 && now - HIST[0].t > 1600) HIST.shift();
        var wt = now - SYNC, pickv = 0;
        for(i = HIST.length - 1; i >= 0; i--){ if(HIST[i].t <= wt){ pickv = HIST[i].v; break; } }
        BEAT.pulse = pickv;
      }else if(HIST.length){ HIST.length = 0; }

      // bassS 保留给别处用：快攻慢放
      var tgt = BEAT.live ? Math.max(BEAT.push, bass * .5) : 0;
      BEAT.bassS += (tgt - BEAT.bassS) * (1 - Math.pow(.5, dt / (tgt > BEAT.bassS ? .05 : .18)));

      // 首屏光晕随拍呼吸（直接写内联，别为一行样式多传一个文件）
      if(!glowEl) glowEl = document.querySelector(".hero-glow");
      if(glowEl){
        var op = .76 + BEAT.env * .34 + BEAT.pulse * .26;
        if(Math.abs(op - lastGlow) > .012){ lastGlow = op; glowEl.style.opacity = op.toFixed(3); }
      }

      // 频谱：绝对电平 + 一条全局自动增益（跟着最响的那根走）。
      // 关键是"不逐根做自适应" —— 逐根自适应会把持续音压成不动，
      // 看着像没跟音乐；千千静听那种感觉就是绝对电平、立刻到顶、掉得快
      var SPN = BANDS.length || 0;
      if(SPN){
        if(!BEAT.spec || BEAT.spec.length !== SPN){
          BEAT.spec = new Float32Array(SPN); BEAT.specV = new Float32Array(SPN);
        }
      }
      var sp = BEAT.spec, svv = BEAT.specV, mx = 0;
      for(i = 0; i < SPN; i++){
        var rg = BANDS[i] || [1, 2], best = 0, bb;
        for(bb = rg[0]; bb <= rg[1]; bb++) if(freqData[bb] > best) best = freqData[bb];
        var val = best / 255 * (1 + i / SPN * .55);   // 固定高频补偿：静态，不拖反应
        if(val > 1) val = 1;
        sp[i] = Math.pow(val, .92);                  // 伽马压缩：把弱频段抬起来，整排都立得住
        if(sp[i] > mx) mx = sp[i];
      }
      var gNow = BEAT.gain || 1;
      var gTgt = mx > .05 ? Math.min(3.4, .90 / mx) : gNow;
      BEAT.gain = gNow + (gTgt - gNow) * (1 - Math.pow(.5, dt / (gTgt > gNow ? .22 : 1.8)));
      var fallK = Math.pow(.5, dt / .085);          // 85ms 掉一半：快起快落
      for(i = 0; i < SPN; i++){
        var tget = sp[i] * BEAT.gain; if(tget > 1) tget = 1;
        if(!BEAT.live) tget = 0;
        svv[i] = tget > svv[i] ? tget : svv[i] * fallK;
      }

      // 首屏光晕随拍呼吸（直接写内联，别为一行样式多传一个文件）
      if(!glowEl) glowEl = document.querySelector(".hero-glow");
      if(glowEl){
        var op = .76 + BEAT.env * .34 + BEAT.pulse * .26;
        if(Math.abs(op - lastGlow) > .012){ lastGlow = op; glowEl.style.opacity = op.toFixed(3); }
      }

      // 竖条：高度直接等于这一段的电平，配一条慢慢下落的峰值帽
      if(waveBars && waveBars.length){
        if(BEAT.live){
          if(!document.body.classList.contains("audio-live")) document.body.classList.add("audio-live");
          for(i = 0; i < waveBars.length; i++){
            var hgt = 3 + svv[i] * (MAXH - 4);
            waveBars[i].style.height = hgt.toFixed(1) + "px";
            var capTop = svv[i] * (MAXH - 4);
            CAPS[i] = Math.max(capTop, (CAPS[i] || 0) - dt * (MAXH / 2.4));
            var em = waveBars[i].firstChild;
            if(em){
              em.style.bottom = (3 + CAPS[i]).toFixed(1) + "px";
              em.style.opacity = CAPS[i] > 2 ? ".72" : "0";
            }
          }
        }else if(document.body.classList.contains("audio-live")){
          // 音乐停下：交还给 CSS 呼吸
          document.body.classList.remove("audio-live");
          for(i = 0; i < waveBars.length; i++){
            waveBars[i].style.height = ""; CAPS[i] = 0;
            if(waveBars[i].firstChild) waveBars[i].firstChild.style.opacity = "0";
          }
          lastGlow = -1; if(glowEl) glowEl.style.opacity = "";
        }
      }
      beatRaf = requestAnimationFrame(audioTick);
    }

    // 兜底：后台被挂起、或浏览器自己把循环停了，回到结尾也接得上
    bgmEl.addEventListener("ended", function(){
      tailMul = 1; bgmCur = 0;
      try{ bgmEl.currentTime = 0; }catch(e){}
      bgmPlay();
    });
    bgmEl.addEventListener("playing", function(){ bgmMark(bgmWant > .04); });
    bgmEl.addEventListener("pause", function(){
      bgmMark(false);
      // 被浏览器策略掐掉（不是用户关的、也不是曲尾回卷）→ 回到静音走带，等下一次手势
      if(!bgmUserOff && bgmMode === "live" && bgmWant > .04){
        setTimeout(function(){ if(bgmMode === "live" && bgmEl.paused) bgmHold(); }, 200);
      }
    });

    // 缓冲/断网时静默补播，不让走带停
    function bgmRetry(){
      if(bgmTries++ > 40) return;
      setTimeout(function(){
        if(bgmEl.paused){ if(bgmMode === "live") bgmPlay(); else bgmBoot(); bgmRetry(); }
      }, 500);
    }

    // 首次交互：有手势就立刻放开声音（浏览器只在手势里放行有声播放）
    function bgmUnlock(e){
      if(e && bgmBtn.contains(e.target)) return;   // 点的是音量按钮，交给它自己处理
      bgmGestureAt = performance.now();
      bgmArm();
      if(bgmUserOff) return;
      if(bgmMode === "live"){ if(bgmEl.paused) bgmEscalate(true); return; }
      bgmEscalate(true);
    }
    ["pointerdown","pointerup","mousedown","touchstart","touchend","keydown","wheel","scroll"].forEach(function(t){
      window.addEventListener(t, bgmUnlock, {capture:true, passive:true});
    });
    document.addEventListener("visibilitychange", function(){
      if(!document.hidden && bgmEl.paused) bgmRetry();
    });

    bgmBtn.addEventListener("click", function(){
      if(bgmWant > .04){
        bgmUserOff = true;
        sessionStorage.setItem(BGM_KEY, "1");
        bgmMode = "idle";
        bgmOff();
      }else{
        bgmUserOff = false;
        sessionStorage.removeItem(BGM_KEY);
        if(bgmEl.muted){ bgmEl.muted = false; bgmEl.volume = 0; }
        bgmMode = "live";
        fastRamp = .8;                            // 点按钮：200ms 内到量，别等
        bgmOn(true);
      }
    });

    // 进站：静音起播 → 能放开就直接 1.6s 渐入（打开就听到音乐），放不开就等第一次手势
    bgmUserOff = sessionStorage.getItem(BGM_KEY) === "1";
    bgmMark(false);
    // head 里已经放开了声音：直接接上，别把音量打回 0 重新渐入
    if(!bgmEl.paused && !bgmEl.muted && bgmEl.volume > .01){
      bgmMode = "live"; bgmWant = BGM_VOL; bgmCur = bgmEl.volume;
      fadeT = FADE; lastWant = bgmWant; bgmUnlocked = true;
      bgmMark(true);
      bgmArm();
    }else{
      bgmBoot();
    }
    setTimeout(function(){ if(bgmMode === "live") bgmArm(); }, 300);
    // 有些浏览器要等首帧之后才认自动播放许可，补几轮
    setTimeout(function(){ if(bgmMode === "idle") bgmBoot(); }, 900);
    // 切回来、页面重新可见，接着播
    document.addEventListener("visibilitychange", function(){
      if(!document.hidden && !bgmUserOff){
        if(bgmEl.paused) bgmBoot();
        else if(bgmMode !== "live" && bgmWant > .04) bgmEscalate();
      }
    });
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

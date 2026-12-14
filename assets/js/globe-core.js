(function(){
  document.querySelectorAll('[data-globe]').forEach(function(root){
    const cv = root.querySelector('canvas');
    const hero = root;
    const ctx = cv.getContext('2d');
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    let W = 0, H = 0, CX = 0, CY = 0, R = 0, F = 0, t = 0;

    /* ---------- 数据：湖南 14 市州 / 云南 16 州市 / 世界城市 ---------- */
    const HN = [
      ['长沙',112.98,28.20],['株洲',113.13,27.83],['湘潭',112.94,27.83],['衡阳',112.57,26.89],
      ['邵阳',111.47,27.24],['岳阳',113.13,29.36],['常德',111.70,29.03],['张家界',110.48,29.12],
      ['益阳',112.36,28.55],['郴州',113.03,25.78],['永州',111.61,26.42],['怀化',110.00,27.57],
      ['娄底',112.00,27.73],['湘西',109.74,28.31]
    ];
    const YN = [
      ['昆明',102.71,25.05],['曲靖',103.80,25.49],['玉溪',102.54,24.35],['保山',99.17,25.11],
      ['昭通',103.72,27.34],['丽江',100.23,26.86],['普洱',100.97,22.78],['临沧',100.09,23.89],
      ['楚雄',101.55,25.03],['红河',103.38,23.37],['文山',104.24,23.37],['西双版纳',100.80,22.01],
      ['大理',100.27,25.61],['德宏',98.58,24.44],['怒江',98.85,25.85],['迪庆',99.71,27.83]
    ];
    /* 窄屏只标这些城市，避免球面被文字淹没 */
    const KEY_CITIES = new Set(['北京','乌鲁木齐','新加坡','悉尼','伦敦','纽约','迪拜','开罗','圣保罗','墨西哥城','东京']);
    const WD = [
      ['北京',116.40,39.90],['上海',121.47,31.23],['广州',113.26,23.13],['成都',104.07,30.57],
      ['武汉',114.30,30.59],['台北',121.56,25.03],['乌鲁木齐',87.62,43.82],['哈尔滨',126.53,45.80],
      ['东京',139.69,35.69],['首尔',126.98,37.57],['新加坡',103.85,1.29],['吉隆坡',101.69,3.14],
      ['曼谷',100.50,13.75],['悉尼',151.21,-33.87],['奥克兰',174.76,-36.85],['伦敦',-0.13,51.51],
      ['巴黎',2.35,48.86],['柏林',13.40,52.52],['纽约',-74.00,40.71],['洛杉矶',-118.24,34.05],
      ['旧金山',-122.42,37.77],['温哥华',-123.12,49.28],['多伦多',-79.38,43.65],['迪拜',55.27,25.20],
      ['开罗',31.24,30.04],['约翰内斯堡',28.05,-26.20],['圣保罗',-46.63,-23.55],['墨西哥城',-99.13,19.43]
    ];
    const WD_DIM = [
      [113.26,23.20],[108.94,34.34],[91.11,29.65],[120.15,30.27],[118.80,32.06],[108.37,22.82],
      [106.63,26.65],[114.06,22.55],[117.20,39.13],[104.07,30.67],[126.63,45.75],[123.43,41.80],
      [116.99,36.65],[117.00,36.65],[112.55,37.87],[103.83,36.06],[101.78,36.62],[106.27,38.47],
      [87.62,43.90],[43.65,39.67],[35.20,31.77],[69.24,41.30],[76.95,43.24],[106.92,47.92]
    ];
    /* 球内读数的节点总数：湖南 14 + 云南 16 + 世界 28 = 58 */
    const NODE_COUNT = HN.length + YN.length + WD.length;
    /* 两省连向世界的弧 */
    const ARCS = [
      [[112.98,28.20],[-118.24,34.05]], [[112.98,28.20],[-0.13,51.51]],
      [[112.98,28.20],[121.56,25.03]], [[112.98,28.20],[-74.00,40.71]],
      [[102.71,25.05],[151.21,-33.87]], [[102.71,25.05],[103.85,1.29]],
      [[102.71,25.05],[55.27,25.20]],  [[102.71,25.05],[13.40,52.52]]
    ];
    const HOT = [
      { c:[112.20,27.60], name:'湖南', en:'HUNAN', n:HN.length, col:'232,220,192', tag:[0.40,-0.34], zoom:1 },
      { c:[101.50,25.00], name:'云南', en:'YUNNAN', n:YN.length, col:'201,161,95', tag:[-0.50, 0.42], zoom:1 }
    ];

    function v3(lon, lat){
      const la = lat * Math.PI / 180, lo = lon * Math.PI / 180;
      return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
    }

    /* 海陆掩膜：2.5° 一格，144×72 —— 只在大陆上撒点，海洋留空 */
    const LAND_MASK = [
      "................................................................................................................................................",
      "................................................................................................................................................",
      "...............................................###########......................................................................................",
      "..............................................###############...................................................................................",
      "............................................####################...............................................#................................",
      "...........................................####################..........................................#######################................",
      ".......................#########............###################....................................#############################################",
      ".......#################################......################.................#####.......#####################################################",
      "......###################################......###############..#.............##################################################################",
      "....#######################################.....###########..#####..........################################################################....",
      "..........##################################.......######..................#############################################################........",
      "...............###############################.......#.....................#######################################################..............",
      "................###############################......................###..#######################################################...............",
      "..................##############################.....................###..#######################################################...............",
      "...................##############################....................###########################################################................",
      "...................###############################...................#########################################################..................",
      "....................#############################.....................#######################################################...................",
      "....................############################...................#########################################################.....#..............",
      ".....................#######################.......................#########################################################....#...............",
      ".....................######################........................########################################################....##...............",
      "......................#####################........................###########.....########################################...##................",
      ".......................###################.........................#.....#####.......#....###############################...####................",
      ".......................##################..............................#########..........###############################..#....................",
      "........................#################............................################......##############################.......................",
      ".........................#########...###...........................##################.......############################........................",
      "..........................#######......#..........................####################.......###########################........................",
      "............................###..................................######################............####################.........................",
      ".............................#......#............................######################.............################............................",
      ".................................#####..........................########################............######...#######............................",
      "................................#######.........................########################.............####....######.............................",
      ".....................................###.........................########################............###.....######.............................",
      "......................................##...#####..................##########################..........#.......#####.............................",
      "........................................#########..................########################...........#.......####..............................",
      "........................................##########..................#######################..................#.###..............................",
      "........................................###########........................###############....................##########........................",
      ".......................................#############.......................###############....................##############....................",
      ".......................................################....................##############......................#################................",
      ".......................................###################.................##############........................#############..................",
      "........................................##################..................#############..........................#########....................",
      ".........................................#################..................############........................................................",
      ".........................................################...................#############..................................###..................",
      "..........................................###############...................################.............................#########..............",
      "...........................................##############...................###########..###............................###########.............",
      "...........................................##############...................###########..##...........................#############.............",
      "...........................................############......................#########...##.........................################............",
      "..........................................###########........................#########....#.........................#################...........",
      "..........................................##########.........................########...............................#################...........",
      "..........................................#########..........................#######.................................###############............",
      "..........................................########............................#####..................................###############............",
      "..........................................#######.............................####...................................###......#####.........#...",
      "..........................................######................................................................................###.........###.",
      "..........................................######.................................................................................#.........###..",
      ".........................................######............................................................................................#....",
      ".........................................######..........................................................................................##.....",
      ".........................................#####..................................................................................................",
      ".........................................#####..................................................................................................",
      "...........................................##...................................................................................................",
      "............................................#...................................................................................................",
      "................................................................................................................................................",
      "................................................................................................................................................",
      "................................................................................................................................................",
      "................................................................................................................................................",
      "................................................................................................................................................",
      "................................................................................................................................................",
      "................................................................................................................................................",
      "................................................................................................................................................",
      "................................................................................................................................................",
      "................................................................................................................................................",
      "................................................................................................................................................",
      "................................................................................................................................................",
      "................................................................................................................................................",
      "................................................................................................................................................"
    ];

    /* 每个陆地格撒 1 个点（小抖动），轮廓清晰、不糊、不像噪点球 */
    let seed = 20261214;
    const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const pts = [];
    for (let r = 0; r < LAND_MASK.length; r++){
      const row = LAND_MASK[r];
      for (let c = 0; c < row.length; c++){
        if (row.charCodeAt(c) !== 35) continue;   /* '#' */
        const la = 90 - r * 2.5 - 1.25;
        const cl = Math.cos(la * Math.PI / 180);
        if (cl < 0.22) continue;                 /* 极区面积趋零，跳过，避免顶部堆成亮帽 */
        const n = cl < 0.62 ? 1 : 2;
        for (let k = 0; k < n; k++){
          const lon = -180 + c * 2.5 + 0.45 + rnd() * 1.6;
          const lat = 90 - r * 2.5 - 0.45 - rnd() * 1.6;
          pts.push(v3(lon, lat));
        }
      }
    }

    let ry = 1.32, rx = 0.12, spin = 0.00065, targetSpin = 0.00065;
    let dragging = false, lastX = 0, lastY = 0, velY = 0, velX = 0;

    function resize(){
      const rect = hero.getBoundingClientRect();
      const embed = hero.classList.contains('orb--embed');
      W = rect.width; H = rect.height;
      /* 移动端嵌入地球：把画布收成近方形，避免球体上下被大片留白稀释 */
      if (embed && W <= 900) H = Math.min(W * 0.96, 430);
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      if (embed && W <= 900) cv.style.setProperty('height', H + 'px', 'important');
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      if (hero.classList.contains('orb--embed')){
        if (W <= 900){ CX = W * 0.5; CY = H * 0.48; R = Math.min(W, H) * 0.44; }
        else { CX = W * 0.72; CY = H * 0.50; R = Math.min(W, H) * 0.415; }
      } else if (W <= 900){
        CX = W * 0.5; CY = H * 0.333; R = Math.min(W * 0.35, H * 0.215);
      } else {
        CX = W * 0.745; CY = H * 0.47; R = Math.min(W, H) * 0.288;
      }
      F = R * 6.2;
    }

    function project(v){
      const cy = Math.cos(ry), sy = Math.sin(ry);
      let x = -(v[0] * cy + v[2] * sy);
      let z = -v[0] * sy + v[2] * cy;
      const cx = Math.cos(rx), sx = Math.sin(rx);
      let y = v[1] * cx - z * sx;
      z = v[1] * sx + z * cx;
      const s = F / (F + z * R);
      return { x: CX + x * R * s, y: CY - y * R * s, z, s };
    }

    /* ---------- 仪表外环 ---------- */
    function hud(){
      const r = R * 1.135;
      ctx.save();
      ctx.translate(CX, CY);
      ctx.rotate(-t * 0.035);
      for (let a = 0; a < 360; a += 3){
        const big = a % 30 === 0, rad = a * Math.PI / 180, len = big ? 8 : 3.5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(rad) * r, Math.sin(rad) * r);
        ctx.lineTo(Math.cos(rad) * (r + len), Math.sin(rad) * (r + len));
        ctx.strokeStyle = big ? 'rgba(201,161,95,.30)' : 'rgba(201,161,95,.12)';
        ctx.lineWidth = big ? 1 : .7;
        ctx.stroke();
      }
      ctx.restore();
      ctx.beginPath(); ctx.arc(CX, CY, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(201,161,95,.14)'; ctx.lineWidth = .8; ctx.stroke();
    }

    /* ---------- 经纬网 ---------- */
    function grid(){
      ctx.save();
      ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2); ctx.clip();
      ctx.lineWidth = .7;
      for (let lon = -180; lon < 180; lon += 15){
        ctx.beginPath(); let on = false;
        for (let lat = -90; lat <= 90; lat += 4){
          const q = project(v3(lon, lat));
          if (q.z >= 0.02){ on = false; continue; }
          if (!on){ ctx.moveTo(q.x, q.y); on = true; } else ctx.lineTo(q.x, q.y);
        }
        ctx.strokeStyle = 'rgba(126,196,172,.14)'; ctx.stroke();
      }
      for (let lat = -60; lat <= 60; lat += 15){
        ctx.beginPath(); let on = false;
        for (let lon = -180; lon <= 180; lon += 4){
          const q = project(v3(lon, lat));
          if (q.z >= 0.02){ on = false; continue; }
          if (!on){ ctx.moveTo(q.x, q.y); on = true; } else ctx.lineTo(q.x, q.y);
        }
        ctx.strokeStyle = lat === 0 ? 'rgba(201,161,95,.30)' : 'rgba(126,196,172,.13)';
        ctx.stroke();
      }
      ctx.restore();
    }

    /* ---------- 扫描带 ---------- */
    function scan(){
      const ph = (t * 0.20) % 2, k = ph < 1 ? ph : 2 - ph;
      const lat0 = -52 + k * 104;
      const edge = Math.max(0, 1 - Math.pow(Math.abs(lat0) / 62, 4));
      ctx.save();
      ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2); ctx.clip();
      for (let j = 0; j < 4; j++){
        const lat = lat0 - j * 2.6;
        ctx.beginPath(); let on = false;
        for (let lon = -180; lon <= 180; lon += 4){
          const q = project(v3(lon, lat));
          if (q.z >= 0.03){ on = false; continue; }
          if (!on){ ctx.moveTo(q.x, q.y); on = true; } else ctx.lineTo(q.x, q.y);
        }
        ctx.strokeStyle = 'rgba(186,242,216,' + (0.26 * (1 - j / 4) * edge).toFixed(3) + ')';
        ctx.lineWidth = j === 0 ? 1.1 : .7;
        ctx.stroke();
      }
      ctx.restore();
    }

    /* ---------- 大圆弧 ---------- */
    function arcs(){
      ARCS.forEach(([a, b], idx) => {
        const A = v3(a[0], a[1]), B = v3(b[0], b[1]);
        const dot = Math.max(-1, Math.min(1, A[0]*B[0] + A[1]*B[1] + A[2]*B[2]));
        const om = Math.acos(dot), STEPS = 30;
        let prev = null;
        for (let i = 0; i <= STEPS; i++){
          const tt = i / STEPS;
          const s1 = Math.sin((1 - tt) * om) / Math.sin(om), s2 = Math.sin(tt * om) / Math.sin(om);
          const lift = 1 + Math.sin(tt * Math.PI) * 0.05;
          const v = [(A[0]*s1 + B[0]*s2) * lift, (A[1]*s1 + B[1]*s2) * lift, (A[2]*s1 + B[2]*s2) * lift];
          const q = project(v);
          if (prev && prev.z < 0.06 && q.z < 0.06){
            ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = 'rgba(236,226,201,' + (0.05 + (0.06 - q.z) * 0.36).toFixed(3) + ')';
            ctx.lineWidth = .9; ctx.stroke();
          }
          prev = q;
        }
        const ft = ((t * 0.14 + idx * 0.13) % 1);
        const f1 = Math.sin((1 - ft) * om) / Math.sin(om), f2 = Math.sin(ft * om) / Math.sin(om);
        const fl = 1 + Math.sin(ft * Math.PI) * 0.05;
        const fq = project([(A[0]*f1 + B[0]*f2) * fl, (A[1]*f1 + B[1]*f2) * fl, (A[2]*f1 + B[2]*f2) * fl]);
        if (fq.z < 0.05){
          ctx.beginPath(); ctx.arc(fq.x, fq.y, 1.8, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(236,226,201,.9)'; ctx.fill();
        }
      });
    }

    /* ---------- 湖南 / 云南：区域光斑 + 引线标签（云南为主视觉） ---------- */
    function hotZones(){
      const mob = W < 720;
      HOT.forEach((z, zi) => {
        const focus = z.name === '云南';
        const q = project(v3(z.c[0], z.c[1]));
        if (q.z >= 0.34) return;
        const vis = Math.max(0, Math.min(1, (0.34 - q.z) / 0.12));
        const k = Math.max(.55, Math.min(1, (0.10 - q.z) / 0.30)) * vis;
        const rad = R * (focus ? 0.30 : 0.225) * q.s;

        const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, rad);
        g.addColorStop(0, 'rgba(' + z.col + ',' + ((focus ? 0.30 : (mob ? 0.12 : 0.20)) * k).toFixed(3) + ')');
        g.addColorStop(.55, 'rgba(' + z.col + ',' + (0.075 * k).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(' + z.col + ',0)');
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(q.x, q.y, rad, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // 放大范围环
        const rr = R * (focus ? 0.102 : 0.088) * q.s;
        ctx.setLineDash([3, 4]);
        ctx.beginPath(); ctx.arc(q.x, q.y, rr, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + z.col + ',' + ((focus ? 0.46 : 0.34) * k).toFixed(3) + ')';
        ctx.lineWidth = focus ? 1.2 : .9; ctx.stroke();
        ctx.setLineDash([]);

        // 云南：向外扩散的呼吸环
        if (focus){
          const pr = (t * 0.42) % 1;
          ctx.beginPath(); ctx.arc(q.x, q.y, rr + pr * R * 0.20, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(242,223,182,' + (0.40 * (1 - pr) * vis).toFixed(3) + ')';
          ctx.lineWidth = 1.1; ctx.stroke();
        }

        // 四角刻线
        [-.79, .79].forEach(a => {
          [-.79, .79].forEach(b => {
            const px = q.x + Math.cos(a * Math.PI) * rr, py = q.y + Math.sin(b * Math.PI) * rr;
            ctx.beginPath();
            ctx.moveTo(px - 3, py); ctx.lineTo(px + 3, py);
            ctx.moveTo(px, py - 3); ctx.lineTo(px, py + 3);
            ctx.strokeStyle = 'rgba(' + z.col + ',' + (0.4 * k).toFixed(3) + ')';
            ctx.lineWidth = .8; ctx.stroke();
          });
        });

        if (hero.classList.contains('orb--embed')) return;   // 首页嵌入版只留光斑

        const dx0 = q.x - CX, dy0 = q.y - CY;
        const dl0 = Math.hypot(dx0, dy0) || 1;
        const rimX = CX + dx0 / dl0 * R * 1.012;
        const rimY = CY + dy0 / dl0 * R * 1.012;

        if (focus){
          /* ---- 云南：主视觉注记（球外左侧，最大字号 + 发光） ---- */
          const fs = mob ? Math.max(20, R * 0.135) : 44;
          const tx = mob ? CX : CX - R * 1.12;
          const ty = mob ? CY - R - 10 : CY - R * 0.52;

          // 标签右侧锚点（不拉长引线，避免横穿球面）
          if (!mob){
            ctx.beginPath(); ctx.arc(tx + 30, ty - 14, 2.4, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(242,223,182,' + (0.85 * vis).toFixed(3) + ')'; ctx.fill();
          }

          // 左侧竖线装饰
          if (!mob){
            ctx.beginPath(); ctx.moveTo(tx + 22, ty - 42); ctx.lineTo(tx + 22, ty + 36);
            ctx.strokeStyle = 'rgba(242,223,182,' + (0.46 * vis).toFixed(3) + ')';
            ctx.lineWidth = 1.4; ctx.stroke();
          }

          ctx.textAlign = mob ? 'center' : 'right';
          ctx.save();
          ctx.shadowColor = 'rgba(217,178,106,.75)';
          ctx.shadowBlur = 26;
          ctx.font = '700 ' + fs + 'px "PingFang SC", system-ui, sans-serif';
          ctx.fillStyle = 'rgba(248,236,208,' + (0.99 * vis).toFixed(3) + ')';
          ctx.fillText('云南', tx, ty);
          ctx.restore();

          ctx.font = '9px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.fillStyle = 'rgba(242,223,182,' + (0.62 * vis).toFixed(3) + ')';
          if (!mob) ctx.fillText('Y U N N A N   ·   1 6   C I T I E S', tx, ty + 22);

          if (!mob){
            ctx.font = '600 11px "PingFang SC", system-ui, sans-serif';
            ctx.fillStyle = 'rgba(247,234,203,' + (0.78 * vis).toFixed(3) + ')';
            ctx.fillText('创区启动中 · 十六州市联动', tx, ty + 42);
          }

          ctx.beginPath(); ctx.arc(q.x, q.y, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(247,234,203,' + (0.95 * vis).toFixed(3) + ')'; ctx.fill();
          ctx.beginPath(); ctx.arc(q.x, q.y, 7.4, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(242,223,182,' + (0.40 * vis).toFixed(3) + ')';
          ctx.lineWidth = .8; ctx.stroke();
          return;
        }

        /* ---- 湖南：常规注记 ---- */
        if (mob) return;
        const tx = CX + R * 0.62;
        const ty = CY - R * 1.02;
        const ex2 = tx - 7;

        if (dl0 < R * 0.995) {
          ctx.beginPath();
          ctx.moveTo(q.x, q.y); ctx.lineTo(rimX, rimY);
          ctx.strokeStyle = 'rgba(' + z.col + ',' + (0.22 * k).toFixed(3) + ')';
          ctx.lineWidth = .8; ctx.stroke();
        }

        ctx.beginPath();
        ctx.moveTo(dl0 < R * 0.995 ? rimX : q.x, dl0 < R * 0.995 ? rimY : q.y);
        ctx.lineTo(ex2, ty - 4);
        ctx.strokeStyle = 'rgba(' + z.col + ',' + (0.15 * k).toFixed(3) + ')';
        ctx.lineWidth = .8; ctx.stroke();

        ctx.beginPath(); ctx.moveTo(ex2, ty - 4); ctx.lineTo(tx - 4, ty - 4);
        ctx.strokeStyle = 'rgba(' + z.col + ',' + (0.34 * k).toFixed(3) + ')';
        ctx.stroke();

        ctx.beginPath(); ctx.arc(rimX, rimY, 1.6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + z.col + ',' + (0.5 * k).toFixed(3) + ')'; ctx.fill();

        ctx.beginPath(); ctx.arc(q.x, q.y, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + z.col + ',' + (0.92 * k).toFixed(3) + ')'; ctx.fill();
        ctx.beginPath(); ctx.arc(q.x, q.y, 6.5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + z.col + ',' + (0.30 * k).toFixed(3) + ')';
        ctx.lineWidth = .7; ctx.stroke();

        ctx.textAlign = 'left';
        ctx.font = '600 15px "PingFang SC", system-ui, sans-serif';
        ctx.fillStyle = 'rgba(' + z.col + ',' + (0.96 * k).toFixed(3) + ')';
        ctx.fillText(z.name, tx, ty);
        ctx.font = '8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = 'rgba(' + z.col + ',' + (0.42 * k).toFixed(3) + ')';
        ctx.fillText(z.en + ' · ' + String(z.n).padStart(2, '0') + ' CITIES', tx, ty + 11);
      });
    }

    function draw(){
      ctx.clearRect(0, 0, W, H);

      // 背景辉光
      const g = ctx.createRadialGradient(CX, CY, R * 0.35, CX, CY, R * 1.55);
      g.addColorStop(0, 'rgba(74,144,122,.26)');
      g.addColorStop(.48, 'rgba(58,120,104,.12)');
      g.addColorStop(1, 'rgba(58,120,104,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(CX, CY, R * 1.55, 0, Math.PI * 2); ctx.fill();

      hud();

      // 倾斜轨道
      ctx.save();
      ctx.setLineDash([2, 9]);
      ctx.lineWidth = 1;
      const oa = -0.30 + Math.sin(t * 0.18) * 0.05;
      [1, 0.72].forEach(k => {
        ctx.beginPath();
        ctx.ellipse(CX, CY, R * 1.28 * k, R * 0.30 * k, oa, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(236,226,201,' + (0.09 + k * 0.05).toFixed(3) + ')';
        ctx.stroke();
      });
      ctx.restore();

      // 球体
      ctx.save();
      ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2); ctx.clip();
      const body = ctx.createRadialGradient(CX - R * .40, CY - R * .44, R * .02, CX + R * .10, CY + R * .12, R * 1.18);
      body.addColorStop(0, 'rgba(140,206,176,.44)');
      body.addColorStop(.28, 'rgba(84,158,134,.30)');
      body.addColorStop(.60, 'rgba(28,72,60,.30)');
      body.addColorStop(.85, 'rgba(11,30,25,.50)');
      body.addColorStop(1, 'rgba(9,24,20,.62)');
      ctx.fillStyle = body;
      ctx.fillRect(CX - R, CY - R, R * 2, R * 2);
      ctx.restore();

      // 球缘内辉光，压住暗边、强化体积
      ctx.save();
      ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2); ctx.clip();
      const rim = ctx.createRadialGradient(CX, CY, R * .72, CX, CY, R * 1.0);
      rim.addColorStop(0, 'rgba(150,232,201,0)');
      rim.addColorStop(.78, 'rgba(150,232,201,.05)');
      rim.addColorStop(.94, 'rgba(186,242,216,.13)');
      rim.addColorStop(1, 'rgba(186,242,216,.02)');
      ctx.fillStyle = rim;
      ctx.fillRect(CX - R, CY - R, R * 2, R * 2);
      ctx.restore();

      grid();
      scan();

      // 陆地：只在正面上画点，背面不穿透球体
      for (let i = 0; i < pts.length; i++){
        const q = project(pts[i]);
        if (q.z > 0.06) continue;
        const d = Math.min(1, Math.max(0, -q.z));      // 0 边缘 → 1 正中
        const warm = (pts[i][1] + 1) / 2;
        const a = 0.16 + d * 0.52;
        const cr = Math.round(150 + warm * 70), cg = Math.round(222 + warm * 14), cb = Math.round(198 + warm * 12);
        const size = 1.05 + d * 1.1;
        ctx.fillStyle = 'rgba(' + cr + ',' + cg + ',' + cb + ',' + Math.max(0, a).toFixed(3) + ')';
        ctx.fillRect(q.x - size / 2, q.y - size / 2, size, size);
      }

      arcs();

      // 绕行光带
      {
        const phi = 0.55;
        for (let i = 0; i < 96; i++){
          const th = i * 0.062 + t * 0.30;
          const y0 = 0, z0 = Math.cos(th), x0 = Math.sin(th);
          const v = [x0, y0 * Math.cos(phi) - z0 * Math.sin(phi), y0 * Math.sin(phi) + z0 * Math.cos(phi)];
          const q = project(v);
          if (q.z > 0.12) continue;
          const fade = 1 - i / 96, a = fade * fade * 0.9, sz = 1.1 + fade * 1.9;
          ctx.beginPath(); ctx.arc(q.x, q.y, sz, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(236,226,201,' + a.toFixed(3) + ')'; ctx.fill();
        }
      }

      // 城市点
      const placed = [];
      const drawDots = (arr, col, rad, labeled, zoomC, zoom) => {
        arr.forEach(([name, lon, lat], i) => {
          const ll = zoomC ? [zoomC[0] + (lon - zoomC[0]) * zoom, zoomC[1] + (lat - zoomC[1]) * zoom] : [lon, lat];
          const q = project(v3(ll[0], ll[1]));
          const front = q.z < 0.05;
          const pulse = (Math.sin(t * 1.5 + i * 0.9) + 1) / 2;
          if (!front){ return; }
          if (labeled){
            ctx.beginPath(); ctx.arc(q.x, q.y, rad + 2.6 + pulse * 3.2, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(' + col + ',' + ((1 - pulse) * 0.5).toFixed(3) + ')';
            ctx.lineWidth = .9; ctx.stroke();
          }
          ctx.beginPath(); ctx.arc(q.x, q.y, rad * q.s, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(' + col + ',.95)'; ctx.fill();
          const narrow = W <= 720;
          const wantLabel = labeled && (narrow ? (KEY_CITIES.has(name) && q.z < -0.58) : q.z < -0.42);
          if (wantLabel && (!narrow || placed.length < 7)){
            const fs = narrow ? 10.5 : 10.5;
            ctx.font = fs + 'px "PingFang SC", system-ui, sans-serif';
            const tw = ctx.measureText(name).width;
            const rightSide = q.x + 7 + tw < W - 8;
            const lx = rightSide ? q.x + 7 : q.x - 8 - tw;
            let ly = q.y + 4;
            if (narrow){
              /* 窄屏：挤在一起的城市名宁可不标，也不叠成一团 */
              const clash = placed.some(v => Math.abs(v.y - ly) < 15 && (Math.abs(v.x - lx) < tw + 12 || Math.abs(v.x - q.x) < 42));
              if (clash) return;
            } else {
              while (placed.some(v => Math.abs(v.y - ly) < 14)) ly += 15;
            }
            placed.push({x: lx, y: ly});
            ctx.textAlign = 'left';
            if (narrow){
              /* 描边打底，压在点阵与光斑上也能读 */
              ctx.lineWidth = 2.6;
              ctx.strokeStyle = 'rgba(8,37,31,.85)';
              ctx.lineJoin = 'round';
              ctx.strokeText(name, lx, ly);
              ctx.fillStyle = 'rgba(238,247,242,.94)';
            } else {
              ctx.fillStyle = 'rgba(214,232,224,.72)';
            }
            ctx.fillText(name, lx, ly);
          }
        });
      };
      drawDots(HN, '236,226,201', 3.0, false);
      drawDots(YN, '201,161,95', 3.0, false);
      drawDots(WD_DIM, '150,205,188', 1.3, false);
      drawDots(WD, '168,222,202', 1.9, true);

      // 反光 + 轮廓
      ctx.save();
      ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2); ctx.clip();
      const lg = ctx.createLinearGradient(CX - R, CY - R, CX + R * .7, CY + R * .9);
      lg.addColorStop(0, 'rgba(236,226,201,.19)');
      lg.addColorStop(.40, 'rgba(236,226,201,0)');
      lg.addColorStop(1, 'rgba(3,18,15,.24)');
      ctx.fillStyle = lg;
      ctx.fillRect(CX - R, CY - R, R * 2, R * 2);
      ctx.restore();

      ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(201,161,95,.16)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(CX, CY, R * 1.002, Math.PI * .98, Math.PI * 1.78);
      ctx.strokeStyle = 'rgba(201,161,95,.50)'; ctx.stroke();
      ctx.beginPath(); ctx.arc(CX, CY, R * 1.002, Math.PI * .02, Math.PI * .72);
      ctx.strokeStyle = 'rgba(126,182,160,.28)'; ctx.stroke();

      hotZones();

      // 球内读数
      if (!hero.classList.contains('orb--embed') && W > 720){
        const lonNow = ((177.2 - ry * 57.3) % 360 + 540) % 360 - 180;
        ctx.font = '9px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(190,228,212,.26)';
        ctx.fillText('E ' + Math.abs(lonNow).toFixed(1) + '°  ·  N 25.0°  ·  ' + NODE_COUNT + ' NODES  ·  LIVE', CX, CY + R * 1.19);
      }
    }

    function loop(){
      t += 0.016;
      if (!dragging){
        ry += velY + spin; velY *= 0.94;
        rx += velX; velX *= 0.94;
        rx += (0.12 - rx) * 0.006;
        spin += (targetSpin - spin) * 0.03;
      }
      draw();
      requestAnimationFrame(loop);
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      spin = 0.0004; targetSpin = 0.0004;
    }

    /* 触屏手势：横向拖动转球，纵向滑屏交给页面滚动，避免球把页面锁死 */
    let startX = 0, startY = 0, gesture = null;
    cv.addEventListener('pointerdown', e => {
      startX = lastX = e.clientX; startY = lastY = e.clientY;
      velY = 0; velX = 0;
      if (e.pointerType === 'mouse'){
        gesture = 'drag'; dragging = true;
        cv.classList.add('dragging');
        try { cv.setPointerCapture(e.pointerId); } catch(_){}
      } else {
        gesture = 'pending'; dragging = false;
      }
    });
    cv.addEventListener('pointermove', e => {
      if (W > 900) targetSpin = 0.0009 + (e.clientX / W - 0.5) * 0.005;
      if (e.pointerType !== 'mouse' && gesture === 'pending'){
        const adx = Math.abs(e.clientX - startX), ady = Math.abs(e.clientY - startY);
        if (adx < 8 && ady < 8) return;            // 指头还没走够，先不动
        if (ady >= adx){ gesture = 'scroll'; return; }  // 竖向手势：让页面滚
        gesture = 'drag'; dragging = true;
        cv.classList.add('dragging');
        lastX = e.clientX; lastY = e.clientY;
        try { cv.setPointerCapture(e.pointerId); } catch(_){}
        return;
      }
      if (!dragging) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      ry += dx * 0.006; rx += dy * 0.004;
      velY = dx * 0.0006; velX = dy * 0.0004;
      if (Math.abs(dy) > 2) rx = Math.max(-0.55, Math.min(0.55, rx));
    });
    ['pointerup','pointercancel','pointerleave','pointerout'].forEach(ev => {
      cv.addEventListener(ev, () => {
        if (gesture === 'pending' || gesture === 'drag'){ dragging = false; cv.classList.remove('dragging'); }
        gesture = null;
      });
    });

    window.addEventListener('resize', resize);
    resize();
    loop();
  });
})();
/* build tag 20261214a */

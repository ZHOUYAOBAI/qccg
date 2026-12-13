(function(){
  document.querySelectorAll('[data-globe]').forEach(function(root){
    const cv = root.querySelector('canvas');
    const hero = root;
    const ctx = cv.getContext('2d');
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    let W = 0, H = 0, CX = 0, CY = 0, R = 0, F = 0;
  
    const CITIES = [
      [112.98, 28.20, '长沙', 'done', 12],
      [114.30, 30.59, '武汉', 'live', -4],
      [104.07, 30.57, '成都', 'next', -20],
      [117.65, 24.51, '漳州', 'next', 24],
      [102.71, 25.05, '昆明', 'plan'],
      [114.17, 22.32, '深圳', 'plan'],
      [121.56, 25.03, '台北', 'plan'],
      [103.85, 1.29, '新加坡', 'plan'],
      [101.69, 3.14, '吉隆坡', 'plan'],
      [151.21, -33.87, '悉尼', 'plan'],
      [-118.24, 34.05, '洛杉矶', 'plan'],
      [-123.12, 49.28, '温哥华', 'plan'],
      [-0.13, 51.51, '伦敦', 'plan'],
      [174.76, -36.85, '奥克兰', 'plan'],
      [116.40, 39.90, '', 'plan'], [121.47, 31.23, '', 'plan'], [113.26, 23.13, '', 'plan'],
      [106.55, 29.56, '', 'plan'], [108.94, 34.34, '', 'plan'], [120.15, 30.27, '', 'plan'],
      [118.80, 32.06, '', 'plan'], [108.37, 22.82, '', 'plan'], [106.63, 26.65, '', 'plan'],
      [100.27, 25.60, '', 'plan'], [100.50, 13.75, '', 'plan'], [139.69, 35.69, '', 'plan'],
      [126.98, 37.57, '', 'plan'], [-122.42, 37.77, '', 'plan'], [-74.00, 40.71, '', 'plan'],
      [-79.38, 43.65, '', 'plan'], [2.35, 48.86, '', 'plan'], [13.40, 52.52, '', 'plan'],
      [144.96, -37.81, '', 'plan'], [55.27, 25.20, '', 'plan']
    ];
  
    const PALETTE = {
      done:  {dot:'rgba(236,226,201,.95)', ring:'rgba(236,226,201,.55)', label:'rgba(236,226,201,.92)'},
      live:  {dot:'#8fe3c2',               ring:'rgba(126,224,184,.55)', label:'rgba(126,224,184,.95)'},
      next:  {dot:'rgba(201,161,95,.92)', ring:'rgba(201,161,95,.5)',  label:'rgba(201,161,95,.9)'},
      plan:  {dot:'rgba(210,232,222,.72)', ring:'rgba(217,230,222,.32)', label:'rgba(217,230,222,.55)'},
      echo:  {dot:'rgba(178,232,212,.82)', ring:'rgba(160,214,198,.30)', label:'rgba(217,230,222,.5)'}
    };
  
    const N = 2600, pts = [], GA = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++){
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const th = GA * i;
      pts.push([Math.cos(th) * r, y, Math.sin(th) * r]);
    }
  
    const cityPts = CITIES.map(([lon, lat, name, st, dy]) => {
      const la = lat * Math.PI / 180, lo = lon * Math.PI / 180;
      return {
        v: [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)],
        name, st, dy: dy || 0, phase: Math.random() * Math.PI * 2
      };
    });
  
    let ry = 1.05, rx = 0.12, spin = 0.0009, targetSpin = 0.0009;
    let dragging = false, lastX = 0, lastY = 0, velY = 0, velX = 0, t = 0;
  
    function resize(){
      const rect = hero.getBoundingClientRect();
      W = rect.width; H = rect.height;
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      if (hero.classList.contains('orb--embed')){
        if (W <= 900){ CX = W * 0.5; CY = H * 0.47; R = Math.min(W, H) * 0.44; }
        else { CX = W * 0.72; CY = H * 0.50; R = Math.min(W, H) * 0.425; }
      } else if (W <= 900){
        CX = W * 0.5; CY = H * 0.30; R = Math.min(W, H) * 0.268;
      } else {
        CX = W * 0.745; CY = H * 0.47; R = Math.min(W, H) * 0.288;
      }
      F = R * 6.2;
    }
  
    function project(v){
      const cy = Math.cos(ry), sy = Math.sin(ry);
      let x = v[0] * cy + v[2] * sy;
      let z = -v[0] * sy + v[2] * cy;
      const cx = Math.cos(rx), sx = Math.sin(rx);
      let y = v[1] * cx - z * sx;
      z = v[1] * sx + z * cx;
      const s = F / (F + z * R);
      return { x: CX + x * R * s, y: CY - y * R * s, z, s };
    }
  
    function draw(){
      ctx.clearRect(0, 0, W, H);
  
      const g = ctx.createRadialGradient(CX, CY, R * 0.35, CX, CY, R * 1.55);
      g.addColorStop(0, 'rgba(74,144,122,.28)');
      g.addColorStop(.48, 'rgba(58,120,104,.13)');
      g.addColorStop(1, 'rgba(58,120,104,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(CX, CY, R * 1.55, 0, Math.PI * 2); ctx.fill();
  
      // 轨道环
      ctx.save();
      ctx.setLineDash([2, 8]);
      ctx.lineWidth = 1;
      const oa = -0.30 + Math.sin(t * 0.18) * 0.05;
      for (const k of [1, 0.72]){
        ctx.beginPath();
        ctx.ellipse(CX, CY, R * 1.30 * k, R * 0.30 * k, oa, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(236,226,201,' + (0.10 + k * 0.06).toFixed(3) + ')';
        ctx.stroke();
      }
      ctx.restore();
  
      // 球面体积
      ctx.save();
      ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2); ctx.clip();
      const body = ctx.createRadialGradient(CX - R * 0.40, CY - R * 0.44, R * 0.02, CX + R * 0.10, CY + R * 0.12, R * 1.18);
      body.addColorStop(0, 'rgba(128,194,164,.34)');
      body.addColorStop(.28, 'rgba(78,150,128,.24)');
      body.addColorStop(.60, 'rgba(26,66,56,.28)');
      body.addColorStop(.85, 'rgba(10,26,22,.56)');
      body.addColorStop(1, 'rgba(8,20,17,.70)');
      ctx.fillStyle = body;
      ctx.fillRect(CX - R, CY - R, R * 2, R * 2);
      ctx.restore();
  
      // 球面反光
      ctx.save();
      ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2); ctx.clip();
      const lg = ctx.createLinearGradient(CX - R, CY - R, CX + R * 0.7, CY + R * 0.9);
      lg.addColorStop(0, 'rgba(236,226,201,.21)');
      lg.addColorStop(.40, 'rgba(236,226,201,0)');
      lg.addColorStop(1, 'rgba(3,18,15,.22)');
      ctx.fillStyle = lg;
      ctx.fillRect(CX - R, CY - R, R * 2, R * 2);
      ctx.restore();
  
      // 轮廓
      ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(201,161,95,.16)'; ctx.lineWidth = 1; ctx.stroke();
  
      // 边缘光
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(CX, CY, R * 1.002, Math.PI * 0.98, Math.PI * 1.78);
      ctx.strokeStyle = 'rgba(201,161,95,.50)'; ctx.stroke();
      ctx.beginPath(); ctx.arc(CX, CY, R * 1.002, Math.PI * 0.02, Math.PI * 0.72);
      ctx.strokeStyle = 'rgba(126,182,160,.28)'; ctx.stroke();
  
      // 城市连线（大圆）
      const ARCS = [[0,1],[1,2],[2,3],[3,5],[5,4],[4,8],[8,9],[0,10],[1,11],[2,12],[4,7],[3,6],[6,13],[3,5]];
      ARCS.forEach(([ia, ib], idx) => {
        const A = cityPts[ia].v, B = cityPts[ib].v;
        const dot = Math.max(-1, Math.min(1, A[0]*B[0] + A[1]*B[1] + A[2]*B[2]));
        const om = Math.acos(dot), STEPS = 26;
        let prev = null;
        for (let i = 0; i <= STEPS; i++){
          const tt = i / STEPS;
          let v;
          if (om < 1e-4) v = A;
          else {
            const s1 = Math.sin((1 - tt) * om) / Math.sin(om), s2 = Math.sin(tt * om) / Math.sin(om);
            const lift = 1 + Math.sin(tt * Math.PI) * 0.055;
            v = [(A[0]*s1 + B[0]*s2) * lift, (A[1]*s1 + B[1]*s2) * lift, (A[2]*s1 + B[2]*s2) * lift];
          }
          const q = project(v);
          if (prev && prev.z < 0.06 && q.z < 0.06){
            ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = 'rgba(236,226,201,' + (0.05 + (0.06 - q.z) * 0.34).toFixed(3) + ')';
            ctx.lineWidth = 0.9; ctx.stroke();
          }
          prev = q;
        }
        // 流动光点
        const ft = ((t * 0.16 + idx * 0.13) % 1);
        const s1 = Math.sin((1 - ft) * om) / Math.sin(om), s2 = Math.sin(ft * om) / Math.sin(om);
        const lift = 1 + Math.sin(ft * Math.PI) * 0.055;
        const fv = [(A[0]*s1 + B[0]*s2) * lift, (A[1]*s1 + B[1]*s2) * lift, (A[2]*s1 + B[2]*s2) * lift];
        const fq = project(fv);
        if (fq.z < 0.05){
          ctx.beginPath(); ctx.arc(fq.x, fq.y, 1.9, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(236,226,201,.9)'; ctx.fill();
        }
      });
  
      // 星尘
      for (let i = 0; i < pts.length; i++){
        const q = project(pts[i]);
        const d = (q.z + 1) / 2;
        const warm = (pts[i][1] + 1) / 2;
        const a = 0.03 + d * d * 0.95;
        const r = Math.round(118 + warm * 114);
        const g = Math.round(178 + warm * 42);
        const b = Math.round(158 + warm * 34);
        const size = 0.8 + d * 1.9;
        ctx.fillStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + a.toFixed(3) + ')';
        ctx.fillRect(q.x - size / 2, q.y - size / 2, size, size);
      }
  
      // 绕行光带
      {
        const phi = 0.55;
        for (let i = 0; i < 96; i++){
          const th = i * 0.062 + t * 0.30;
          const y0 = 0, z0 = Math.cos(th), x0 = Math.sin(th);
          const v = [x0, y0 * Math.cos(phi) - z0 * Math.sin(phi), y0 * Math.sin(phi) + z0 * Math.cos(phi)];
          const q = project(v);
          if (q.z > 0.12) continue;
          const fade = 1 - i / 96;
          const a = fade * fade * 0.95;
          const sz = 1.1 + fade * 2.0;
          ctx.beginPath(); ctx.arc(q.x, q.y, sz, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(236,226,201,' + a.toFixed(3) + ')';
          ctx.fill();
          if (i < 12){
            ctx.beginPath(); ctx.arc(q.x, q.y, sz * 3.2, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(201,161,95,' + (a * 0.12).toFixed(3) + ')';
            ctx.fill();
          }
        }
      }
  
      const placed = [];
      cityPts.forEach(c => {
        const q = project(c.v);
        const p = PALETTE[c.st];
        const front = q.z < 0.05;
        const pulse = (Math.sin(t * 1.6 + c.phase) + 1) / 2;
  
        if (front && c.st !== 'plan'){
          ctx.beginPath();
          ctx.arc(q.x, q.y, 3 + pulse * 9, 0, Math.PI * 2);
          ctx.strokeStyle = p.ring;
          ctx.globalAlpha = (1 - pulse) * 0.6;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
  
        if (front && c.st !== 'plan'){
          const glow = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, 11);
          glow.addColorStop(0, p.ring.replace(/[\d.]+\)$/, '0.55)'));
          glow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = glow;
          ctx.beginPath(); ctx.arc(q.x, q.y, 11, 0, Math.PI * 2); ctx.fill();
        }
  
        ctx.beginPath();
        ctx.arc(q.x, q.y, front ? (c.st === 'plan' ? (c.name ? 2.0 : 1.5) : c.st === 'echo' ? 1.9 : 3.0) : 0.9, 0, Math.PI * 2);
        ctx.fillStyle = front ? p.dot : 'rgba(217,230,222,.12)';
        ctx.fill();
  
        if (front && q.z < -0.46 && c.st !== 'plan' && c.name && W > 900){
          let ly = q.y + 4 + c.dy;
          while (placed.some(v => Math.abs(v - ly) < 15)) ly += 16;
          placed.push(ly);
          ctx.font = '11px "PingFang SC", system-ui, sans-serif';
          ctx.fillStyle = p.label;
          ctx.textAlign = 'left';
          ctx.fillText(c.name, q.x + 8, ly);
        }
      });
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
  
    cv.addEventListener('pointerdown', e => {
      dragging = true; lastX = e.clientX; lastY = e.clientY;
      cv.classList.add('dragging');
      cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', e => {
      if (W > 900) targetSpin = 0.0009 + (e.clientX / W - 0.5) * 0.005;
      if (!dragging) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      ry += dx * 0.006; rx += dy * 0.004;
      velY = dx * 0.0006; velX = dy * 0.0004;
    });
    ['pointerup','pointercancel','pointerleave'].forEach(ev => {
      cv.addEventListener(ev, () => { dragging = false; cv.classList.remove('dragging'); });
    });
  
    window.addEventListener('resize', resize);
    resize();
    loop();
  });
})();

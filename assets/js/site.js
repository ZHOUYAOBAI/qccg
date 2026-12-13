/* 《青春创·歌》站内交互 */
(function () {
  const nav = document.querySelector('.nav');
  const onScroll = () => {
    const y = window.scrollY;
    if (nav) nav.classList.toggle('is-solid', y > 24);
    /* 首屏里先收起悬浮播放键，别压住报名与倒计时 */
    const hero = document.querySelector('.hero');
    if (hero) document.body.classList.toggle('past-hero', y > hero.offsetHeight * 0.82);
    else document.body.classList.add('past-hero');
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // 进场：段落内部按阅读顺序排队（--i 驱动 CSS 延迟）
  const els = document.querySelectorAll('[data-reveal]');
  els.forEach((el) => {
    const kids = Array.from(el.children);
    if (!kids.length) { el.classList.add('rv-leaf'); return; }
    kids.forEach((c, i) => c.style.setProperty('--i', Math.min(i, 5)));
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach((el) => io.observe(el));
  } else {
    els.forEach((el) => el.classList.add('in'));
  }

  // 年份
  document.querySelectorAll('[data-year]').forEach((n) => {
    n.textContent = new Date().getFullYear();
  });

  // 报名表：前端校验 + 提示（未接后端）
  const fileInput = document.querySelector('.upload input[type=file]');
  if (fileInput) {
    fileInput.addEventListener('change', () => {
      const out = document.querySelector('[data-file-name]');
      out.textContent = fileInput.files.length ? '已选择：' + fileInput.files[0].name : '';
    });
  }
  const form = document.querySelector('form[data-signup]');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const box = form.querySelector('[data-result]');
      const name = form.querySelector('[name="name"]');
      const phone = form.querySelector('[name="phone"]');
      const region = form.querySelector('[name="region"]');
      const agree = form.querySelector('[name="agree"]');
      if (!name.value.trim() || !phone.value.trim() || !region.value) {
        box.textContent = '请先填写姓名、联系电话与参加地区。';
        box.style.color = '#c2553a';
        return;
      }
      if (!/^1[3-9]\d{9}$/.test(phone.value.trim())) {
        box.textContent = '手机号格式不对，请检查后重填。';
        box.style.color = '#c2553a';
        return;
      }
      if (!agree.checked) {
        box.textContent = '请先阅读并勾选《报名参演规则》与《隐私政策》。';
        box.style.color = '#c2553a';
        return;
      }
      const rows = [];
      form.querySelectorAll('input,select,textarea').forEach((el) => {
        if (!el.name || el.type === 'checkbox' || el.type === 'file') return;
        const v = (el.value || '').trim();
        if (v) rows.push(el.name + '：' + v);
      });
      const body = rows.join('\n') + '\n\n清唱视频：请附视频链接或网盘地址（单文件 500MB 以内）';
      const href = 'mailto:contact@yyxtv.com?subject=' + encodeURIComponent('《青春创·歌》报名：' + name.value.trim())
        + '&body=' + encodeURIComponent(body);
      window.location.href = href;
      box.textContent = '已生成报名邮件，请在邮件客户端中确认发送；也可以直接致电 13397315886。';
      box.style.color = '#1f8571';
      form.reset();
      const fn = form.querySelector('[data-file-name]');
      if (fn) fn.textContent = '';
    });
  }

  // 背景音乐：进入即自动播放、循环、小音量
  const bgmBtn = document.querySelector('[data-bgm]');
  if (bgmBtn) {
    const probe = document.createElement('audio');
    const useOpus = !!probe.canPlayType('audio/webm; codecs="opus"');
    const audio = new Audio();
    audio.src = useOpus ? 'assets/audio/bgm.webm' : 'assets/audio/bgm.mp3';
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0;
    audio.setAttribute('playsinline', '');
    const VOL = 0.22;                 // 目标音量：轻，不盖过页面
    const KEY = 'qccg-bgm-muted';     // 仅本次会话记住"用户主动关掉"
    let fade = null, started = false;
    const fadeTo = (target, ms) => {
      clearInterval(fade);
      const step = (target - audio.volume) / Math.max(1, ms / 40);
      fade = setInterval(() => {
        const v = audio.volume + step;
        audio.volume = Math.min(1, Math.max(0, v));
        if (Math.abs(audio.volume - target) < 0.015) { audio.volume = target; clearInterval(fade); }
      }, 40);
    };
    const mark = (on) => {
      bgmBtn.classList.toggle('is-on', on);
      bgmBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    };
    const loading = (on) => bgmBtn.classList.toggle('is-loading', on);
    audio.addEventListener('playing', () => { loading(false); started = true; fadeTo(VOL, 1600); mark(true); });
    audio.addEventListener('waiting', () => { if (started) loading(true); });
    audio.addEventListener('pause', () => { loading(false); mark(false); });
    const tryPlay = () => {
      if (sessionStorage.getItem(KEY) === '1') return Promise.resolve(false);
      loading(true);
      const p = audio.play();
      return p && p.then ? p.then(() => true).catch(() => { loading(false); return false; })
                         : Promise.resolve(true);
    };
    const stop = () => {
      sessionStorage.setItem(KEY, '1');
      fadeTo(0, 500);
      setTimeout(() => audio.pause(), 520);
    };
    bgmBtn.addEventListener('click', () => { audio.paused ? tryPlay() : stop(); });

    // 1) 进入就试着播；浏览器拦截时，用第一次交互补上（滚动/点击/按键都算）
    const kick = () => { tryPlay().then(ok => { if (ok) off(); }); };
    const off = () => ['pointerdown','touchstart','keydown','wheel','scroll'].forEach(t => window.removeEventListener(t, kick, true));
    tryPlay().then(ok => { if (!ok) ['pointerdown','touchstart','keydown','wheel','scroll'].forEach(t => window.addEventListener(t, kick, { capture: true, passive: true })); });
  }
})();
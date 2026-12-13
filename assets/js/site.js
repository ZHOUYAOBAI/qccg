/* 《青春创·歌》站内交互 */
(function () {
  const nav = document.querySelector('.nav');
  const onScroll = () => {
    if (!nav) return;
    nav.classList.toggle('is-solid', window.scrollY > 24);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // 进场
  const els = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach((el, i) => {
      el.style.transitionDelay = Math.min(i % 6, 5) * 60 + 'ms';
      io.observe(el);
    });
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

  // 背景音乐
  const bgmBtn = document.querySelector('[data-bgm]');
  if (bgmBtn) {
    const probe = document.createElement('audio');
    const useOpus = probe.canPlayType('audio/webm; codecs="opus"');
    const audio = new Audio();
    audio.src = useOpus ? 'assets/audio/bgm.webm' : 'assets/audio/bgm.mp3';
    audio.loop = true;
    audio.preload = 'none';
    audio.volume = 0;
    const KEY = 'qccg-bgm';
    let fade = null;
    const fadeTo = (target, ms) => {
      clearInterval(fade);
      const step = (target - audio.volume) / (ms / 40);
      fade = setInterval(() => {
        audio.volume = Math.min(1, Math.max(0, audio.volume + step));
        if (Math.abs(audio.volume - target) < 0.02) { audio.volume = target; clearInterval(fade); }
      }, 40);
    };
    const mark = (on) => {
      bgmBtn.classList.toggle('is-on', on);
      bgmBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    };
    const loading = (on) => bgmBtn.classList.toggle('is-loading', on);
    audio.addEventListener('playing', () => { loading(false); fadeTo(0.42, 1800); mark(true); });
    audio.addEventListener('waiting', () => loading(true));
    audio.addEventListener('pause', () => { loading(false); mark(false); });
    const start = () => {
      loading(true);
      const p = audio.play();
      if (p && p.then) p.then(() => localStorage.setItem(KEY, 'on')).catch(() => { loading(false); mark(false); });
      else localStorage.setItem(KEY, 'on');
    };
    const stop = () => { fadeTo(0, 500); setTimeout(() => audio.pause(), 520); localStorage.setItem(KEY, 'off'); };
    bgmBtn.addEventListener('click', () => { audio.paused ? start() : stop(); });
    if (localStorage.getItem(KEY) === 'on') start();
    document.addEventListener('click', function once(e) {
      if (e.target.closest('[data-bgm]')) return;
      if (localStorage.getItem(KEY) === 'on' && audio.paused) start();
      document.removeEventListener('click', once);
    }, { once: true });
    // 预取时机：鼠标移到按钮上 / 触屏按住 / 页面加载 10 秒后，避免跟首屏图片抢带宽
    const warm = () => { if (audio.preload !== 'auto') { audio.preload = 'auto'; audio.load(); } };
    bgmBtn.addEventListener('pointerenter', warm, { once: true });
    bgmBtn.addEventListener('touchstart', warm, { once: true, passive: true });
    window.addEventListener('load', () => setTimeout(warm, 10000));
  }
})();
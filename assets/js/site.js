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

  // 报名表：前端校验 + 生成报名邮件（未接后端）
  const form = document.querySelector('form[data-signup]');
  if (form) {
    const box = form.querySelector('[data-result]');
    const fallback = form.querySelector('[data-fallback]');
    const summary = form.querySelector('[data-summary]');
    const copyBtn = form.querySelector('[data-copy]');
    const say = (msg, ok) => {
      box.textContent = msg;
      box.style.color = ok ? '#1f8571' : '#c2553a';
    };
    if (copyBtn && summary) {
      copyBtn.addEventListener('click', () => {
        summary.select();
        summary.setSelectionRange(0, summary.value.length);
        const done = () => {
          copyBtn.textContent = '已复制';
          setTimeout(() => { copyBtn.textContent = '复制报名信息'; }, 2000);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(summary.value).then(done, done);
        } else {
          document.execCommand('copy');
          done();
        }
      });
    }
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = form.querySelector('[name="name"]');
      const phone = form.querySelector('[name="phone"]');
      const region = form.querySelector('[name="region"]');
      const video = form.querySelector('[name="video"]');
      const agree = form.querySelector('[name="agree"]');
      if (!name.value.trim() || !phone.value.trim() || !region.value) {
        say('请先填写姓名、联系电话与参加地区。');
        return;
      }
      if (!/^1[3-9]\d{9}$/.test(phone.value.trim())) {
        say('手机号格式不对，请检查后重填。');
        return;
      }
      if (!/^https?:\/\/\S+\.\S+/.test(video.value.trim())) {
        say('请填写清唱视频的分享链接（以 http:// 或 https:// 开头，需可公开查看）。');
        video.focus();
        return;
      }
      if (!agree.checked) {
        say('请先阅读并勾选《报名参演规则》与《隐私政策》。');
        return;
      }
      /* 邮件正文用中文标签，避免节目组收到 name:xxx 这类英文字段 */
      const labels = {
        name: '姓名', stage: '艺名', phone: '联系电话', email: '联系邮箱',
        idtype: '证件类型', idno: '证件号码', gender: '性别', birth: '出生年月',
        region: '参加地区', station: '城市站', wechat: '微信号', agency: '是否签约经纪公司',
        video: '清唱视频链接', exp: '过往经历', platform: '社交平台', music: '音乐平台'
      };
      const rows = [];
      form.querySelectorAll('input,select,textarea').forEach((el) => {
        if (!el.name || el.type === 'checkbox') return;
        const v = (el.value || '').trim();
        if (v) rows.push((labels[el.name] || el.name) + '：' + v);
      });
      const body = rows.join('\n');
      summary.value = body;
      fallback.hidden = false;
      const href = 'mailto:contact@yyxtv.com?subject=' + encodeURIComponent('《青春创·歌》报名：' + name.value.trim())
        + '&body=' + encodeURIComponent(body);
      window.location.href = href;
      say('已生成报名邮件，请在邮件客户端里确认发送；如果没有自动打开，请用下面的信息手动发送。', true);
    });
  }

  // 背景音乐：静音自动起播，首次交互后淡入有声
  // 浏览器策略：有声自动播放必须先有用户手势，否则一律拦截。
  // 所以这里先用 muted 起播（静音自动播放不被拦截），再在用户第一次
  // 点击/滚动/按键时解除静音并淡入 —— 听起来就是"进站即有背景音乐"。
  const bgmBtn = document.querySelector('[data-bgm]');
  if (bgmBtn) {
    const probe = document.createElement('audio');
    const useOpus = !!probe.canPlayType('audio/webm; codecs="opus"');
    const audio = new Audio();
    audio.src = useOpus ? 'assets/audio/bgm.webm' : 'assets/audio/bgm.mp3';
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0;
    audio.muted = true;               // 静音起播：绕过浏览器的有声自动播放拦截
    audio.setAttribute('playsinline', '');
    const VOL = 0.26;                 // 目标音量：轻，不盖过页面
    const KEY = 'qccg-bgm-muted';     // 仅本次会话记住"用户主动关掉"
    const GESTURES = ['pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll'];
    let fade = null, started = false, unlocked = false;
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
    audio.addEventListener('playing', () => {
      loading(false); started = true; mark(true);
      if (!audio.muted) fadeTo(VOL, 1600);   // 已经解除静音时才淡入
    });
    audio.addEventListener('waiting', () => { if (started) loading(true); });
    audio.addEventListener('pause', () => { loading(false); mark(false); });
    const play = () => {
      const p = audio.play();
      return p && p.then ? p.then(() => true).catch(() => false) : Promise.resolve(true);
    };
    const tryPlay = () => {
      if (sessionStorage.getItem(KEY) === '1') return Promise.resolve(false);
      loading(true);
      return play().then(ok => { if (!ok) loading(false); return ok; });
    };
    const stop = () => {
      sessionStorage.setItem(KEY, '1');
      unlocked = true;                 // 用户主动关掉后，不再被首次交互唤醒
      fadeTo(0, 500);
      setTimeout(() => { audio.pause(); audio.muted = true; }, 520);
    };
    // 首次交互：解除静音并淡入有声；若连静音起播都被拦，就在这里补一次播放
    const unlock = () => {
      if (unlocked) return;
      unlocked = true;
      if (sessionStorage.getItem(KEY) === '1') return;
      if (audio.paused) {
        play().then(ok => { if (ok) { audio.muted = false; fadeTo(VOL, 1400); } });
      } else {
        audio.muted = false;
        fadeTo(VOL, 1400);
      }
    };
    GESTURES.forEach(t => window.addEventListener(t, unlock, { capture: true, passive: true }));
    bgmBtn.addEventListener('click', () => {
      // 静音播放中 → 点击视为"开启声音"；已在播放 → 停止
      if (!audio.paused && audio.muted) {
        unlocked = true;
        audio.muted = false;
        fadeTo(VOL, 800);
        mark(true);
        return;
      }
      audio.paused ? tryPlay() : stop();
    });

    // 进站即起播（静音）；万一被拦截，首次交互时 unlock 会补上
    tryPlay();
  }
})();
/* ===== عباقرة الدراسات مع مستر جاد — محرك اللعبة ===== */
(function () {
  'use strict';
  const G = window.GAME;
  const T = G.teacher;
  const CFG = Object.assign({
    grade: 'رابعة ابتدائي', gradeFull: 'الصف الرابع الابتدائي',
    teacher: 'أ. محمد جمال جاد', brandLine: 'مهندس الدراسات · أ. محمد جمال جاد', phone: '01155661264',
    titleFull: 'عباقرة الدراسات مع مستر جاد',
    introSub: 'لعبة المراجعة الكبيرة — الصف الرابع الابتدائي',
    introNote: 'لعبة مراجعة منهج الدراسات الاجتماعية للصف الرابع الابتدائي: ١٤ مرحلة باسم الدروس، امتحان شامل، وشهادة باسم الطالب.',
    metaDesc: '', cover: 'assets/cover.jpg',
    certLine: 'لعبة عباقرة الدراسات مع مستر جاد  —  الصف الرابع الابتدائي',
    siteUrl: 'mrgad-geostd.github.io/mr-gad-genius-g4',
    storageKey: 'mrGadGeniusG4_v1'
  }, window.GAME_CONFIG || {});
  const STORE = CFG.storageKey;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const TOTAL_STAGES = G.stages.length;
  const MAX_STARS = TOTAL_STAGES * 3;

  /* ---------- الحالة ---------- */
  const blank = () => ({ name: '', avatar: 0, points: 0, stages: {}, exam: null, notifs: [], badges: [], sound: true, started: false });
  let S = blank();
  function load() {
    try { const raw = localStorage.getItem(STORE); if (raw) S = Object.assign(blank(), JSON.parse(raw)); } catch (e) {}
  }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) {} }
  load();

  /* ---------- أدوات ---------- */
  const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const shuffle = a => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const starsOf = n => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
  const totalStars = () => Object.values(S.stages).reduce((s, v) => s + (v.stars || 0), 0);
  const doneCount = () => Object.values(S.stages).filter(v => v.done).length;
  const keys = () => doneCount();
  const arabicDate = () => {
    const months = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
    const d = new Date();
    return ar(d.getDate()) + ' ' + months[d.getMonth()] + ' ' + ar(d.getFullYear());
  };

  /* ---------- الأصوات ---------- */
  let actx = null;
  function tone(freq, dur, type, when, gain) {
    if (!S.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      const t0 = actx.currentTime + (when || 0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain || 0.12, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + dur + 0.05);
    } catch (e) {}
  }
  const sfx = {
    tap: () => tone(520, 0.07, 'triangle', 0, 0.06),
    ok: () => { tone(660, 0.12, 'sine', 0); tone(880, 0.16, 'sine', 0.1); },
    soft: () => { tone(392, 0.12, 'sine', 0, 0.05); tone(330, 0.14, 'sine', 0.1, 0.04); },
    star: () => { [880, 1100, 1320].forEach((f, i) => tone(f, 0.16, 'sine', i * 0.1, 0.09)); },
    win: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', i * 0.13, 0.1)); }
  };
  let voices = [];
  function pickVoice() {
    voices = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    return voices.find(v => /ar[-_]EG/i.test(v.lang)) || voices.find(v => /^ar/i.test(v.lang)) || null;
  }
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function speak(text) {
    if (!S.sound || !window.speechSynthesis || !text) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const v = pickVoice(); if (v) u.voice = v;
      u.lang = v ? v.lang : 'ar-EG'; u.rate = 0.95; u.pitch = 1.05;
      speechSynthesis.speak(u);
    } catch (e) {}
  }

  /* ---------- الإشعارات ---------- */
  function pushNotif(text, kind, opts) {
    S.notifs.unshift({ text, kind: kind || 'info', ts: Date.now(), read: false });
    S.notifs = S.notifs.slice(0, 40); save(); paintBell();
    toast(text, kind === 'badge' ? 'badge' : 'good');
    if (opts && opts.push && 'Notification' in window && Notification.permission === 'granted') {
      try { new Notification('عباقرة الدراسات مع مستر جاد', { body: text, icon: 'assets/icon.png' }); } catch (e) {}
    }
  }
  function toast(text, kind) {
    const box = $('#toasts');
    const d = document.createElement('div');
    d.className = 'toast ' + (kind || '');
    d.textContent = text;
    box.appendChild(d);
    setTimeout(() => { d.style.opacity = '0'; d.style.transform = 'translateY(-10px)'; d.style.transition = '.3s'; }, 2600);
    setTimeout(() => d.remove(), 3100);
  }
  function paintBell() {
    const unread = S.notifs.filter(n => !n.read).length;
    const b = $('#bell-badge');
    if (unread) { b.textContent = ar(unread); b.classList.remove('hidden'); } else b.classList.add('hidden');
  }
  function renderNotifs() {
    const list = $('#notif-list');
    if (!S.notifs.length) { list.innerHTML = '<div class="empty-note">مفيش إشعارات لسه — العب مرحلة وهتلاقي أخبار حلوة هنا.</div>'; return; }
    list.innerHTML = S.notifs.map(n => '<div class="notif ' + (n.read ? '' : 'unread') + '">' + esc(n.text) +
      '<small>' + new Date(n.ts).toLocaleString('ar-EG', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) + '</small></div>').join('');
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function paintIcons(root) { (root || document).querySelectorAll('[data-icon]').forEach(function (el) { var k = el.getAttribute('data-icon'); if (ICON[k]) el.innerHTML = ICON[k]; }); }


  /* ---------- أيقونات SVG ---------- */
  const sv = (d, extra) => '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + (extra || '') + '</svg>';
  const ICON = {
    compass: sv('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z" fill="currentColor" stroke="none"/>'),
    map: sv('<path d="M9 3.5 3.5 5.5v15L9 18.5l6 2 5.5-2v-15l-5.5 2z"/><path d="M9 3.5v15M15 5.5v15"/>'),
    scroll: sv('<path d="M7 4h9a2 2 0 0 1 2 2v12a2 2 0 0 0 2 2H8a2 2 0 0 1-2-2V6a2 2 0 0 1 1-2z"/><path d="M9 8h6M9 12h6M9 16h4"/>'),
    search: sv('<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>'),
    city: sv('<path d="M3 21h18"/><path d="M5 21V9l5-3v15"/><path d="M14 21V11h5v10"/><path d="M7.5 11h1M7.5 14h1M16 14h1"/>'),
    crane: sv('<path d="M3 21h18"/><path d="M6 21V6h3v15"/><path d="M9 6h9l-3 4h-6"/><path d="M15 6v5"/>'),
    service: sv('<path d="M4 21V9l8-4 8 4v12"/><path d="M12 11v6M9 14h6"/><path d="M2 21h20"/>'),
    future: sv('<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4v4"/><circle cx="9.5" cy="13" r="1" fill="currentColor"/><circle cx="14.5" cy="13" r="1" fill="currentColor"/><path d="M9 19v2M15 19v2"/>'),
    pin: sv('<path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>'),
    flag: sv('<path d="M6 21V4"/><path d="M6 4h11l-2 4 2 4H6"/>'),
    globe: sv('<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>'),
    mountain: sv('<path d="M3 19l6-11 4 7 2-3 6 7z"/><circle cx="17" cy="6" r="2"/>'),
    wheat: sv('<path d="M12 21V9"/><path d="M12 9c0-3 2-5 4-5 0 3-1 5-4 5zM12 9C12 6 10 4 8 4c0 3 1 5 4 5z"/><path d="M12 14c0-2.5 1.6-4.2 3.5-4.2 0 2.6-1.3 4.2-3.5 4.2zM12 14c0-2.5-1.6-4.2-3.5-4.2 0 2.6 1.3 4.2 3.5 4.2z"/>'),
    monument: sv('<path d="M3 21h18"/><path d="M5 21V9h4v12M10 21V9h4v12M15 21V9h4v12"/><path d="M3 9l9-5 9 5z"/>'),
    star: '<svg class="ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
    gem: sv('<path d="M6 3h12l3 6-9 12L3 9z"/><path d="M3 9h18M9 3l-3 6 6 12 6-12-3-6"/>'),
    key: sv('<circle cx="8" cy="8" r="4"/><path d="M11 11l9 9M17 17l2-2M14 14l2-2"/>'),
    bell: sv('<path d="M18 16V11a6 6 0 1 0-12 0v5l-2 3h16z"/><path d="M10 22h4"/>'),
    sound: sv('<path d="M4 10v4h3l4 4V6L7 10z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a8 8 0 0 1 0 11"/>'),
    mute: sv('<path d="M4 10v4h3l4 4V6L7 10z"/><path d="M16 10l4 4M20 10l-4 4"/>'),
    lock: sv('<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'),
    trophy: sv('<path d="M8 4h8v4a4 4 0 0 1-8 0z"/><path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3"/><path d="M12 12v4M9 20h6M10 20l.5-4h3l.5 4"/>'),
    medal: sv('<circle cx="12" cy="15" r="5"/><path d="M9 3l3 5 3-5"/><path d="M12 13l1 2 2 .3-1.5 1.4.4 2-1.9-1-1.9 1 .4-2L9 15.3l2-.3z" fill="currentColor" stroke="none"/>'),
    eagle: sv('<path d="M12 4c2 0 3.5 1.5 3.5 3.5 0 3-3.5 4-3.5 4s-3.5-1-3.5-4C8.5 5.5 10 4 12 4z"/><path d="M6 9c-1.5.5-2.5 2-2.5 3.5C5.5 12.5 7 11.5 8 10M18 9c1.5.5 2.5 2 2.5 3.5C18.5 12.5 17 11.5 16 10"/><path d="M12 11.5V15"/><path d="M9.5 20c1-.8 1.7-2 2.5-3 .8 1 1.5 2.2 2.5 3"/>'),
    check: sv('<path d="M4 12.5l5 5L20 6.5"/>'),
    home: sv('<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/>')
  };

  /* ---------- الشخصيات ---------- */
  function mrGad(size) {
    return '<svg viewBox="0 0 200 240" width="' + (size || 160) + '" role="img" aria-label="مستر جاد">' +
      '<defs>' +
      '<linearGradient id="scarf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C62828"/><stop offset=".45" stop-color="#ffffff"/><stop offset="1" stop-color="#1d1d1d"/></linearGradient>' +
      '<linearGradient id="skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8d5b6"/><stop offset="1" stop-color="#e3ab80"/></linearGradient>' +
      '<linearGradient id="coat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#255f86"/><stop offset="1" stop-color="#123a55"/></linearGradient>' +
      '</defs>' +
      '<ellipse cx="100" cy="234" rx="58" ry="8" fill="rgba(0,0,0,.2)"/>' +
      /* الجسم */
      '<path d="M40 236c0-42 26-66 60-66s60 24 60 66z" fill="url(#coat)"/>' +
      '<path d="M84 174 100 206 116 174 100 170z" fill="#ffffff"/>' +
      '<path d="M78 176c8 16 36 16 44 0l-6-8H84z" fill="url(#scarf)"/>' +
      '<circle cx="100" cy="182" r="7" fill="#D4AC0D" stroke="#8a6b00" stroke-width="2"/>' +
      /* الرقبة */
      '<path d="M88 152h24v22H88z" fill="#e3ab80"/>' +
      /* الرأس */
      '<ellipse cx="100" cy="112" rx="47" ry="51" fill="url(#skin)"/>' +
      '<ellipse cx="53" cy="118" rx="8" ry="10" fill="#efbb92"/><ellipse cx="147" cy="118" rx="8" ry="10" fill="#efbb92"/>' +
      /* الشعر */
      '<path d="M53 104c0-32 20-52 47-52s47 20 47 52c-3-9-9-16-17-20-13-7-31-9-47-7-13 1-24 7-28 19-1 3-2 5-2 8z" fill="#2b2b2b"/>' +
      '<path d="M96 58c10-2 22 0 30 6-9-2-20-3-30-2z" fill="#3d3d3d"/>' +
      /* الحواجب */
      '<path d="M68 96c6-4 14-4 20 0" stroke="#3a2a22" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      '<path d="M112 96c6-4 14-4 20 0" stroke="#3a2a22" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      /* النظارة */
      '<circle cx="79" cy="115" r="16" fill="#ffffff" fill-opacity=".55" stroke="#2b2b2b" stroke-width="4"/>' +
      '<circle cx="121" cy="115" r="16" fill="#ffffff" fill-opacity=".55" stroke="#2b2b2b" stroke-width="4"/>' +
      '<path d="M95 114h10" stroke="#2b2b2b" stroke-width="4"/>' +
      '<path d="M63 113l-10 2M137 113l10 2" stroke="#2b2b2b" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="79" cy="116" r="5.5" fill="#20303a"/><circle cx="121" cy="116" r="5.5" fill="#20303a"/>' +
      '<circle cx="81" cy="113" r="1.8" fill="#fff"/><circle cx="123" cy="113" r="1.8" fill="#fff"/>' +
      /* الأنف والفم */
      '<path d="M100 124c3 5 3 8-2 9" stroke="#cf8f66" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
      '<path d="M86 142c9 9 19 9 28 0" stroke="#8a4a3a" stroke-width="4.5" fill="none" stroke-linecap="round"/>' +
      '<path d="M93 145c4 3 10 3 14 0" fill="#fff"/>' +
      '<circle cx="68" cy="132" r="7" fill="#e88f7f" opacity=".45"/><circle cx="132" cy="132" r="7" fill="#e88f7f" opacity=".45"/>' +
      /* البوصلة في اليد */
      '<g transform="translate(152 198)">' +
      '<circle r="21" fill="#F2C94C" stroke="#8a6b00" stroke-width="3"/>' +
      '<circle r="15" fill="#fffdf6"/>' +
      '<path d="M0-11 5 0 0 11-5 0z" fill="#C62828"/><path d="M0-11 5 0H-5z" fill="#1B4F72"/>' +
      '</g>' +
      '</svg>';
  }

  const COMPANIONS = [
    { id: 0, name: 'سلمى', tag: 'خبيرة الخرائط',
      svg: '<svg viewBox="0 0 120 140"><ellipse cx="60" cy="134" rx="34" ry="6" fill="rgba(0,0,0,.15)"/>' +
        '<path d="M34 132c0-26 12-42 26-42s26 16 26 42z" fill="#e0577f"/>' +
        '<circle cx="60" cy="66" r="28" fill="#f7cba8"/><path d="M32 60c0-18 13-30 28-30s28 12 28 30c0-6-6-12-14-14-10-2-20-5-28-1-6 3-9 8-10 15z" fill="#3a2a22"/>' +
        '<circle cx="50" cy="66" r="3.6" fill="#2a2a2a"/><circle cx="70" cy="66" r="3.6" fill="#2a2a2a"/>' +
        '<path d="M53 78c4 4 10 4 14 0" stroke="#8a4a3a" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<rect x="70" y="96" width="30" height="22" rx="4" fill="#FDF8EE" stroke="#D4AC0D" stroke-width="2" transform="rotate(-12 85 107)"/>' +
        '<path d="M74 104h20M74 110h14" stroke="#1B4F72" stroke-width="2"/></svg>' },
    { id: 1, name: 'كريم', tag: 'مهندس المدن',
      svg: '<svg viewBox="0 0 120 140"><ellipse cx="60" cy="134" rx="34" ry="6" fill="rgba(0,0,0,.15)"/>' +
        '<path d="M34 132c0-26 12-42 26-42s26 16 26 42z" fill="#2E7D32"/>' +
        '<circle cx="60" cy="66" r="28" fill="#f0bd94"/><path d="M34 58c4-16 14-24 26-24s22 8 26 24c-6-4-16-6-26-6s-20 2-26 6z" fill="#1B4F72"/>' +
        '<path d="M34 58h52v6H34z" fill="#12364f"/><circle cx="60" cy="42" r="4" fill="#D4AC0D"/>' +
        '<circle cx="50" cy="68" r="3.6" fill="#2a2a2a"/><circle cx="70" cy="68" r="3.6" fill="#2a2a2a"/>' +
        '<path d="M53 80c4 4 10 4 14 0" stroke="#8a4a3a" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<rect x="14" y="104" width="22" height="26" rx="3" fill="#D4AC0D"/><path d="M18 110h14M18 116h14" stroke="#8a6b00" stroke-width="2"/></svg>' },
    { id: 2, name: 'صقر النيل', tag: 'رفيق التلميحات',
      svg: '<svg viewBox="0 0 120 140"><ellipse cx="60" cy="134" rx="30" ry="6" fill="rgba(0,0,0,.15)"/>' +
        '<path d="M60 44c16 0 30 12 30 30 0 20-14 40-30 40S30 94 30 74c0-18 14-30 30-30z" fill="#8d6748"/>' +
        '<path d="M32 74c-14 2-22 10-24 20 10 2 20-4 26-12z" fill="#6f4f36"/><path d="M88 74c14 2 22 10 24 20-10 2-20-4-26-12z" fill="#6f4f36"/>' +
        '<circle cx="50" cy="66" r="5" fill="#fff"/><circle cx="70" cy="66" r="5" fill="#fff"/>' +
        '<circle cx="50" cy="67" r="2.6" fill="#1d1d1d"/><circle cx="70" cy="67" r="2.6" fill="#1d1d1d"/>' +
        '<path d="M60 74l-7 10h14z" fill="#D4AC0D"/>' +
        '<path d="M52 92c5 4 11 4 16 0" stroke="#4a3524" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<path d="M60 30l4-10 4 10z" fill="#8d6748"/></svg>' }
  ];
  const avatarSvg = () => COMPANIONS[S.avatar || 0].svg;

  /* ---------- الشاشات ---------- */
  function show(id) {
    $$('.screen').forEach(s => s.classList.remove('active'));
    const el = document.getElementById(id); if (el) el.classList.add('active');
    $('#topbar').classList.toggle('hidden', id === 'screen-intro' || id === 'screen-signup');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function paintHud() {
    $('#hud-stars b').textContent = ar(totalStars());
    $('#hud-points b').textContent = ar(S.points);
    $('#hud-keys b').textContent = ar(keys());
    $('#player-name').textContent = S.name || '—';
    const av = $('#player-avatar'); if (av) { av.innerHTML = [ICON.compass, ICON.city, ICON.eagle][S.avatar || 0] || ICON.compass; }
    const sb = $('#btn-sound'); if (sb) sb.innerHTML = S.sound ? ICON.sound : ICON.mute;
  }

  /* ---------- البداية ---------- */
  function initIntro() {
    $('#intro-mascot').innerHTML = mrGad(240);
    const cov = $('#cover-img');
    if (cov) {
      const onOk = () => { if (cov.naturalWidth > 20) { $('#cover-poster').classList.remove('hidden'); $('#intro-fallback').classList.add('hidden'); document.getElementById('screen-intro').classList.add('poster-on'); } };
      cov.addEventListener('load', onOk);
      cov.addEventListener('error', () => { $('#cover-poster').classList.add('hidden'); $('#intro-fallback').classList.remove('hidden'); });
      if (cov.complete) onOk();
    }
    const hasProgress = S.name && (doneCount() > 0 || S.exam);
    $('#btn-resume').hidden = !hasProgress;
    if (hasProgress) $('#btn-start').textContent = 'امسح التقدم وابدأ من الأول';
  }
  $('#btn-start') && $('#btn-start').addEventListener('click', () => {
    sfx.tap();
    if (S.name && doneCount() > 0) {
      if (!confirm('متأكد؟ ده هيمسح كل تقدمك: الـ١٤ مرحلة والنجوم والمفاتيح ونتيجة الامتحان. مش هينفع نرجّعها.')) return;
      const name = S.name, avatar = S.avatar, sound = S.sound;
      S = blank(); S.name = name; S.avatar = avatar; S.sound = sound; S.started = true; save();
    }
    openSignup();
  });
  $('#btn-resume') && $('#btn-resume').addEventListener('click', () => {
    sfx.tap(); paintHud(); renderMap(); show('screen-map'); speak('أهلاً بيك تاني يا ' + S.name + '! يلا نكمل.');
  });

  function openSignup() {
    paintCompanions();
    $('#input-name').value = S.name || '';
    show('screen-signup');
  }
  function paintCompanions() {
    $('#companions').innerHTML = COMPANIONS.map(c =>
      '<div class="companion' + (S.avatar === c.id ? ' sel' : '') + '" data-a="' + c.id + '">' + c.svg +
      '<b>' + c.name + '</b><small style="font-size:.66rem;color:#5f7280">' + c.tag + '</small></div>').join('');
    $$('#companions .companion').forEach(el => el.addEventListener('click', () => {
      S.avatar = +el.dataset.a; sfx.tap(); paintCompanions();
      speak('أنا ' + COMPANIONS[S.avatar].name + '، هكون معاك في الرحلة.');
    }));
  }
  $('#btn-back-intro') && $('#btn-back-intro').addEventListener('click', () => { sfx.tap(); show('screen-intro'); });
  $('#btn-go') && $('#btn-go').addEventListener('click', () => {
    const v = ($('#input-name').value || '').trim().replace(/\s+/g, ' ');
    if (v.length < 3) {
      $('#name-hint').classList.add('bad');
      $('#name-hint').textContent = 'اكتب اسمك كامل (٣ حروف على الأقل) عشان يطلع على الشهادة.';
      $('#input-name').focus(); sfx.soft(); return;
    }
    $('#name-hint').classList.remove('bad');
    $('#name-hint').textContent = 'من ٣ حروف على الأقل، وممكن بالعربي أو الإنجليزي.';
    S.name = v; S.started = true; save(); paintHud();
    pushNotif('أهلاً بيك يا ' + v + ' في عباقرة الدراسات! أول مرحلة في انتظارك ', 'info');
    renderMap(); show('screen-map');
    speak('أهلاً بيك يا ' + v + ' في عباقرة الدراسات! يلا نبدأ رحلتنا.');
  });
  $('#input-name') && $('#input-name').addEventListener('keydown', e => { if (e.key === 'Enter') $('#btn-go').click(); });

  /* ---------- الخريطة ---------- */
  function stageUnlocked(i) {
    if (i === 0) return true;
    if (S.stages[i] && S.stages[i].done) return true;   /* خلصها → يقدر يرجع يراجعها */
    return !!(S.stages[i - 1] && S.stages[i - 1].done);
  }
  function examUnlocked() { return doneCount() >= TOTAL_STAGES; }

  const ST_POS = [[118,84],[180,70],[268,88],[315,112],[296,172],[240,158],[172,156],[105,152],[100,232],[165,224],[228,232],[300,226],[300,300],[240,300]];
  const EXAM_POS = [180, 338];

  function stationsSVG() {
    const pts = ST_POS.concat([EXAM_POS]);
    const line = a => a.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
    let out = '<path d="' + line(pts) + '" fill="none" stroke="#cbb894" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 13"/>';
    const donePts = pts.slice(0, Math.min(doneCount() + 1, pts.length));
    if (donePts.length > 1) out += '<path d="' + line(donePts) + '" fill="none" stroke="#2E7D32" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>';

    G.stages.forEach(function (st, i) {
      const p = ST_POS[i], rec = S.stages[i], unlocked = stageUnlocked(i);
      const isDone = !!(rec && rec.done), isNext = !rec && unlocked;
      const cls = 'st' + (isDone ? ' st-done' : '') + (isNext ? ' st-next' : '') + (unlocked ? '' : ' st-lock');
      const fill = isDone ? '#2E7D32' : (isNext ? '#F2C94C' : (unlocked ? '#ffffff' : '#e9e4d6'));
      const ink = isDone ? '#ffffff' : (isNext ? '#3b2f00' : (unlocked ? '#12364f' : '#5c6a73'));
      const lbl = st.short || st.t, fs = 12.4;
      const parts = lbl.length > 7 && lbl.indexOf(' ') > 0 ? lbl.split(' ') : [lbl];
      const lblSvg = parts.length > 1
        ? '<text class="st-lbl" text-anchor="middle" font-size="11.6" font-weight="800" fill="' + (unlocked ? '#12364f' : '#8d9aa4') + '"><tspan x="0" y="28">' + esc(parts[0]) + '</tspan><tspan x="0" y="41">' + esc(parts.slice(1).join(' ')) + '</tspan></text>'
        : '<text class="st-lbl" y="30" text-anchor="middle" font-size="' + fs + '" font-weight="800" fill="' + (unlocked ? '#12364f' : '#8d9aa4') + '">' + esc(lbl) + '</text>';
      out += '<g class="' + cls + '" data-i="' + i + '" transform="translate(' + p[0] + ',' + p[1] + ')" role="button" tabindex="0" aria-label="' + esc('المرحلة ' + ar(i + 1) + ': ' + st.t) + '">' +
        '<rect x="-38" y="-20" width="76" height="70" fill="rgba(0,0,0,0)"/>' +
        (isNext ? '<circle class="ping" r="14" fill="none" stroke="#F2C94C" stroke-width="3"/>' : '') +
        '<circle class="st-dot" r="14" fill="' + fill + '" stroke="' + (isDone ? '#1e5b22' : (isNext ? '#b8860b' : '#12364f')) + '" stroke-width="2.5"' + (unlocked ? '' : ' stroke-dasharray="4 3"') + '/>' +
        '<text y="4.7" text-anchor="middle" font-size="14" font-weight="900" fill="' + ink + '">' + ar(i + 1) + '</text>' +
        lblSvg +
        '</g>';
    });

    const ex = S.exam, exOk = examUnlocked();
    const exCls = 'st st-exam' + (ex ? ' st-done' : '') + (exOk && !ex ? ' st-next' : '') + (exOk ? '' : ' st-lock');
    out += '<g class="' + exCls + '" data-i="exam" transform="translate(' + EXAM_POS[0] + ',' + EXAM_POS[1] + ')" role="button" tabindex="0" aria-label="الامتحان الشامل">' +
      '<rect x="-54" y="-42" width="108" height="74" fill="rgba(0,0,0,0)"/>' +
      '<circle r="21" fill="' + (ex ? '#2E7D32' : (exOk ? '#F2C94C' : '#e9e4d6')) + '" stroke="' + (ex ? '#1e5b22' : '#b8860b') + '" stroke-width="3"/>' +
      '<text y="7" text-anchor="middle" font-size="20" font-weight="900" fill="' + (ex ? '#ffffff' : (exOk ? '#3b2f00' : '#98a4ac')) + '">\u2605</text>' +
      '<text class="st-lbl" y="-32" text-anchor="middle" font-size="12" font-weight="900" fill="' + (exOk ? '#7a5c00' : '#8d9aa4') + '">الامتحان الشامل</text>' +
      '</g>';
    return out;
  }

  function renderMap() {
    const wrap = $('#map-canvas');
    wrap.innerHTML = '<div class="map-egypt">' + egyptMapSVG(null, stationsSVG(), false) + '</div>';

    $$('#map-canvas .st').forEach(function (n) {
      const go = function () {
        if (n.dataset.i === 'exam') {
          if (!examUnlocked()) { toast('لازم تخلّص الـ١٤ مرحلة الأول '); sfx.soft(); return; }
          startExam(); return;
        }
        const i = +n.dataset.i;
        if (!stageUnlocked(i)) { toast('المرحلة دي مقفولة — خلّص اللي قبلها الأول '); sfx.soft(); return; }
        openStage(i);
      };
      n.addEventListener('click', go);
      n.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });

    $('#unit-progress').innerHTML = G.units.map((u, ui) => {
      const ids = G.stages.map((s, i) => s.u === ui ? i : -1).filter(i => i >= 0);
      const done = ids.filter(i => S.stages[i] && S.stages[i].done).length;
      return '<div class="up-row"><span><i data-icon="' + u.icon + '"></i> ' + esc(u.title) + '</span><span class="up-bar"><i style="width:' +
        Math.round(done / ids.length * 100) + '%"></i></span><span>' + ar(done) + '/' + ar(ids.length) + '</span></div>';
    }).join('');
    paintIcons($('#unit-progress'));
    $('#map-sub').textContent = S.name ? ('يا ' + S.name + ' — ' + ar(doneCount()) + ' من ' + ar(TOTAL_STAGES) + ' مرحلة خلصت، ومعاك ' + ar(totalStars()) + ' نجمة.') : 'افتح المراحل بالترتيب، واجمع النجوم والمفاتيح.';
    paintHud();
  }

  /* ---------- المرحلة ---------- */
  let R = null;
  function paintScene(n) {
    const box = $('#stage-scene'), img = $('#stage-scene-img');
    if (!box || !img) return;
    box.classList.remove('on');
    img.onload = function () { box.classList.add('on'); };
    img.src = 'assets/stage-' + String(n).padStart(2, '0') + '.jpg';
    img.alt = 'مشهد المرحلة ' + ar(n);
  }

  function openStage(i) {
    const qs = G.questions.filter(q => q.s === i);
    R = { mode: 'stage', idx: i, list: qs, n: 0, attempts: 0, points: 0, firstTry: 0, correct: 0, wrong: [] };
    const st = G.stages[i];
    $('#stage-kicker').textContent = 'الوحدة ' + ['الأولى','الثانية','الثالثة'][st.u] + ' · ' + G.units[st.u].title;
    $('#stage-title').textContent = 'المرحلة ' + ar(i + 1) + ': ' + st.t;
    paintScene(i + 1);
    $('#coach').innerHTML = mrGad(120);
    show('screen-stage');
    speak(G.units[st.u].intro);
    renderQuestion();
  }
  function startExam() {
    R = { mode: 'exam', idx: -1, list: G.exam.map(id => G.questions.find(q => q.id === id)), n: 0, attempts: 0, points: 0, firstTry: 0, correct: 0, wrong: [] };
    $('#stage-kicker').textContent = 'الختام';
    $('#stage-title').textContent = 'الامتحان الشامل — ' + ar(R.list.length) + ' سؤال';
    paintScene(TOTAL_STAGES + 1);
    $('#coach').innerHTML = mrGad(120);
    show('screen-stage');
    speak('يلا يا بطل، الامتحان الشامل! خد وقتك وفكر كويس.');
    renderQuestion();
  }

  const TYPES = { mcq: 'اختيار من متعدد', tf: 'صح أو خطأ', match: 'توصيل', order: 'ترتيب', sort: 'تصنيف', compass: 'اتجاهات على البوصلة', map: 'سؤال خريطة' };
  function kindLabel(q) {
    if (q.k === 'why') return 'بم تفسر';
    if (q.k === 'result') return 'ما النتائج المترتبة';
    if (q.k === 'map') return 'سؤال خريطة';
    return TYPES[q.t] || 'سؤال';
  }

  function renderQuestion() {
    const q = R.list[R.n];
    R.attempts = 0;
    $('#q-badge').textContent = kindLabel(q);
    $('#qcount').textContent = 'سؤال ' + ar(R.n + 1) + ' من ' + ar(R.list.length);
    $('#progress-fill').style.width = Math.round((R.n + 1) / R.list.length * 100) + '%';
    $('#q-text').textContent = q.q;
    $('#q-hint').classList.add('hidden');
    $('#q-hint').textContent = q.h || '';
    $('#q-feedback').className = 'q-feedback';
    $('#q-feedback').textContent = '';
    $('#btn-next').hidden = true;
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
    $('#btn-hint').disabled = false;
    if ($('#hint-cost')) $('#hint-cost').textContent = '';
    speak(q.q);
    $('#coach-bubble').textContent = pickCoach();
    const area = $('#q-area');
    area.innerHTML = '';
    ({ mcq: renderMcq, tf: renderTf, compass: renderCompass, match: renderMatch, order: renderOrder, sort: renderSort, map: renderMapQ }[q.t] || renderMcq)(q, area);
  }
  const COACH_LINES = ['أنا معاك! فكّر كويس وأنا هساعدك.', 'خد وقتك، مفيش استعجال.', 'اقرأ السؤال مرتين قبل ما تجاوب.', 'لو مش متأكد، استخدم تلميح صقر النيل ', 'إجاباتك الصح بتبني نجومك '];
  const pickCoach = () => COACH_LINES[Math.floor(Math.random() * COACH_LINES.length)];

  function lockArea() { $$('#q-area button').forEach(b => { b.disabled = true; }); }

  function succeed(q, msg) {
    const pts = R.attempts === 0 ? 100 : 40;
    if (R.attempts === 0) R.firstTry++;
    R.correct++; R.points += pts; S.points += pts; save(); paintHud();
    sfx.ok();
    const fb = $('#q-feedback');
    fb.className = 'q-feedback ok show';
    fb.innerHTML = ' ' + (msg || 'إجابة صح! عاش يا بطل.') + ' <span style="opacity:.75">(+' + ar(pts) + ' نقطة)</span>' +
      (q.h ? '<div style="font-weight:600;font-size:.86rem;margin-top:6px">' + esc(q.h) + '</div>' : '');
    $('#btn-next').hidden = false;
    $('#btn-next').textContent = (R.n + 1 >= R.list.length) ? (R.mode === 'exam' ? 'خلّصت.. شوف النتيجة' : 'شوف نتيجة المرحلة') : 'السؤال اللي بعده';
    speak(R.attempts === 0 ? 'إجابة صح! عاش يا بطل.' : 'أهو كده، إجابة صح.');
  }
  function correctText(q) {
    if (q.t === 'mcq') return q.o[q.a];
    if (q.t === 'tf') return q.a ? 'صح' : 'خطأ';
    if (q.t === 'map' || q.t === 'compass') return q.a;
    return '';
  }
  function fail(q) {
    R.attempts++; sfx.soft();
    if (R.wrong && !R.wrong.some(function (w) { return w.id === q.id; })) R.wrong.push(q);
    const fb = $('#q-feedback');
    fb.className = 'q-feedback try show';
    let html = '<div class="fb-line">مش دي — ولا يهمك، فكر تاني. إحنا بنتعلم مع بعض.</div>';
    if (q.h) html += '<div class="fb-hint">' + esc(q.h) + '</div>';
    const reveal = R.attempts >= 2 && ['mcq', 'tf', 'map', 'compass'].indexOf(q.t) >= 0;
    if (reveal) {
      R.revealed = true;
      html += '<div class="fb-show">الإجابة الصح: <b>' + esc(correctText(q)) + '</b></div>';
      lockArea();
      $('#btn-next').hidden = false;
      $('#btn-next').textContent = (R.n + 1 >= R.list.length) ? (R.mode === 'exam' ? 'خلّصت.. شوف النتيجة' : 'شوف ملخص المرحلة') : 'السؤال اللي بعده';
    }
    fb.innerHTML = html;
    $('#coach-bubble').textContent = 'خد وقتك، مفيش استعجال. أنا معاك.';
    if (reveal) speak('الإجابة الصح هي ' + correctText(q));
  }

  function renderMcq(q, area) {
    const list = shuffle(q.o.map((t, i) => ({ t, ok: i === q.a })));
    list.forEach((o, k) => {
      const b = document.createElement('button');
      b.className = 'opt';
      b.innerHTML = '<span class="k">' + 'أبجد'[k] + '</span><span>' + esc(o.t) + '</span>';
      b.addEventListener('click', () => {
        if (b.disabled) return;
        if (o.ok) { b.classList.add('ok'); lockArea(); succeed(q); }
        else { b.classList.add('bad'); b.disabled = true; fail(q); }
      });
      area.appendChild(b);
    });
  }
  function renderTf(q, area) {
    [['صح', true], ['خطأ', false]].forEach(([label, val]) => {
      const b = document.createElement('button');
      b.className = 'opt';
      b.innerHTML = '<span class="k">' + (val ? '✔' : '✘') + '</span><span>' + label + '</span>';
      b.addEventListener('click', () => {
        if (b.disabled) return;
        if (val === q.a) { b.classList.add('ok'); lockArea(); succeed(q); }
        else { b.classList.add('bad'); b.disabled = true; fail(q); }
      });
      area.appendChild(b);
    });
  }
  function renderCompass(q, area) {
    const dirs = ['الشمال', 'الشمال الشرقي', 'الشرق', 'الجنوب الشرقي', 'الجنوب', 'الجنوب الغربي', 'الغرب', 'الشمال الغربي'];
    const r = 88;
    let svg = '<svg class="compass" viewBox="0 0 260 260">' +
      '<circle cx="130" cy="130" r="118" fill="#fdf8ee" stroke="#D4AC0D" stroke-width="5"/>' +
      '<circle cx="130" cy="130" r="96" fill="#fff" stroke="#e6d8b8" stroke-width="2"/>' +
      '<g opacity=".35">' + Array.from({ length: 24 }).map((_, i) => {
        const a = i * 15 * Math.PI / 180;
        return '<line x1="' + (130 + Math.cos(a) * 92).toFixed(1) + '" y1="' + (130 + Math.sin(a) * 92).toFixed(1) + '" x2="' + (130 + Math.cos(a) * 100).toFixed(1) + '" y2="' + (130 + Math.sin(a) * 100).toFixed(1) + '" stroke="#1B4F72" stroke-width="2"/>';
      }).join('') + '</g>' +
      '<path d="M130 40 L142 130 L130 220 L118 130 Z" fill="#C62828" opacity=".85"/>' +
      '<path d="M130 40 L142 130 L130 130 Z" fill="#8a1f1f"/>' +
      '<circle cx="130" cy="130" r="9" fill="#D4AC0D" stroke="#8a6b00" stroke-width="3"/>';
    dirs.forEach((d, i) => {
      const a = (-90 + i * 45) * Math.PI / 180;
      const x = (130 + Math.cos(a) * r).toFixed(1), y = (130 + Math.sin(a) * r + 4).toFixed(1);
      svg += '<g class="hit" data-d="' + d + '">' +
        '<circle cx="' + x + '" cy="' + (y - 4) + '" r="22" fill="rgba(27,79,114,.06)"/>' +
        '<text x="' + x + '" y="' + y + '" text-anchor="middle" class="dir">' + d.replace('الشمال', 'شمال').replace('الجنوب', 'جنوب') + '</text></g>';
    });
    svg += '</svg><div class="compass-q">اضغط على الاتجاه الصح</div>';
    area.innerHTML = svg;
    $$('#q-area .hit').forEach(g => g.addEventListener('click', () => {
      if (g.dataset.d === q.a) { g.classList.add('ok'); lockArea(); succeed(q); }
      else { g.classList.add('bad'); fail(q); }
    }));
  }
  const MAP_PINS = {
    'الإسكندرية': { x: 192.3, y: 57.7 },
    'القاهرة': { x: 231.3, y: 99.2 },
    'أسوان': { x: 280.5, y: 296.1 },
    'جبل سانت كاترين': { x: 311.7, y: 148.5 },
    'الوادي الجديد': { x: 210.8, y: 251.5 },
  };
  const MAP_ORDER = ['الإسكندرية', 'القاهرة', 'أسوان', 'جبل سانت كاترين', 'الوادي الجديد'];

  const EG_LAND = 'M398.0 365.3 L388.3 365.3 L378.6 365.3 L368.9 365.3 L359.2 365.3 L349.5 365.3 L339.8 365.3 L330.0 365.3 L320.3 365.3 L310.6 365.3 L300.9 365.3 L291.2 365.3 L281.5 365.3 L271.8 365.3 L262.1 365.3 L252.4 365.3 L242.7 365.3 L237.1 365.3 L238.1 362.4 L238.7 360.3 L238.0 358.9 L236.1 358.5 L234.9 358.9 L232.0 365.1 L230.5 365.4 L227.0 365.4 L215.7 365.3 L204.4 365.3 L193.1 365.3 L181.8 365.3 L170.5 365.3 L159.2 365.3 L147.9 365.3 L136.6 365.3 L125.3 365.3 L114.0 365.3 L102.7 365.3 L91.4 365.3 L80.1 365.3 L68.8 365.3 L57.5 365.3 L46.2 365.3 L46.2 357.9 L46.2 350.5 L46.2 343.0 L46.2 335.6 L46.2 328.2 L46.2 320.8 L46.2 313.4 L46.2 305.9 L46.2 298.5 L46.2 291.1 L46.2 283.7 L46.2 276.2 L46.2 268.8 L46.2 261.4 L46.2 254.0 L46.2 246.5 L46.2 239.1 L46.2 231.7 L46.2 224.3 L46.2 216.8 L46.2 209.4 L46.2 202.0 L46.2 194.6 L46.2 187.1 L46.2 179.7 L46.2 172.3 L46.2 164.9 L46.2 157.5 L46.2 150.0 L46.2 142.6 L46.2 135.2 L46.2 127.8 L45.9 126.4 L44.3 121.3 L42.8 114.9 L41.2 107.0 L41.0 104.5 L38.2 96.4 L38.0 94.1 L38.7 92.4 L43.2 85.6 L44.5 82.3 L45.6 78.3 L46.0 75.0 L44.7 70.1 L43.2 65.6 L42.6 61.1 L42.4 56.6 L44.7 53.5 L47.5 50.7 L48.5 48.9 L50.1 46.9 L51.2 46.0 L53.5 50.0 L58.1 50.7 L73.2 47.1 L89.9 50.7 L99.1 52.1 L113.3 55.2 L121.9 60.6 L124.3 61.3 L130.5 61.2 L134.6 64.4 L150.8 66.0 L159.4 69.5 L164.3 72.4 L167.3 73.3 L169.9 73.1 L173.4 72.1 L177.8 70.1 L182.6 67.3 L192.6 60.1 L196.2 58.9 L198.5 59.2 L201.3 59.1 L202.5 57.2 L203.9 55.8 L204.9 54.3 L206.4 52.5 L211.6 52.0 L222.0 48.9 L220.9 50.4 L211.4 53.9 L215.4 54.3 L219.6 53.1 L224.3 52.4 L225.2 50.9 L225.8 48.1 L226.7 47.7 L230.0 48.2 L239.8 52.5 L242.2 52.6 L249.1 50.3 L250.6 49.8 L252.8 51.1 L257.9 56.4 L256.1 56.3 L250.7 51.7 L250.2 54.0 L247.1 58.0 L251.0 59.7 L254.1 60.4 L255.8 62.6 L256.9 64.6 L260.0 63.7 L262.2 61.0 L261.1 59.5 L260.3 57.9 L261.3 57.9 L263.4 59.2 L269.6 64.3 L271.7 65.4 L274.1 65.2 L279.2 63.8 L280.6 64.0 L287.3 62.1 L288.1 63.5 L289.2 64.9 L294.6 63.3 L303.2 63.3 L310.2 61.7 L318.3 57.6 L318.9 57.0 L319.3 58.0 L320.3 60.8 L322.8 67.8 L324.9 73.3 L327.5 81.0 L328.4 83.9 L328.7 86.0 L332.5 94.4 L334.8 101.3 L336.5 106.9 L338.8 115.1 L339.8 118.0 L338.2 119.5 L334.8 124.8 L331.3 141.8 L326.3 155.0 L325.7 163.3 L324.9 166.3 L322.5 170.5 L319.6 174.6 L314.4 172.5 L306.0 165.3 L301.0 158.4 L295.8 153.9 L290.8 148.1 L289.4 143.8 L289.5 141.1 L287.3 134.5 L285.7 131.4 L279.6 124.3 L277.9 120.5 L276.6 118.9 L275.2 116.5 L273.0 107.4 L270.6 101.6 L267.9 103.2 L268.4 105.6 L266.0 109.0 L264.5 112.9 L265.6 116.1 L270.6 121.0 L271.6 123.1 L272.8 127.7 L272.6 134.0 L273.4 136.2 L277.1 140.8 L278.4 143.6 L279.2 146.0 L280.5 148.1 L284.1 152.2 L289.4 159.9 L294.5 165.2 L298.1 167.7 L299.6 170.2 L300.0 176.7 L299.7 179.8 L302.9 185.7 L304.1 188.6 L307.2 191.0 L308.6 193.8 L309.9 198.3 L311.8 211.5 L314.5 214.7 L322.8 232.1 L329.8 243.2 L333.1 251.4 L338.3 261.4 L348.4 283.4 L354.4 290.1 L356.8 293.9 L361.1 296.9 L365.8 301.1 L361.3 300.7 L360.2 301.0 L358.6 301.7 L357.9 304.3 L357.6 306.4 L358.1 317.5 L359.3 323.2 L363.3 333.9 L366.2 337.1 L367.7 339.2 L369.7 340.7 L379.0 344.4 L384.5 352.2 L396.8 362.0 L398.0 364.7 L398.0 365.3 Z';
  const EG_NILE = 'M280.5 296.1 C279.2 287.3 278.7 256.8 272.8 243.2 C266.9 229.6 252.2 222.6 245.0 214.4 C237.8 206.2 234.3 202.4 229.6 193.9 C224.9 185.5 217.5 174.1 216.9 163.5 C216.3 152.9 223.4 141.2 225.8 130.5 C228.2 119.8 230.5 104.6 231.4 99.4';
  const EG_BRANCH = 'M231.4 99.4 Q211.5 72.1 203.6 52.8 M231.4 99.4 Q246.4 72.6 249.4 53.8';
  const EG_VIEW = '0 0 436 417';

  function egyptMapSVG(highlight, extra, withPins) {
    const pins = withPins === false ? '' : MAP_ORDER.map(function (name, i) {
      const p = MAP_PINS[name];
      const on = highlight === name;
      return (on ? '<circle cx="' + p.x + '" cy="' + p.y + '" r="24" fill="rgba(212,172,13,.35)"><animate attributeName="r" values="18;26;18" dur="1.7s" repeatCount="indefinite"/></circle>' : '') +
        '<circle cx="' + p.x + '" cy="' + p.y + '" r="14" fill="' + (on ? '#D4AC0D' : '#ffffff') + '" stroke="#12364f" stroke-width="2.5"/>' +
        '<text x="' + p.x + '" y="' + (p.y + 5) + '" text-anchor="middle" font-size="13" font-weight="800" fill="' + (on ? '#3b2f00' : '#12364f') + '" font-family="Cairo,sans-serif">' + ar(i + 1) + '</text>';
    }).join('');

    const lbl = function (x, y, txt, size, fill, rot) {
      return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-size="' + size + '" font-weight="800" fill="' + fill + '" font-family="Cairo,sans-serif"' +
        (rot ? ' transform="rotate(' + rot + ' ' + x + ' ' + y + ')"' : '') + '>' + txt + '</text>';
    };
    const L = {"med": [206.5, 23.0], "red": [366, 226], "libya": [30, 200], "sudan": [200.6, 393.0], "sinai": [310.1, 105.7], "delta": [258, 80], "nile": [258, 206]};

    return '<svg viewBox="' + EG_VIEW + '" role="img" aria-label="خريطة مبسطة لمصر">' +
      '<rect x="0" y="0" width="436" height="417" fill="#a9d8ea"/>' +
      '<path d="' + EG_LAND + '" fill="#f2e0b6" stroke="#b9a878" stroke-width="2"/>' +
      '<path d="' + EG_NILE + '" fill="none" stroke="#2b7dbb" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="' + EG_BRANCH + '" fill="none" stroke="#2b7dbb" stroke-width="4" stroke-linecap="round"/>' +
      lbl(L.med[0], L.med[1], 'البحر المتوسط', 15, '#0d4a63') +
      lbl(L.red[0], L.red[1], 'البحر الأحمر', 13, '#0d4a63', 90) +
      lbl(L.libya[0], L.libya[1], 'ليبيا', 13, '#0d4a63', -90) +
      lbl(L.sudan[0], L.sudan[1], 'السودان', 13, '#0d4a63') +
      (withPins === false ? '' : lbl(L.sinai[0], L.sinai[1], 'سيناء', 12, '#7a5c00') +
      lbl(L.delta[0], L.delta[1], 'الدلتا', 12, '#1b6a92') +
      lbl(L.nile[0], L.nile[1], 'نهر النيل', 11, '#1b6a92')) +
      pins + (extra || '') +
      '</svg>';
  }

  function renderMapQ(q, area) {
    const opts = shuffle(q.o.map(function (t) { return { t: t, ok: t === q.a }; }));
    area.innerHTML = '<div class="map-q">' + egyptMapSVG(q.a) +
      '<div class="map-cap">خريطة مبسطة لمصر — الأرقام بتشير لأماكن مختلفة</div></div>' +
      '<div class="map-opt" id="map-opts"></div>';
    opts.forEach(function (o) {
      const b = document.createElement('button');
      b.className = 'opt';
      b.innerHTML = '<span>' + esc(o.t) + '</span>';
      b.addEventListener('click', function () {
        if (b.disabled) return;
        if (o.ok) { b.classList.add('ok'); lockArea(); succeed(q); }
        else { b.classList.add('bad'); b.disabled = true; fail(q); }
      });
      $('#map-opts').appendChild(b);
    });
  }

  function renderMatch(q, area) {
    const left = shuffle(q.pairs.map((p, i) => ({ t: p[0], i })));
    const right = shuffle(q.pairs.map((p, i) => ({ t: p[1], i })));
    let sel = null, done = 0;
    area.innerHTML = '<div class="match-wrap"><div class="match-col" id="m-left"></div><div class="match-col" id="m-right"></div></div>';
    const mk = (obj, side) => {
      const b = document.createElement('button');
      b.className = 'm-item'; b.textContent = obj.t; b.dataset.i = obj.i;
      b.addEventListener('click', () => {
        if (b.classList.contains('paired')) return;
        sfx.tap();
        if (side === 'l') { $$('#m-left .m-item').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sel = b; return; }
        if (!sel) { toast('اختار من الشمال الأول '); return; }
        if (sel.dataset.i === b.dataset.i) {
          sel.classList.remove('sel'); sel.classList.add('paired'); b.classList.add('paired');
          sel = null; done++; sfx.ok();
          if (done === q.pairs.length) succeed(q, 'وصلت كل الكلمات صح!');
        } else {
          b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 400); fail(q);
        }
      });
      return b;
    };
    left.forEach(o => $('#m-left').appendChild(mk(o, 'l')));
    right.forEach(o => $('#m-right').appendChild(mk(o, 'r')));
  }
  function renderOrder(q, area) {
    const correct = q.items;
    const pool = shuffle(correct);
    const chosen = [];
    area.innerHTML = '<div class="order-slots" id="o-slots"></div><div class="order-pool" id="o-pool"></div>';
    function paint() {
      const slots = $('#o-slots');
      slots.innerHTML = chosen.length ? chosen.map((c, i) =>
        '<span class="slot filled" data-k="' + i + '">' + ar(i + 1) + '. ' + esc(c) + '</span>').join('')
        : '<span style="color:#9aa7b0;font-size:.85rem">اضغط على العناصر بالترتيب الصح…</span>';
      const p = $('#o-pool'); p.innerHTML = '';
      pool.forEach(t => {
        if (chosen.includes(t)) return;
        const b = document.createElement('button'); b.className = 'm-item'; b.textContent = t;
        b.addEventListener('click', () => {
          if (b.disabled) return;
          chosen.push(t); sfx.tap(); paint();
          if (chosen.length === correct.length) {
            const ok = chosen.every((v, i) => v === correct[i]);
            if (ok) { succeed(q, 'ترتيب مظبوط ١٠٠٪!'); lockArea(); }
            else { fail(q); }
          }
        });
        p.appendChild(b);
      });
      $$('#o-slots .slot').forEach(s => s.addEventListener('click', () => {
        if ($('#q-feedback').classList.contains('ok')) return;
        chosen.splice(+s.dataset.k, 1); paint();
      }));
    }
    paint();
  }
  function renderSort(q, area) {
    const pool = shuffle(q.items.map((it, i) => ({ t: it[0], b: it[1], i })));
    const placed = {};
    area.innerHTML = '<div class="sort-pool" id="s-pool"></div>' +
      '<div class="sort-bins">' + q.bins.map((b, i) =>
        '<div class="bin" data-b="' + i + '"><h4>' + esc(b) + '</h4><div class="bin-items" id="bin-' + i + '"></div></div>').join('') + '</div>';
    let sel = null;
    function paint() {
      const p = $('#s-pool'); p.innerHTML = '';
      pool.forEach(o => {
        if (placed[o.i] !== undefined) return;
        const b = document.createElement('button');
        b.className = 'm-item' + (sel === o.i ? ' sel' : ''); b.textContent = o.t;
        b.addEventListener('click', () => { sel = (sel === o.i ? null : o.i); sfx.tap(); paint(); });
        p.appendChild(b);
      });
      q.bins.forEach((_, bi) => {
        const box = $('#bin-' + bi); box.innerHTML = '';
        pool.forEach(o => {
          if (placed[o.i] !== bi) return;
          const s = document.createElement('span');
          s.textContent = o.t; s.style.cursor = 'pointer';
          s.addEventListener('click', () => { delete placed[o.i]; sel = null; paint(); });
          box.appendChild(s);
        });
      });
      $$('#q-area .bin').forEach(bin => {
        bin.onclick = (e) => {
          if (e.target.tagName === 'SPAN') return;
          if (sel === null) { toast('اختار عنصر الأول '); return; }
          placed[sel] = +bin.dataset.b; sel = null; sfx.tap(); paint();
          if (Object.keys(placed).length === q.items.length) {
            const ok = q.items.every((it, i) => placed[i] === it[1]);
            if (ok) succeed(q, 'تصنيف كامل صح!'); else fail(q);
          }
        };
      });
    }
    paint();
  }

  /* ---------- التنقل بين الأسئلة ---------- */
  $('#btn-hint') && $('#btn-hint').addEventListener('click', () => {
    const q = R && R.list[R.n]; if (!q || !q.h) return;
    if (S.points < 20) { toast('معاك نقاط قليلة.. جاوب صح الأول '); return; }
    S.points -= 20; q._hintUsed = true; save(); paintHud();
    const h = $('#q-hint'); h.textContent = ' صقر النيل بيقول: ' + q.h; h.classList.remove('hidden');
    $('#btn-hint').disabled = true; sfx.tap(); speak(q.h);
  });
  $('#btn-next') && $('#btn-next').addEventListener('click', () => {
    sfx.tap(); R.n++;
    if (R.n >= R.list.length) { R.mode === 'exam' ? finishExam() : finishStage(); return; }
    renderQuestion();
  });
  $('#btn-quit') && $('#btn-quit').addEventListener('click', () => {
    if (!confirm('تخرج من المرحلة؟ تقدمك في المرحلة دي هيتصفر.')) return;
    renderMap(); show('screen-map');
  });

  function finishStage() {
    const i = R.idx;
    const acc = R.firstTry / R.list.length;
    const stars = acc >= 0.9 ? 3 : acc >= 0.65 ? 2 : 1;
    const prev = S.stages[i];
    const best = prev && prev.stars ? Math.max(prev.stars, stars) : stars;
    S.stages[i] = { done: true, stars: best, points: Math.max((prev && prev.points) || 0, R.points) };
    save();
    sfx.star(); setTimeout(function () { sfx.win(); }, 350);
    const st = G.stages[i];
    const recaps = (G.recaps && G.recaps[i]) || [];
    if (recaps.length) {
      $('#recap-ico').innerHTML = ICON.check;
      $('#recap-sub').textContent = 'المرحلة ' + ar(i + 1) + ': ' + st.t + ' — أهم المعلومات اللي جت فيها.';
      $('#recap-list').innerHTML = recaps.map(function (t, k) {
        return '<div class="recap-item"><b>' + ar(k + 1) + '</b><span>' + esc(t) + '</span></div>';
      }).join('');
      $('#btn-recap-next').onclick = function () { sfx.tap(); showStageResult(i, stars); };
      show('screen-recap');
      speak('قبل ما تكمل، افتكر الحاجات المهمة دي.');
    } else {
      showStageResult(i, stars);
    }
    let msg = 'خلصت مرحلة ' + st.t + ' ونجمتك ' + ar(stars);
    if (i === TOTAL_STAGES - 1) msg += ' — وفتحت الامتحان الشامل!';
    pushNotif(msg, 'good', { push: true });
    if (stars === 3) pushNotif('شارة «إتقان»: ٣ نجوم في ' + st.t, 'badge');
    checkUnitBadge(st.u);
    if (i === TOTAL_STAGES - 1) pushNotif('وصلت لآخر مرحلة! الامتحان الشامل مفتوح', 'badge', { push: true });
    speak('مبروك يا ' + S.name + '! خدت مفتاح المرحلة.');
  }

  function showStageResult(i, stars) {
    const st = G.stages[i];
    $('#result-stars').textContent = starsOf(stars);
    $('#result-title').textContent = stars === 3 ? 'عبقري! مرحلة كاملة ⭐⭐⭐' : stars === 2 ? 'شغل حلو جدًا! ⭐⭐' : 'خلصت المرحلة! ⭐';
    $('#result-line').textContent = 'المرحلة ' + ar(i + 1) + ': ' + st.t + ' — جاوبت صح من أول مرة ' + ar(R.firstTry) + ' من ' + ar(R.list.length) + '.';
    $('#result-stats').innerHTML =
      '<div class="stat"><b>' + ar(R.points) + '</b><span>نقاط المرحلة</span></div>' +
      '<div class="stat"><b>' + ar(totalStars()) + '</b><span>إجمالي النجوم</span></div>' +
      '<div class="stat"><b>' + ar(keys()) + '</b><span>مفاتيح معاك</span></div>';
    const isLast = i === TOTAL_STAGES - 1;
    const nx = $('#btn-result-next');
    nx.textContent = isLast ? (examUnlocked() ? 'يلا للامتحان الشامل' : 'رجوع للخريطة') : 'المرحلة اللي بعدها';
    nx.onclick = function () {
      sfx.tap();
      if (isLast) { if (examUnlocked()) { startExam(); } else { renderMap(); show('screen-map'); } return; }
      openStage(i + 1);
    };
    $('#btn-result-again').onclick = function () { sfx.tap(); openStage(i); };
    $('#btn-result-map').onclick = function () { sfx.tap(); renderMap(); show('screen-map'); };
    renderWrong('#result-wrong', 'stage', i);
    show('screen-result');
  }

  function renderWrong(boxSel, mode, idx) {
    const el = $(boxSel); if (!el) return;
    const list = (R && R.wrong) || [];
    if (!list.length) {
      el.innerHTML = '<div class="wrong-empty">مفيش غلطات هنا — جاوبت كل حاجة صح من أول مرة! 🌟</div>';
      return;
    }
    el.innerHTML = '<h3 class="wrong-h">غلطاتي (' + ar(list.length) + ')</h3>' +
      list.map(function (q, k) {
        return '<div class="wrong-item"><div class="w-q">' + ar(k + 1) + '. ' + esc(q.q) + '</div>' +
          '<div class="w-a">الإجابة الصح: <b>' + esc(correctText(q) || q.a) + '</b></div>' +
          (q.h ? '<div class="w-h">' + esc(q.h) + '</div>' : '') + '</div>';
      }).join('') +
      '<button class="btn btn-blue" id="btn-retry-wrong">عيد اللي غلطت فيه بس</button>';
    $('#btn-retry-wrong').onclick = function () {
      sfx.tap();
      const qs = list.slice();
      if (!qs.length) return;
      R = { mode: mode, idx: idx, list: qs, n: 0, attempts: 0, points: 0, firstTry: 0, correct: 0, wrong: [] };
      if (mode === 'exam') { $('#stage-kicker').textContent = 'مراجعة'; $('#stage-title').textContent = 'الأسئلة اللي غلطت فيها'; }
      show('screen-stage');
      renderQuestion();
    };
  }

  function checkUnitBadge(u) {
    const ids = G.stages.map((s, i) => s.u === u ? i : -1).filter(i => i >= 0);
    if (!ids.every(i => S.stages[i] && S.stages[i].done)) return;
    const names = ['صياد الاتجاهات', 'خبير المدن', 'حارس الآثار'];
    const badge = names[u];
    if (S.badges.includes(badge)) return;
    S.badges.push(badge); save();
    pushNotif('شارة جديدة: «' + badge + '»  خلصت ' + G.units[u].title + ' كلها!', 'badge', { push: true });
  }

  /* ---------- الامتحان الشامل ---------- */
  function gradeOf(pct) {
    if (pct >= 90) return 'ممتاز';
    if (pct >= 80) return 'جيد جدًا';
    if (pct >= 65) return 'جيد';
    if (pct >= 50) return 'مقبول';
    return 'محتاج مراجعة';
  }
  function finishExam() {
    const total = R.list.length, score = R.firstTry, pct = Math.round(score / total * 100);
    const grade = gradeOf(pct);
    const prev = S.exam;
    S.exam = { score, total, pct, grade, date: Date.now(), best: Math.max(score, (prev && prev.best) || 0) };
    save();
    sfx.star(); setTimeout(() => sfx.win(), 400);
    $('#exam-medal').innerHTML = pct >= 80 ? ICON.trophy : pct >= 50 ? ICON.medal : ICON.star;
    $('#exam-score').textContent = ar(score) + ' / ' + ar(total);
    $('#exam-grade').textContent = grade;
    renderWrong('#exam-wrong', 'exam', -1);
    $('#exam-stats').innerHTML =
      '<div class="stat"><b>' + ar(pct) + '٪</b><span>النسبة</span></div>' +
      '<div class="stat"><b>' + ar(totalStars()) + '/' + ar(MAX_STARS) + '</b><span>نجوم المراحل</span></div>' +
      '<div class="stat"><b>' + ar(S.points) + '</b><span>إجمالي النقاط</span></div>';
    show('screen-exam');
    pushNotif('نتيجة الامتحان الشامل: ' + ar(score) + ' من ' + ar(total) + ' — ' + grade, 'good', { push: true });
    speak('مبروك يا ' + S.name + '! نتيجتك ' + ar(score) + ' من ' + ar(total) + '. شهادتك جاهزة.');
  }
  $('#btn-exam-again') && $('#btn-exam-again').addEventListener('click', () => { sfx.tap(); startExam(); });
  $('#btn-exam-map') && $('#btn-exam-map').addEventListener('click', () => { sfx.tap(); renderMap(); show('screen-map'); });
  $('#btn-to-cert') && $('#btn-to-cert').addEventListener('click', async () => { sfx.tap(); show('screen-cert'); await drawCert(); });

  /* ---------- الشهادة ---------- */
  async function drawCert() {
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) {}
    const cv = $('#cert-canvas'), ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

    /* خلفية */
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fffdf6'); bg.addColorStop(0.5, '#FDF8EE'); bg.addColorStop(1, '#f7edd6');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(212,172,13,.16)'; ctx.lineWidth = 2;
    for (let x = -H; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H, H); ctx.stroke(); }

    /* إطار */
    ctx.strokeStyle = '#D4AC0D'; ctx.lineWidth = 14; ctx.strokeRect(26, 26, W - 52, H - 52);
    ctx.strokeStyle = '#1B4F72'; ctx.lineWidth = 4; ctx.strokeRect(54, 54, W - 108, H - 108);
    ctx.strokeStyle = 'rgba(212,172,13,.55)'; ctx.lineWidth = 2; ctx.strokeRect(72, 72, W - 144, H - 144);

    /* أركان */
    [[96, 96, 1], [W - 96, 96, -1], [96, H - 96, 1], [W - 96, H - 96, -1]].forEach(function (c) {
      const x = c[0], y = c[1], sc = c[2];
      ctx.save(); ctx.translate(x, y); ctx.scale(sc, 1);
      ctx.strokeStyle = '#D4AC0D'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(0, 0); ctx.lineTo(0, -36); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fillStyle = '#D4AC0D'; ctx.fill();
      ctx.restore();
    });

    /* شريط علوي */
    ctx.fillStyle = '#1B4F72'; ctx.fillRect(118, 96, W - 236, 66);
    ctx.fillStyle = '#F2C94C'; ctx.font = '700 28px Cairo, sans-serif';
    ctx.fillText('مهندس الدراسات  ·  الدراسات الاجتماعية  ·  أ. محمد جمال جاد', W / 2, 130);

    /* العنوان */
    ctx.fillStyle = '#12364f'; ctx.font = '900 70px Cairo, sans-serif';
    ctx.lineWidth = 2; ctx.strokeStyle = '#12364f';
    ctx.strokeText('شهادة عبقري الدراسات', W / 2, 224);
    ctx.fillText('شهادة عبقري الدراسات', W / 2, 224);
    ctx.fillStyle = '#C62828'; ctx.font = '700 24px Cairo, sans-serif';
    ctx.fillText(CFG.certLine, W / 2, 308);

    ctx.strokeStyle = 'rgba(27,79,114,.3)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(320, 344); ctx.lineTo(W - 320, 344); ctx.stroke();

    /* الاسم */
    ctx.fillStyle = '#5f7280'; ctx.font = '600 27px Cairo, sans-serif';
    ctx.fillText('تُمنح هذه الشهادة بكل فخر إلى', W / 2, 392);
    const nmTxt = S.name || 'بطل الدراسات';
    let nmSize = 84;
    ctx.font = '900 ' + nmSize + 'px Cairo, sans-serif';
    while (nmSize > 44 && ctx.measureText(nmTxt).width > 780) {
      nmSize -= 4; ctx.font = '900 ' + nmSize + 'px Cairo, sans-serif';
    }
    ctx.fillStyle = '#1B4F72'; ctx.lineWidth = 2.4; ctx.strokeStyle = '#1B4F72';
    ctx.strokeText(nmTxt, W / 2, 464);
    ctx.fillText(nmTxt, W / 2, 464);
    ctx.strokeStyle = '#D4AC0D'; ctx.lineWidth = 4;
    const nm = ctx.measureText(S.name || '').width;
    const nw = Math.min(820, Math.max(420, nm + 220));
    ctx.beginPath(); ctx.moveTo(W / 2 - nw / 2, 542); ctx.lineTo(W / 2 + nw / 2, 542); ctx.stroke();

    /* النص */
    const exRaw = S.exam || { score: 0, total: G.exam.length, grade: '—' };
  const bestScore = Math.max(exRaw.score || 0, exRaw.best || 0);
  const ex = { score: bestScore, total: exRaw.total || G.exam.length, grade: exRaw.grade || '—' };
    ctx.fillStyle = '#2b3d4a'; ctx.font = '600 28px Cairo, sans-serif';
    ctx.fillText('لإتمامه ' + ar(TOTAL_STAGES) + ' مرحلة من مراحل مراجعة منهج الدراسات الاجتماعية بنجاح،', W / 2, 584);
    ctx.fillText('وحصوله على ' + ar(totalStars()) + ' نجمة من ' + ar(MAX_STARS) + ' نجمة،', W / 2, 628);
    ctx.fillText('واجتيازه الامتحان الشامل بنتيجة ' + ar(ex.score) + ' من ' + ar(ex.total) + ' — تقدير: ' + ex.grade, W / 2, 672);

    /* النجوم */
    ctx.fillStyle = '#8a6b00'; ctx.font = '700 25px Cairo, sans-serif';
    ctx.fillText('نجوم المراحل', W / 2, 718);
    const stars = totalStars(), perRow = 14, gap = 44, r = 12;
    for (let row = 0; row < 3; row++) {
      const rowStars = Math.min(perRow, Math.max(0, stars - row * perRow));
      const y = 750 + row * 30;
      const startX = W / 2 + ((perRow - 1) * gap) / 2;
      for (let i = 0; i < perRow; i++) drawStar(ctx, startX - i * gap, y, r, i < rowStars ? '#D4AC0D' : '#e8dcc0');
    }

    /* الختم */
    const sx = 296, sy = 914;
    ctx.beginPath(); ctx.arc(sx, sy, 76, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(212,172,13,.1)'; ctx.fill();
    ctx.strokeStyle = '#D4AC0D'; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.arc(sx, sy, 60, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(198,40,40,.55)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#8a6b00'; ctx.font = '800 24px Cairo, sans-serif';
    ctx.fillText('مهندس', sx, sy - 22);
    ctx.fillText('الدراسات', sx, sy + 6);
    ctx.font = '700 18px Cairo, sans-serif';
    ctx.fillText('ختم العبقرية', sx, sy + 36);

    /* التوقيع */
    ctx.fillStyle = '#12364f'; ctx.font = '700 28px Cairo, sans-serif';
    ctx.fillText('أ. محمد جمال جاد', W - 300, 868);
    ctx.strokeStyle = '#12364f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(W - 460, 896); ctx.lineTo(W - 140, 896); ctx.stroke();
    ctx.fillStyle = '#5f7280'; ctx.font = '600 21px Cairo, sans-serif';
    ctx.fillText('مدرس الدراسات الاجتماعية  ·  ' + ar(CFG.phone), W - 300, 928);

    /* التاريخ */
    ctx.fillStyle = '#5f7280'; ctx.font = '600 23px Cairo, sans-serif';
    ctx.fillText('التاريخ: ' + arabicDate(), W / 2, 884);

    /* التذييل */
    ctx.fillStyle = '#1B4F72'; ctx.fillRect(118, H - 132, W - 236, 56);
    ctx.fillStyle = '#F2C94C'; ctx.font = '700 21px Cairo, sans-serif';
    ctx.fillText(CFG.titleFull + '  ·  للتواصل: ' + CFG.phone + '  ·  ' + CFG.siteUrl, W / 2, H - 104);
  }
  function drawStar(ctx, cx, cy, r, color) {
    ctx.save(); ctx.translate(cx, cy); ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + i * Math.PI / 5;
      const rr = i % 2 ? r * 0.46 : r;
      ctx[i ? 'lineTo' : 'moveTo'](Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = 'rgba(138,107,0,.45)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  }

  function certMessage() {
    const exRaw = S.exam || { score: 0, total: G.exam.length, grade: '—' };
  const bestScore = Math.max(exRaw.score || 0, exRaw.best || 0);
  const ex = { score: bestScore, total: exRaw.total || G.exam.length, grade: exRaw.grade || '—' };
    return 'السلام عليكم مستر جاد \nأنا ' + S.name + ' من الصف الرابع الابتدائي.\n' +
      'خلصت لعبة «عباقرة الدراسات» \n' +
      'النجوم: ' + totalStars() + ' من ' + MAX_STARS + '\n' +
      'الامتحان الشامل: ' + ex.score + ' من ' + ex.total + ' — ' + ex.grade + '\n' +
      'اللعبة: https://mrgad-geostd.github.io/mr-gad-genius-g4/';
  }
  $('#btn-download') && $('#btn-download').addEventListener('click', () => {
    sfx.tap();
    const cv = $('#cert-canvas');
    cv.toBlob(blob => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'شهادة-عباقرة-الدراسات-' + (S.name || 'طالب').replace(/\s+/g, '-') + '.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast('الشهادة اتحملت على جهازك ');
      pushNotif('حمّلت شهادتك — تقدر تبعتها لمستر جاد على واتساب.', 'good');
    }, 'image/png');
  });
  $('#btn-wa') && $('#btn-wa').addEventListener('click', () => {
    sfx.tap();
    window.open('https://wa.me/' + T.wa + '?text=' + encodeURIComponent(certMessage()), '_blank');
  });
  $('#btn-share') && $('#btn-share').addEventListener('click', async () => {
    sfx.tap();
    const cv = $('#cert-canvas');
    const text = 'أنا ' + S.name + ' وخلصت لعبة «عباقرة الدراسات مع مستر جاد»!  ' + totalStars() + ' نجمة ونتيجة الامتحان ' +
      (S.exam ? S.exam.score + '/' + S.exam.total : '—') + '. العبوا معايا:';
    const url = 'https://mrgad-geostd.github.io/mr-gad-genius-g4/';
    try {
      const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
      const file = new File([blob], 'شهادة-عباقرة-الدراسات.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'شهادة عباقرة الدراسات', text: text + ' ' + url });
        return;
      }
      if (navigator.share) { await navigator.share({ title: 'عباقرة الدراسات مع مستر جاد', text: text, url }); return; }
    } catch (e) {}
    try { await navigator.clipboard.writeText(text + ' ' + url); toast('اتنسخ اللينك — ابعته لأصحابك '); }
    catch (e) { window.open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), '_blank'); }
  });
  $('#btn-print') && $('#btn-print').addEventListener('click', () => { sfx.tap(); window.print(); });
  $('#btn-cert-map') && $('#btn-cert-map').addEventListener('click', () => { sfx.tap(); renderMap(); show('screen-map'); });

  /* ---------- الأزرار العامة ---------- */
  $('#btn-home') && $('#btn-home').addEventListener('click', () => { sfx.tap(); renderMap(); show('screen-map'); });
  $('#btn-sound') && $('#btn-sound').addEventListener('click', () => {
    S.sound = !S.sound; save(); paintHud();
    if (S.sound) { sfx.tap(); speak('الصوت شغال'); } else if (window.speechSynthesis) speechSynthesis.cancel();
  });
  $('#btn-bell') && $('#btn-bell').addEventListener('click', () => {
    S.notifs.forEach(n => n.read = true); save(); paintBell(); renderNotifs();
    $('#notif-panel').classList.remove('hidden');
  });
  $('#btn-close-notif') && $('#btn-close-notif').addEventListener('click', () => $('#notif-panel').classList.add('hidden'));
  $('#btn-enable-push') && $('#btn-enable-push').addEventListener('click', async () => {
    if (!('Notification' in window)) { toast('جهازك مش بيدعم إشعارات المتصفح.'); return; }
    const p = await Notification.requestPermission();
    if (p === 'granted') { toast('تمام! هنبعتلك إشعار لما تخلص مرحلة '); pushNotif('إشعارات المتصفح اتفعّلت ', 'info'); }
    else toast('مفيش مشكلة، الإشعارات هتظهر جوه اللعبة.');
  });
  $('#btn-howto') && $('#btn-howto').addEventListener('click', () => {
    $('#modal-body').innerHTML = '<ul>' +
      '<li>اكتب اسمك واختار رفيقك في الرحلة.</li>' +
      '<li>افتح المراحل بالترتيب — كل مرحلة باسم درس من المنهج.</li>' +
      '<li>جاوب صح من أول مرة تاخد ١٠٠ نقطة ونجمة؛ لو غلطت هتلاقي تلميح من صقر النيل وتقدر تجرب تاني.</li>' +
      '<li>خلّص الـ١٤ مرحلة عشان يفتح الامتحان الشامل (٢٠ سؤال).</li>' +
      '<li>في الآخر بتاخد شهادة باسمك ونجومك — حمّلها أو ابعتها لمستر جاد على واتساب.</li>' +
      '<li>تقدمك بيتحفظ على جهازك، فتقدر تكمّل بعدين من مكانك.</li></ul>';
    $('#modal').classList.remove('hidden');
  });
  $('#btn-close-modal') && $('#btn-close-modal').addEventListener('click', () => $('#modal').classList.add('hidden'));
  $('#btn-review') && $('#btn-review').addEventListener('click', function () {
    sfx.tap();
    if (!R || R.mode !== 'stage') {
      $('#modal-title').textContent = 'راجع الدرس';
      $('#modal-body').innerHTML = '<p>الامتحان الشامل بيجمع أسئلة الـ١٤ مرحلة. لو حابب تراجع، اخرج للخريطة وافتح أي مرحلة واضغط «راجع الدرس».</p>';
      $('#modal').classList.remove('hidden');
      return;
    }
    const st = G.stages[R.idx], recaps = (G.recaps && G.recaps[R.idx]) || [];
    $('#modal-title').textContent = 'راجع الدرس: ' + st.t;
    $('#modal-body').innerHTML =
      (st.goal ? '<p class="rev-goal"><b>فكرة الدرس:</b> ' + esc(st.goal) + '</p>' : '') +
      (recaps.length ? '<p class="rev-h">أهم المعلومات:</p><ul>' + recaps.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>'
                     : '<p>مفيش ملخص للمرحلة دي.</p>');
    $('#modal').classList.remove('hidden');
  });
  $('#modal') && $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') $('#modal').classList.add('hidden'); });

  /* ---------- التشغيل ---------- */
  paintIcons(document);
  initIntro();
  paintHud();
  paintBell();
  renderNotifs();
  if (S.name && doneCount() > 0) {
    $('#player-name').textContent = S.name;
  }

  /* ===== تطبيق إعدادات النسخة (assets/config.js) على الصفحة ===== */
  (function applyConfig() {
    try {
      document.title = CFG.titleFull + ' — ' + CFG.grade;
      const md = document.querySelector('meta[name="description"]');
      if (md && CFG.metaDesc) md.setAttribute('content', CFG.metaDesc);
      const ci = document.getElementById('cover-img');
      if (ci && CFG.cover) ci.src = CFG.cover;
      $$('.brand-line').forEach(function (e) { e.textContent = CFG.brandLine; });
      const gs = document.querySelector('.game-sub'); if (gs) gs.textContent = CFG.introSub;
      const cs = document.querySelector('.cover-side-sub'); if (cs) cs.textContent = CFG.introNote;
      const ct = document.querySelector('.cover-side-title'); if (ct) ct.textContent = CFG.titleFull;
    } catch (e) {}
  })();
})();

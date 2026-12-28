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
  const blank = () => ({ name: '', avatar: 0, points: 0, stages: {}, exam: null, notifs: [], badges: [], sound: true, started: false, resume: null });
  let S = blank();
  function load() {
    try { const raw = localStorage.getItem(STORE); if (raw) S = Object.assign(blank(), JSON.parse(raw)); } catch (e) {}
  }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(S)); mirror(); } catch (e) {} }

  /* ===== حفظ التقدم: ملف منفصل لكل اسم + استكمال من نفس المكان ===== */
  const PROF_KEY = STORE + '_profiles';
  const normName = n => String(n || '').trim().replace(/\s+/g, ' ');
  function readProfiles() { try { return JSON.parse(localStorage.getItem(PROF_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function writeProfiles(p) { try { localStorage.setItem(PROF_KEY, JSON.stringify(p)); } catch (e) {} }
  function mirror() { const n = normName(S.name); if (!n) return; const p = readProfiles(); p[n] = S; writeProfiles(p); }
  function loadProfile(n) { const p = readProfiles(); return p[normName(n)] || null; }
  function saveResume() {
    if (!R) return;
    S.resume = { mode: R.mode, idx: R.idx, n: R.n, attempts: R.attempts, points: R.points,
      firstTry: R.firstTry, correct: R.correct, ids: (R.list || []).map(q => q.id),
      wrong: (R.wrong || []).map(q => q.id), at: Date.now() };
    save();
  }
  function restoreRun() {
    const r = S.resume; if (!r || !R) return false;
    const byId = {}; (R.list || []).forEach(q => { byId[q.id] = q; });
    const list = (r.ids || []).map(id => byId[id]).filter(Boolean);
    if (!list.length) return false;
    R.list = list; R.n = Math.min(r.n || 0, list.length - 1);
    R.attempts = r.attempts || 0; R.points = r.points || 0;
    R.firstTry = r.firstTry || 0; R.correct = r.correct || 0;
    R.wrong = (r.wrong || []).map(id => list.filter(q => q.id === id)[0]).filter(Boolean);
    return true;
  }
  function nextStageIdx() {
    for (let i = 0; i < TOTAL_STAGES; i++) if (!(S.stages[i] && S.stages[i].done)) return i;
    return -1;
  }
  function lastSpotLabel() {
    if (S.resume && S.resume.mode === 'exam') return { t: 'الامتحان الشامل', sub: 'وقفت عند سؤال ' + ar((S.resume.n || 0) + 1) + ' من ' + ar((S.resume.ids || []).length), exam: true };
    if (S.resume && typeof S.resume.idx === 'number') {
      const st = G.stages[S.resume.idx] || {};
      return { t: 'المرحلة ' + ar(S.resume.idx + 1) + (st.t ? ': ' + st.t : ''), sub: 'وقفت عند سؤال ' + ar((S.resume.n || 0) + 1) + ' من ' + ar((S.resume.ids || []).length), idx: S.resume.idx };
    }
    const nx = nextStageIdx();
    if (nx < 0) return { t: 'الامتحان الشامل', sub: 'كل المراحل خلصت — فاضل الامتحان الشامل', exam: true };
    const st = G.stages[nx] || {};
    return { t: 'المرحلة ' + ar(nx + 1) + (st.t ? ': ' + st.t : ''), sub: 'المرحلة الجاية في انتظارك', idx: nx };
  }
  function renderResumeCard() {
    const has = S.name && (doneCount() > 0 || S.exam || S.resume);
    const old = document.getElementById('resume-card');
    if (!has) { if (old) old.remove(); return; }
    const spot = lastSpotLabel();
    if (!old) {
      const card = document.createElement('div');
      card.id = 'resume-card';
      card.innerHTML = '<div class="rc-hello">أهلاً يا <b id="rc-name"></b> 👋</div>' +
        '<div class="rc-spot" id="rc-spot"></div>' +
        '<div class="rc-actions">' +
        '<button class="btn btn-gold" id="rc-continue">كمّل من حيث وقفت</button>' +
        '<button class="btn btn-ghost" id="rc-fresh">ابدأ من جديد</button></div>';
      const box = document.getElementById('intro-actions') || document.querySelector('.intro-actions') ||
        (document.getElementById('btn-start') ? document.getElementById('btn-start').parentNode : null) ||
        document.getElementById('screen-intro');
      if (!box) return;
      box.insertBefore(card, box.firstChild);
      const stl = document.createElement('style');
      stl.textContent = '#resume-card{background:#fffdf6;border:2px solid #D4AC0D;border-radius:18px;padding:14px 16px;margin:0 0 14px;box-shadow:0 8px 24px rgba(27,79,114,.14);text-align:center}' +
        '#resume-card .rc-hello{font-weight:900;font-size:1.12rem;color:#1B4F72}' +
        '#resume-card .rc-spot{font-weight:700;color:#2b3d4a;margin-top:4px;font-size:.98rem}' +
        '#resume-card .rc-sub{color:#5f7280;font-weight:600;font-size:.86rem;margin-top:2px}' +
        '#resume-card .rc-actions{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px}' +
        '#resume-card .btn{min-width:160px}';
      document.head.appendChild(stl);
      document.getElementById('rc-continue').addEventListener('click', function () {
        sfx.tap();
        if (S.resume) {
          if (S.resume.mode === 'exam') startExam(); else openStage(S.resume.idx);
          speak('أهلاً بيك تاني يا ' + S.name + '! يلا نكمل من نفس المكان.');
        } else {
          paintHud(); renderMap(); show('screen-map');
          speak('أهلاً بيك تاني يا ' + S.name + '! يلا نكمل.');
        }
      });
      document.getElementById('rc-fresh').addEventListener('click', function () {
        sfx.tap();
        if (!confirm('متأكد؟ ده هيمسح كل تقدمك في اللعبة دي — المراحل والنجوم والمفاتيح ونتيجة الامتحان. مش هينفع نرجّعها.')) return;
        const name = S.name, avatar = S.avatar, sound = S.sound;
        S = blank(); S.name = name; S.avatar = avatar; S.sound = sound; S.started = true; save();
        const c = document.getElementById('resume-card'); if (c) c.remove();
        const b0 = document.getElementById('btn-start'); if (b0) { b0.textContent = 'يلا نبدأ الرحلة'; b0.hidden = false; }
        openSignup();
      });
    }
    document.getElementById('rc-name').textContent = S.name;
    document.getElementById('rc-spot').innerHTML = spot.t + '<div class="rc-sub">' + spot.sub + '</div>';
    const bs = document.getElementById('btn-start'), br = document.getElementById('btn-resume');
    if (bs) bs.hidden = true;
    if (br) br.hidden = true;
  }

  load();
  /* إصلاح أي نتيجة امتحان محفوظة بعدد أسئلة غلط (كانت بتحصل بعد مراجعة الغلطات) */
  if (S.exam && S.exam.total !== G.exam.length) {
    S.exam.total = G.exam.length;
    if (typeof S.exam.score === 'number' && S.exam.score > S.exam.total) S.exam.score = S.exam.total;
    if (typeof S.exam.best === 'number' && S.exam.best > S.exam.total) S.exam.best = S.exam.total;
    save();
  }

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
  let curUnit = 0;
  const UNIT_BASE = [659.3, 587.3, 523.3];      /* نغمة مميزة لكل وحدة */
  const UNIT_STAR = [880, 784, 698.5];
  const sfx = {
    tap: () => tone(520, 0.07, 'triangle', 0, 0.06),
    ok: () => { const b = UNIT_BASE[curUnit]; tone(b, 0.13, 'sine', 0, 0.1); tone(b * 1.335, 0.17, 'sine', 0.1, 0.1); },
    soft: () => { const b = UNIT_BASE[curUnit]; tone(b * 0.66, 0.12, 'sine', 0, 0.05); tone(b * 0.5, 0.15, 'sine', 0.1, 0.04); },
    star: () => { const b = UNIT_STAR[curUnit]; [b, b * 1.25, b * 1.5].forEach((f, i) => tone(f, 0.16, 'sine', i * 0.1, 0.09)); },
    win: () => { const b = UNIT_BASE[curUnit]; [b, b * 1.25, b * 1.5, b * 2].forEach((f, i) => tone(f, 0.22, 'triangle', i * 0.13, 0.1)); }
  };

  /* موسيقى خلفية هادية جدًا — نغمة مختلفة لكل مرحلة */
  let pad = null;
  function startPad(freq) {
    if (!S.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      stopPad();
      const t = actx.currentTime;
      const g = actx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.020, t + 2.5);
      g.connect(actx.destination);
      const o1 = actx.createOscillator(), o2 = actx.createOscillator(), o3 = actx.createOscillator();
      o1.type = 'sine'; o2.type = 'sine'; o3.type = 'triangle';
      o1.frequency.value = freq; o2.frequency.value = freq * 1.5; o3.frequency.value = freq * 0.5;
      const g2 = actx.createGain(); g2.gain.value = 0.30; o2.connect(g2); g2.connect(g);
      const g3 = actx.createGain(); g3.gain.value = 0.18; o3.connect(g3); g3.connect(g);
      o1.connect(g);
      const lfo = actx.createOscillator(), lg = actx.createGain();
      lfo.frequency.value = 0.06; lg.gain.value = 0.006; lfo.connect(lg); lg.connect(g.gain);
      [o1, o2, o3, lfo].forEach(o => o.start());
      pad = { g: g, nodes: [o1, o2, o3, lfo] };
    } catch (e) {}
  }
  function stopPad() {
    if (!pad) return;
    const p = pad; pad = null;
    try {
      p.g.gain.cancelScheduledValues(actx.currentTime);
      p.g.gain.linearRampToValueAtTime(0.0001, actx.currentTime + 0.7);
      setTimeout(function () { p.nodes.forEach(function (o) { try { o.stop(); } catch (e) {} }); }, 1000);
    } catch (e) {}
  }
  function stageFreq(i) { return 164.8 * Math.pow(2, (i % 12) / 12); }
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
    if (id !== 'screen-stage' && typeof stopPad === 'function') stopPad();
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
    renderResumeCard();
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
    const prof = loadProfile(v);
    if (prof && normName(prof.name) !== normName(S.name)) { S = Object.assign(blank(), prof); S.name = v; S.started = true; save(); paintHud(); }
    else { S.name = v; S.started = true; save(); paintHud(); }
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

  const ST_POS = [[26.2,31.10],[28.5,30.95],[30.7,31.00],[32.35,31.00],[33.60,29.70],[30.90,29.20],[28.70,29.30],[26.30,29.20],[26.40,27.10],[28.60,27.10],[30.80,27.10],[32.90,26.90],[32.70,24.90],[30.40,24.70]];
  const EXAM_POS = [31.6, 23.15];

  function stationsSVG() {
    const pts = ST_POS.concat([EXAM_POS]);
    const line = a => a.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
    let out = '<path d="' + line(pts) + '" fill="none" stroke="#cbb894" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 13"/>';
    const donePts = pts.slice(0, Math.min(doneCount() + 1, pts.length));
    if (donePts.length > 1) out += '<path d="' + line(donePts) + '" fill="none" stroke="#2E7D32" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>';

    G.stages.forEach(function (st, i) {
      const p = mdXY(ST_POS[i][0], ST_POS[i][1]), rec = S.stages[i], unlocked = stageUnlocked(i);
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
    const exP = mdXY(EXAM_POS[0], EXAM_POS[1]);
    out += '<g class="' + exCls + '" data-i="exam" transform="translate(' + exP[0].toFixed(1) + ',' + exP[1].toFixed(1) + ')" role="button" tabindex="0" aria-label="الامتحان الشامل">' +
      '<rect x="-54" y="-26" width="108" height="80" fill="rgba(0,0,0,0)"/>' +
      '<circle r="21" fill="' + (ex ? '#2E7D32' : (exOk ? '#F2C94C' : '#e9e4d6')) + '" stroke="' + (ex ? '#1e5b22' : '#b8860b') + '" stroke-width="3"/>' +
      '<text y="7" text-anchor="middle" font-size="20" font-weight="900" fill="' + (ex ? '#ffffff' : (exOk ? '#3b2f00' : '#98a4ac')) + '">\u2605</text>' +
      '<text class="st-lbl" y="38" text-anchor="middle" font-size="12" font-weight="900" fill="' + (exOk ? '#7a5c00' : '#8d9aa4') + '">الامتحان الشامل</text>' +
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
  function paintPalette(st) {
    const box = $('#screen-stage');
    if (!box) return;
    const pal = (st && st.pal) || ['#1B4F72', '#D4AC0D'];
    box.style.setProperty('--st-a', pal[0]);
    box.style.setProperty('--st-b', pal[1]);
  }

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
    if (S.resume && S.resume.mode === 'stage' && S.resume.idx === i) restoreRun();
    saveResume();
    const st = G.stages[i];
    $('#stage-kicker').textContent = 'الوحدة ' + ['الأولى','الثانية','الثالثة'][st.u] + ' · ' + G.units[st.u].title;
    $('#stage-title').textContent = 'المرحلة ' + ar(i + 1) + ': ' + st.t;
    paintScene(i + 1);
    paintPalette(st);
    if (st.line) $('#coach-bubble').textContent = st.line;
    $('#coach').innerHTML = mrGad(120);
    show('screen-stage');
    curUnit = st.u;
    startPad(stageFreq(i));
    speak(G.units[st.u].intro);
    renderQuestion();
  }
  function startExam() {
    R = { mode: 'exam', idx: -1, list: G.exam.map(id => G.questions.find(q => q.id === id)), n: 0, attempts: 0, points: 0, firstTry: 0, correct: 0, wrong: [] };
    if (S.resume && S.resume.mode === 'exam') restoreRun();
    $('#stage-kicker').textContent = 'الختام';
    $('#stage-title').textContent = 'الامتحان الشامل — ' + ar(R.list.length) + ' سؤال';
    paintScene(TOTAL_STAGES + 1);
    paintPalette(null);
    $('#coach').innerHTML = mrGad(120);
    show('screen-stage');
    curUnit = 0;
    startPad(stageFreq(TOTAL_STAGES));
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
    saveResume();
  }
  const COACH_LINES = ['أنا معاك! فكّر كويس وأنا هساعدك.', 'خد وقتك، مفيش استعجال.', 'اقرأ السؤال مرتين قبل ما تجاوب.', 'لو مش متأكد، استخدم تلميح صقر النيل ', 'إجاباتك الصح بتبني نجومك '];
  const pickCoach = () => COACH_LINES[Math.floor(Math.random() * COACH_LINES.length)];

  function lockArea() { $$('#q-area button').forEach(b => { b.disabled = true; }); }

  function succeed(q, msg) {
    const pts = R.attempts === 0 ? 100 : 40;
    if (R.attempts === 0) R.firstTry++;
    R.correct++; R.points += pts; S.points += pts; save(); paintHud(); saveResume();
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
    R.attempts++; sfx.soft(); saveResume();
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
  /* ---------- خريطة مصر والمنطقة (GeoPandas → SVG) ---------- */
  const MD = window.MAPDATA;
  function mdXY(lon, lat) {
    const R = 6378137, b = MD.bounds;
    const x = lon * Math.PI / 180 * R;
    const y = Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * R;
    return [(x - b[0]) / (b[2] - b[0]) * MD.w, (b[3] - y) / (b[3] - b[1]) * MD.h];
  }
  const MAP_PINS = {
    'الإسكندرية': [29.92, 31.20],
    'القاهرة': [31.24, 30.04],
    'أسوان': [32.90, 24.09],
    'جبل سانت كاترين': [33.95, 28.55],
    'الوادي الجديد': [30.55, 25.44]
  };
  const MAP_ORDER = ['الإسكندرية', 'القاهرة', 'أسوان', 'جبل سانت كاترين', 'الوادي الجديد'];
  const HEART_D = 'M12 21s-7.2-4.7-9.5-9.2C.7 8.2 2.4 4.6 5.9 4.6c2.1 0 3.4 1.1 4.1 2.3.7-1.2 2-2.3 4.1-2.3 3.5 0 5.2 3.6 3.4 7.2C15.2 16.3 12 21 12 21z';

  function mapText(lon, lat, txt, size, fill, rot, extraCls) {
    const p = mdXY(lon, lat);
    return '<text x="' + p[0].toFixed(1) + '" y="' + p[1].toFixed(1) + '" text-anchor="middle" font-size="' + size +
      '" font-weight="800" fill="' + fill + '" font-family="Cairo,sans-serif" class="map-lbl' + (extraCls ? ' ' + extraCls : '') + '"' +
      (rot ? ' transform="rotate(' + rot + ' ' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')"' : '') + '>' + txt + '</text>';
  }

  function mapLabels() {
    return mapText(30.6, 32.15, 'البحر المتوسط', 13, '#0d4a63') +
      mapText(24.62, 27.6, 'ليبيا', 13, '#6b6152', -90) +
      mapText(27.6, 21.95, 'السودان', 13, '#6b6152') +
      mapText(36.55, 27.4, 'السعودية', 11.5, '#6b6152') +
      mapText(36.9, 30.9, 'الأردن', 11, '#6b6152') +
      mapText(35.35, 25.2, 'البحر الأحمر', 11.5, '#0d4a63', -68) +
      mapText(29.90, 26.30, 'نهر النيل', 10, '#0d4a63', -80) +
      mapText(29.95, 31.42, 'فرع رشيد', 9.5, '#0d4a63', -8) +
      mapText(31.95, 31.52, 'فرع دمياط', 9.5, '#0d4a63', 8) +
      mapText(33.10, 23.55, 'بحيرة ناصر', 9.5, '#0d4a63', -72) +
      mapText(34.98, 31.30, 'فلسطين', 12, '#1b6a3a', 0, 'ps-lbl');
  }

  function palestineHeart() {
    const p = mdXY(35.02, 31.86);
    return '<g transform="translate(' + (p[0] - 8).toFixed(1) + ',' + (p[1] - 7).toFixed(1) + ')">' +
      '<g class="ps-heart" transform="scale(.62)"><path d="' + HEART_D + '" fill="#e53935" stroke="#ffffff" stroke-width="2"/></g></g>';
  }

  function egyptMapSVG(highlight, extra, withPins) {
    let s = '<svg viewBox="0 0 ' + MD.w + ' ' + MD.h + '" role="img" aria-label="خريطة مصر والمنطقة">' +
      '<image href="assets/basemap.jpg" x="0" y="0" width="' + MD.w + '" height="' + MD.h + '" preserveAspectRatio="none"/>' +
      '<rect x="0" y="0" width="' + MD.w + '" height="' + MD.h + '" fill="#fdf6e6" opacity="0.10"/>';
    MD.countries.forEach(function (c) {
      if (c.id === 'EGY') return;
      const ps = c.id === 'PAL';
      s += '<path d="' + c.d + '" fill="' + (ps ? 'rgba(96,170,104,0.28)' : 'rgba(255,255,255,0.02)') + '" stroke="' + (ps ? '#2f7d43' : 'rgba(120,104,74,0.55)') + '" stroke-width="' + (ps ? 1.6 : 1.0) + '"/>';
    });
    const eg = MD.countries.filter(function (c) { return c.id === 'EGY'; })[0];
    if (eg) s += '<path d="' + eg.d + '" fill="rgba(255,246,214,0.10)" stroke="#8a6f36" stroke-width="1.9"/>';
    (MD.lakes || []).forEach(function (d) { s += '<path d="' + d + '" fill="#4fb3dd" stroke="#2f8cb8" stroke-width="0.7"/>'; });
    (MD.nile || []).forEach(function (d) { s += '<path d="' + d + '" fill="none" stroke="#2b7dbb" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>'; });
    (MD.branches || []).forEach(function (d) { s += '<path d="' + d + '" fill="none" stroke="#2b7dbb" stroke-width="2.4" stroke-linecap="round"/>'; });
    s += mapLabels() + palestineHeart();

    if (withPins !== false) {
      s += MAP_ORDER.map(function (name, i) {
        const p = mdXY(MAP_PINS[name][0], MAP_PINS[name][1]);
        const on = highlight === name;
        return (on ? '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="20" fill="rgba(212,172,13,.35)"><animate attributeName="r" values="15;23;15" dur="1.7s" repeatCount="indefinite"/></circle>' : '') +
          '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="11" fill="' + (on ? '#D4AC0D' : '#ffffff') + '" stroke="#12364f" stroke-width="2.2"/>' +
          '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 4).toFixed(1) + '" text-anchor="middle" font-size="11.5" font-weight="800" fill="' + (on ? '#3b2f00' : '#12364f') + '" font-family="Cairo,sans-serif">' + ar(i + 1) + '</text>';
      }).join('');
    }
    return s + (extra || '') + '</svg>';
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
          s.textContent = o.t; s.style.cursor = 'pointer'; s.dataset.i = o.i;
          box.appendChild(s);
        });
      });
      $$('#q-area .bin').forEach(bin => {
        bin.onclick = (e) => {
          const chip = (e.target && e.target.closest) ? e.target.closest('.bin-items span') : null;
          if (sel === null) {
            if (chip) { delete placed[+chip.dataset.i]; paint(); return; }
            toast('اختار عنصر الأول '); return;
          }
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
    if (R.n >= R.list.length) {
      /* مراجعة الغلطات مش امتحان جديد — مفيش نتيجة جديدة تتحسب */
      if (R.review) { if (R.mode === 'exam') { show('screen-exam'); } else { renderMap(); show('screen-map'); } return; }
      R.mode === 'exam' ? finishExam() : finishStage(); return;
    }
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
    S.resume = null;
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
      el.innerHTML = '<div class="wrong-empty">مفيش غلطات هنا — جاوبت كل حاجة صح من أول مرة! <span class="star-glyph">★</span></div>';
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
      R.review = true;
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
    S.resume = null;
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

    const glow = ctx.createRadialGradient(W / 2, 600, 60, W / 2, 600, 660);
    glow.addColorStop(0, 'rgba(255,255,255,.95)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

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

    /* الاسم داخل لوحة دهبية */
    ctx.fillStyle = '#5f7280'; ctx.font = '600 26px Cairo, sans-serif';
    ctx.fillText('تُمنح هذه الشهادة بكل فخر إلى', W / 2, 386);
    const plaqueW = 920, plaqueH = 138, plaqueY = 414;
    roundRect(ctx, W / 2 - plaqueW / 2, plaqueY, plaqueW, plaqueH, 28);
    ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.fill();
    ctx.strokeStyle = 'rgba(212,172,13,.9)'; ctx.lineWidth = 4; ctx.stroke();
    roundRect(ctx, W / 2 - plaqueW / 2 + 11, plaqueY + 11, plaqueW - 22, plaqueH - 22, 20);
    ctx.strokeStyle = 'rgba(27,79,114,.22)'; ctx.lineWidth = 2; ctx.stroke();
    const nmTxt = S.name || 'بطل الدراسات';
    let nmSize = 74;
    ctx.font = '900 ' + nmSize + 'px Cairo, sans-serif';
    while (nmSize > 40 && ctx.measureText(nmTxt).width > plaqueW - 100) {
      nmSize -= 4; ctx.font = '900 ' + nmSize + 'px Cairo, sans-serif';
    }
    ctx.fillStyle = '#1B4F72';
    ctx.fillText(nmTxt, W / 2, plaqueY + plaqueH / 2 + 6);

    /* النص — من غير أي أرقام أو درجات (طلب مستر جاد) */
    ctx.fillStyle = '#2b3d4a'; ctx.font = '600 29px Cairo, sans-serif';
    ctx.fillText('لإتمامه مراحل مراجعة منهج الدراسات الاجتماعية بنجاح،', W / 2, 608);
    ctx.fillText('وإظهاره حماسًا وشغفًا في كل تحدٍّ واجهه.', W / 2, 654);

    drawDiamonds(ctx, W / 2, 712, 330);

    /* شريط التشجيع */
    ctx.fillStyle = '#1B4F72'; ctx.fillRect(W / 2 - 470, 748, 940, 68);
    ctx.strokeStyle = '#D4AC0D'; ctx.lineWidth = 3; ctx.strokeRect(W / 2 - 470, 748, 940, 68);
    ctx.fillStyle = '#F2C94C'; ctx.font = '700 27px Cairo, sans-serif';
    ctx.fillText('كل خطوة بتخطيها بتقرّبك من حلمك… استمر يا بطل.', W / 2, 783);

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
    ctx.fillText('التاريخ: ' + arabicDate(), W / 2, 872);

    /* التذييل */
    ctx.fillStyle = '#1B4F72'; ctx.fillRect(118, H - 132, W - 236, 56);
    ctx.fillStyle = '#F2C94C'; ctx.font = '700 21px Cairo, sans-serif';
    ctx.fillText(CFG.titleFull + '  ·  للتواصل: ' + CFG.phone + '  ·  ' + CFG.siteUrl, W / 2, H - 104);
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  function drawDiamonds(ctx, cx, cy, halfW) {
    ctx.save();
    ctx.strokeStyle = 'rgba(27,79,114,.28)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - halfW, cy); ctx.lineTo(cx - 40, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 40, cy); ctx.lineTo(cx + halfW, cy); ctx.stroke();
    [[-halfW, 6], [halfW, 6]].forEach(function (d) {
      ctx.save(); ctx.translate(cx + d[0], cy); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#D4AC0D'; ctx.fillRect(-d[1], -d[1], d[1] * 2, d[1] * 2); ctx.restore();
    });
    for (var i = -2; i <= 2; i++) {
      var sz = i === 0 ? 9 : (Math.abs(i) === 1 ? 6 : 4);
      ctx.save(); ctx.translate(cx + i * 26, cy); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = i === 0 ? '#D4AC0D' : 'rgba(212,172,13,.6)';
      ctx.fillRect(-sz, -sz, sz * 2, sz * 2); ctx.restore();
    }
    ctx.restore();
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
    /* كل حاجة هنا بتتاخد من إعدادات اللعبة — مفيش اسم صف ثابت في الكود، ومفيش أي درجات */
    return 'السلام عليكم ' + CFG.teacher + '\nأنا ' + S.name + ' — ' + CFG.gradeFull + '.\n' +
      'خلصت لعبة «' + CFG.titleFull + '»\n' +
      'اللعبة: https://' + CFG.siteUrl + '/';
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
    const text = 'أنا ' + S.name + ' وخلصت لعبة «عباقرة الدراسات مع مستر جاد»! العبوا معايا:';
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
    if (S.sound) { sfx.tap(); speak('الصوت شغال'); } else { stopPad(); if (window.speechSynthesis) speechSynthesis.cancel(); }
  });
  $('#btn-bell') && $('#btn-bell').addEventListener('click', () => {
    S.notifs.forEach(n => n.read = true); save(); paintBell(); renderNotifs();
    $('#notif-panel').classList.remove('hidden');
  });
  $('#btn-close-notif') && $('#btn-close-notif').addEventListener('click', () => $('#notif-panel').classList.add('hidden'));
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

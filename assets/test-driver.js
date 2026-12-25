/* مدقق آلي للتجربة — يُستخدم محليًا فقط */
(function () {
  const log = [];
  const L = m => { log.push(m); document.title = 'TEST|' + log.join(' | '); };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  function freeze() {
    const st = document.createElement('style');
    st.textContent = '*,*::before,*::after{transition:none!important;animation-duration:0.001s!important}';
    document.head.appendChild(st);
    document.querySelectorAll('.screen').forEach(function (sc) {
      sc.style.animation = 'none';
      if (sc.classList.contains('active')) sc.style.opacity = '1';
    });
  }
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const G = window.GAME;
  const SHOT = new URLSearchParams(location.search).get('shot');

  const tap = el => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));

  function findQ(text) { return G.questions.find(q => q.q === text); }

  async function answerWrongOnce() {
    const text = $('#q-text').textContent;
    const q = findQ(text);
    const btns = all('#q-area button').filter(b => !b.disabled);
    if (!btns.length) return;
    let pick = btns[0];
    if (q && q.t === 'mcq') {
      const want = q.o[q.a];
      const bad = btns.find(b => !b.textContent.includes(want));
      if (bad) pick = bad;
    }
    pick.click();
    await sleep(60);
  }

  async function answerOne() {
    const text = $('#q-text').textContent;
    const q = findQ(text);
    if (!q) throw new Error('سؤال مش موجود في البنك: ' + text);
    const area = $('#q-area');
    if (q.t === 'map') {
      const b = Array.from(document.querySelectorAll('#map-opts button')).find(x => x.textContent.includes(q.a));
      if (!b) throw new Error('خريطة: مفيش اختيار ' + q.a);
      b.click();
    } else if (q.t === 'mcq' || q.t === 'tf') {
      const want = q.t === 'mcq' ? q.o[q.a] : (q.a ? 'صح' : 'خطأ');
      const b = all('#q-area button').find(x => x.textContent.replace(/\s+/g, ' ').includes(want));
      if (!b) throw new Error('مالقيتش الاختيار الصح في: ' + text);
      b.click();
    } else if (q.t === 'compass') {
      const g = area.querySelector('[data-d="' + q.a + '"]');
      if (!g) throw new Error('بوصلة: اتجاه مش موجود ' + q.a);
      g.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    } else if (q.t === 'match') {
      for (const [l, r] of q.pairs) {
        const L = all('#m-left .m-item').find(x => x.textContent === l);
        const R = all('#m-right .m-item').find(x => x.textContent === r);
        if (!L || !R) throw new Error('توصيل: عنصر ناقص ' + l + ' / ' + r);
        L.click(); R.click();
      }
    } else if (q.t === 'order') {
      for (const t of q.items) {
        const b = all('#o-pool .m-item').find(x => x.textContent === t);
        if (!b) throw new Error('ترتيب: عنصر ناقص ' + t);
        b.click();
      }
    } else if (q.t === 'sort') {
      for (const [t, bin] of q.items) {
        const b = all('#s-pool .m-item').find(x => x.textContent === t);
        if (!b) throw new Error('تصنيف: عنصر ناقص ' + t);
        b.click();
        const box = all('#q-area .bin').find(x => x.dataset.b === String(bin));
        box.click();
      }
    }
    await sleep(30);
    const fb = $('#q-feedback');
    if (!fb.classList.contains('ok')) throw new Error('الإجابة ما اتقبلتش: ' + text);
    const nx = $('#btn-next');
    if (nx.hidden) throw new Error('زر التالي مش ظاهر بعد الإجابة: ' + text);
    nx.click();
    await sleep(30);
  }

  async function playStage(i) {
    const node = document.querySelector('#map-canvas .st[data-i="' + i + '"]');
    if (!node) throw new Error('نود المرحلة مش موجود ' + i);
    tap(node); await sleep(60);
    let guard = 0;
    while (!$('#screen-stage').classList.contains('active') || guard < 200) {
      guard++;
      if ($('#screen-result').classList.contains('active') || $('#screen-exam').classList.contains('active')) break;
      if (!$('#screen-stage').classList.contains('active')) break;
      await answerOne();
      if (guard > 40) throw new Error('حلقة طويلة في المرحلة ' + i);
    }
    await sleep(80);
    if (SHOT !== 'recap' && document.querySelector('#screen-recap').classList.contains('active')) {
      document.querySelector('#btn-recap-next').click();
      await sleep(80);
    }
  }

  async function stopAtKind(stageIdx, kind) {
    for (let i = 0; i < stageIdx; i++) {
      if (document.querySelector('#screen-result').classList.contains('active')) {
        document.querySelector('#btn-result-map').click();
        await sleep(60);
      }
      await playStage(i);
    }
    if (document.querySelector('#screen-result').classList.contains('active')) {
      document.querySelector('#btn-result-map').click();
      await sleep(60);
    }
    tap(document.querySelector('#map-canvas .st[data-i="' + stageIdx + '"]'));
    await sleep(120);
    let guard = 0;
    while (guard++ < 20) {
      const badge = document.querySelector('#q-badge').textContent.trim();
      if (badge === kind) return;
      await answerOne();
    }
  }

  async function run() {
    try {
      /* 1) التسجيل */
      if (SHOT === 'intro') { L('SHOT_READY'); return; }
      if (SHOT === 'signup') { $('#btn-start').click(); await sleep(120); L('SHOT_READY'); return; }
      $('#btn-start').click(); await sleep(80);
      if (!$('#screen-signup').classList.contains('active')) throw new Error('شاشة التسجيل ما ظهرتش');
      $('#input-name').value = 'أحمد تجريبي';
      all('#companions .companion')[0].click();
      $('#btn-go').click(); await sleep(120);
      if (!$('#screen-map').classList.contains('active')) throw new Error('شاشة الخريطة ما ظهرتش');
      L('signup_ok');
      const sm = SHOT && SHOT.match(/^st(\d+|exam)$/);
      if (sm) {
        const target = sm[1] === 'exam' ? -1 : parseInt(sm[1], 10);
        const upto = target < 0 ? 13 : target;
        for (let i = 0; i <= upto; i++) {
          await playStage(i);
          await sleep(80);
          if (document.querySelector('#screen-result').classList.contains('active')) {
            document.querySelector('#btn-result-map').click();
            await sleep(120);
          }
        }
        if (target < 0) { tap(document.querySelector('#map-canvas .st-exam, .st[data-i="exam"]')); await sleep(300); }
        else { tap(document.querySelector('#map-canvas .st[data-i="' + target + '"]')); await sleep(300); }
        await sleep(700); freeze(); await sleep(300); L('SHOT_READY'); return;
      }
      if (SHOT === 'map') { await sleep(900); freeze(); await sleep(300); L('SHOT_READY'); return; }
      if (SHOT === 'stage') { tap(document.querySelector('#map-canvas .st[data-i="0"]')); await sleep(900); freeze(); await sleep(300); L('SHOT_READY'); return; }
      if (SHOT === 'review') { tap(document.querySelector('#map-canvas .st[data-i="0"]')); await sleep(200); document.querySelector('#btn-review').click(); await sleep(200); L('SHOT_READY'); return; }
      if (SHOT === 'result') { await playStage(0); L('SHOT_READY'); return; }
      if (SHOT === 'recap') { await playStage(0); L('SHOT_READY'); return; }
      if (SHOT === 'wrong') {
        tap(document.querySelector('#map-canvas .st[data-i="0"]'));
        await sleep(150);
        await answerWrongOnce(); await sleep(200); await answerWrongOnce(); await sleep(300);
        const nx = $('#btn-next'); if (nx && !nx.hidden) { nx.click(); await sleep(200); }
        for (let i = 1; i < 9; i++) { await answerOne(); await sleep(60); const n2 = $('#btn-next'); if (n2 && !n2.hidden) { n2.click(); await sleep(150); } }
        await sleep(300);
        const rc = $('#btn-recap-next');
        if (rc && $('#screen-recap').classList.contains('active')) { rc.click(); await sleep(400); }
        L('SHOT_READY'); return;
      }
      if (SHOT === 'mapq') { await stopAtKind(10, 'سؤال خريطة'); L('SHOT_READY'); return; }
      if (SHOT === 'whyq') { await stopAtKind(0, 'بم تفسر'); L('SHOT_READY'); return; }

      /* 2) المرحلة الأولى كاملة */
      await playStage(0);
      if (!$('#screen-result').classList.contains('active')) throw new Error('نتيجة المرحلة ما ظهرتش');
      L('stage1_done:' + $('#result-stars').textContent.trim().length);

      /* 3) باقي المراحل */
      for (let i = 1; i < G.stages.length; i++) {
        if ($('#screen-result').classList.contains('active')) { $('#btn-result-map').click(); await sleep(60); }
        await playStage(i);
        if (!$('#screen-result').classList.contains('active')) throw new Error('نتيجة المرحلة ما ظهرتش ' + i);
        L('stage' + (i + 1) + '_ok');
      }

      /* 4) الامتحان الشامل */
      $('#btn-result-map').click(); await sleep(80);
      const exNode = document.querySelector('#map-canvas .st[data-i="exam"]');
      if (!exNode) throw new Error('نود الامتحان مش موجود');
      tap(exNode); await sleep(80);
      let guard = 0;
      while ($('#screen-stage').classList.contains('active') && guard < 60) { guard++; await answerOne(); }
      await sleep(120);
      if (!$('#screen-exam').classList.contains('active')) throw new Error('شاشة نتيجة الامتحان ما ظهرتش');
      L('exam:' + $('#exam-score').textContent.trim() + '/' + $('#exam-grade').textContent.trim());

      /* 5) الشهادة */
      $('#btn-to-cert').click(); await sleep(200);
      if (!$('#screen-cert').classList.contains('active')) throw new Error('شاشة الشهادة ما ظهرتش');
      const cv = $('#cert-canvas');
      const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      let colored = 0;
      for (let i = 0; i < d.length; i += 4000) { if (d[i] < 240 || d[i + 1] < 240) colored++; }
      L('cert_painted:' + colored);
      if (colored < 50) throw new Error('الشهادة فاضية (رسم ناقص)');
      if (SHOT === 'cert' || SHOT === 'certbig') {
        cv.style.maxWidth = 'none'; cv.style.width = '1100px';
        const tb = document.getElementById('topbar'); if (tb) tb.style.display = 'none';
      }
      L(SHOT ? 'SHOT_READY' : 'ALL_OK');
    } catch (e) {
      L('FAIL: ' + (e && e.message));
    }
  }
  window.addEventListener('load', () => setTimeout(run, 300));
})();

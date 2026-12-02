/* 창창 — 그림 선택형 견적 요청 */
(function () {
  const IMG = (n) => `/img/${n}.webp`;
  const SPACES = [
    { id: 'apt', name: '아파트', desc: '발코니·거실·방 창', img: '02-01_home-balcony', type: 'res' },
    { id: 'villa', name: '빌라·다세대', desc: '골목을 향한 거실창', img: '07-01_home-lowrise', type: 'res' },
    { id: 'house', name: '단독·전원주택', desc: '마당창, 큰 통창', img: '07-02_home-courtyard', type: 'res' },
    { id: 'studio', name: '원룸·오피스텔', desc: '세로창, 작은 창', img: '07-03_home-studio', type: 'res' },
    { id: 'store', name: '상가·매장', desc: '출입문, 쇼윈도', img: '08-02_retail-bakery', type: 'com' },
    { id: 'office', name: '사무실', desc: '출입문, 유리 파티션', img: '03-04_store-office-partition', type: 'com' },
  ];
  const WORKS = [
    { id: 'replace_all', name: '전체 교체', desc: '집 전체 창이나 매장 전면을 새로 바꿔요' },
    { id: 'replace_part', name: '부분 교체', desc: '일부 창이나 문만 바꿔요' },
    { id: 'repair', name: '수리', desc: '외풍, 결로, 고장 난 부품을 고쳐요' },
    { id: 'install', name: '신규 설치', desc: '없던 문·창·파티션을 새로 달아요' },
  ];
  const SYMPTOMS = [
    { id: 'condensation', name: '결로·곰팡이', img: '06-01_window-condensation' },
    { id: 'draft', name: '외풍·패킹 들뜸', img: '06-02_weatherstrip-lift' },
    { id: 'screen', name: '방충망 찢어짐', img: '06-03_screen-tear' },
    { id: 'door_sag', name: '유리문 처짐·끌림', img: '06-04_door-floor-scuff' },
    { id: 'rail', name: '창이 뻑뻑해요', img: '04-04_material-roller-track' },
    { id: 'lock', name: '잠금장치 불량', img: '10-01_hardware-lock' },
    { id: 'closer', name: '문이 쾅 닫혀요', img: '10-02_hardware-door-closer' },
    { id: 'auto', name: '자동문 오작동', img: '15-04_door-sensor' },
  ];
  const ITEMS = [
    { id: 'balcony', name: '발코니 이중창', img: '02-01_home-balcony', t: 'res' },
    { id: 'living', name: '거실 분합창·통창', img: '01-01_hero-residence-wide', t: 'res' },
    { id: 'room', name: '방 창', img: '02-03_home-study', t: 'res' },
    { id: 'kitchen', name: '주방·욕실 창', img: '02-02_home-kitchen', t: 'res' },
    { id: 'system', name: '시스템창·틸트창', img: '12-01_tilt-turn', t: 'all' },
    { id: 'awning', name: '프로젝트창', img: '12-02_awning', t: 'all' },
    { id: 'fixed', name: '고정창', img: '12-03_fixed-gable', t: 'all' },
    { id: 'screen', name: '방충망', img: '02-04_home-sliding-screen', t: 'all' },
    { id: 'middoor', name: '현관 중문', img: '13-01_linked-divider', t: 'res' },
    { id: 'swing', name: '강화유리문', img: '03-01_store-swing-door', t: 'all' },
    { id: 'auto', name: '자동문', img: '03-02_store-automatic', t: 'com' },
    { id: 'folding', name: '폴딩도어', img: '03-03_store-folding', t: 'all' },
    { id: 'slidedoor', name: '유리 미닫이문', img: '13-03_sliding-rail', t: 'all' },
    { id: 'partition', name: '유리 파티션', img: '03-04_store-office-partition', t: 'com' },
    { id: 'showwindow', name: '쇼윈도·통유리', img: '08-04_retail-showroom', t: 'com' },
    { id: 'unknown', name: '잘 모르겠어요', img: '05-01_service-photo-intake', t: 'all', desc: '사진으로 설명할게요' },
  ];

  const state = { step: 1, space: null, work: null, symptoms: new Set(), items: new Map(), photos: [] };
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const form = $('#wizard');
  if (!form) return;
  const msg = $('#wzMsg');

  function pickHTML(o, opts = {}) {
    const img = o.img ? `<div class="pimg"><img src="${IMG(o.img)}" alt="" loading="lazy"></div>` : '';
    const qty = opts.qty ? `<div class="qty"><span>개수</span><span class="ctrl"><button type="button" data-q="-1" aria-label="줄이기">−</button><output>1</output><button type="button" data-q="1" aria-label="늘리기">+</button></span></div>` : '';
    return `<div class="pick ${o.img ? '' : 'text-only'}" role="button" tabindex="0" data-id="${o.id}" aria-pressed="false"><div>${img}<div class="ptxt"><b>${o.name}</b>${o.desc ? `<span>${o.desc}</span>` : ''}</div></div>${qty}</div>`;
  }

  function renderSpaces() { $('#spaceGrid').innerHTML = SPACES.map((o) => pickHTML(o)).join(''); }
  function renderWorks() { $('#workGrid').innerHTML = WORKS.map((o) => pickHTML(o)).join(''); }
  function renderSymptoms() { $('#symptomGrid').innerHTML = SYMPTOMS.map((o) => pickHTML(o)).join(''); }
  function renderItems() {
    const sp = SPACES.find((s) => s.id === state.space);
    const type = sp ? sp.type : 'res';
    const list = ITEMS.filter((i) => i.t === 'all' || i.t === type);
    // 선택한 항목 중 목록에서 빠진 것은 정리
    for (const k of [...state.items.keys()]) if (!list.find((i) => i.id === k)) state.items.delete(k);
    $('#itemGrid').innerHTML = list.map((o) => pickHTML(o, { qty: true })).join('');
    $$('#itemGrid .pick').forEach((el) => {
      const q = state.items.get(el.dataset.id);
      if (q) { el.classList.add('on'); el.setAttribute('aria-pressed', 'true'); $('output', el).textContent = q; }
    });
  }

  function setOn(grid, id, single) {
    $$('.pick', grid).forEach((el) => {
      const on = single ? el.dataset.id === id : el.classList.contains('on');
      el.classList.toggle('on', on); el.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function bindGrid(sel, handler) {
    const grid = $(sel);
    grid.addEventListener('click', (e) => {
      const qb = e.target.closest('[data-q]');
      const pick = e.target.closest('.pick');
      if (!pick) return;
      if (qb) { e.stopPropagation(); handler(pick, Number(qb.dataset.q)); return; }
      handler(pick, 0);
    });
    grid.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('pick')) { e.preventDefault(); handler(e.target, 0); }
    });
  }

  bindGrid('#spaceGrid', (el) => {
    state.space = el.dataset.id; setOn($('#spaceGrid'), state.space, true); renderItems(); updateUrgent(); summary();
    setTimeout(() => go(2), 180);
  });
  bindGrid('#workGrid', (el) => {
    state.work = el.dataset.id; setOn($('#workGrid'), state.work, true);
    $('#symptomBox').style.display = state.work === 'repair' ? 'block' : 'none';
    summary();
  });
  bindGrid('#symptomGrid', (el) => {
    const id = el.dataset.id;
    state.symptoms.has(id) ? state.symptoms.delete(id) : state.symptoms.add(id);
    el.classList.toggle('on', state.symptoms.has(id)); el.setAttribute('aria-pressed', state.symptoms.has(id));
    summary();
  });
  bindGrid('#itemGrid', (el, dq) => {
    const id = el.dataset.id;
    let q = state.items.get(id) || 0;
    if (dq) q = Math.min(30, Math.max(1, q + dq));
    else q = q ? 0 : 1;
    if (q) state.items.set(id, q); else state.items.delete(id);
    el.classList.toggle('on', !!q); el.setAttribute('aria-pressed', !!q);
    $('output', el).textContent = q || 1;
    summary();
  });

  function updateUrgent() {
    const sp = SPACES.find((s) => s.id === state.space);
    $('#urgentLine').style.display = sp && sp.type === 'com' ? 'flex' : (state.work === 'repair' ? 'flex' : 'none');
  }

  // 사진
  const photoInput = $('#photoInput');
  photoInput.addEventListener('change', async () => {
    const files = [...photoInput.files].slice(0, 4 - state.photos.length);
    for (const f of files) {
      try { state.photos.push(await compress(f)); } catch (e) { /* 건너뜀 */ }
    }
    photoInput.value = '';
    drawThumbs(); summary();
  });
  function drawThumbs() {
    $('#thumbs').innerHTML = state.photos.map((p, i) => `<div class="th"><img src="${p}" alt="첨부 사진 ${i + 1}"><button type="button" data-del="${i}" aria-label="사진 삭제">×</button></div>`).join('');
  }
  $('#thumbs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    state.photos.splice(Number(b.dataset.del), 1); drawThumbs(); summary();
  });
  function compress(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const max = 1280; let { width: w, height: h } = img;
        if (Math.max(w, h) > max) { const r = max / Math.max(w, h); w = Math.round(w * r); h = Math.round(h * r); }
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = reject; img.src = url;
    });
  }

  // 휴대폰 번호 자동 하이픈
  $('#phone').addEventListener('input', (e) => {
    const d = e.target.value.replace(/\D/g, '').slice(0, 11);
    e.target.value = d.length < 4 ? d : d.length < 8 ? `${d.slice(0, 3)}-${d.slice(3)}` : `${d.slice(0, 3)}-${d.slice(3, d.length - 4)}-${d.slice(-4)}`;
  });
  ['#region', '#district'].forEach((s) => $(s).addEventListener('input', summary));

  function summary() {
    const sp = SPACES.find((s) => s.id === state.space);
    const wk = WORKS.find((w) => w.id === state.work);
    const set = (k, v) => { const el = $(`[data-sum="${k}"]`); if (el) el.textContent = v; };
    set('space', sp ? sp.name : '-');
    set('work', wk ? wk.name + (state.symptoms.size ? ` · 증상 ${state.symptoms.size}개` : '') : '-');
    const items = [...state.items].map(([id, q]) => `${ITEMS.find((i) => i.id === id).name} ${q}`);
    set('items', items.length ? items.join(', ') : '-');
    set('photos', `${state.photos.length}장`);
    const r = $('#region').value, d = $('#district').value.trim();
    set('region', r ? `${r} ${d}` : '-');
  }

  // 단계 이동
  function validate(step) {
    if (step === 1 && !state.space) return '공간을 골라 주세요.';
    if (step === 2 && !state.work) return '필요한 작업을 골라 주세요.';
    if (step === 3 && !state.items.size) return '창·문을 하나 이상 골라 주세요. 모르겠다면 ‘잘 모르겠어요’를 고르세요.';
    if (step === 6) {
      if (!$('#region').value) return '시·도를 선택해 주세요.';
      if (!$('#district').value.trim()) return '시·군·구를 입력해 주세요.';
      if (!$('#name').value.trim()) return '이름을 입력해 주세요.';
      if (!/^01[016789]-?\d{3,4}-?\d{4}$/.test($('#phone').value.trim())) return '휴대폰 번호를 확인해 주세요.';
      if (!$('#agree').checked) return '개인정보 수집·이용에 동의해 주세요.';
    }
    return '';
  }
  function go(n) {
    state.step = n;
    $$('.wz-panel').forEach((p) => p.classList.toggle('on', Number(p.dataset.step) === n));
    $$('.progress i').forEach((i, idx) => i.classList.toggle('on', idx < n));
    $('#prevBtn').style.visibility = n === 1 ? 'hidden' : 'visible';
    const nb = $('#nextBtn');
    nb.textContent = n === 6 ? '견적 요청 보내기' : '다음';
    nb.classList.toggle('arrow', n !== 6);
    msg.textContent = '';
    if (n === 2) updateUrgent();
    const top = form.getBoundingClientRect().top + window.scrollY - 90;
    if (window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
  }
  $('#prevBtn').addEventListener('click', () => go(Math.max(1, state.step - 1)));
  $('#nextBtn').addEventListener('click', () => {
    const err = validate(state.step);
    if (err) { msg.textContent = err; return; }
    if (state.step < 6) go(state.step + 1); else submit();
  });

  async function submit() {
    const nb = $('#nextBtn'); nb.disabled = true; nb.textContent = '보내는 중…';
    const fd = new FormData(form);
    const payload = {
      space: state.space, work: state.work, symptoms: [...state.symptoms],
      items: [...state.items].map(([id, qty]) => ({ id, name: ITEMS.find((i) => i.id === id).name, qty })),
      size: fd.get('size'), size_memo: fd.get('size_memo'), brand: fd.get('brand'), grade: fd.get('grade'),
      budget: fd.get('budget'), timing: fd.get('timing'), green: $('#green').checked, urgent: $('#urgent').checked,
      region: fd.get('region'), district: fd.get('district'), place: fd.get('place'), name: fd.get('name'),
      phone: fd.get('phone'), contact_time: fd.get('contact_time'), memo: fd.get('memo'), website: fd.get('website'),
      photos: state.photos,
    };
    try {
      const res = await fetch('/api/requests', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || '접수 중 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.');
      try { localStorage.setItem('cc_last_code', data.code); } catch (e) {}
      form.style.display = 'none';
      $('#summary').style.display = 'none';
      $('#doneCode').textContent = data.code;
      $('#doneTrack').href = `/track?code=${encodeURIComponent(data.code)}`;
      $('#doneBox').style.display = 'block';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      msg.textContent = e.message + ' 계속 안 되면 spaceblank0100@gmail.com 으로 알려 주세요.';
      nb.disabled = false; nb.textContent = '견적 요청 보내기';
    }
  }

  // 시작
  renderSpaces(); renderWorks(); renderSymptoms(); renderItems();
  const qs = new URLSearchParams(location.search);
  const qSpace = qs.get('space'), qWork = qs.get('work'), qSym = qs.get('symptom');
  if (qSpace && SPACES.find((s) => s.id === qSpace)) { state.space = qSpace; setOn($('#spaceGrid'), qSpace, true); renderItems(); }
  if (qWork && WORKS.find((w) => w.id === qWork)) { state.work = qWork; setOn($('#workGrid'), qWork, true); if (qWork === 'repair') $('#symptomBox').style.display = 'block'; }
  if (qSym && SYMPTOMS.find((s) => s.id === qSym)) { state.symptoms.add(qSym); const el = $(`#symptomGrid [data-id="${qSym}"]`); el.classList.add('on'); }
  summary();
  go(state.space ? (state.work ? 3 : 2) : 1);
  if (!state.space) window.scrollTo(0, 0);
})();

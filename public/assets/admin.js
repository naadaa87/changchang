/* 창창 — 관리자 (요청 배분·표준견적 입력·상태 관리) */
(function () {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const STATUS = { received: '접수', matching: '파트너 배정', quoting: '견적 도착', measuring: '실측', contracted: '계약', done: '완료', canceled: '취소' };
  const PSTATUS = { new: '신규', contacted: '연락함', approved: '승인', rejected: '보류' };
  const QFIELDS = [
    ['product', '제품 (제조사·등급·라인)', 'A사 · 에너지효율 1등급'], ['glass', '유리 (구성·간봉)', '로이 복층 24mm · 단열 간봉'],
    ['quantity', '수량·면적', '발코니 2, 거실 1 · 약 18㎡'], ['demolition', '철거·폐기', '포함'], ['lift', '사다리차·양중', '포함 / 미포함'],
    ['sealing', '충진·실링', '포함'], ['material_cost', '자재비', '520만 원'], ['labor_cost', '시공비', '180만 원'], ['vat', '부가세', '포함 / 별도'],
    ['total', '총액', '700만 원'], ['warranty_product', '제품 보증 (제조사)', '5년'], ['warranty_work', '시공 보증 (파트너)', '2년'],
    ['schedule', '일정', '제작 2주 + 시공 1일'], ['valid_until', '견적 유효기간', '발행일로부터 30일'], ['note', '메모', '실측 후 확정'],
  ];
  let key = '';
  try { key = sessionStorage.getItem('cc_admin') || ''; } catch (e) {}
  let tab = 'requests';
  let current = null;

  async function api(path, opts = {}) {
    const res = await fetch('/api/admin/' + path, { ...opts, headers: { 'content-type': 'application/json', 'x-admin-key': key, ...(opts.headers || {}) } });
    const d = await res.json().catch(() => ({}));
    if (res.status === 401) { logout(); throw new Error('관리자 키가 맞지 않습니다.'); }
    if (!res.ok || d.ok === false) throw new Error(d.error || '요청 실패');
    return d;
  }
  function logout() { key = ''; try { sessionStorage.removeItem('cc_admin'); } catch (e) {} $('#app').style.display = 'none'; $('#loginBox').style.display = 'block'; }
  $('#logoutBtn').onclick = logout;
  $('#reloadBtn').onclick = () => key && loadList();

  $('#loginBox').addEventListener('submit', async (e) => {
    e.preventDefault();
    key = $('#keyInput').value.trim();
    try { await api('ping'); try { sessionStorage.setItem('cc_admin', key); } catch (er) {} start(); }
    catch (er) { $('#loginMsg').textContent = er.message; }
  });

  function start() { $('#loginBox').style.display = 'none'; $('#app').style.display = 'block'; loadList(); }

  document.getElementById('tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    tab = b.dataset.tab;
    document.querySelectorAll('#tabs button').forEach((x) => x.classList.toggle('on', x === b));
    $('#detail').innerHTML = '<p class="muted">왼쪽 목록에서 항목을 고르세요.</p>';
    loadList();
  });

  async function loadList() {
    $('#list').innerHTML = '<div class="it">불러오는 중…</div>';
    try {
      const d = await api(tab);
      const rows = d.items || [];
      if (!rows.length) { $('#list').innerHTML = '<div class="it muted">아직 없습니다.</div>'; return; }
      $('#list').innerHTML = rows.map((r) => {
        if (tab === 'requests') return `<div class="it" data-id="${r.id}"><div class="r1"><span>${esc(r.code)}</span><span class="st ${esc(r.status)}">${STATUS[r.status] || esc(r.status)}</span></div><div class="r2">${esc(r.region)} ${esc(r.district)} · ${esc(r.summary)}${r.urgent ? ' · <b style="color:#c2410c">급함</b>' : ''}</div><div class="r2">${esc(r.name)} · ${esc(r.created_at)} · 사진 ${r.photo_count} · 견적 ${r.quote_count}</div></div>`;
        return `<div class="it" data-id="${r.id}"><div class="r1"><span>${esc(r.company)}</span><span class="st">${PSTATUS[r.status] || esc(r.status)}</span></div><div class="r2">${esc(r.name)} · ${esc(r.phone)}</div><div class="r2">${esc(r.created_at)}</div></div>`;
      }).join('');
      $('#list').querySelectorAll('.it[data-id]').forEach((el) => el.onclick = () => {
        $('#list').querySelectorAll('.it').forEach((x) => x.classList.toggle('on', x === el));
        tab === 'requests' ? openRequest(el.dataset.id) : openSimple(rows.find((r) => String(r.id) === el.dataset.id));
      });
    } catch (e) { $('#list').innerHTML = `<div class="it" style="color:#c0362c">${esc(e.message)}</div>`; }
  }

  async function openRequest(id) {
    $('#detail').innerHTML = '<p class="muted">불러오는 중…</p>';
    const d = await api('requests/' + id);
    current = d.request;
    const r = d.request;
    const dl = [
      ['접수번호', r.code], ['접수일', r.created_at], ['공간·작업', r.summary], ['증상', r.symptoms_text], ['창·문', r.items_text],
      ['크기', [r.size, r.size_memo].filter(Boolean).join(' · ')], ['브랜드·등급', `${r.brand} · ${r.grade}`], ['예산·시기', `${r.budget} · ${r.timing}`],
      ['이자지원·긴급', `${r.green ? '이자지원 희망' : '-'} · ${r.urgent ? '급함' : '-'}`], ['지역', `${r.region} ${r.district} ${r.place || ''}`],
      ['고객', `${r.name} · ${r.phone} · ${r.contact_time}`], ['메모', r.memo || '-'],
    ];
    $('#detail').innerHTML = `
      <div style="display:flex;justify-content:space-between;gap:10px;align-items:center;margin-bottom:16px"><h2 class="h-md">${esc(r.code)}</h2><span class="st ${esc(r.status)}">${STATUS[r.status]}</span></div>
      <dl>${dl.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      ${d.photos.length ? `<div class="admin-photos">${d.photos.map((p, i) => `<a href="${p}" target="_blank" rel="noopener"><img src="${p}" alt="첨부 ${i + 1}"></a>`).join('')}</div>` : ''}
      <div class="admin-sub">진행 상태</div>
      <div class="row2">
        <div class="field"><label>상태</label><select class="select" id="stSel">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${k === r.status ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
        <div class="field"><label>고객에게 보이는 안내</label><input class="input" id="custMsg" value="${esc(r.customer_message || '')}" placeholder="예) 12/5(목) 오전 실측 방문 예정입니다"></div>
      </div>
      <div class="field"><label>내부 메모 (고객에게 안 보임)</label><textarea class="textarea" id="admMemo" style="min-height:80px">${esc(r.admin_memo || '')}</textarea></div>
      <button class="btn btn-primary btn-sm" id="saveSt" type="button">저장</button> <span class="form-msg ok" id="stMsg"></span>
      <div class="admin-sub">등록된 견적 ${d.quotes.length}건</div>
      ${d.quotes.map((q) => `<div class="note gray" style="margin-bottom:10px"><b>${esc(q.partner)}</b> · 총액 ${esc((q.data || {}).total || '-')} · ${esc(q.created_at)} <button class="btn btn-ghost btn-sm" data-delq="${q.id}" type="button" style="float:right;height:30px">삭제</button></div>`).join('') || '<p class="muted">아직 없습니다.</p>'}
      <div class="admin-sub">표준견적 입력 (파트너 견적을 옮겨 적기)</div>
      <div class="field"><label>파트너 표시 이름</label><input class="input" id="q_partner" placeholder="예) A 파트너 (고객에게는 이 이름으로 보입니다)"></div>
      <div class="row2">${QFIELDS.map(([k, label, ph]) => `<div class="field"><label>${label}</label><input class="input" data-qf="${k}" placeholder="${esc(ph)}"></div>`).join('')}</div>
      <button class="btn btn-primary btn-sm" id="addQ" type="button">견적 등록</button> <span class="form-msg" id="qMsg"></span>
      <div class="admin-sub" style="color:#c0362c">위험 구역</div>
      <button class="btn btn-line btn-sm" id="delReq" type="button">이 요청 삭제 (사진·견적 포함)</button>`;
    $('#saveSt').onclick = async () => {
      await api('requests/' + id, { method: 'PATCH', body: JSON.stringify({ status: $('#stSel').value, customer_message: $('#custMsg').value, admin_memo: $('#admMemo').value }) });
      $('#stMsg').textContent = '저장했습니다'; loadList();
    };
    $('#addQ').onclick = async () => {
      const partner = $('#q_partner').value.trim();
      if (!partner) { $('#qMsg').className = 'form-msg err'; $('#qMsg').textContent = '파트너 이름을 입력하세요'; return; }
      const data = {}; document.querySelectorAll('[data-qf]').forEach((el) => { if (el.value.trim()) data[el.dataset.qf] = el.value.trim(); });
      await api(`requests/${id}/quotes`, { method: 'POST', body: JSON.stringify({ partner, data }) });
      openRequest(id); loadList();
    };
    document.querySelectorAll('[data-delq]').forEach((b) => b.onclick = async () => {
      if (!confirm('이 견적을 삭제할까요?')) return;
      await api('quotes/' + b.dataset.delq, { method: 'DELETE' }); openRequest(id); loadList();
    });
    $('#delReq').onclick = async () => {
      if (!confirm(`${r.code} 요청을 삭제할까요? 되돌릴 수 없습니다.`)) return;
      await api('requests/' + id, { method: 'DELETE' }); $('#detail').innerHTML = '<p class="muted">삭제했습니다.</p>'; loadList();
    };
  }

  function openSimple(r) {
    const skip = ['id', 'status', 'admin_memo'];
    $('#detail').innerHTML = `<h2 class="h-md" style="margin-bottom:16px">${esc(r.company)}</h2>
      <dl>${Object.entries(r).filter(([k]) => !skip.includes(k)).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      <div class="row2"><div class="field"><label>상태</label><select class="select" id="sSel">${Object.entries(PSTATUS).map(([k, v]) => `<option value="${k}" ${k === r.status ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      <div class="field"><label>메모</label><input class="input" id="sMemo" value="${esc(r.admin_memo || '')}"></div></div>
      <button class="btn btn-primary btn-sm" id="sSave" type="button">저장</button> <button class="btn btn-line btn-sm" id="sDel" type="button">삭제</button> <span class="form-msg ok" id="sMsg"></span>`;
    $('#sSave').onclick = async () => { await api(`${tab}/${r.id}`, { method: 'PATCH', body: JSON.stringify({ status: $('#sSel').value, admin_memo: $('#sMemo').value }) }); $('#sMsg').textContent = '저장했습니다'; loadList(); };
    $('#sDel').onclick = async () => { if (!confirm('삭제할까요?')) return; await api(`${tab}/${r.id}`, { method: 'DELETE' }); $('#detail').innerHTML = '<p class="muted">삭제했습니다.</p>'; loadList(); };
  }

  if (key) api('ping').then(start).catch(() => logout());
})();

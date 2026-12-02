/* 창창 — 내 견적 조회 */
(function () {
  const form = document.getElementById('trackForm');
  if (!form) return;
  const msg = document.getElementById('t_msg');
  const out = document.getElementById('trackResult');
  const STEPS = [['received', '접수'], ['matching', '파트너 배정'], ['quoting', '견적 도착'], ['measuring', '실측'], ['contracted', '계약'], ['done', '완료']];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const qs = new URLSearchParams(location.search);
  let code = qs.get('code');
  if (!code) { try { code = localStorage.getItem('cc_last_code'); } catch (e) {} }
  if (code) form.code.value = code;

  const ROWS = [
    ['제품', 'product'], ['유리', 'glass'], ['수량·면적', 'quantity'], ['철거·폐기', 'demolition'], ['사다리차·양중', 'lift'],
    ['충진·실링', 'sealing'], ['자재비', 'material_cost'], ['시공비', 'labor_cost'], ['부가세', 'vat'], ['총액', 'total'],
    ['제품 보증', 'warranty_product'], ['시공 보증', 'warranty_work'], ['일정', 'schedule'], ['유효기간', 'valid_until'], ['메모', 'note'],
  ];

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = '';
    const c = form.code.value.trim().toUpperCase();
    const p = form.phone4.value.trim();
    if (!c || !/^\d{4}$/.test(p)) { msg.textContent = '접수번호와 휴대폰 뒤 4자리를 확인해 주세요.'; return; }
    out.innerHTML = '<p class="muted">불러오는 중…</p>';
    try {
      const res = await fetch('/api/track', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: c, phone4: p }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.ok) throw new Error(d.error || '조회에 실패했습니다.');
      render(d.request, d.quotes || []);
    } catch (err) { out.innerHTML = ''; msg.textContent = err.message; }
  });

  function render(r, quotes) {
    const idx = Math.max(0, STEPS.findIndex((s) => s[0] === r.status));
    const canceled = r.status === 'canceled';
    let html = `<div class="form-card">
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;align-items:center">
        <div><span class="eyebrow">${esc(r.code)}</span><h2 class="h-md" style="margin-top:8px">${esc(r.summary)}</h2><p class="muted" style="margin:4px 0 0">${esc(r.created_at)} 접수 · ${esc(r.area)}</p></div>
      </div>
      ${canceled ? '<div class="note gray" style="margin-top:20px">이 요청은 취소되었습니다.</div>' : `<div class="timeline" style="margin-top:26px">${STEPS.map((s, i) => `<div class="tl ${i <= idx ? 'on' : ''}">${s[1]}</div>`).join('')}</div>`}
      ${r.message ? `<div class="note">${esc(r.message)}</div>` : ''}
    </div>`;
    if (quotes.length) {
      html += `<h3 class="h-md" style="margin:34px 0 14px">도착한 견적 ${quotes.length}건</h3>
      <div class="legend"><span><i style="background:#fdecea"></i><b style="color:#c2410c">미포함</b> 항목</span></div>
      <div class="qtable-wrap"><table class="qtable"><thead><tr><th>항목</th>${quotes.map((q) => `<th class="p">${esc(q.partner)}</th>`).join('')}</tr></thead><tbody>
      ${ROWS.map(([label, key]) => `<tr ${key === 'total' ? 'class="total"' : ''}><th>${label}</th>${quotes.map((q) => {
        const v = (q.data || {})[key];
        const no = typeof v === 'string' && /미포함|별도/.test(v);
        return `<td class="${no ? 'no' : ''}">${esc(v || '-')}</td>`;
      }).join('')}</tr>`).join('')}
      </tbody></table></div>
      <p class="example-note">견적은 사전 견적이며, 방문 실측 후 확정됩니다. 궁금한 점은 담당자에게 문의해 주세요.</p>`;
    } else if (!canceled) {
      html += `<div class="note gray" style="margin-top:20px">아직 도착한 견적이 없습니다. 파트너가 견적을 보내면 이 화면에 표준견적서로 나란히 표시됩니다.</div>`;
    }
    out.innerHTML = html;
  }
  if (code && qs.get('code')) form.phone4.focus();
})();

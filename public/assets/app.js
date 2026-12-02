/* 창창 — 공통 스크립트 */
(function () {
  const btn = document.querySelector('.menu-btn');
  const nav = document.querySelector('.mobile-nav');
  if (btn && nav) {
    btn.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    });
  }
  const els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -40px 0px', threshold: 0.08 });
    els.forEach((el) => io.observe(el));
  } else {
    els.forEach((el) => el.classList.add('in'));
  }
})();

/* 간단한 폼 전송 도우미 (파트너 입점·기업 문의) */
window.ccSubmit = function (formId, endpoint, onDone) {
  const form = document.getElementById(formId);
  if (!form) return;
  const msg = form.querySelector('.form-msg');
  const phone = form.querySelector('input[name="phone"]');
  if (phone) phone.addEventListener('input', (e) => {
    const d = e.target.value.replace(/\D/g, '').slice(0, 11);
    e.target.value = d.length < 4 ? d : d.length < 8 ? `${d.slice(0, 3)}-${d.slice(3)}` : `${d.slice(0, 3)}-${d.slice(3, d.length - 4)}-${d.slice(-4)}`;
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.className = 'form-msg err'; msg.textContent = '';
    const missing = [...form.querySelectorAll('[required]')].find((el) => (el.type === 'checkbox' ? !el.checked : !el.value.trim()));
    if (missing) { msg.textContent = (missing.dataset.label || '필수 항목') + '을(를) 확인해 주세요.'; missing.focus(); return; }
    const data = {};
    new FormData(form).forEach((v, k) => {
      if (data[k] !== undefined) data[k] = [].concat(data[k], v); else data[k] = v;
    });
    const b = form.querySelector('button[type="submit"]');
    b.disabled = true; const label = b.textContent; b.textContent = '보내는 중…';
    try {
      const res = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.ok) throw new Error(out.error || '전송 중 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.');
      form.reset();
      msg.className = 'form-msg ok';
      msg.textContent = onDone || '접수됐습니다. 확인 후 연락드리겠습니다.';
    } catch (err) {
      msg.textContent = err.message;
    } finally {
      b.disabled = false; b.textContent = label;
    }
  });
};

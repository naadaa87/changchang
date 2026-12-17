// 창창 — 접수 알림 메일 (Resend API)
// 비밀값: RESEND_API_KEY (없으면 메일을 보내지 않고 넘어갑니다)
// 선택 변수: NOTIFY_EMAIL (받는 주소, 쉼표로 여러 개), NOTIFY_FROM (보내는 주소)

const DEFAULT_TO = 'spaceblank0100@gmail.com';
const DEFAULT_FROM = '창창 알림 <onboarding@resend.dev>';
const SITE = 'https://changchangfactory.pages.dev';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// rows: [[항목, 값], ...] — 값이 빈 줄은 빼고 보냅니다
export function buildMail(title, rows, link) {
  const filled = rows.filter(([, v]) => v !== '' && v != null);
  const text = [title, '', ...filled.map(([k, v]) => `${k}: ${v}`), '', `관리자 화면: ${link}`].join('\n');
  const tr = filled.map(([k, v]) => `<tr><th style="text-align:left;padding:8px 12px;background:#f5f6f8;color:#555;font-weight:600;white-space:nowrap;vertical-align:top;border-bottom:1px solid #e8eaee">${esc(k)}</th><td style="padding:8px 12px;border-bottom:1px solid #e8eaee;white-space:pre-wrap">${esc(v)}</td></tr>`).join('');
  const html = `<div style="font-family:-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#1a1d23;max-width:560px">
<p style="margin:0 0 4px;color:#2350d8;font-weight:700;font-size:13px">창창</p>
<h2 style="margin:0 0 16px;font-size:19px">${esc(title)}</h2>
<table style="border-collapse:collapse;width:100%;font-size:14px;border-top:2px solid #2350d8">${tr}</table>
<p style="margin:20px 0 0"><a href="${esc(link)}" style="display:inline-block;background:#2350d8;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-size:14px;font-weight:600">관리자 화면에서 보기</a></p>
</div>`;
  return { text, html };
}

export async function sendMail(env, subject, { text, html }) {
  if (!env.RESEND_API_KEY) return { skipped: true };
  const to = String(env.NOTIFY_EMAIL || DEFAULT_TO).split(',').map((s) => s.trim()).filter(Boolean);
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: env.NOTIFY_FROM || DEFAULT_FROM, to, subject, text, html }),
  });
  if (!res.ok) console.error('notify: 메일 발송 실패', res.status, await res.text().catch(() => ''));
  return { ok: res.ok, status: res.status };
}

// 접수 응답을 늦추지 않도록 백그라운드로 보냅니다. 실패해도 접수에는 영향이 없습니다.
export function notify(ctx, subject, title, rows) {
  const mail = buildMail(title, rows, `${SITE}/admin`);
  const job = sendMail(ctx.env, subject, mail).catch((err) => console.error('notify:', err));
  if (typeof ctx.waitUntil === 'function') ctx.waitUntil(job);
  return job;
}

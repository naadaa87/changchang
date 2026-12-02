// POST /api/inquiries — 기업 고객(유지관리) 문의
import { db, json, fail, readJson, str, nowKST, clientIp, rateLimit, HttpError } from '../../lib/db.js';
import { notify } from '../../lib/notify.js';

export async function onRequestPost(ctx) {
  const { request, env } = ctx;
  try {
    const b = await readJson(request, 50_000);
    if (b.website) return json({ ok: true });
    const company = str(b.company, 60), name = str(b.name, 30), phone = str(b.phone, 13), memo = str(b.memo, 1500);
    if (!company || !name || !phone || !memo) throw new HttpError(400, '필수 항목을 모두 입력해 주세요.');
    if (!b.agree) throw new HttpError(400, '개인정보 수집·이용에 동의해 주세요.');
    const DB = await db(env);
    const ip = clientIp(request);
    await rateLimit(DB, 'inquiries', ip, 5);
    await DB.prepare(`INSERT INTO inquiries (created_at, company, name, phone, email, type, sites, region, memo, ip)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(nowKST(), company, name, phone, str(b.email, 80), str(b.type, 30), str(b.sites, 20), str(b.region, 80), memo, ip)
      .run();
    notify(ctx, `[창창] 기업 고객 문의 · ${company}`, '기업 고객 문의가 들어왔습니다', [
      ['회사명', company], ['담당자', name], ['연락처', phone], ['이메일', str(b.email, 80)],
      ['문의 유형', str(b.type, 30)], ['관리 지점 수', str(b.sites, 20)], ['지역', str(b.region, 80)], ['문의 내용', memo],
    ]);
    return json({ ok: true });
  } catch (err) {
    return fail(err);
  }
}

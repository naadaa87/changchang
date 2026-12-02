// POST /api/partners — 파트너 입점 신청
import { db, json, fail, readJson, str, nowKST, clientIp, rateLimit, HttpError } from '../../lib/db.js';

export async function onRequestPost({ request, env }) {
  try {
    const b = await readJson(request, 50_000);
    if (b.website) return json({ ok: true });
    const company = str(b.company, 60), name = str(b.name, 30), phone = str(b.phone, 13), regions = str(b.regions, 120);
    if (!company || !name || !phone || !regions) throw new HttpError(400, '필수 항목을 모두 입력해 주세요.');
    if (!b.agree) throw new HttpError(400, '개인정보 수집·이용에 동의해 주세요.');
    const DB = await db(env);
    const ip = clientIp(request);
    await rateLimit(DB, 'partners', ip, 5);
    await DB.prepare(`INSERT INTO partners (created_at, company, name, phone, bizno, regions, items, certs, years, link, memo, ip)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(nowKST(), company, name, phone, str(b.bizno, 12), regions, str(b.items, 200), str(b.certs, 200), str(b.years, 20), str(b.link, 200), str(b.memo, 1000), ip)
      .run();
    return json({ ok: true });
  } catch (err) {
    return fail(err);
  }
}

// POST /api/requests — 견적 요청 접수
import { db, json, fail, readJson, str, nowKST, clientIp, rateLimit, makeCode, HttpError, SPACE, WORK, SYMPTOM } from '../../lib/db.js';

export async function onRequestPost({ request, env }) {
  try {
    const b = await readJson(request);
    if (b.website) return json({ ok: true, code: 'CC-000000-0000' }); // 봇 차단용 빈칸

    if (!SPACE[b.space]) throw new HttpError(400, '공간을 선택해 주세요.');
    if (!WORK[b.work]) throw new HttpError(400, '작업 종류를 선택해 주세요.');
    const items = (Array.isArray(b.items) ? b.items : []).slice(0, 20)
      .map((i) => ({ id: str(i.id, 20), name: str(i.name, 30), qty: Math.min(30, Math.max(1, parseInt(i.qty, 10) || 1)) }))
      .filter((i) => i.id);
    if (!items.length) throw new HttpError(400, '창·문을 하나 이상 선택해 주세요.');
    const symptoms = (Array.isArray(b.symptoms) ? b.symptoms : []).filter((s) => SYMPTOM[s]).slice(0, 8);
    const name = str(b.name, 30);
    const phone = str(b.phone, 13).replace(/[^\d-]/g, '');
    const region = str(b.region, 20);
    const district = str(b.district, 40);
    if (!name) throw new HttpError(400, '이름을 입력해 주세요.');
    if (!/^01[016789]-?\d{3,4}-?\d{4}$/.test(phone)) throw new HttpError(400, '휴대폰 번호를 확인해 주세요.');
    if (!region || !district) throw new HttpError(400, '지역을 입력해 주세요.');

    const photos = (Array.isArray(b.photos) ? b.photos : []).slice(0, 4)
      .filter((p) => typeof p === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(p) && p.length < 1_500_000);

    const DB = await db(env);
    const ip = clientIp(request);
    await rateLimit(DB, 'requests', ip, 6);

    let code = makeCode();
    for (let i = 0; i < 3; i++) {
      const dup = await DB.prepare('SELECT id FROM requests WHERE code = ?').bind(code).first();
      if (!dup) break;
      code = makeCode();
    }

    const res = await DB.prepare(`INSERT INTO requests
      (code, created_at, status, space, work, symptoms, items, size, size_memo, brand, grade, budget, timing, green, urgent,
       region, district, place, name, phone, contact_time, memo, photo_count, ip)
      VALUES (?, ?, 'received', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(code, nowKST(), b.space, b.work, JSON.stringify(symptoms), JSON.stringify(items),
        str(b.size, 20), str(b.size_memo, 200), str(b.brand, 30), str(b.grade, 30), str(b.budget, 30), str(b.timing, 30),
        b.green ? 1 : 0, b.urgent ? 1 : 0, region, district, str(b.place, 80), name, phone, str(b.contact_time, 30),
        str(b.memo, 1000), photos.length, ip)
      .run();

    const id = res.meta.last_row_id;
    if (photos.length) {
      await DB.batch(photos.map((p, idx) => DB.prepare('INSERT INTO request_photos (request_id, idx, data) VALUES (?, ?, ?)').bind(id, idx, p)));
    }
    return json({ ok: true, code });
  } catch (err) {
    return fail(err);
  }
}

export const onRequestGet = () => json({ ok: false, error: '허용되지 않은 요청입니다.' }, 405);

// POST /api/track — 접수번호 + 휴대폰 뒤 4자리로 진행 상황·견적 조회
import { db, json, fail, readJson, str, HttpError, describe } from '../../lib/db.js';

export async function onRequestPost({ request, env }) {
  try {
    const b = await readJson(request, 10_000);
    const code = str(b.code, 20).toUpperCase();
    const phone4 = str(b.phone4, 4);
    if (!/^CC-\d{6}-\d{4}$/.test(code) || !/^\d{4}$/.test(phone4)) throw new HttpError(400, '접수번호와 휴대폰 뒤 4자리를 확인해 주세요.');
    const DB = await db(env);
    const r = await DB.prepare('SELECT * FROM requests WHERE code = ?').bind(code).first();
    if (!r || String(r.phone).replace(/\D/g, '').slice(-4) !== phone4) throw new HttpError(404, '일치하는 요청을 찾지 못했습니다. 접수번호와 번호를 다시 확인해 주세요.');
    const { results } = await DB.prepare('SELECT partner, data, created_at FROM quotes WHERE request_id = ? ORDER BY id').bind(r.id).all();
    const d = describe(r);
    return json({
      ok: true,
      request: {
        code: r.code, created_at: r.created_at, status: r.status,
        summary: d.summary + (d.items_text ? ` · ${d.items_text}` : ''),
        area: `${r.region} ${r.district}`, message: r.customer_message || '',
      },
      quotes: (results || []).map((q) => ({ partner: q.partner, created_at: q.created_at, data: safeParse(q.data) })),
    });
  } catch (err) {
    return fail(err);
  }
}

function safeParse(s) { try { return JSON.parse(s || '{}'); } catch { return {}; } }

// /api/admin/* — 관리자 전용 (헤더 x-admin-key 가 환경변수 ADMIN_KEY 와 같아야 함)
import { db, json, fail, readJson, str, nowKST, HttpError, describe } from '../../../lib/db.js';

const REQ_STATUS = ['received', 'matching', 'quoting', 'measuring', 'contracted', 'done', 'canceled'];
const SIMPLE_STATUS = ['new', 'contacted', 'approved', 'rejected'];

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export async function onRequest({ request, env, params }) {
  try {
    if (!env.ADMIN_KEY) throw new HttpError(503, '관리자 키(ADMIN_KEY)가 설정되지 않았습니다.');
    if (!safeEqual(request.headers.get('x-admin-key') || '', env.ADMIN_KEY)) return json({ ok: false, error: '인증 실패' }, 401);

    const parts = Array.isArray(params.path) ? params.path : (params.path ? [params.path] : []);
    const [res, id, sub] = parts;
    const method = request.method;
    const DB = await db(env);

    if (res === 'ping') return json({ ok: true });

    if (res === 'requests' && !id && method === 'GET') {
      const { results } = await DB.prepare(`SELECT r.id, r.code, r.created_at, r.status, r.space, r.work, r.items, r.region, r.district, r.name, r.urgent, r.photo_count,
        (SELECT COUNT(*) FROM quotes q WHERE q.request_id = r.id) AS quote_count
        FROM requests r ORDER BY r.id DESC LIMIT 300`).all();
      return json({ ok: true, items: results.map((r) => ({ ...r, summary: describe(r).summary })) });
    }

    if (res === 'requests' && id && !sub) {
      const rid = Number(id);
      if (method === 'GET') {
        const r = await DB.prepare('SELECT * FROM requests WHERE id = ?').bind(rid).first();
        if (!r) throw new HttpError(404, '요청을 찾을 수 없습니다.');
        const photos = (await DB.prepare('SELECT data FROM request_photos WHERE request_id = ? ORDER BY idx').bind(rid).all()).results.map((p) => p.data);
        const quotes = (await DB.prepare('SELECT id, partner, data, created_at FROM quotes WHERE request_id = ? ORDER BY id').bind(rid).all()).results
          .map((q) => ({ ...q, data: JSON.parse(q.data || '{}') }));
        return json({ ok: true, request: { ...r, ...describe(r) }, photos, quotes });
      }
      if (method === 'PATCH') {
        const b = await readJson(request, 20_000);
        if (b.status && !REQ_STATUS.includes(b.status)) throw new HttpError(400, '상태 값이 올바르지 않습니다.');
        await DB.prepare('UPDATE requests SET status = COALESCE(?, status), customer_message = ?, admin_memo = ? WHERE id = ?')
          .bind(b.status || null, str(b.customer_message, 300), str(b.admin_memo, 2000), rid).run();
        return json({ ok: true });
      }
      if (method === 'DELETE') {
        await DB.batch([
          DB.prepare('DELETE FROM request_photos WHERE request_id = ?').bind(rid),
          DB.prepare('DELETE FROM quotes WHERE request_id = ?').bind(rid),
          DB.prepare('DELETE FROM requests WHERE id = ?').bind(rid),
        ]);
        return json({ ok: true });
      }
    }

    if (res === 'requests' && id && sub === 'quotes' && method === 'POST') {
      const b = await readJson(request, 50_000);
      const partner = str(b.partner, 40);
      if (!partner) throw new HttpError(400, '파트너 이름이 필요합니다.');
      const data = {};
      for (const [k, v] of Object.entries(b.data || {})) if (/^[a-z_]{2,20}$/.test(k)) data[k] = str(v, 200);
      await DB.prepare('INSERT INTO quotes (request_id, created_at, partner, data) VALUES (?, ?, ?, ?)').bind(Number(id), nowKST(), partner, JSON.stringify(data)).run();
      await DB.prepare("UPDATE requests SET status = 'quoting' WHERE id = ? AND status IN ('received', 'matching')").bind(Number(id)).run();
      return json({ ok: true });
    }

    if (res === 'quotes' && id && method === 'DELETE') {
      await DB.prepare('DELETE FROM quotes WHERE id = ?').bind(Number(id)).run();
      return json({ ok: true });
    }

    if (res === 'partners' || res === 'inquiries') {
      const table = res;
      if (!id && method === 'GET') {
        const { results } = await DB.prepare(`SELECT * FROM ${table} ORDER BY id DESC LIMIT 300`).all();
        return json({ ok: true, items: results.map(({ ip, ...rest }) => rest) });
      }
      if (id && method === 'PATCH') {
        const b = await readJson(request, 20_000);
        if (b.status && !SIMPLE_STATUS.includes(b.status)) throw new HttpError(400, '상태 값이 올바르지 않습니다.');
        await DB.prepare(`UPDATE ${table} SET status = COALESCE(?, status), admin_memo = ? WHERE id = ?`).bind(b.status || null, str(b.admin_memo, 2000), Number(id)).run();
        return json({ ok: true });
      }
      if (id && method === 'DELETE') {
        await DB.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(Number(id)).run();
        return json({ ok: true });
      }
    }

    throw new HttpError(404, '없는 경로입니다.');
  } catch (err) {
    return fail(err);
  }
}

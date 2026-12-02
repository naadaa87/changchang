// 창창 — D1 데이터베이스 공통 모듈 (Cloudflare Pages Functions)
// 바인딩 이름: DB (D1), 비밀값: ADMIN_KEY

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    created_at TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'received',
    space TEXT, work TEXT, symptoms TEXT, items TEXT,
    size TEXT, size_memo TEXT, brand TEXT, grade TEXT, budget TEXT, timing TEXT,
    green INTEGER DEFAULT 0, urgent INTEGER DEFAULT 0,
    region TEXT, district TEXT, place TEXT,
    name TEXT, phone TEXT, contact_time TEXT, memo TEXT,
    admin_memo TEXT, customer_message TEXT,
    photo_count INTEGER DEFAULT 0, ip TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS request_photos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id INTEGER NOT NULL, idx INTEGER NOT NULL, data TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_photos_req ON request_photos(request_id)`,
  `CREATE TABLE IF NOT EXISTS quotes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id INTEGER NOT NULL, created_at TEXT NOT NULL, partner TEXT NOT NULL, data TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_quotes_req ON quotes(request_id)`,
  `CREATE TABLE IF NOT EXISTS partners (
    id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL, status TEXT DEFAULT 'new',
    company TEXT, name TEXT, phone TEXT, bizno TEXT, regions TEXT, items TEXT, certs TEXT,
    years TEXT, link TEXT, memo TEXT, admin_memo TEXT, ip TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS inquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL, status TEXT DEFAULT 'new',
    company TEXT, name TEXT, phone TEXT, email TEXT, type TEXT, sites TEXT, region TEXT,
    memo TEXT, admin_memo TEXT, ip TEXT
  )`,
];

let schemaReady = false;

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export async function db(env) {
  if (!env.DB) throw new HttpError(503, '데이터베이스가 아직 연결되지 않았습니다. 잠시 후 다시 시도해 주세요.');
  if (!schemaReady) {
    await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s)));
    schemaReady = true;
  }
  return env.DB;
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export function fail(err) {
  const status = err instanceof HttpError ? err.status : 500;
  const message = err instanceof HttpError ? err.message : '서버에서 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.';
  if (!(err instanceof HttpError)) console.error(err);
  return json({ ok: false, error: message }, status);
}

export async function readJson(request, maxBytes = 4_000_000) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > maxBytes) throw new HttpError(413, '보내는 내용이 너무 큽니다. 사진 수를 줄여 주세요.');
  try { return await request.json(); } catch { throw new HttpError(400, '요청 형식이 올바르지 않습니다.'); }
}

// 문자열 정리: 길이 제한 + 앞뒤 공백 제거
export const str = (v, max = 200) => (v == null ? '' : String(Array.isArray(v) ? v.join(', ') : v).trim().slice(0, max));

export function nowKST() {
  const d = new Date(Date.now() + 9 * 3600 * 1000);
  return d.toISOString().replace('T', ' ').slice(0, 16);
}

export const clientIp = (request) => request.headers.get('cf-connecting-ip') || '';

// 같은 IP에서 짧은 시간에 너무 많이 보내면 막기
export async function rateLimit(DB, table, ip, limit = 6) {
  if (!ip) return;
  const since = nowKST().slice(0, 13); // 같은 시(hour) 기준
  const row = await DB.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE ip = ? AND created_at >= ?`).bind(ip, since).first();
  if (row && row.n >= limit) throw new HttpError(429, '짧은 시간에 요청이 많습니다. 잠시 후 다시 시도해 주세요.');
}

export function makeCode() {
  const d = new Date(Date.now() + 9 * 3600 * 1000);
  const ymd = d.toISOString().slice(2, 10).replace(/-/g, '');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `CC-${ymd}-${rand}`;
}

export const SPACE = { apt: '아파트', villa: '빌라·다세대', house: '단독·전원주택', studio: '원룸·오피스텔', store: '상가·매장', office: '사무실' };
export const WORK = { replace_all: '전체 교체', replace_part: '부분 교체', repair: '수리', install: '신규 설치' };
export const SYMPTOM = { condensation: '결로·곰팡이', draft: '외풍·패킹 들뜸', screen: '방충망 찢어짐', door_sag: '유리문 처짐·끌림', rail: '창이 뻑뻑함', lock: '잠금장치 불량', closer: '문이 쾅 닫힘', auto: '자동문 오작동' };

export function describe(r) {
  let items = [];
  try { items = JSON.parse(r.items || '[]'); } catch {}
  let symptoms = [];
  try { symptoms = JSON.parse(r.symptoms || '[]'); } catch {}
  return {
    summary: `${SPACE[r.space] || r.space || ''} · ${WORK[r.work] || r.work || ''}`,
    items_text: items.map((i) => `${i.name} ${i.qty}`).join(', '),
    symptoms_text: symptoms.map((s) => SYMPTOM[s] || s).join(', '),
  };
}

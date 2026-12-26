// 상담신청을 저장하고 학원 휴대폰으로 알림을 보내는 Supabase Edge Function
//
// Supabase의 Edge Functions > Secrets에 아래 값을 넣으면 그 방법으로 알림이 갑니다.
//   텔레그램: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID
//   문자(Twilio): TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM, NOTIFY_PHONE (+8210... 형식)

const ALLOWED_ORIGIN = 'https://choyj79.github.io';
const PHONE_PATTERN = /^01[016789]\d{7,8}$/;

// 장난 신청으로 알림이 쏟아지거나 요금이 나가지 않도록 1시간 기준 한도를 둡니다.
const MAX_PER_PHONE = 3;
const MAX_NOTIFY = 20;
const MAX_TOTAL = 200;

type Consultation = {
  name: string;
  grade: string;
  phone: string;
  subjects: string[];
  message: string;
};

const corsHeaders = {
  'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type',
};

function reply(status: number, body: Record<string, unknown>) {
  return Response.json(body, { status, headers: corsHeaders });
}

// 줄바꿈 등을 공백으로 바꾸고 길이를 제한합니다.
function oneLine(value: unknown, max: number) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}

function parse(body: Record<string, unknown>): Consultation | null {
  const digits = oneLine(body.phone, 20).replace(/\D/g, '');
  const name = oneLine(body.name, 20);
  const grade = oneLine(body.grade, 20);
  if (!name || !grade || !PHONE_PATTERN.test(digits) || body.agree !== true) return null;

  const subjects = Array.isArray(body.subjects) ? body.subjects : [];
  return {
    name,
    grade,
    phone: digits.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3'),
    subjects: subjects.slice(0, 10).map((s) => oneLine(s, 20)).filter(Boolean),
    message: typeof body.message === 'string' ? body.message.trim().slice(0, 1000) : '',
  };
}

// ===== 데이터베이스 =====
function secretKey() {
  const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
  return keys.default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
}

async function db(path: string, init: RequestInit = {}) {
  const key = secretKey();
  const headers = new Headers(init.headers);
  headers.set('apikey', key);
  headers.set('Content-Type', 'application/json');
  // 예전 방식(JWT) 키는 Authorization 헤더도 필요합니다.
  if (key.startsWith('eyJ')) headers.set('Authorization', `Bearer ${key}`);

  const res = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/consultations${path}`, { ...init, headers });
  if (!res.ok) throw new Error(`DB ${res.status}: ${await res.text()}`);
  return res;
}

async function countLastHour(filter = '') {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const res = await db(`?select=id&limit=1&created_at=gte.${since}${filter}`, {
    headers: { Prefer: 'count=exact' },
  });
  await res.body?.cancel();
  return Number(res.headers.get('content-range')?.split('/')[1] ?? 0);
}

// ===== 알림 =====
async function sendTelegram(token: string, chatId: string, c: Consultation) {
  const text = [
    '📩 새 상담신청',
    `학생: ${c.name} (${c.grade})`,
    `연락처: ${c.phone}`,
    `관심 과정: ${c.subjects.join(', ') || '선택 안 함'}`,
    `문의: ${c.message || '없음'}`,
  ].join('\n');

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`텔레그램 ${res.status}: ${await res.text()}`);
}

async function sendTwilio(sid: string, authToken: string, from: string, to: string, c: Consultation) {
  // 한글 문자는 70자가 넘으면 요금이 2건으로 나가므로 70자에서 자릅니다.
  const text = `[상담신청] ${c.name} ${c.grade} ${c.phone} ${c.subjects.join(',')}`.trim().slice(0, 70);

  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: { Authorization: `Basic ${btoa(`${sid}:${authToken}`)}` },
    body: new URLSearchParams({ From: from, To: to, Body: text }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Twilio ${res.status}: ${await res.text()}`);
}

async function notify(c: Consultation) {
  const env = (name: string) => Deno.env.get(name) || '';
  const jobs: Promise<void>[] = [];

  if (env('TELEGRAM_BOT_TOKEN') && env('TELEGRAM_CHAT_ID')) {
    jobs.push(sendTelegram(env('TELEGRAM_BOT_TOKEN'), env('TELEGRAM_CHAT_ID'), c));
  }
  if (env('TWILIO_ACCOUNT_SID') && env('TWILIO_AUTH_TOKEN') && env('TWILIO_FROM') && env('NOTIFY_PHONE')) {
    jobs.push(sendTwilio(env('TWILIO_ACCOUNT_SID'), env('TWILIO_AUTH_TOKEN'), env('TWILIO_FROM'), env('NOTIFY_PHONE'), c));
  }
  if (jobs.length === 0) return { notify_status: 'skipped', notify_error: '알림 설정 없음' };

  const errors = (await Promise.allSettled(jobs))
    .filter((r) => r.status === 'rejected')
    // 네트워크 오류 메시지에 주소와 함께 토큰이 섞여 저장되지 않도록 가립니다.
    .map((r) => String(r.reason).replace(/\/bot[^/\s]+/g, '/bot***').slice(0, 500));
  return errors.length === 0
    ? { notify_status: 'sent', notify_error: null }
    : { notify_status: 'failed', notify_error: errors.join(' | ') };
}

// ===== 요청 처리 =====
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== 'POST') return reply(405, { error: 'method_not_allowed' });

  let body: Record<string, unknown> | null;
  try {
    body = await req.json();
  } catch {
    body = null;
  }
  const consultation = body && typeof body === 'object' ? parse(body) : null;
  if (!consultation) return reply(400, { error: 'invalid_input' });

  let id: number;
  let total: number;
  try {
    const samePhone = await countLastHour(`&phone=eq.${consultation.phone}`);
    total = await countLastHour();
    if (samePhone >= MAX_PER_PHONE || total >= MAX_TOTAL) return reply(429, { error: 'too_many' });

    const res = await db('?select=id', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(consultation),
    });
    id = (await res.json())[0].id;
  } catch (error) {
    console.error('상담신청 저장 실패', error);
    return reply(500, { error: 'save_failed' });
  }

  // 여기부터는 이미 저장됐으므로, 알림이 실패해도 신청자에게는 접수 완료로 답합니다.
  try {
    const result = total >= MAX_NOTIFY
      ? { notify_status: 'skipped', notify_error: '1시간 알림 한도 초과' }
      : await notify(consultation);
    if (result.notify_status !== 'sent') console.error('알림 안 됨', id, result.notify_error);
    await db(`?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(result) });
  } catch (error) {
    console.error('알림 결과 기록 실패', id, error);
  }
  return reply(200, { ok: true });
});

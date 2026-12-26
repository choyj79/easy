-- 상담신청 저장 테이블
create table if not exists public.consultations (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null,
  grade text not null,
  phone text not null,
  subjects text[] not null default '{}',
  message text not null default '',
  -- 알림 결과: pending(보내는 중), sent(보냄), failed(실패), skipped(알림 미설정 또는 한도 초과)
  notify_status text not null default 'pending',
  notify_error text
);

create index if not exists consultations_created_at_idx on public.consultations (created_at);

-- 개인정보이므로 브라우저에서는 읽기/쓰기를 모두 막고, consult 함수만 접근합니다.
alter table public.consultations enable row level security;
revoke all on public.consultations from anon, authenticated;
grant select, insert, update on public.consultations to service_role;

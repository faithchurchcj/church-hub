-- Faith Church Hub — Single-table Attendance Storage
-- Paste this into Supabase Dashboard -> SQL Editor -> Run

create table if not exists public.attendance_records (
  id text primary key,
  date date not null,
  mode text not null default 'sunday',
  event_title text not null default '',
  counter_name text not null default '',
  first_total integer not null default 0,
  second_total integer not null default 0,
  event_total integer not null default 0,
  combined_total integer not null default 0,
  adjusted_total integer not null default 0,
  both_services_adjustment integer not null default 0,
  both_services_note text not null default '',
  payload jsonb not null,
  saved_at timestamptz not null default now()
);

create index if not exists attendance_records_date_idx
  on public.attendance_records (date desc, saved_at desc);

-- Allow church volunteers to read, save, and delete records using the anon key
alter table public.attendance_records enable row level security;

drop policy if exists "Allow public read attendance_records" on public.attendance_records;
create policy "Allow public read attendance_records"
  on public.attendance_records for select
  using (true);

drop policy if exists "Allow public insert attendance_records" on public.attendance_records;
create policy "Allow public insert attendance_records"
  on public.attendance_records for insert
  with check (true);

drop policy if exists "Allow public delete attendance_records" on public.attendance_records;
create policy "Allow public delete attendance_records"
  on public.attendance_records for delete
  using (true);

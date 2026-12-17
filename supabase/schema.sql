-- Chạy toàn bộ script này trong Supabase SQL Editor (https://supabase.com/dashboard)

-- 1. Bảng lưu danh sách khách mời cá nhân hóa (?to=<slug>)
create table if not exists public.guests (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  relationship text not null check (relationship in ('ban_be', 'anh_chi', 'nguoi_than', 'em')),
  custom_message text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Bảng theo dõi lượt truy cập link thiệp (tần suất, số người, thời gian)
create table if not exists public.guest_visits (
  id uuid primary key default gen_random_uuid(),
  guest_slug text not null default 'chung',
  guest_name text not null default 'Khách chung',
  visitor_id text not null,
  device_info text default '',
  visited_at timestamptz not null default now()
);

-- 3. Bảng lưu xác nhận tham dự (RSVP) và lời chúc của khách mời
create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  wedding_id text not null,
  guest_slug text default '',
  guest_name text not null,
  phone text default '',
  attending text not null check (attending in ('yes', 'no', 'maybe')),
  guest_count int not null default 1,
  event_choice text default '',
  wish text default '',
  created_at timestamptz not null default now()
);

-- Nếu bảng rsvps đã tạo từ bản cũ trước đó, gỡ khóa ngoại cũ (nếu có), bổ sung guest_slug và đổi kiểu wedding_id
alter table public.rsvps drop constraint if exists rsvps_wedding_id_fkey;
alter table public.rsvps add column if not exists guest_slug text default '';
alter table public.rsvps alter column wedding_id type text using wedding_id::text;

-- 4. Bật Row Level Security (RLS)
alter table public.guests enable row level security;
alter table public.guest_visits enable row level security;
alter table public.rsvps enable row level security;

drop policy if exists "Public can view guests" on public.guests;
drop policy if exists "Authenticated manage guests" on public.guests;
drop policy if exists "Public can log visits" on public.guest_visits;
drop policy if exists "Authenticated view visits" on public.guest_visits;
drop policy if exists "Authenticated delete visits" on public.guest_visits;
drop policy if exists "Public can insert rsvps" on public.rsvps;
drop policy if exists "Authenticated manage rsvps" on public.rsvps;

-- Khách có thể đọc thông tin lời mời cá nhân hóa khi mở link
create policy "Public can view guests"
  on public.guests for select
  using (true);

-- Chỉ Admin (đã đăng nhập) được thêm/sửa/xóa khách mời
create policy "Authenticated manage guests"
  on public.guests for all
  to authenticated
  using (true)
  with check (true);

-- Khách gửi lượt truy cập khi mở link
create policy "Public can log visits"
  on public.guest_visits for insert
  with check (true);

-- Chỉ Admin (đã đăng nhập) xem/xóa lịch sử truy cập
create policy "Authenticated view visits"
  on public.guest_visits for select
  to authenticated
  using (true);

create policy "Authenticated delete visits"
  on public.guest_visits for delete
  to authenticated
  using (true);

-- Khách gửi RSVP & lời chúc
create policy "Public can insert rsvps"
  on public.rsvps for insert
  with check (true);

-- Chỉ Admin (đã đăng nhập) xem/xóa danh sách RSVP & lời chúc
create policy "Authenticated manage rsvps"
  on public.rsvps for all
  to authenticated
  using (true)
  with check (true);

-- 5. Cấp quyền GRANT mức bảng cho role anon & authenticated (tránh lỗi permission denied)
grant usage on schema public to anon, authenticated;
grant select on public.guests to anon, authenticated;
grant insert, update, delete on public.guests to authenticated;
grant insert on public.guest_visits to anon, authenticated;
grant select, delete on public.guest_visits to authenticated;
grant insert on public.rsvps to anon, authenticated;
grant select, update, delete on public.rsvps to authenticated;

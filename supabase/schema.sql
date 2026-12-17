-- Chạy toàn bộ script này trong Supabase SQL Editor (https://supabase.com/dashboard)

-- 1. Bảng lưu thông tin thiệp cưới cho nhiều cặp đôi
create table if not exists public.weddings (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  is_published boolean not null default true,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Bảng lưu xác nhận tham dự (RSVP) và lời chúc của khách mời
create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings(id) on delete cascade,
  guest_name text not null,
  phone text default '',
  attending text not null check (attending in ('yes', 'no', 'maybe')),
  guest_count int not null default 1,
  event_choice text default '',
  wish text default '',
  created_at timestamptz not null default now()
);

-- 3. Bật Row Level Security (RLS)
alter table public.weddings enable row level security;
alter table public.rsvps enable row level security;

-- Cho phép khách xem thiệp đã xuất bản
create policy "Public can view published weddings"
  on public.weddings for select
  using (is_published = true);

-- Cho phép Admin (đã đăng nhập) toàn quyền với weddings
create policy "Authenticated users manage weddings"
  on public.weddings for all
  to authenticated
  using (true)
  with check (true);

-- Cho phép khách gửi RSVP & xem lời chúc
create policy "Public can read rsvps"
  on public.rsvps for select
  using (true);

create policy "Public can insert rsvps"
  on public.rsvps for insert
  with check (true);

-- Cho phép Admin xóa/sửa RSVP
create policy "Authenticated users manage rsvps"
  on public.rsvps for all
  to authenticated
  using (true)
  with check (true);

-- 4. Tạo Storage Bucket lưu ảnh cưới, QR code và nhạc MP3
insert into storage.buckets (id, name, public)
values ('wedding-assets', 'wedding-assets', true)
on conflict (id) do nothing;

-- Cho phép mọi người xem ảnh/nhạc công khai
create policy "Public read wedding assets"
  on storage.objects for select
  using (bucket_id = 'wedding-assets');

-- Cho phép Admin (đã đăng nhập) upload/xóa ảnh/nhạc
create policy "Authenticated upload wedding assets"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'wedding-assets');

create policy "Authenticated delete wedding assets"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'wedding-assets');

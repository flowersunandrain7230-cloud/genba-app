-- ========================================
-- 現場管理アプリ Supabase スキーマ
-- ========================================

-- 現場テーブル
create table sites (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  address text not null default '',
  status text not null default '未着工'
    check (status in ('未着工', '進行中', '完了', '中断')),
  parking text,
  start_date date,
  end_date date,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 図面テーブル
create table drawings (
  id uuid default gen_random_uuid() primary key,
  site_id uuid not null references sites(id) on delete cascade,
  name text not null,
  file_path text not null,
  created_at timestamptz default now()
);

-- 工程テーブル
create table schedules (
  id uuid default gen_random_uuid() primary key,
  site_id uuid not null references sites(id) on delete cascade,
  task_name text not null,
  assignee text,
  start_date date not null,
  end_date date not null,
  color text not null default '#3b82f6',
  sort_order integer not null default 0,
  created_at timestamptz default now()
);

-- ========================================
-- Row Level Security
-- ========================================

alter table sites enable row level security;
alter table drawings enable row level security;
alter table schedules enable row level security;

-- 全員読み取り可能
create policy "sites_public_read" on sites for select using (true);
create policy "drawings_public_read" on drawings for select using (true);
create policy "schedules_public_read" on schedules for select using (true);

-- 認証済みユーザーのみ書き込み可能
create policy "sites_auth_write" on sites for all using (auth.role() = 'authenticated');
create policy "drawings_auth_write" on drawings for all using (auth.role() = 'authenticated');
create policy "schedules_auth_write" on schedules for all using (auth.role() = 'authenticated');

-- ========================================
-- Storage: 図面バケット
-- ========================================

insert into storage.buckets (id, name, public)
values ('drawings', 'drawings', true)
on conflict do nothing;

create policy "drawings_public_read" on storage.objects
  for select using (bucket_id = 'drawings');

create policy "drawings_auth_upload" on storage.objects
  for insert with check (bucket_id = 'drawings' and auth.role() = 'authenticated');

create policy "drawings_auth_delete" on storage.objects
  for delete using (bucket_id = 'drawings' and auth.role() = 'authenticated');

-- ========================================
-- サンプルデータ（任意）
-- ========================================

-- insert into sites (name, address, status, parking, start_date, end_date, notes) values
-- ('〇〇ビル改修工事', '東京都渋谷区渋谷1-1-1', '進行中', '近隣コインパーキング利用', '2026-04-01', '2026-06-30', '搬入は8時〜17時まで'),
-- ('△△マンション新築', '神奈川県横浜市中区山下町1', '未着工', '現場内駐車場あり', '2026-05-01', '2026-12-31', null);

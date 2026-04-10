-- ========================================
-- RLSポリシー完全リセット & 再設定
-- Supabase SQL Editor で実行してください
-- ========================================

-- 既存ポリシーをすべて削除
do $$ declare
  r record;
begin
  for r in (select policyname, tablename from pg_policies where schemaname = 'public') loop
    execute format('drop policy if exists %I on %I', r.policyname, r.tablename);
  end loop;
end $$;

-- RLS 有効化（念のため）
alter table sites     enable row level security;
alter table drawings  enable row level security;
alter table schedules enable row level security;

-- ========== sites ==========
-- 全員が読み取り可能
create policy "sites_select" on sites
  for select using (true);

-- ログイン済みユーザーのみ追加・更新・削除可能
create policy "sites_insert" on sites
  for insert with check (auth.uid() is not null);

create policy "sites_update" on sites
  for update using (auth.uid() is not null)
  with check (auth.uid() is not null);

create policy "sites_delete" on sites
  for delete using (auth.uid() is not null);

-- ========== drawings ==========
create policy "drawings_select" on drawings
  for select using (true);

create policy "drawings_insert" on drawings
  for insert with check (auth.uid() is not null);

create policy "drawings_update" on drawings
  for update using (auth.uid() is not null)
  with check (auth.uid() is not null);

create policy "drawings_delete" on drawings
  for delete using (auth.uid() is not null);

-- ========== schedules ==========
create policy "schedules_select" on schedules
  for select using (true);

create policy "schedules_insert" on schedules
  for insert with check (auth.uid() is not null);

create policy "schedules_update" on schedules
  for update using (auth.uid() is not null)
  with check (auth.uid() is not null);

create policy "schedules_delete" on schedules
  for delete using (auth.uid() is not null);

-- ========== 確認用 ==========
select tablename, policyname, cmd
from pg_policies
where schemaname = 'public'
order by tablename, cmd;

-- ========================================
-- Storage バケット作成 & ポリシー設定
-- Supabase SQL Editor で実行してください
-- ========================================

-- バケット作成（public = true で公開URL発行可能）
insert into storage.buckets (id, name, public)
values ('drawings', 'drawings', true)
on conflict (id) do update set public = true;

-- 既存ポリシーを削除（再実行時のエラー防止）
drop policy if exists "drawings_public_read"   on storage.objects;
drop policy if exists "drawings_auth_upload"   on storage.objects;
drop policy if exists "drawings_auth_delete"   on storage.objects;

-- 全員が読み取り可能（公開PDF）
create policy "drawings_public_read" on storage.objects
  for select using (bucket_id = 'drawings');

-- ログイン済みユーザーのみアップロード可能
create policy "drawings_auth_upload" on storage.objects
  for insert with check (
    bucket_id = 'drawings'
    and auth.uid() is not null
  );

-- ログイン済みユーザーのみ削除可能
create policy "drawings_auth_delete" on storage.objects
  for delete using (
    bucket_id = 'drawings'
    and auth.uid() is not null
  );

-- 確認
select id, name, public from storage.buckets where id = 'drawings';

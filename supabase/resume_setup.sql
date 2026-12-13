-- ============================================================================
-- INSIDE THE MIND — Supabase Resume Storage & Security Setup
-- ============================================================================
-- REQUIRED MANUAL STEPS BEFORE RUNNING:
-- 1. In Supabase Dashboard -> Authentication -> Providers -> Email:
--    Disable "Allow new users to sign up" (public registration MUST be OFF).
-- 2. Create the single authorized admin user (nagireddylakshmicharan@gmail.com)
--    manually in Authentication -> Users.
-- ============================================================================

-- 1. Create PRIVATE bucket for published resumes (10 MB PDF cap)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resumes',
  'resumes',
  false,
  10485760, -- 10 MB limit
  array['application/pdf']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- 2. Single-row pointer table for atomic resume replacement
create table if not exists public.resume_settings (
  id integer primary key default 1 check (id = 1),
  file_path text not null,
  file_name text not null,
  file_size_bytes bigint not null check (file_size_bytes > 0),
  mime_type text not null default 'application/pdf',
  uploaded_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

alter table public.resume_settings enable row level security;

-- Public visitors can read only the current published resume pointer
drop policy if exists "Public can read published resume metadata" on public.resume_settings;
create policy "Public can read published resume metadata"
  on public.resume_settings
  for select
  to anon, authenticated
  using (true);

-- Only the single authorized admin account can insert/update/delete resume metadata
drop policy if exists "Authorized admin can insert resume metadata" on public.resume_settings;
create policy "Authorized admin can insert resume metadata"
  on public.resume_settings
  for insert
  to authenticated
  with check (
    lower(auth.jwt() ->> 'email') = lower('nagireddylakshmicharan@gmail.com')
  );

drop policy if exists "Authorized admin can update resume metadata" on public.resume_settings;
create policy "Authorized admin can update resume metadata"
  on public.resume_settings
  for update
  to authenticated
  using (
    lower(auth.jwt() ->> 'email') = lower('nagireddylakshmicharan@gmail.com')
  )
  with check (
    lower(auth.jwt() ->> 'email') = lower('nagireddylakshmicharan@gmail.com')
  );

drop policy if exists "Authorized admin can delete resume metadata" on public.resume_settings;
create policy "Authorized admin can delete resume metadata"
  on public.resume_settings
  for delete
  to authenticated
  using (
    lower(auth.jwt() ->> 'email') = lower('nagireddylakshmicharan@gmail.com')
  );

-- 3. Storage object policies for the 'resumes' bucket
-- Public visitors can only see/select the single currently published file path
-- (prevents anonymous bucket listing of old or unpublished files).
drop policy if exists "Public can download resumes" on storage.objects;
drop policy if exists "Public can read only published resume object" on storage.objects;
create policy "Public can read only published resume object"
  on storage.objects
  for select
  to anon, authenticated
  using (
    bucket_id = 'resumes'
    and (
      lower(coalesce(auth.jwt() ->> 'email', '')) = lower('nagireddylakshmicharan@gmail.com')
      or exists (
        select 1
        from public.resume_settings rs
        where rs.id = 1
          and rs.file_path = storage.objects.name
      )
    )
  );

drop policy if exists "Authorized admin can upload resumes" on storage.objects;
create policy "Authorized admin can upload resumes"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'resumes'
    and lower(auth.jwt() ->> 'email') = lower('nagireddylakshmicharan@gmail.com')
  );

drop policy if exists "Authorized admin can update resumes" on storage.objects;
create policy "Authorized admin can update resumes"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'resumes'
    and lower(auth.jwt() ->> 'email') = lower('nagireddylakshmicharan@gmail.com')
  )
  with check (
    bucket_id = 'resumes'
    and lower(auth.jwt() ->> 'email') = lower('nagireddylakshmicharan@gmail.com')
  );

drop policy if exists "Authorized admin can delete resumes" on storage.objects;
create policy "Authorized admin can delete resumes"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'resumes'
    and lower(auth.jwt() ->> 'email') = lower('nagireddylakshmicharan@gmail.com')
  );

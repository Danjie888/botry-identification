-- Run once in the Supabase SQL Editor. Create the uploader Auth user first,
-- then add their UUID to public.members as described in README.md.
-- The assistant uses a revocable review link and does not need an Auth user.

create table if not exists public.members (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'reviewer'))
);

create table if not exists public.samples (
  id uuid primary key,
  sample_code text not null unique check (length(trim(sample_code)) between 1 and 100),
  photo_1_path text not null,
  photo_2_path text not null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  sample_id uuid primary key references public.samples(id) on delete cascade,
  reviewer_id uuid not null references auth.users(id),
  decision text not null check (decision in ('yes', 'no', 'maybe')),
  family text check (family is null or family in (
    'Aplosporellaceae', 'Botryosphaeriaceae', 'Melanopsaceae',
    'Phyllostictaceae', 'Planistromellaceae', 'Saccharataceae'
  )),
  note text not null default '',
  updated_at timestamptz not null default now(),
  constraint no_family_when_excluded check (decision <> 'no' or family is null)
);

create schema if not exists app_private;

create or replace function app_private.member_role()
returns text language sql stable security definer set search_path = ''
as $$ select role from public.members where id = (select auth.uid()) $$;

revoke all on function app_private.member_role() from public;
grant usage on schema app_private to authenticated;
grant execute on function app_private.member_role() to authenticated;

grant select on public.members, public.samples, public.reviews to authenticated;
grant insert on public.samples, public.reviews to authenticated;
grant update on public.reviews to authenticated;

alter table public.members enable row level security;
alter table public.samples enable row level security;
alter table public.reviews enable row level security;

create policy "Members can read own membership" on public.members
  for select to authenticated using (id = (select auth.uid()));

create policy "Members can read samples" on public.samples
  for select to authenticated using (app_private.member_role() in ('admin', 'reviewer'));
create policy "Admin can upload samples" on public.samples
  for insert to authenticated with check (
    app_private.member_role() = 'admin' and created_by = (select auth.uid())
  );

create policy "Members can read reviews" on public.reviews
  for select to authenticated using (app_private.member_role() in ('admin', 'reviewer'));
create policy "Reviewer can create own review" on public.reviews
  for insert to authenticated with check (
    app_private.member_role() = 'reviewer' and reviewer_id = (select auth.uid())
  );
create policy "Reviewer can update own review" on public.reviews
  for update to authenticated using (
    app_private.member_role() = 'reviewer' and reviewer_id = (select auth.uid())
  ) with check (
    app_private.member_role() = 'reviewer' and reviewer_id = (select auth.uid())
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'sample-photos', 'sample-photos', false, 20971520,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Members can view sample photos" on storage.objects
  for select to authenticated using (
    bucket_id = 'sample-photos' and app_private.member_role() in ('admin', 'reviewer')
  );
create policy "Admin can upload sample photos" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'sample-photos' and app_private.member_role() = 'admin'
  );
create policy "Admin can remove incomplete uploads" on storage.objects
  for delete to authenticated using (
    bucket_id = 'sample-photos' and app_private.member_role() = 'admin'
  );


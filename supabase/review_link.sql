-- A revocable bearer link for the research assistant. The raw token is never stored.
create table public.review_links (
  token_hash text primary key check (length(token_hash) = 64),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

alter table public.review_links enable row level security;
revoke all on public.review_links from public, anon, authenticated;
grant select, insert, update on public.review_links to service_role;

alter table public.reviews alter column reviewer_id drop not null;
alter table public.reviews add column review_source text not null default 'account'
  check (review_source in ('account', 'link'));
alter table public.reviews add constraint reviewer_identity_consistency check (
  (review_source = 'account' and reviewer_id is not null) or
  (review_source = 'link' and reviewer_id is null)
);


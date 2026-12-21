create table public.saved_people (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  name text not null,
  handle text not null,
  created_at timestamptz not null default now()
);

create index saved_people_user_created_idx on public.saved_people (user_id, created_at desc);

grant select, insert, delete on public.saved_people to authenticated;
grant all on public.saved_people to service_role;

alter table public.saved_people enable row level security;

create policy "People can read their own saved people" on public.saved_people
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "People can add their own saved people" on public.saved_people
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "People can remove their own saved people" on public.saved_people
  for delete to authenticated using ((select auth.uid()) = user_id);
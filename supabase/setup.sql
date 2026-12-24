-- Run this once in the SQL Editor of the Supabase project. Running it again is safe.
-- It makes the table for saved games, and the rules that keep every save private.

create table if not exists public.saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- Goes up by one with each save, so two devices never write over each other.
  version integer not null check (version > 0),
  data jsonb not null check (length(data::text) < 100000),
  updated_at timestamptz not null default now()
);

create or replace function public.touch_save() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists touch_save on public.saves;
create trigger touch_save before update on public.saves
  for each row execute function public.touch_save();

-- Players can only see and change their own save. Without a login, nothing.
alter table public.saves enable row level security;
revoke all on public.saves from anon, authenticated;
grant select, insert, update on public.saves to authenticated;

drop policy if exists "Players read their own save" on public.saves;
create policy "Players read their own save" on public.saves
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Players make their own save" on public.saves;
create policy "Players make their own save" on public.saves
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Players change their own save" on public.saves;
create policy "Players change their own save" on public.saves
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Lets players delete their own account. Their save goes with it.
create or replace function public.delete_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;

-- M.A.T.E. Auth Enhancements Migration
-- Migration: 20261231000001_auth_enhancements.sql
-- Adds educational_institution to profiles and policy_acceptances audit table.

alter table public.profiles
  add column if not exists educational_institution text;

create table if not exists public.policy_acceptances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  terms_version text not null default '2026-12-30',
  privacy_policy_version text not null default '2026-12-30',
  accepted_at timestamptz not null default timezone('utc', now()),
  unique (user_id, terms_version, privacy_policy_version)
);

create index if not exists idx_policy_acceptances_user on public.policy_acceptances(user_id);

alter table public.policy_acceptances enable row level security;

drop policy if exists "policy_acceptances_select_own" on public.policy_acceptances;
create policy "policy_acceptances_select_own" on public.policy_acceptances
  for select using (auth.uid() = user_id);

drop policy if exists "policy_acceptances_insert_own" on public.policy_acceptances;
create policy "policy_acceptances_insert_own" on public.policy_acceptances
  for insert with check (auth.uid() = user_id);

-- Update new-user trigger to capture optional educational_institution safely
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
  v_avatar text;
  v_institution text;
begin
  v_full_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(coalesce(new.email, 'Student'), '@', 1)
  );
  v_avatar := coalesce(
    new.raw_user_meta_data ->> 'avatar_url',
    new.raw_user_meta_data ->> 'picture'
  );
  v_institution := nullif(trim(coalesce(new.raw_user_meta_data ->> 'educational_institution', '')), '');

  insert into public.profiles (id, email, full_name, display_name, avatar_url, educational_institution)
  values (new.id, coalesce(new.email, ''), v_full_name, v_full_name, v_avatar, v_institution)
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  if coalesce((new.raw_user_meta_data ->> 'accepted_policies')::boolean, false) then
    insert into public.policy_acceptances (user_id, terms_version, privacy_policy_version)
    values (
      new.id,
      coalesce(new.raw_user_meta_data ->> 'terms_version', '2026-12-30'),
      coalesce(new.raw_user_meta_data ->> 'privacy_policy_version', '2026-12-30')
    )
    on conflict (user_id, terms_version, privacy_policy_version) do nothing;
  end if;

  return new;
end;
$$;

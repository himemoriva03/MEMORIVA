-- MEMORIVA Supabase Database Schema
-- Run this script in your Supabase project's SQL Editor to set up visitor profiles with Row Level Security.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  email text not null check (char_length(email) between 3 and 160),
  onboarding_completed boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles
  for select
  using (auth.uid() = id);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles
  for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles
  for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create or replace function public.handle_new_memoriva_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, onboarding_completed)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    lower(new.email),
    true
  )
  on conflict (id) do update
    set name = excluded.name,
        email = excluded.email,
        onboarding_completed = true,
        updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_memoriva on auth.users;
create trigger on_auth_user_created_memoriva
  after insert on auth.users
  for each row execute function public.handle_new_memoriva_user();

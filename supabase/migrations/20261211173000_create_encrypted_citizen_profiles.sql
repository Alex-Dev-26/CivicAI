-- Additive migration: Encrypted Zero-Knowledge Citizen Profile Vault
-- Stores ONLY client-side AES-256-GCM encrypted ciphertext envelopes per authenticated user.
-- Decryption keys are derived in the citizen's browser via Web Crypto PBKDF2 and never sent to the server.

create table if not exists public.citizen_profiles (
  user_id uuid primary key,
  ciphertext text not null,
  iv text not null,
  salt text not null,
  updated_at timestamptz not null default now()
);

alter table public.citizen_profiles enable row level security;

revoke all on table public.citizen_profiles from anon;
grant select, insert, update, delete on table public.citizen_profiles to authenticated;
grant all on table public.citizen_profiles to service_role;

drop policy if exists "Users can read own encrypted profile" on public.citizen_profiles;
create policy "Users can read own encrypted profile"
  on public.citizen_profiles
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own encrypted profile" on public.citizen_profiles;
create policy "Users can insert own encrypted profile"
  on public.citizen_profiles
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own encrypted profile" on public.citizen_profiles;
create policy "Users can update own encrypted profile"
  on public.citizen_profiles
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own encrypted profile" on public.citizen_profiles;
create policy "Users can delete own encrypted profile"
  on public.citizen_profiles
  for delete
  to authenticated
  using (auth.uid() = user_id);

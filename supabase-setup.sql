-- vsofficial member accounts (v65) — run once in Supabase → SQL Editor.
-- Every table has Row Level Security: a member can only ever read or change their own rows.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  birth_date date,
  newsletter boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.addresses (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  label text not null default 'Home',
  name text not null,
  phone text not null,
  address text not null,
  landmark text,
  city text not null,
  state text not null,
  pin text not null check (pin ~ '^[1-9][0-9]{5}$'),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists addresses_user on public.addresses(user_id);

create table if not exists public.wishlist (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product_id text not null,
  shop text not null default 'genxmall',
  title text,
  price integer,
  added_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table if not exists public.recently_viewed (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product_id text not null,
  shop text not null default 'genxmall',
  title text,
  price integer,
  viewed_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

alter table public.profiles enable row level security;
alter table public.addresses enable row level security;
alter table public.wishlist enable row level security;
alter table public.recently_viewed enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all to authenticated using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "own addresses" on public.addresses;
create policy "own addresses" on public.addresses for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own wishlist" on public.wishlist;
create policy "own wishlist" on public.wishlist for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own recently viewed" on public.recently_viewed;
create policy "own recently viewed" on public.recently_viewed for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.addresses, public.wishlist, public.recently_viewed to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- A profile row is created automatically when someone registers (name + phone from the sign-up form).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone')
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Only one default address per member.
create or replace function public.one_default_address() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.is_default then
    update public.addresses set is_default = false where user_id = new.user_id and id <> new.id;
  end if;
  return new;
end $$;
drop trigger if exists addresses_one_default on public.addresses;
create trigger addresses_one_default after insert or update of is_default on public.addresses for each row when (new.is_default) execute function public.one_default_address();

-- Keep the 24 most recent views per member.
create or replace function public.trim_recent() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.recently_viewed r where r.user_id = new.user_id and r.product_id not in
    (select product_id from public.recently_viewed where user_id = new.user_id order by viewed_at desc limit 24);
  return new;
end $$;
drop trigger if exists recent_trim on public.recently_viewed;
create trigger recent_trim after insert on public.recently_viewed for each row execute function public.trim_recent();

-- Members can delete their own account (from My Account → Profile).
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

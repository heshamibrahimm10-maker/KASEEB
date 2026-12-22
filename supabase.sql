-- KASEEB: run this once in Supabase > SQL Editor > New query > Run.
-- It creates the tables, the roles and the security rules.
-- Roles: Hesham = admin (controls everything), Khaled Assem = viewer (read only).

-- 1) Who is who
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  display_name text not null,
  role text not null check (role in ('admin','viewer'))
);

-- 2) Recommendations (signals)
create table if not exists public.signals (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  asset text not null check (asset in ('XAU/USD','BTC/USD')),
  side text not null check (side in ('buy','sell')),
  entry numeric not null,
  sl numeric not null,
  tp numeric not null,
  note text default '',
  status text not null default 'open' check (status in ('open','tp','sl','closed')),
  created_by uuid references auth.users(id) default auth.uid()
);

-- 3) The admin's note for the day (one row)
create table if not exists public.desk_note (
  id int primary key default 1 check (id = 1),
  body text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.desk_note (id, body) values (1, '') on conflict (id) do nothing;

-- 4) Helper: is the signed-in user the admin?
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- 5) Security rules: both users can read, only the admin can change
alter table public.profiles   enable row level security;
alter table public.signals    enable row level security;
alter table public.desk_note  enable row level security;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select to authenticated using (id = auth.uid());

drop policy if exists "members read signals" on public.signals;
create policy "members read signals" on public.signals for select to authenticated
  using (exists (select 1 from public.profiles where id = auth.uid()));
drop policy if exists "admin writes signals" on public.signals;
create policy "admin writes signals" on public.signals for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "members read note" on public.desk_note;
create policy "members read note" on public.desk_note for select to authenticated
  using (exists (select 1 from public.profiles where id = auth.uid()));
drop policy if exists "admin writes note" on public.desk_note;
create policy "admin writes note" on public.desk_note for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 6) Live updates: Khaled sees a new signal the moment you post it
do $$ begin
  begin alter publication supabase_realtime add table public.signals; exception when others then null; end;
  begin alter publication supabase_realtime add table public.desk_note; exception when others then null; end;
end $$;

-- 7) Give each user a role. Run this part AFTER you add the two users
--    (Authentication > Users > Add user) with these emails:
--    hesham@kaseeb.app  and  khaled@kaseeb.app
insert into public.profiles (id, username, display_name, role)
select id, 'hesham', 'Hesham Ibrahim', 'admin' from auth.users where email = 'hesham@kaseeb.app'
on conflict (id) do update set role = 'admin';
insert into public.profiles (id, username, display_name, role)
select id, 'khaled', 'Khaled Assem', 'viewer' from auth.users where email = 'khaled@kaseeb.app'
on conflict (id) do update set role = 'viewer';

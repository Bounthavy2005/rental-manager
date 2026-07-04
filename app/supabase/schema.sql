-- Run this once in Supabase SQL Editor (Project > SQL Editor > New query)

create table buildings (
  id text primary key,
  name text not null,
  address text default ''
);

create table rooms (
  id text primary key,
  building text not null references buildings(id) on delete cascade,
  number text not null,
  code text not null unique,
  status text not null default 'vacant',
  rent numeric not null default 0,
  type text not null default 'normal',
  elec_owner boolean not null default false,
  meter_old numeric not null default 0,
  meter_new numeric not null default 0,
  tenant_id bigint
);

create table tenants (
  id bigint primary key,
  name text not null,
  phone text default '',
  room_code text,
  move_in date
);

create table invoices (
  no text primary key,
  room_code text not null,
  total numeric not null default 0,
  status text not null default 'unpaid',
  issue_date text,
  rent numeric default 0,
  elec numeric default 0,
  meter_old numeric default 0,
  meter_new numeric default 0
);

create table payments (
  id bigint primary key,
  room_code text not null,
  tenant_name text,
  amount numeric not null default 0,
  method text,
  receiver text,
  datetime text,
  status text,
  month_key text,
  invoice_no text
);

create table settings (
  id int primary key default 1,
  elec_price numeric not null default 1500,
  default_rent numeric not null default 1000000,
  admin_name text default '',
  admin_phone text default '',
  constraint settings_singleton check (id = 1)
);

create table photos (
  room_code text primary key,
  data_url text
);

-- Row Level Security: only signed-in users (our one admin account) can read/write.
alter table buildings enable row level security;
alter table rooms enable row level security;
alter table tenants enable row level security;
alter table invoices enable row level security;
alter table payments enable row level security;
alter table settings enable row level security;
alter table photos enable row level security;

create policy "authenticated full access" on buildings for all to authenticated using (true) with check (true);
create policy "authenticated full access" on rooms for all to authenticated using (true) with check (true);
create policy "authenticated full access" on tenants for all to authenticated using (true) with check (true);
create policy "authenticated full access" on invoices for all to authenticated using (true) with check (true);
create policy "authenticated full access" on payments for all to authenticated using (true) with check (true);
create policy "authenticated full access" on settings for all to authenticated using (true) with check (true);
create policy "authenticated full access" on photos for all to authenticated using (true) with check (true);

-- Realtime: broadcast row changes so open browser tabs stay in sync automatically.
alter publication supabase_realtime add table buildings, rooms, tenants, invoices, payments, settings, photos;

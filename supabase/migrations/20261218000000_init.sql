-- Pila core schema: a Business has one Queue per day; a Queue day holds Tickets.

create table business (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  alert_threshold integer not null default 3 check (alert_threshold >= 0),
  timezone text not null default 'Asia/Manila',
  created_at timestamptz not null default now()
);

create table queue_day (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references business (id) on delete cascade,
  day date not null,
  is_open boolean not null default true,
  last_number integer not null default 0,
  unique (business_id, day)
);

create table ticket (
  id uuid primary key default gen_random_uuid(),
  queue_day_id uuid not null references queue_day (id) on delete cascade,
  number integer not null,
  token text not null unique,
  status text not null default 'waiting'
    check (status in ('waiting', 'called', 'served', 'skipped', 'expired', 'left')),
  phone text,
  created_at timestamptz not null default now(),
  unique (queue_day_id, number)
);

create index ticket_queue_day_status_idx on ticket (queue_day_id, status, number);

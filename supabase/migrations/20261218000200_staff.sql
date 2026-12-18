-- Staff screen: when a Ticket was called, a Staff PIN per Business, and
-- Staff sessions (one row per signed-in Staff phone).

alter table ticket add column called_at timestamptz;

alter table business add column staff_pin_hash text;

create table staff_session (
  token text primary key,
  business_id uuid not null references business (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table staff_session enable row level security;

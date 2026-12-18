-- Owner login: one Owner per Business (email + password), and their sessions.
alter table business add column owner_email text unique;
alter table business add column owner_password_hash text;

create table owner_session (
  token text primary key,
  business_id uuid not null references business (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table owner_session enable row level security;

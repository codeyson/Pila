-- Self-signup (issue #16): Businesses sign up on their own, start a 14-day
-- Trial and stay unapproved (no SMS) until the Pila team Approves them.
-- Businesses made by hand before Signup are Approved and have no Trial or
-- Paid until, which means they never lock.
alter table business add column approved boolean not null default false;
update business set approved = true;
alter table business add column trial_ends_on date;
alter table business add column paid_until date;
alter table business add column owner_mobile text;
alter table business add column poster_opened_at timestamptz;
alter table business add column signed_up_at timestamptz;

-- Old Slugs keep leading to their Business, forever, and can't be reused.
create table slug_alias (
  slug text primary key,
  business_id uuid not null references business (id) on delete cascade
);

-- Signups per device, to slow down bots.
create table signup_attempt (
  key text not null,
  at timestamptz not null
);
create index signup_attempt_key_at_idx on signup_attempt (key, at);

-- The Pila team's Admin page sessions.
create table admin_session (
  token text primary key,
  created_at timestamptz not null default now()
);

alter table slug_alias enable row level security;
alter table signup_attempt enable row level security;
alter table admin_session enable row level security;

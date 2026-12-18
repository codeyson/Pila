-- Wrong PINs and passwords are counted, so guessing gets locked out for a while.
create table sign_in_failure (
  key text primary key,          -- e.g. 'staff:<business id>' or 'owner:<email>'
  failures integer not null default 0,
  locked_until timestamptz
);

alter table sign_in_failure enable row level security;

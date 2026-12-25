-- Priority lane, walk-ins, Call again and ratings.
-- priority_at: when Staff moved the Ticket to the priority lane (seniors, PWD, pregnant).
-- walk_in: Staff gave the number by hand, for a Customer without a phone.
-- rung_at: when the Customer was last called or called again, so the TV and phone ring once per call.
-- rating: how the visit went, 1 (not great) to 3 (great), from the served Customer.
alter table ticket add column priority_at timestamptz;
alter table ticket add column walk_in boolean not null default false;
alter table ticket add column rung_at timestamptz;
alter table ticket add column rating smallint check (rating between 1 and 3);

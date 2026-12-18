-- A Customer who joins already within the Alert threshold doesn't need a text
-- right away (their screen already says it). Their one SMS waits until they're next.
alter table ticket add column alert_when_next boolean not null default false;

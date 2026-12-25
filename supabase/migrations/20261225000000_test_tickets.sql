-- is_test: the Owner took this Number on their own device to try the line.
-- It is called like any other, but the shop's stats leave it out.
alter table ticket add column is_test boolean not null default false;

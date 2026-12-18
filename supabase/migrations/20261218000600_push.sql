-- Web Push: the browser subscription a Customer gave on their Ticket page.
alter table ticket add column push_subscription jsonb;

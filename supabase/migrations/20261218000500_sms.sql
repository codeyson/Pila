-- The one SMS alert: when it was sent, and each Business's monthly cap.
alter table ticket add column sms_sent_at timestamptz;
alter table business add column sms_monthly_cap integer not null default 300 check (sms_monthly_cap >= 0);
create index ticket_sms_sent_at_idx on ticket (sms_sent_at) where sms_sent_at is not null;

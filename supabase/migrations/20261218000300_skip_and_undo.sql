-- Skip with a grace period, coming back to the front, and undo.
alter table ticket add column skipped_at timestamptz;
alter table ticket add column returned_at timestamptz;
alter table ticket add column served_at timestamptz;

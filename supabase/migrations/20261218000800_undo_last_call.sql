-- Undo reverses only the most recent Call next. These record what it changed,
-- and are cleared by Skip, Mark served and Undo itself.
alter table queue_day
  add column undo_called_ticket_id uuid references ticket (id) on delete set null,
  add column undo_served_ticket_id uuid references ticket (id) on delete set null;

-- The app talks to Postgres directly as the database owner, so nothing goes
-- through Supabase's public Data API. Row level security with no policies
-- keeps these tables (phone numbers included) closed to the public API key.
alter table business enable row level security;
alter table queue_day enable row level security;
alter table ticket enable row level security;

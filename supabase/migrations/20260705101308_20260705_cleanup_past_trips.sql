-- Function to delete trips whose departure datetime has already passed
CREATE OR REPLACE FUNCTION delete_past_trips()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
AS $$
  DELETE FROM trips
  WHERE
    trip_date < CURRENT_DATE
    OR (trip_date = CURRENT_DATE AND trip_time < TO_CHAR(NOW() AT TIME ZONE 'Europe/Moscow', 'HH24:MI'));
$$;

-- Schedule daily cleanup at 00:05 UTC (03:05 Moscow time)
SELECT cron.schedule(
  'delete-past-trips',
  '5 0 * * *',
  $$ SELECT delete_past_trips(); $$
) WHERE EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron');

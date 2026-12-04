-- Normalize business_days_between to UTC calendar dates so SQL and Node.js
-- agree regardless of DB session timezone or time-of-day offsets (NEXT-02).
CREATE OR REPLACE FUNCTION business_days_between(start_at TIMESTAMPTZ, end_at TIMESTAMPTZ)
RETURNS INTEGER AS $$
  SELECT COUNT(*)::int
  FROM generate_series(
    (start_at AT TIME ZONE 'UTC')::date + 1,
    (end_at AT TIME ZONE 'UTC')::date,
    INTERVAL '1 day'
  ) AS d
  WHERE EXTRACT(ISODOW FROM d) < 6;
$$ LANGUAGE sql STABLE;

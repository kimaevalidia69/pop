/*
# Add dynamic regions table

## Summary
Allows administrators and users to create custom regions beyond the three default ones
(Оренбургская область, Челябинская область, Башкортостан).

## Changes

### New Tables
- `regions`: stores region names
  - `id` (uuid, primary key)
  - `name` (text, unique) — region display name
  - `created_at` (timestamptz)

### Notes
- No sign-in required; this is a shared public app (anon + authenticated can read/write).
- Default regions are seeded from the existing hardcoded list.
- Idempotent: safe to re-run.
*/

CREATE TABLE IF NOT EXISTS regions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE regions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_regions" ON regions;
CREATE POLICY "anon_select_regions" ON regions FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_regions" ON regions;
CREATE POLICY "anon_insert_regions" ON regions FOR INSERT
TO anon, authenticated WITH CHECK (true);

-- Seed default regions (idempotent via ON CONFLICT DO NOTHING)
INSERT INTO regions (name) VALUES
  ('Оренбургская область'),
  ('Челябинская область'),
  ('Башкортостан')
ON CONFLICT (name) DO NOTHING;

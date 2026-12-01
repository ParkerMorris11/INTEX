-- =============================================================================
-- 013_four_program_areas.sql  —  SR&C's four program areas (company profile).
--
-- The site used three pillars: Education, Clean Water & Shelter, Job Creation.
-- SR&C's company profile (CT 134 of 2026) names four program areas instead:
--   1. Education Support                 (education-support)
--   2. Housing Repair & Home Improvement (housing-repair)
--   3. Clean Water & Sanitation          (clean-water-sanitation)
--   4. Humanitarian Assistance           (humanitarian-assistance)
--
-- How old rows move (nothing is deleted):
--   * Education  → renamed in place to Education Support (same id, so every
--     inquiry, project, entry and routing rule follows automatically).
--   * Clean Water & Shelter → renamed in place to Clean Water & Sanitation.
--     Housing Repair is new. Each inquiry that ticked the old combined pillar
--     is read once: clearly water-only stays water, clearly housing-only moves
--     to housing, anything else (both or unclear) gets BOTH areas. The home
--     repair project moves to housing and the food support project to
--     humanitarian assistance; their field entries follow (ON UPDATE CASCADE).
--   * Job Creation ("Local Jobs") → retired: hidden from the public site and
--     new inquiry forms, but its rows stay so admins still see it on past
--     inquiries and the pilot businesses keep their history.
--
-- A fresh database has no pillars yet; the seed then inserts the four areas
-- (and the retired Job Creation row) directly, and this file only adds the
-- column and the function.
-- =============================================================================

ALTER TABLE pillars ADD COLUMN is_retired BOOLEAN NOT NULL DEFAULT FALSE;
COMMENT ON COLUMN pillars.is_retired IS
  'TRUE = no longer a program area: hidden from public pages and new inquiry forms; kept for history.';

-- A project's area can now change (home repairs moved out of the old water
-- pillar). Let its field entries follow instead of blocking the update.
ALTER TABLE field_entries DROP CONSTRAINT field_entries_project_pillar_fk;
ALTER TABLE field_entries ADD CONSTRAINT field_entries_project_pillar_fk
  FOREIGN KEY (project_id, pillar_id) REFERENCES projects_businesses(id, pillar_id)
  ON UPDATE CASCADE ON DELETE RESTRICT;

-- -----------------------------------------------------------------------------
-- remap_legacy_pillars(): moves any old-model pillar onto the four areas.
-- Safe to run again: it only acts on legacy slugs that are still active.
-- Kept (not dropped) so the test suite can prove the mapping on its own rows.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION remap_legacy_pillars() RETURNS void
LANGUAGE plpgsql AS $fn$
DECLARE
  -- Every slug the old "water and shelter" pillar has gone by.
  c_water_aliases CONSTANT TEXT[] := ARRAY['clean-water-shelter', 'water-shelter', 'water-and-shelter',
                                           'basic-human-needs', 'wash', 'water'];
  c_edu_aliases   CONSTANT TEXT[] := ARRAY['education'];
  c_jobs_aliases  CONSTANT TEXT[] := ARRAY['job-creation', 'jobs', 'employment'];
  -- Words that say what an inquiry or project is about (\m = start of word).
  c_water_re CONSTANT TEXT := '\m(water|tanks?|wash|sanitat|toilets?|sinks?|hygien|showers?|drink|latrines?)';
  c_house_re CONSTANT TEXT := '\m(hous|homes?|roofs?|repair|shelter|cyclone|rebuild|carpent)';
  v_edu    INTEGER;
  v_water  INTEGER;
  v_house  INTEGER;
  v_human  INTEGER;
  v_old_water INTEGER[];   -- ids that meant "water and shelter" before this run
  v_old_edu   INTEGER[];
BEGIN
  -- Fresh database: the seed creates the four areas itself.
  IF NOT EXISTS (SELECT 1 FROM pillars) THEN
    RETURN;
  END IF;

  -- 1. Education → Education Support (rename in place when it's the first run).
  SELECT id INTO v_edu FROM pillars WHERE slug = 'education-support';
  IF v_edu IS NULL THEN
    UPDATE pillars SET slug = 'education-support', name = 'Education Support', icon_key = 'book-open',
           short_description = 'Tuition fees from nursery to Form 7, uniforms and books for families in genuine need, and mentoring for students.',
           display_order = 1
     WHERE id = (SELECT id FROM pillars WHERE slug = ANY (c_edu_aliases) AND NOT is_retired ORDER BY id LIMIT 1)
    RETURNING id INTO v_edu;
  END IF;
  IF v_edu IS NULL THEN
    INSERT INTO pillars (slug, name, icon_key, short_description, display_order)
    VALUES ('education-support', 'Education Support', 'book-open',
            'Tuition fees from nursery to Form 7, uniforms and books for families in genuine need, and mentoring for students.', 1)
    RETURNING id INTO v_edu;
  END IF;

  -- 2. Clean Water & Shelter → Clean Water & Sanitation (rename in place).
  SELECT id INTO v_water FROM pillars WHERE slug = 'clean-water-sanitation';
  IF v_water IS NULL THEN
    UPDATE pillars SET slug = 'clean-water-sanitation', name = 'Clean Water & Sanitation', icon_key = 'droplet',
           short_description = 'Water tanks, washing sinks, and hygiene and sanitation so every family has safe drinking water.',
           display_order = 3
     WHERE id = (SELECT id FROM pillars WHERE slug = ANY (c_water_aliases) AND NOT is_retired
                  ORDER BY array_position(c_water_aliases, slug::text), id LIMIT 1)
    RETURNING id INTO v_water;
    -- The renamed row still carries the old combined meaning for this run.
    IF v_water IS NOT NULL THEN
      v_old_water := ARRAY[v_water];
    END IF;
  END IF;
  IF v_water IS NULL THEN
    INSERT INTO pillars (slug, name, icon_key, short_description, display_order)
    VALUES ('clean-water-sanitation', 'Clean Water & Sanitation', 'droplet',
            'Water tanks, washing sinks, and hygiene and sanitation so every family has safe drinking water.', 3)
    RETURNING id INTO v_water;
  END IF;

  -- 3. The two new areas.
  INSERT INTO pillars (slug, name, icon_key, short_description, display_order)
  VALUES ('housing-repair', 'Housing Repair & Home Improvement', 'home',
          'Structural repairs for widows, the elderly and single parents, and homes made stronger against natural disasters.', 2),
         ('humanitarian-assistance', 'Humanitarian Assistance', 'hands-helping',
          'Aid in emergencies and disasters, with local Church leaders identifying urgent needs.', 4)
  ON CONFLICT (slug) DO NOTHING;
  SELECT id INTO v_house FROM pillars WHERE slug = 'housing-repair';
  SELECT id INTO v_human FROM pillars WHERE slug = 'humanitarian-assistance';

  -- 4. Any other active legacy rows are retired; their links are copied over below.
  WITH retired AS (
    UPDATE pillars SET is_retired = TRUE
     WHERE slug = ANY (c_water_aliases) AND NOT is_retired AND id <> v_water
    RETURNING id
  )
  SELECT COALESCE(v_old_water, '{}') || COALESCE(array_agg(id), '{}') INTO v_old_water FROM retired;

  WITH retired AS (
    UPDATE pillars SET is_retired = TRUE
     WHERE slug = ANY (c_edu_aliases) AND NOT is_retired AND id <> v_edu
    RETURNING id
  )
  SELECT COALESCE(array_agg(id), '{}') INTO v_old_edu FROM retired;

  -- Local Jobs is no longer a program area. Keep the rows, hide them.
  UPDATE pillars SET is_retired = TRUE, display_order = 99
   WHERE slug = ANY (c_jobs_aliases) AND NOT is_retired;

  -- 5. Inquiries that ticked the old water-and-shelter pillar.
  --    kind = 'water' | 'house' | 'both' (unclear counts as both).
  DROP TABLE IF EXISTS _remap_water;
  CREATE TEMP TABLE _remap_water ON COMMIT DROP AS
  SELECT i.id AS inquiry_id,
         CASE WHEN COALESCE(i.message, '') ~* c_water_re AND COALESCE(i.message, '') !~* c_house_re THEN 'water'
              WHEN COALESCE(i.message, '') ~* c_house_re AND COALESCE(i.message, '') !~* c_water_re THEN 'house'
              ELSE 'both' END AS kind
    FROM inquiries i
   WHERE i.pillar_id = ANY (v_old_water)
      OR EXISTS (SELECT 1 FROM inquiry_pillars ip WHERE ip.inquiry_id = i.id AND ip.pillar_id = ANY (v_old_water));

  -- Ticked boxes: add the matching new area(s) to every inquiry that ticked it.
  INSERT INTO inquiry_pillars (inquiry_id, pillar_id)
  SELECT DISTINCT ip.inquiry_id, x.new_id
    FROM inquiry_pillars ip
    JOIN _remap_water r ON r.inquiry_id = ip.inquiry_id
    CROSS JOIN LATERAL (VALUES (v_water, r.kind IN ('water', 'both')), (v_house, r.kind IN ('house', 'both'))) AS x(new_id, wanted)
   WHERE ip.pillar_id = ANY (v_old_water) AND x.wanted
  ON CONFLICT DO NOTHING;
  -- Housing-only inquiries: the renamed row now means water, so that one box
  -- is swapped (not lost) for housing. Retired alias rows stay as history.
  DELETE FROM inquiry_pillars ip
   USING _remap_water r
   WHERE r.inquiry_id = ip.inquiry_id AND r.kind = 'house' AND ip.pillar_id = v_water
     AND v_water = ANY (v_old_water);

  -- Routing pillar (one per inquiry).
  UPDATE inquiries i
     SET pillar_id = CASE WHEN r.kind = 'house' THEN v_house ELSE v_water END
    FROM _remap_water r
   WHERE r.inquiry_id = i.id AND i.pillar_id = ANY (v_old_water);

  -- 6. Projects under the old water pillar: food → humanitarian, clearly
  --    housing → housing, the rest stay water. Field entries follow (cascade).
  UPDATE projects_businesses pb
     SET pillar_id = CASE
           WHEN pb.slug = 'food-support' OR pb.name ~* '\mfood' THEN v_human
           WHEN (pb.name || ' ' || COALESCE(pb.summary, '')) ~* c_house_re
            AND (pb.name || ' ' || COALESCE(pb.summary, '')) !~* c_water_re THEN v_house
           ELSE v_water END
   WHERE pb.pillar_id = ANY (v_old_water);
  -- General entries (no project) go by what kind of entry they are.
  UPDATE field_entries
     SET pillar_id = CASE WHEN entry_type = 'food_support' THEN v_human ELSE v_water END
   WHERE project_id IS NULL AND pillar_id = ANY (v_old_water);

  -- Housing was half of the old pillar, so it inherits that pillar's routing.
  INSERT INTO triage_rules (inquiry_type, pillar_id, owner_user_id, partnership_fit, priority, is_active, notes)
  SELECT DISTINCT ON (t.inquiry_type) t.inquiry_type, v_house, t.owner_user_id, t.partnership_fit, t.priority,
         t.is_active, t.notes
    FROM triage_rules t
   WHERE t.pillar_id = ANY (v_old_water)
   ORDER BY t.inquiry_type, t.priority, t.id
  ON CONFLICT ON CONSTRAINT triage_rules_one_per_pair DO NOTHING;
  UPDATE university_challenges SET pillar_id = v_water WHERE pillar_id = ANY (v_old_water);

  -- 7. Leftover education aliases (only if a database had two of them).
  INSERT INTO inquiry_pillars (inquiry_id, pillar_id)
  SELECT DISTINCT inquiry_id, v_edu FROM inquiry_pillars WHERE pillar_id = ANY (v_old_edu)
  ON CONFLICT DO NOTHING;
  UPDATE inquiries SET pillar_id = v_edu WHERE pillar_id = ANY (v_old_edu);
  UPDATE projects_businesses SET pillar_id = v_edu WHERE pillar_id = ANY (v_old_edu);
  UPDATE field_entries SET pillar_id = v_edu WHERE project_id IS NULL AND pillar_id = ANY (v_old_edu);
  UPDATE university_challenges SET pillar_id = v_edu WHERE pillar_id = ANY (v_old_edu);

  -- Display order follows the company profile.
  UPDATE pillars SET display_order = CASE slug
           WHEN 'education-support' THEN 1 WHEN 'housing-repair' THEN 2
           WHEN 'clean-water-sanitation' THEN 3 WHEN 'humanitarian-assistance' THEN 4 END
   WHERE slug IN ('education-support', 'housing-repair', 'clean-water-sanitation', 'humanitarian-assistance');
END;
$fn$;

REVOKE ALL ON FUNCTION remap_legacy_pillars() FROM PUBLIC;

SELECT remap_legacy_pillars();

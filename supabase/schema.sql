-- ============================================================
-- MY CRM — Supabase Schema
-- Run this in your Supabase SQL Editor (Dashboard → SQL Editor)
-- ============================================================

-- LEADS
CREATE TABLE leads (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name         TEXT NOT NULL,
  email        TEXT,
  phone        TEXT,
  stage        TEXT NOT NULL DEFAULT 'Course Freebie Opt In',
  tags         TEXT[] DEFAULT '{}',
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- NOTES (append-only per lead)
CREATE TABLE notes (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  lead_id      UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  content      TEXT NOT NULL,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  created_by   UUID  -- will link to auth.users in Phase 2
);

-- ACTIVITY LOG (immutable history per lead)
CREATE TABLE activity_log (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  lead_id      UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  action       TEXT NOT NULL,  -- 'lead_created' | 'stage_change' | 'field_edit' | 'note_added'
  old_value    TEXT,
  new_value    TEXT,
  source       TEXT NOT NULL DEFAULT 'manual',  -- 'manual' | 'drip' | 'gmail'
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  created_by   UUID  -- will link to auth.users in Phase 2
);

-- TAG → STAGE MAPPINGS (for Phase 3 Drip integration)
CREATE TABLE tag_stage_mappings (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  drip_tag     TEXT UNIQUE NOT NULL,
  target_stage TEXT NOT NULL
);

INSERT INTO tag_stage_mappings (drip_tag, target_stage) VALUES
  ('freebie-optin',        'Course Freebie Opt In'),
  ('ig-purchase',          'IG Purchased'),
  ('power-hour-attended',  'Attended Power Hour'),
  ('bbb-student',          'BBB Student'),
  ('bbb-graduate',         'BBB Graduate');

-- ── Auto-update updated_at on leads ──────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER leads_updated_at
  BEFORE UPDATE ON leads
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ── Row Level Security ────────────────────────────────────────
-- Phase 1: open access via anon key (no auth required yet).
-- Phase 2: replace these policies with user-scoped ones when
--          Supabase Auth is switched on.

ALTER TABLE leads            ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes            ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log     ENABLE ROW LEVEL SECURITY;
ALTER TABLE tag_stage_mappings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "phase1_leads_all"     ON leads             FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "phase1_notes_all"     ON notes             FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "phase1_log_all"       ON activity_log      FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "phase1_mappings_all"  ON tag_stage_mappings FOR ALL TO anon USING (true) WITH CHECK (true);

-- ── Indexes ───────────────────────────────────────────────────
CREATE INDEX ON leads (stage);
CREATE INDEX ON leads (email);
CREATE INDEX ON notes (lead_id);
CREATE INDEX ON activity_log (lead_id);

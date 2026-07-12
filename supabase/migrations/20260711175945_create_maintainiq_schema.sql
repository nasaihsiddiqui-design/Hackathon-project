/*
# MaintainIQ - Asset Management System Schema

## Overview
Creates a complete asset management system with authentication, assets, issues,
maintenance records, evidence uploads, and activity logging. Each authenticated
user owns and manages their own assets (multi-user, owner-scoped).

## New Tables

1. `assets` - Physical/equipment assets tracked by users
   - id (uuid PK)
   - owner_id (uuid FK auth.users, defaults to auth.uid())
   - code (text, unique per owner) - unique asset code
   - name, category, location, status, serial_number, purchase_date, value, description
   - created_at, updated_at

2. `issues` - Reported issues against assets
   - id, asset_id (FK), owner_id (FK), title, description
   - severity (low/medium/high/critical), status (open/in_progress/resolved/closed)
   - priority (AI-classified), ai_summary (AI-generated)
   - reported_by_name, reported_by_email (for public reports)
   - created_at, updated_at

3. `maintenance_records` - Maintenance work done on assets
   - id, asset_id (FK), owner_id (FK), type, title, description
   - technician, cost, performed_at, next_due_date, created_at

4. `issue_notes` - Technician/work notes added to issues
   - id, issue_id (FK), author_id (FK, nullable), author_name, note
   - is_technician_note, created_at

5. `evidence` - Uploaded evidence files for issues/maintenance
   - id, owner_id (FK), issue_id (FK, nullable), maintenance_id (FK, nullable)
   - storage_path, public_url, file_name, file_type, file_size
   - uploaded_by_name, created_at

6. `activity_log` - Asset activity timeline entries
   - id, asset_id (FK), owner_id (FK), type, description, metadata (jsonb)
   - created_at

## Security (RLS)
- All tables have RLS enabled.
- Owner-scoped CRUD: authenticated users can only access rows they own.
- Public issue reporting: anon can SELECT assets (by code lookup), INSERT issues,
  issue_notes, and evidence so unauthenticated users can report issues via QR pages.
- Storage bucket `evidence` is public read, authenticated + anon write.

## Important Notes
1. owner_id columns default to auth.uid() so client inserts omitting owner succeed.
2. Public issue reporting uses anon role.
3. Indexes added on frequently queried columns.
*/

-- ========== ASSETS ==========
CREATE TABLE IF NOT EXISTS assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  code text NOT NULL,
  name text NOT NULL,
  category text DEFAULT 'General',
  location text DEFAULT '',
  status text NOT NULL DEFAULT 'operational'
    CHECK (status IN ('operational','under_maintenance','decommissioned','lost')),
  serial_number text DEFAULT '',
  purchase_date date,
  value numeric(12,2) DEFAULT 0,
  description text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, code)
);

ALTER TABLE assets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_assets" ON assets;
CREATE POLICY "select_own_assets" ON assets FOR SELECT
  TO authenticated USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "insert_own_assets" ON assets;
CREATE POLICY "insert_own_assets" ON assets FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "update_own_assets" ON assets;
CREATE POLICY "update_own_assets" ON assets FOR UPDATE
  TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "delete_own_assets" ON assets;
CREATE POLICY "delete_own_assets" ON assets FOR DELETE
  TO authenticated USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "anon_select_assets_by_code" ON assets;
CREATE POLICY "anon_select_assets_by_code" ON assets FOR SELECT
  TO anon USING (true);

CREATE INDEX IF NOT EXISTS idx_assets_owner ON assets(owner_id);
CREATE INDEX IF NOT EXISTS idx_assets_code ON assets(code);
CREATE INDEX IF NOT EXISTS idx_assets_status ON assets(status);

-- ========== ISSUES ==========
CREATE TABLE IF NOT EXISTS issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id uuid NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text DEFAULT '',
  severity text NOT NULL DEFAULT 'medium'
    CHECK (severity IN ('low','medium','high','critical')),
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('open','in_progress','resolved','closed')),
  priority text DEFAULT '',
  ai_summary text DEFAULT '',
  reported_by_name text DEFAULT '',
  reported_by_email text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE issues ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_issues" ON issues;
CREATE POLICY "select_own_issues" ON issues FOR SELECT
  TO authenticated USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "insert_own_issues" ON issues;
CREATE POLICY "insert_own_issues" ON issues FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "update_own_issues" ON issues;
CREATE POLICY "update_own_issues" ON issues FOR UPDATE
  TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "delete_own_issues" ON issues;
CREATE POLICY "delete_own_issues" ON issues FOR DELETE
  TO authenticated USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "anon_insert_issues" ON issues;
CREATE POLICY "anon_insert_issues" ON issues FOR INSERT
  TO anon WITH CHECK (true);

DROP POLICY IF EXISTS "anon_select_issues" ON issues;
CREATE POLICY "anon_select_issues" ON issues FOR SELECT
  TO anon USING (true);

CREATE INDEX IF NOT EXISTS idx_issues_owner ON issues(owner_id);
CREATE INDEX IF NOT EXISTS idx_issues_asset ON issues(asset_id);
CREATE INDEX IF NOT EXISTS idx_issues_status ON issues(status);

-- ========== MAINTENANCE RECORDS ==========
CREATE TABLE IF NOT EXISTS maintenance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id uuid NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'corrective'
    CHECK (type IN ('preventive','corrective','inspection','upgrade')),
  title text NOT NULL,
  description text DEFAULT '',
  technician text DEFAULT '',
  cost numeric(12,2) DEFAULT 0,
  performed_at timestamptz NOT NULL DEFAULT now(),
  next_due_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE maintenance_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_maintenance" ON maintenance_records;
CREATE POLICY "select_own_maintenance" ON maintenance_records FOR SELECT
  TO authenticated USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "insert_own_maintenance" ON maintenance_records;
CREATE POLICY "insert_own_maintenance" ON maintenance_records FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "update_own_maintenance" ON maintenance_records;
CREATE POLICY "update_own_maintenance" ON maintenance_records FOR UPDATE
  TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "delete_own_maintenance" ON maintenance_records;
CREATE POLICY "delete_own_maintenance" ON maintenance_records FOR DELETE
  TO authenticated USING (auth.uid() = owner_id);

CREATE INDEX IF NOT EXISTS idx_maintenance_owner ON maintenance_records(owner_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_asset ON maintenance_records(asset_id);

-- ========== ISSUE NOTES ==========
CREATE TABLE IF NOT EXISTS issue_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name text DEFAULT '',
  note text NOT NULL,
  is_technician_note boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE issue_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_issue_notes" ON issue_notes;
CREATE POLICY "select_own_issue_notes" ON issue_notes FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM issues WHERE issues.id = issue_notes.issue_id AND issues.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "insert_own_issue_notes" ON issue_notes;
CREATE POLICY "insert_own_issue_notes" ON issue_notes FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM issues WHERE issues.id = issue_notes.issue_id AND issues.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "delete_own_issue_notes" ON issue_notes;
CREATE POLICY "delete_own_issue_notes" ON issue_notes FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM issues WHERE issues.id = issue_notes.issue_id AND issues.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "anon_select_issue_notes" ON issue_notes;
CREATE POLICY "anon_select_issue_notes" ON issue_notes FOR SELECT
  TO anon USING (true);

DROP POLICY IF EXISTS "anon_insert_issue_notes" ON issue_notes;
CREATE POLICY "anon_insert_issue_notes" ON issue_notes FOR INSERT
  TO anon WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_issue_notes_issue ON issue_notes(issue_id);

-- ========== EVIDENCE ==========
CREATE TABLE IF NOT EXISTS evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  issue_id uuid REFERENCES issues(id) ON DELETE CASCADE,
  maintenance_id uuid REFERENCES maintenance_records(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  public_url text NOT NULL,
  file_name text DEFAULT '',
  file_type text DEFAULT '',
  file_size bigint DEFAULT 0,
  uploaded_by_name text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE evidence ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_evidence" ON evidence;
CREATE POLICY "select_own_evidence" ON evidence FOR SELECT
  TO authenticated USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "insert_own_evidence" ON evidence;
CREATE POLICY "insert_own_evidence" ON evidence FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "delete_own_evidence" ON evidence;
CREATE POLICY "delete_own_evidence" ON evidence FOR DELETE
  TO authenticated USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "anon_select_evidence" ON evidence;
CREATE POLICY "anon_select_evidence" ON evidence FOR SELECT
  TO anon USING (true);

DROP POLICY IF EXISTS "anon_insert_evidence" ON evidence;
CREATE POLICY "anon_insert_evidence" ON evidence FOR INSERT
  TO anon WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_evidence_owner ON evidence(owner_id);
CREATE INDEX IF NOT EXISTS idx_evidence_issue ON evidence(issue_id);

-- ========== ACTIVITY LOG ==========
CREATE TABLE IF NOT EXISTS activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id uuid NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL,
  description text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_activity" ON activity_log;
CREATE POLICY "select_own_activity" ON activity_log FOR SELECT
  TO authenticated USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "insert_own_activity" ON activity_log;
CREATE POLICY "insert_own_activity" ON activity_log FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "delete_own_activity" ON activity_log;
CREATE POLICY "delete_own_activity" ON activity_log FOR DELETE
  TO authenticated USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "anon_select_activity" ON activity_log;
CREATE POLICY "anon_select_activity" ON activity_log FOR SELECT
  TO anon USING (true);

CREATE INDEX IF NOT EXISTS idx_activity_asset ON activity_log(asset_id);
CREATE INDEX IF NOT EXISTS idx_activity_owner ON activity_log(owner_id);

-- ========== TRIGGERS for auto-updating updated_at ==========
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_assets_updated_at ON assets;
CREATE TRIGGER trg_assets_updated_at BEFORE UPDATE ON assets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trg_issues_updated_at ON issues;
CREATE TRIGGER trg_issues_updated_at BEFORE UPDATE ON issues
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ========== STORAGE BUCKET ==========
INSERT INTO storage.buckets (id, name, public)
VALUES ('evidence', 'evidence', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "evidence_public_read" ON storage.objects;
CREATE POLICY "evidence_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'evidence');

DROP POLICY IF EXISTS "evidence_auth_write" ON storage.objects;
CREATE POLICY "evidence_auth_write" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'evidence');

DROP POLICY IF EXISTS "evidence_anon_write" ON storage.objects;
CREATE POLICY "evidence_anon_write" ON storage.objects
  FOR INSERT TO anon WITH CHECK (bucket_id = 'evidence');

DROP POLICY IF EXISTS "evidence_owner_delete" ON storage.objects;
CREATE POLICY "evidence_owner_delete" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'evidence');

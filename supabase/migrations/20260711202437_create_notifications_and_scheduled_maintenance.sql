/*
# Create notifications and scheduled_maintenance tables

## 1. notifications
Stores in-app notifications for each user (new issues, overdue maintenance,
critical assignments, status changes, etc.).

Columns:
- id (uuid PK)
- owner_id (uuid FK auth.users, default auth.uid())
- title (text)
- description (text)
- type (text): critical_issue | maintenance_overdue | scheduled_due | status_change | general
- is_read (boolean, default false)
- related_asset_id (uuid FK assets, nullable)
- related_issue_id (uuid FK issues, nullable)
- created_at (timestamptz)

## 2. scheduled_maintenance
Tracks planned / recurring / emergency maintenance tasks (separate from the
historical maintenance_records log).

Columns:
- id (uuid PK)
- owner_id (uuid FK auth.users, default auth.uid())
- asset_id (uuid FK assets, nullable)
- type (text): quarterly_inspection | monthly_maintenance | emergency_repair |
  preventive_maintenance | cleaning | annual_service | weekly_check | custom
- title (text) - short maintenance label shown on card
- asset_name (text) - denormalized for display when asset is deleted
- scheduled_date (date)
- technician (text)
- priority (text): low | medium | high | critical
- status (text): upcoming | overdue | completed | cancelled
- notes (text)
- completed_at (timestamptz, nullable)
- created_at (timestamptz)
- updated_at (timestamptz)

## Security
- RLS enabled on both tables, owner-scoped CRUD for authenticated.
- Anon cannot read notifications (private).
*/

-- ===== NOTIFICATIONS =====
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text DEFAULT '',
  type text NOT NULL DEFAULT 'general'
    CHECK (type IN ('critical_issue','maintenance_overdue','scheduled_due','status_change','general')),
  is_read boolean NOT NULL DEFAULT false,
  related_asset_id uuid REFERENCES assets(id) ON DELETE SET NULL,
  related_issue_id uuid REFERENCES issues(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_notifications" ON notifications;
CREATE POLICY "select_own_notifications" ON notifications FOR SELECT
  TO authenticated USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "insert_own_notifications" ON notifications;
CREATE POLICY "insert_own_notifications" ON notifications FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "update_own_notifications" ON notifications;
CREATE POLICY "update_own_notifications" ON notifications FOR UPDATE
  TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "delete_own_notifications" ON notifications;
CREATE POLICY "delete_own_notifications" ON notifications FOR DELETE
  TO authenticated USING (auth.uid() = owner_id);

CREATE INDEX IF NOT EXISTS idx_notifications_owner ON notifications(owner_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(owner_id, is_read);

-- ===== SCHEDULED MAINTENANCE =====
CREATE TABLE IF NOT EXISTS scheduled_maintenance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  asset_id uuid REFERENCES assets(id) ON DELETE SET NULL,
  type text NOT NULL DEFAULT 'custom'
    CHECK (type IN ('quarterly_inspection','monthly_maintenance','emergency_repair',
                    'preventive_maintenance','cleaning','annual_service','weekly_check','custom')),
  title text NOT NULL,
  asset_name text DEFAULT '',
  scheduled_date date NOT NULL,
  technician text DEFAULT '',
  priority text NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low','medium','high','critical')),
  status text NOT NULL DEFAULT 'upcoming'
    CHECK (status IN ('upcoming','overdue','completed','cancelled')),
  notes text DEFAULT '',
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE scheduled_maintenance ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_scheduled" ON scheduled_maintenance;
CREATE POLICY "select_own_scheduled" ON scheduled_maintenance FOR SELECT
  TO authenticated USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "insert_own_scheduled" ON scheduled_maintenance;
CREATE POLICY "insert_own_scheduled" ON scheduled_maintenance FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "update_own_scheduled" ON scheduled_maintenance;
CREATE POLICY "update_own_scheduled" ON scheduled_maintenance FOR UPDATE
  TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "delete_own_scheduled" ON scheduled_maintenance;
CREATE POLICY "delete_own_scheduled" ON scheduled_maintenance FOR DELETE
  TO authenticated USING (auth.uid() = owner_id);

CREATE INDEX IF NOT EXISTS idx_scheduled_owner ON scheduled_maintenance(owner_id);
CREATE INDEX IF NOT EXISTS idx_scheduled_status ON scheduled_maintenance(owner_id, status);

-- Auto-update updated_at
DROP TRIGGER IF EXISTS trg_scheduled_updated_at ON scheduled_maintenance;
CREATE TRIGGER trg_scheduled_updated_at BEFORE UPDATE ON scheduled_maintenance
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

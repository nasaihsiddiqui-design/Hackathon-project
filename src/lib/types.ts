export interface Asset {
  id: string;
  owner_id: string;
  code: string;
  name: string;
  category: string;
  location: string;
  status: 'operational' | 'under_maintenance' | 'decommissioned' | 'lost';
  condition: 'excellent' | 'good' | 'fair' | 'poor';
  serial_number: string;
  purchase_date: string | null;
  value: number;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface Issue {
  id: string;
  asset_id: string;
  owner_id: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: string;
  ai_summary: string;
  reported_by_name: string;
  reported_by_email: string;
  created_at: string;
  updated_at: string;
  asset?: Asset;
}

export interface MaintenanceRecord {
  id: string;
  asset_id: string;
  owner_id: string;
  type: 'preventive' | 'corrective' | 'inspection' | 'upgrade';
  title: string;
  description: string;
  technician: string;
  cost: number;
  performed_at: string;
  next_due_date: string | null;
  created_at: string;
  asset?: Asset;
}

export interface IssueNote {
  id: string;
  issue_id: string;
  author_id: string | null;
  author_name: string;
  note: string;
  is_technician_note: boolean;
  created_at: string;
}

export interface Evidence {
  id: string;
  owner_id: string;
  issue_id: string | null;
  maintenance_id: string | null;
  storage_path: string;
  public_url: string;
  file_name: string;
  file_type: string;
  file_size: number;
  uploaded_by_name: string;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  asset_id: string;
  owner_id: string;
  type: string;
  description: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export type AssetStatus = Asset['status'];
export type IssueStatus = Issue['status'];
export type IssueSeverity = Issue['severity'];
export type MaintenanceType = MaintenanceRecord['type'];

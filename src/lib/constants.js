import { supabase } from './supabase.js';

export function cn(...c) { return c.filter(Boolean).join(' '); }

export function formatDate(d) {
  if (!d) return '—';
  const dt = new Date(d);
  return isNaN(dt) ? '—' : dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(d) {
  if (!d) return '—';
  const dt = new Date(d);
  return isNaN(dt) ? '—' : dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function timeAgo(d) {
  if (!d) return '';
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.floor(diff / 60000), h = Math.floor(diff / 3600000), day = Math.floor(diff / 86400000);
  if (m < 1) return 'just now';
  if (m < 60) return m + 'm ago';
  if (h < 24) return h + 'h ago';
  if (day < 7) return day + 'd ago';
  return formatDate(d);
}

export const ASSET_STATUSES = [
  { value: 'operational', label: 'Operational', color: 'emerald' },
  { value: 'under_maintenance', label: 'Under Maintenance', color: 'amber' },
  { value: 'decommissioned', label: 'Decommissioned', color: 'slate' },
  { value: 'lost', label: 'Lost', color: 'rose' },
];
export const ASSET_CONDITIONS = [
  { value: 'excellent', label: 'Excellent', color: 'emerald' },
  { value: 'good', label: 'Good', color: 'sky' },
  { value: 'fair', label: 'Fair', color: 'amber' },
  { value: 'poor', label: 'Poor', color: 'rose' },
];
export const ISSUE_SEVERITIES = [
  { value: 'low', label: 'Low', color: 'sky' },
  { value: 'medium', label: 'Medium', color: 'amber' },
  { value: 'high', label: 'High', color: 'orange' },
  { value: 'critical', label: 'Critical', color: 'rose' },
];
export const ISSUE_STATUSES = [
  { value: 'open', label: 'Open', color: 'rose' },
  { value: 'in_progress', label: 'In Progress', color: 'amber' },
  { value: 'resolved', label: 'Resolved', color: 'emerald' },
  { value: 'closed', label: 'Closed', color: 'slate' },
];
export const ISSUE_PRIORITIES = [
  { value: 'low', label: 'Low', color: 'sky' },
  { value: 'medium', label: 'Medium', color: 'amber' },
  { value: 'high', label: 'High', color: 'orange' },
  { value: 'critical', label: 'Critical', color: 'rose' },
];
export const SCHEDULED_TYPES = [
  { value: 'quarterly_inspection', label: 'Quarterly Inspection', color: 'sky' },
  { value: 'monthly_maintenance', label: 'Monthly Maintenance', color: 'blue' },
  { value: 'emergency_repair', label: 'Emergency Repair', color: 'rose' },
  { value: 'preventive_maintenance', label: 'Preventive Maintenance', color: 'amber' },
  { value: 'cleaning', label: 'Cleaning', color: 'teal' },
  { value: 'annual_service', label: 'Annual Service', color: 'violet' },
  { value: 'weekly_check', label: 'Weekly Check', color: 'emerald' },
  { value: 'custom', label: 'Custom', color: 'slate' },
];
export const SCHEDULED_STATUSES = [
  { value: 'upcoming', label: 'Upcoming', color: 'sky' },
  { value: 'overdue', label: 'Overdue', color: 'rose' },
  { value: 'completed', label: 'Completed', color: 'emerald' },
  { value: 'cancelled', label: 'Cancelled', color: 'slate' },
];
export const PRIORITY_LEVELS = ISSUE_PRIORITIES;

const getMeta = (arr, val) => arr.find(x => x.value === val) || arr[0];
export const getAssetStatusMeta = (v) => getMeta(ASSET_STATUSES, v);
export const getAssetConditionMeta = (v) => getMeta(ASSET_CONDITIONS, v);
export const getIssueSeverityMeta = (v) => getMeta(ISSUE_SEVERITIES, v);
export const getIssueStatusMeta = (v) => getMeta(ISSUE_STATUSES, v);
export const getIssuePriorityMeta = (v) => getMeta(ISSUE_PRIORITIES, v);
export const getScheduledTypeMeta = (v) => getMeta(SCHEDULED_TYPES, v);
export const getScheduledStatusMeta = (v) => getMeta(SCHEDULED_STATUSES, v);
export const getPriorityMeta = (v) => getMeta(PRIORITY_LEVELS, v);

export async function logActivity(assetId, type, description) {
  await supabase.from('activity_log').insert({ asset_id: assetId, type, description });
}

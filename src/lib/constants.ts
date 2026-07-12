import type { AssetStatus, IssueStatus, IssueSeverity, MaintenanceType } from './types';

export const ASSET_STATUSES: { value: AssetStatus; label: string; color: string }[] = [
  { value: 'operational', label: 'Operational', color: 'emerald' },
  { value: 'under_maintenance', label: 'Under Maintenance', color: 'amber' },
  { value: 'decommissioned', label: 'Decommissioned', color: 'slate' },
  { value: 'lost', label: 'Lost', color: 'rose' },
];

export const ASSET_CONDITIONS: { value: string; label: string; color: string }[] = [
  { value: 'excellent', label: 'Excellent', color: 'emerald' },
  { value: 'good', label: 'Good', color: 'sky' },
  { value: 'fair', label: 'Fair', color: 'amber' },
  { value: 'poor', label: 'Poor', color: 'rose' },
];

export const ISSUE_STATUSES: { value: IssueStatus; label: string; color: string }[] = [
  { value: 'open', label: 'Open', color: 'rose' },
  { value: 'in_progress', label: 'In Progress', color: 'amber' },
  { value: 'resolved', label: 'Resolved', color: 'emerald' },
  { value: 'closed', label: 'Closed', color: 'slate' },
];

export const ISSUE_SEVERITIES: { value: IssueSeverity; label: string; color: string }[] = [
  { value: 'low', label: 'Low', color: 'sky' },
  { value: 'medium', label: 'Medium', color: 'amber' },
  { value: 'high', label: 'High', color: 'orange' },
  { value: 'critical', label: 'Critical', color: 'rose' },
];

export const MAINTENANCE_TYPES: { value: MaintenanceType; label: string; color: string }[] = [
  { value: 'preventive', label: 'Preventive', color: 'sky' },
  { value: 'corrective', label: 'Corrective', color: 'amber' },
  { value: 'inspection', label: 'Inspection', color: 'emerald' },
  { value: 'upgrade', label: 'Upgrade', color: 'violet' },
];

export function getAssetStatusMeta(status: string) {
  return ASSET_STATUSES.find((s) => s.value === status) || ASSET_STATUSES[0];
}

export function getAssetConditionMeta(condition: string) {
  return ASSET_CONDITIONS.find((c) => c.value === condition) || ASSET_CONDITIONS[1];
}

export function getIssueStatusMeta(status: string) {
  return ISSUE_STATUSES.find((s) => s.value === status) || ISSUE_STATUSES[0];
}

export function getIssueSeverityMeta(severity: string) {
  return ISSUE_SEVERITIES.find((s) => s.value === severity) || ISSUE_SEVERITIES[1];
}

export function getMaintenanceTypeMeta(type: string) {
  return MAINTENANCE_TYPES.find((t) => t.value === type) || MAINTENANCE_TYPES[1];
}

export function generateAssetCode(): string {
  const prefix = 'AST';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${code}`;
}

export function formatDate(date: string | null): string {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(date: string): string {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeAgo(date: string): string {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value || 0);
}

export function cn(...classes: (string | false | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

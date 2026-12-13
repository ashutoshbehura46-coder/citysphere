import {
  AlertCircle,
  CheckCircle2,
  Clock,
  HelpCircle,
  PlayCircle,
  XCircle,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { CATEGORIES } from '../data/seedData.js';
import type { IssueCategory, IssueSeverity, IssueStatus } from '../types/citysphere';

const STATUS_STYLES: Record<
  IssueStatus,
  { bg: string; text: string; border: string; Icon: typeof Clock }
> = {
  Submitted: {
    bg: 'bg-indigo-50',
    text: 'text-indigo-800',
    border: 'border-indigo-200',
    Icon: Clock,
  },
  Acknowledged: {
    bg: 'bg-sky-50',
    text: 'text-sky-800',
    border: 'border-sky-200',
    Icon: AlertCircle,
  },
  'In Progress': {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-300',
    Icon: PlayCircle,
  },
  Resolved: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-300',
    Icon: CheckCircle2,
  },
  Rejected: {
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    border: 'border-rose-200',
    Icon: XCircle,
  },
  'Needs More Information': {
    bg: 'bg-violet-50',
    text: 'text-violet-800',
    border: 'border-violet-200',
    Icon: HelpCircle,
  },
};

export function StatusIndicator({ status }: { status: IssueStatus }) {
  const { t } = useSettings();
  const cfg = STATUS_STYLES[status] || STATUS_STYLES.Submitted;
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{t(`status.${status}`, status)}</span>
    </span>
  );
}

export function SeverityIndicator({ severity }: { severity: IssueSeverity }) {
  const tone =
    severity === 'High'
      ? 'text-rose-700 font-semibold'
      : severity === 'Medium'
      ? 'text-amber-700 font-semibold'
      : 'text-teal-700 font-medium';
  return (
    <span className={`text-xs whitespace-nowrap ${tone}`}>
      {severity} severity
    </span>
  );
}

export function getCategoryMeta(categoryId: IssueCategory | string) {
  return (
    CATEGORIES.find((c) => c.id === categoryId) || {
      id: categoryId,
      label: categoryId,
      defaultDepartment: 'Roads & Public Works',
      color: '#475569',
    }
  );
}

export function formatTimestamp(isoString: string) {
  try {
    return new Date(isoString).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
}

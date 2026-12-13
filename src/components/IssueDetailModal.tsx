import { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  Clock,
  Link2,
  MapPin,
  ShieldCheck,
  ThumbsUp,
  X,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import {
  formatTimestamp,
  getCategoryMeta,
  SeverityIndicator,
  StatusIndicator,
} from './StatusIndicator';
import type { CivicIssue, UserRole } from '../types/citysphere';

interface IssueDetailModalProps {
  issue: CivicIssue | null;
  onClose: () => void;
  onSelectRelatedId: (id: string) => void;
  onConfirmIssue: (id: string) => Promise<void>;
  currentRole: UserRole;
  onOpenInAdmin?: (issueId: string) => void;
}

export function IssueDetailModal({
  issue,
  onClose,
  onSelectRelatedId,
  onConfirmIssue,
  currentRole,
  onOpenInAdmin,
}: IssueDetailModalProps) {
  const { t } = useSettings();
  const [confirming, setConfirming] = useState(false);
  const [confirmedOnce, setConfirmedOnce] = useState(false);

  if (!issue) return null;

  const catMeta = getCategoryMeta(issue.category);
  const pb = issue.priorityBreakdown;

  const handleConfirm = async () => {
    if (confirming || confirmedOnce) return;
    setConfirming(true);
    try {
      await onConfirmIssue(issue.id);
      setConfirmedOnce(true);
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Report details for ${issue.id}`}
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="relative flex h-full w-full max-w-2xl flex-col overflow-y-auto bg-white shadow-2xl border-l border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="h-1.5 w-full shrink-0"
          style={{ backgroundColor: catMeta.color }}
        />

        {/* Top Drawer Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {issue.id}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold" style={{ color: catMeta.color }}>
                {t(`cat.${issue.category}`, catMeta.label)}
              </span>
              <span aria-hidden="true">·</span>
              <SeverityIndicator severity={issue.severity} />
            </div>
            <h2 className="font-display text-lg font-semibold text-slate-900 leading-snug">
              {issue.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report details"
            className="rounded-md border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-900 shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 space-y-6 px-6 py-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-3">
              <StatusIndicator status={issue.status} />
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                <Building2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <span>{issue.department}</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleConfirm}
                disabled={confirming || confirmedOnce}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  confirmedOnce
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                }`}
              >
                {confirmedOnce ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="tabular-nums">
                  {confirmedOnce ? 'Confirmed' : 'Confirm Nearby'} ({issue.confirmations})
                </span>
              </button>

              {currentRole === 'admin' && onOpenInAdmin && (
                <button
                  type="button"
                  onClick={() => onOpenInAdmin(issue.id)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800 transition-colors"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Manage in Admin</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Report Description</h3>
            <p className="text-sm leading-relaxed text-slate-700">{issue.description}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs text-slate-600">
              <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
                <MapPin className="h-4 w-4 text-indigo-600 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="font-medium text-slate-800 truncate">{issue.locationLabel}</div>
                  <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {issue.lat.toFixed(5)}, {issue.lng.toFixed(5)}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
                <Clock className="h-4 w-4 text-teal-600 shrink-0" aria-hidden="true" />
                <div>
                  <div className="font-medium text-slate-800">Reported by {issue.reporterName}</div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    {formatTimestamp(issue.createdAt)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {issue.photoUrl && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-900">Photo Evidence</h3>
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                <img
                  src={issue.photoUrl}
                  alt={`Evidence for ${issue.title}`}
                  referrerPolicy="no-referrer"
                  className="h-52 w-full object-cover"
                />
              </div>
            </div>
          )}

          <div className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Advisory Priority Score
                </h3>
                <p className="text-xs text-slate-500">
                  {pb.formulaText} · Suggestion for human review
                </p>
              </div>
              <span className="font-mono text-xl font-bold text-indigo-800 tabular-nums">
                {pb.score}/100
              </span>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-sky-500 to-teal-500 transition-all"
                style={{ width: `${Math.min(100, pb.score)}%` }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              {[
                { label: 'Severity (40%)', val: pb.severityNorm },
                { label: `Nearby (${pb.nearbyCount}) (30%)`, val: pb.nearbyNorm },
                { label: 'Confirmations (20%)', val: pb.confirmationsNorm },
                { label: 'Time Pending (10%)', val: pb.timePendingNorm },
              ].map((item) => (
                <div key={item.label} className="rounded border border-slate-200 bg-white px-2.5 py-2">
                  <div className="text-[11px] text-slate-500">{item.label}</div>
                  <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {item.val}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Possible Duplicates & Nearby Related Reports
              </h3>
              <span className="text-xs text-slate-500">Flagged for review, never auto-merged</span>
            </div>

            {issue.possibleDuplicates.length === 0 ? (
              <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
                No closely located open reports detected within 350m in the past 7 days.
              </p>
            ) : (
              <div className="space-y-2">
                {issue.possibleDuplicates.map((dup) => (
                  <button
                    key={dup.id}
                    type="button"
                    onClick={() => onSelectRelatedId(dup.id)}
                    className="flex w-full items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-left hover:bg-amber-50 transition-colors"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 text-xs">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {dup.id}
                        </span>
                        <span className="text-amber-800 font-medium">{dup.reason}</span>
                      </div>
                      <div className="truncate text-xs text-slate-700">{dup.title}</div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 shrink-0">
                      <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Inspect</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Audit & Status History ({issue.updates.length})
            </h3>
            <ol className="space-y-3 border-l border-indigo-200 ml-2 pl-4">
              {issue.updates.map((upd) => (
                <li key={upd.id} className="relative space-y-1">
                  <span
                    className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-indigo-600"
                    aria-hidden="true"
                  />
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <StatusIndicator status={upd.newStatus} />
                    <span className="text-slate-500">by {upd.updatedBy}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {formatTimestamp(upd.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-700">{upd.note}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

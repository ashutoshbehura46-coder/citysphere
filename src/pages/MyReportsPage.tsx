import { Check, CheckCircle2, Clock, ExternalLink, MapPin, PlusCircle } from 'lucide-react';
import {
  formatTimestamp,
  getCategoryMeta,
  SeverityIndicator,
  StatusIndicator,
} from '../components/StatusIndicator';
import { useSettings } from '../context/SettingsContext';
import { DEMO_ACCOUNTS } from '../data/seedData.js';
import type { CivicIssue, IssueStatus, PageId, UserRole } from '../types/citysphere';

interface MyReportsPageProps {
  issues: CivicIssue[];
  currentRole: UserRole;
  newlyCreatedId: string | null;
  onDismissBanner: () => void;
  onSelectIssue: (issue: CivicIssue) => void;
  onNavigate: (page: PageId) => void;
}

const LIFECYCLE_STAGES: IssueStatus[] = [
  'Submitted',
  'Acknowledged',
  'In Progress',
  'Resolved',
];

function getStageIndex(status: IssueStatus) {
  const idx = LIFECYCLE_STAGES.indexOf(status);
  return idx;
}

export function MyReportsPage({
  issues,
  currentRole,
  newlyCreatedId,
  onDismissBanner,
  onSelectIssue,
  onNavigate,
}: MyReportsPageProps) {
  const { t } = useSettings();
  const citizenReports = issues.filter(
    (issue) => issue.userId === DEMO_ACCOUNTS.citizen.id
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {t('myReports.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Tracking reports submitted by{' '}
            <strong className="text-slate-900">{DEMO_ACCOUNTS.citizen.name}</strong> (
            {DEMO_ACCOUNTS.citizen.ward}).
            {currentRole === 'admin' &&
              ' You are currently viewing in Admin Demo mode; updates you make in Admin Dashboard appear here immediately.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('report')}
          className="inline-flex items-center gap-2 rounded-md bg-indigo-700 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-800 transition-colors"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          <span>{t('myReports.newBtn')}</span>
        </button>
      </div>

      {newlyCreatedId && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>
              Report <strong className="font-mono">{newlyCreatedId}</strong> submitted and
              saved! Switch to <strong>{t('role.admin')}</strong> in the top bar
              to assign a department and update its status.
            </span>
          </div>
          <button
            type="button"
            onClick={onDismissBanner}
            className="text-xs font-semibold text-emerald-800 underline underline-offset-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {citizenReports.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <p className="text-base font-medium text-slate-900">
            No reports submitted yet for {DEMO_ACCOUNTS.citizen.name}.
          </p>
          <p className="text-sm text-slate-600">
            Submit a pothole, waste, drainage, or streetlight issue to track its lifecycle here.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('report')}
            className="inline-flex items-center gap-2 rounded-md bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800"
          >
            {t('home.ctaReport')}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {citizenReports.map((report) => {
            const catMeta = getCategoryMeta(report.category);
            const isHighlighted = newlyCreatedId === report.id;
            const stageIndex = getStageIndex(report.status);
            const isSpecialStatus =
              report.status === 'Rejected' || report.status === 'Needs More Information';

            return (
              <article
                key={report.id}
                className={`overflow-hidden rounded-xl border bg-white ${
                  isHighlighted ? 'border-emerald-400 ring-2 ring-emerald-200' : 'border-slate-200'
                }`}
              >
                <div className="h-1 w-full" style={{ backgroundColor: catMeta.color }} />

                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {report.id}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold" style={{ color: catMeta.color }}>
                          {t(`cat.${report.category}`, catMeta.label)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <SeverityIndicator severity={report.severity} />
                        <span aria-hidden="true">·</span>
                        <span>Dept: {report.department}</span>
                      </div>
                      <h2 className="font-display text-lg font-semibold text-slate-900">
                        {report.title}
                      </h2>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <StatusIndicator status={report.status} />
                      <button
                        type="button"
                        onClick={() => onSelectIssue(report)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <span>Details</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Interactive Visual 4-Stage Progress Stepper */}
                  {!isSpecialStatus && (
                    <div className="rounded-lg border border-slate-100 bg-slate-50 px-4 py-3">
                      <div className="grid grid-cols-4 gap-2">
                        {LIFECYCLE_STAGES.map((stage, idx) => {
                          const completed = stageIndex >= idx;
                          const isCurrent = stageIndex === idx;
                          return (
                            <div key={stage} className="space-y-1.5">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold shrink-0 ${
                                    completed
                                      ? isCurrent
                                        ? 'bg-indigo-700 text-white'
                                        : 'bg-emerald-600 text-white'
                                      : 'bg-slate-200 text-slate-500'
                                  }`}
                                >
                                  {completed && !isCurrent ? (
                                    <Check className="h-3 w-3" />
                                  ) : (
                                    idx + 1
                                  )}
                                </span>
                                <div
                                  className={`h-1 flex-1 rounded-full ${
                                    idx < 3
                                      ? stageIndex > idx
                                        ? 'bg-emerald-500'
                                        : 'bg-slate-200'
                                      : 'bg-transparent'
                                  }`}
                                />
                              </div>
                              <div
                                className={`text-[11px] font-medium leading-tight ${
                                  completed ? 'text-slate-900' : 'text-slate-400'
                                }`}
                              >
                                {t(`status.${stage}`, stage)}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <p className="text-sm text-slate-600 leading-relaxed">
                    {report.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                      <span>{report.locationLabel}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Clock className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                      <span>Created {formatTimestamp(report.createdAt)}</span>
                    </span>
                  </div>

                  {/* Vertical Timeline of Administrator Status Changes & Notes */}
                  <div className="pt-3 border-t border-slate-100">
                    <h3 className="text-xs font-semibold text-slate-700 mb-3">
                      {t('myReports.timelineHeading')} ({report.updates.length})
                    </h3>
                    <ol className="space-y-3 border-l border-indigo-200 ml-2 pl-4">
                      {report.updates.map((upd) => (
                        <li key={upd.id} className="relative space-y-1">
                          <span
                            className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-indigo-600"
                            aria-hidden="true"
                          />
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <StatusIndicator status={upd.newStatus} />
                            <span className="font-medium text-slate-700">{upd.updatedBy}</span>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                              {formatTimestamp(upd.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700">{upd.note}</p>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

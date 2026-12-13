import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Lock,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  formatTimestamp,
  getCategoryMeta,
  SeverityIndicator,
  StatusIndicator,
} from '../components/StatusIndicator';
import { useSettings } from '../context/SettingsContext';
import { CATEGORIES, DEPARTMENTS, STATUSES } from '../data/seedData.js';
import type {
  CivicIssue,
  DemoAccount,
  IssueStatus,
  PageId,
  UserRole,
} from '../types/citysphere';

interface AdminDashboardPageProps {
  issues: CivicIssue[];
  currentRole: UserRole;
  currentAccount: DemoAccount;
  initialSelectedId: string | null;
  onSwitchRole: (role: UserRole) => void;
  onAdminUpdate: (
    id: string,
    updates: { department: string; status: IssueStatus; note: string }
  ) => Promise<CivicIssue>;
  onSelectIssueModal: (issue: CivicIssue) => void;
  onNavigate: (page: PageId) => void;
}

export function AdminDashboardPage({
  issues,
  currentRole,
  currentAccount,
  initialSelectedId,
  onSwitchRole,
  onAdminUpdate,
  onSelectIssueModal,
  onNavigate,
}: AdminDashboardPageProps) {
  const { t } = useSettings();
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const sortedFilteredQueue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...issues]
      .filter((item) => {
        if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
        if (statusFilter !== 'all' && item.status !== statusFilter) return false;
        if (departmentFilter !== 'all' && item.department !== departmentFilter) return false;
        if (
          q &&
          !item.id.toLowerCase().includes(q) &&
          !item.title.toLowerCase().includes(q) &&
          !item.locationLabel.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.priorityScore - a.priorityScore);
  }, [issues, categoryFilter, statusFilter, departmentFilter, searchQuery]);

  const [activeId, setActiveId] = useState<string | null>(
    initialSelectedId || (sortedFilteredQueue[0]?.id ?? null)
  );

  useEffect(() => {
    if (initialSelectedId) {
      setActiveId(initialSelectedId);
    }
  }, [initialSelectedId]);

  const selectedReport =
    issues.find((i) => i.id === activeId) || sortedFilteredQueue[0] || null;

  const [draftDepartment, setDraftDepartment] = useState<string>(
    selectedReport?.department || DEPARTMENTS[0].name
  );
  const [draftStatus, setDraftStatus] = useState<IssueStatus>(
    selectedReport?.status || 'Acknowledged'
  );
  const [draftNote, setDraftNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (selectedReport) {
      setDraftDepartment(selectedReport.department);
      setDraftStatus(selectedReport.status);
      setDraftNote('');
      setErrorMsg(null);
    }
  }, [selectedReport?.id]);

  const kpis = useMemo(() => {
    const total = issues.length;
    const pendingReview = issues.filter(
      (i) => i.status === 'Submitted' || i.status === 'Needs More Information'
    ).length;
    const highPriority = issues.filter(
      (i) =>
        (i.priorityScore >= 60 || i.severity === 'High') &&
        i.status !== 'Resolved' &&
        i.status !== 'Rejected'
    ).length;
    const resolved = issues.filter((i) => i.status === 'Resolved').length;
    return { total, pendingReview, highPriority, resolved };
  }, [issues]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setSaving(true);
    try {
      const updated = await onAdminUpdate(selectedReport.id, {
        department: draftDepartment,
        status: draftStatus,
        note: draftNote,
      });
      setDraftNote('');
      setSuccessMsg(
        `Updated ${updated.id} to "${updated.status}" (${updated.department}). Citizen view now reflects this entry.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save admin update.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAction = async (quickStatus: IssueStatus, defaultNote: string) => {
    if (!selectedReport || currentRole !== 'admin') return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setSaving(true);
    try {
      const updated = await onAdminUpdate(selectedReport.id, {
        department: draftDepartment,
        status: quickStatus,
        note: draftNote.trim() || defaultNote,
      });
      setDraftStatus(quickStatus);
      setDraftNote('');
      setSuccessMsg(
        `Quick updated ${updated.id} to "${updated.status}" (${updated.department}).`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save admin update.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {t('admin.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{t('admin.subtitle')}</p>
        </div>

        <div className="text-xs text-slate-500">
          Priority formula: <span className="font-mono">0.40×Sev + 0.30×Nearby + 0.20×Conf + 0.10×Wait</span> (Advisory)
        </div>
      </div>

      {/* Role-Based Authorization Guard */}
      {currentRole !== 'admin' && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-300 bg-amber-50 px-5 py-4"
        >
          <div className="flex items-start gap-3">
            <Lock className="h-5 w-5 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5">
              <div className="text-sm font-semibold text-amber-950">
                Administrator Role Required for Modifications
              </div>
              <p className="text-xs text-amber-900">
                You are currently signed in as <strong>{currentAccount.badgeLabel}</strong>. Per CitySphere’s role-based access control, citizen accounts can inspect the queue but cannot modify department assignments or statuses.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSwitchRole('admin')}
            className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 shrink-0"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>{t('role.admin')}</span>
          </button>
        </div>
      )}

      {/* Colorful KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: t('admin.kpiTotal'),
            value: kpis.total,
            sub: 'All categories',
            bar: 'from-indigo-600 to-blue-500',
          },
          {
            label: t('admin.kpiPending'),
            value: kpis.pendingReview,
            sub: 'Submitted or needs info',
            bar: 'from-amber-500 to-orange-500',
          },
          {
            label: t('admin.kpiHigh'),
            value: kpis.highPriority,
            sub: 'Advisory score ≥ 60 or High',
            bar: 'from-rose-600 to-pink-500',
          },
          {
            label: t('admin.kpiResolved'),
            value: kpis.resolved,
            sub: 'Closed with audit note',
            bar: 'from-emerald-600 to-teal-500',
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white"
          >
            <div className={`h-1 w-full bg-gradient-to-r ${kpi.bar}`} />
            <div className="px-5 py-4">
              <div className="text-xs font-medium text-slate-500">{kpi.label}</div>
              <div className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
                {kpi.value}
              </div>
              <div className="mt-0.5 text-xs text-slate-500">{kpi.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter queue by ID, title, or location..."
            className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-700 focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter queue by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
        >
          <option value="all">{t('map.allCategories')}</option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {t(`cat.${c.id}`, c.label)}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter queue by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
        >
          <option value="all">{t('map.allStatuses')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`status.${s}`, s)}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter queue by department"
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
        >
          <option value="all">All Departments</option>
          {DEPARTMENTS.map((d) => (
            <option key={d.id} value={d.name}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Priority-Sorted Queue ({sortedFilteredQueue.length})
            </h2>
            <span className="text-xs text-slate-500">Select a row to assign or update</span>
          </div>

          {sortedFilteredQueue.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-600">
              No reports match the selected queue filters.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[620px] overflow-y-auto">
              {sortedFilteredQueue.map((item) => {
                const catMeta = getCategoryMeta(item.category);
                const isSelected = selectedReport?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveId(item.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors hover:bg-slate-50 ${
                      isSelected ? 'bg-indigo-50/75' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {item.id}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold" style={{ color: catMeta.color }}>
                            {t(`cat.${item.category}`, catMeta.label)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <SeverityIndicator severity={item.severity} />
                          <span aria-hidden="true">·</span>
                          <span>{item.department}</span>
                        </div>
                        <div className="text-sm font-medium text-slate-900 line-clamp-1">
                          {item.title}
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <StatusIndicator status={item.status} />
                        <span className="font-mono text-xs font-semibold text-indigo-800 tabular-nums">
                          Advisory Priority: {item.priorityScore}
                        </span>
                      </div>
                    </div>

                    {item.possibleDuplicates.length > 0 && (
                      <div className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-800">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          Possible duplicate of {item.possibleDuplicates[0].id} (
                          {item.possibleDuplicates[0].distanceMeters}m away)
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Action Panel */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          {!selectedReport ? (
            <p className="text-sm text-slate-600">Select a report from the queue to review and update.</p>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {selectedReport.id}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Reporter: {selectedReport.reporterName}</span>
                  </div>
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    {selectedReport.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectIssueModal(selectedReport)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0"
                >
                  <span>Full Evidence</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>

              <p className="text-xs leading-relaxed text-slate-600">
                {selectedReport.description}
              </p>

              <div className="rounded-lg border border-indigo-200 bg-indigo-50/40 px-3.5 py-2.5 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">Advisory Priority Score</span>
                  <span className="font-mono font-bold text-indigo-900 tabular-nums">
                    {selectedReport.priorityScore}/100
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-teal-500"
                    style={{ width: `${Math.min(100, selectedReport.priorityScore)}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-500">
                  Severity {selectedReport.priorityBreakdown.severityNorm} · Nearby (
                  {selectedReport.priorityBreakdown.nearbyCount}) · Confirmations{' '}
                  {selectedReport.confirmations}
                </div>
              </div>

              {/* 1-Click Quick Status Buttons for Fast Demo */}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-700">
                  {t('admin.quickActions')}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={currentRole !== 'admin' || saving}
                    onClick={() =>
                      handleQuickAction(
                        'Acknowledged',
                        `Acknowledged and routed to ${draftDepartment} for inspection.`
                      )
                    }
                    className="rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 disabled:opacity-45 transition-colors"
                  >
                    {t('status.Acknowledged')}
                  </button>
                  <button
                    type="button"
                    disabled={currentRole !== 'admin' || saving}
                    onClick={() =>
                      handleQuickAction(
                        'In Progress',
                        `Field team from ${draftDepartment} dispatched to site.`
                      )
                    }
                    className="rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-45 transition-colors"
                  >
                    {t('status.In Progress')}
                  </button>
                  <button
                    type="button"
                    disabled={currentRole !== 'admin' || saving}
                    onClick={() =>
                      handleQuickAction(
                        'Resolved',
                        `Issue resolved and verified on site by ${draftDepartment}.`
                      )
                    }
                    className="rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-45 transition-colors"
                  >
                    {t('status.Resolved')}
                  </button>
                </div>
              </div>

              {successMsg && (
                <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
                    <span>{successMsg}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('my-reports')}
                    className="font-semibold text-emerald-800 underline underline-offset-2"
                  >
                    Verify in Citizen My Reports →
                  </button>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                >
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSave} className="space-y-4 pt-2 border-t border-slate-100">
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-dept"
                    className="block text-xs font-semibold text-slate-800"
                  >
                    {t('admin.assignDept')}
                  </label>
                  <select
                    id="admin-dept"
                    disabled={currentRole !== 'admin'}
                    value={draftDepartment}
                    onChange={(e) => setDraftDepartment(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-500"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept.id} value={dept.name}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-status"
                    className="block text-xs font-semibold text-slate-800"
                  >
                    {t('admin.updateStatus')}
                  </label>
                  <select
                    id="admin-status"
                    disabled={currentRole !== 'admin'}
                    value={draftStatus}
                    onChange={(e) => setDraftStatus(e.target.value as IssueStatus)}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-500"
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {t(`status.${st}`, st)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-note"
                    className="block text-xs font-semibold text-slate-800"
                  >
                    {t('admin.auditNote')}
                  </label>
                  <textarea
                    id="admin-note"
                    rows={3}
                    disabled={currentRole !== 'admin'}
                    value={draftNote}
                    onChange={(e) => setDraftNote(e.target.value)}
                    placeholder="Add crew dispatch details, inspection findings, or reason for status change..."
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 disabled:bg-slate-100"
                  />
                </div>

                <button
                  type="submit"
                  disabled={currentRole !== 'admin' || saving}
                  className="w-full rounded-md bg-gradient-to-r from-teal-700 to-indigo-700 px-4 py-2.5 text-sm font-semibold text-white hover:from-teal-800 hover:to-indigo-800 disabled:opacity-50 transition-all min-h-[44px]"
                >
                  {saving ? 'Saving Update...' : t('admin.saveBtn')}
                </button>
              </form>

              <div className="pt-3 border-t border-slate-100 space-y-2">
                <h3 className="text-xs font-semibold text-slate-700">
                  Recent Audit Entries ({selectedReport.updates.length})
                </h3>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {[...selectedReport.updates].reverse().map((upd) => (
                    <div
                      key={upd.id}
                      className="rounded border border-slate-100 bg-slate-50 px-3 py-2 text-xs space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-800">
                          {t(`status.${upd.newStatus}`, upd.newStatus)}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {formatTimestamp(upd.createdAt)}
                        </span>
                      </div>
                      <p className="text-slate-600">{upd.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

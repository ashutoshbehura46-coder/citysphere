import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Crosshair, MapPin, Search } from 'lucide-react';
import { CityMap } from '../components/CityMap';
import {
  formatTimestamp,
  getCategoryMeta,
  SeverityIndicator,
  StatusIndicator,
} from '../components/StatusIndicator';
import { useSettings } from '../context/SettingsContext';
import { CATEGORIES, STATUSES } from '../data/seedData.js';
import type { CivicIssue, HotspotCluster } from '../types/citysphere';

interface CityMapPageProps {
  issues: CivicIssue[];
  hotspots: HotspotCluster[];
  selectedIssueId: string | null;
  initialCategoryFilter?: string;
  onSelectIssue: (issue: CivicIssue) => void;
}

export function CityMapPage({
  issues,
  hotspots,
  selectedIssueId,
  initialCategoryFilter = 'all',
  onSelectIssue,
}: CityMapPageProps) {
  const { t } = useSettings();
  const [categoryFilter, setCategoryFilter] = useState<string>(initialCategoryFilter);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showHotspots, setShowHotspots] = useState(true);
  const [focusCenter, setFocusCenter] = useState<{ lat: number; lng: number; zoom?: number } | null>(
    null
  );

  useEffect(() => {
    setCategoryFilter(initialCategoryFilter);
  }, [initialCategoryFilter]);

  const filteredIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return issues.filter((issue) => {
      if (categoryFilter !== 'all' && issue.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && issue.status !== statusFilter) return false;
      if (
        q &&
        !issue.id.toLowerCase().includes(q) &&
        !issue.title.toLowerCase().includes(q) &&
        !issue.locationLabel.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [issues, categoryFilter, statusFilter, searchQuery]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 space-y-5">
      {/* Page Header & Filter Toolbar */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              {t('map.title')}
            </h1>
            <p className="text-sm text-slate-600">{t('map.subtitle')}</p>
          </div>
          <label className="inline-flex items-center gap-2 rounded-md border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900 cursor-pointer">
            <input
              type="checkbox"
              checked={showHotspots}
              onChange={(e) => setShowHotspots(e.target.checked)}
              className="rounded border-teal-300 text-teal-700 focus:ring-teal-700"
            />
            <span>
              {t('map.showHotspots')} ({hotspots.length})
            </span>
          </label>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('map.searchPlaceholder')}
              className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-700 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-700 focus:outline-none"
          >
            <option value="all">
              {t('map.allCategories')} ({issues.length})
            </option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {t(`cat.${c.id}`, c.label)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-700 focus:outline-none"
          >
            <option value="all">{t('map.allStatuses')}</option>
            {STATUSES.map((st) => (
              <option key={st} value={st}>
                {t(`status.${st}`, st)}
              </option>
            ))}
          </select>

          {(categoryFilter !== 'all' || statusFilter !== 'all' || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('all');
                setStatusFilter('all');
                setSearchQuery('');
              }}
              className="text-xs font-semibold text-indigo-700 hover:text-indigo-900"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Side-by-Side Map + Synchronized Report List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-3">
          <CityMap
            mode="view"
            issues={filteredIssues}
            hotspots={showHotspots ? hotspots : []}
            selectedIssueId={selectedIssueId}
            focusCenter={focusCenter}
            onSelectIssue={onSelectIssue}
            heightClass="h-[520px]"
          />

          {/* Interactive Clickable Category Legend */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
            <span className="font-semibold text-slate-800 mr-1">Filter by pin color:</span>
            {CATEGORIES.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(active ? 'all' : cat.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                    aria-hidden="true"
                  />
                  <span>{t(`cat.${cat.id}`, cat.label)}</span>
                </button>
              );
            })}
            <span className="inline-flex items-center gap-1.5 px-1.5 text-emerald-700 font-medium">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" aria-hidden="true" />
              <span>{t('status.Resolved')}</span>
            </span>
          </div>
        </div>

        {/* Report List Column */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Filtered Reports ({filteredIssues.length})
            </h2>
            <span className="text-xs text-slate-500">Click row or focus pin</span>
          </div>

          {filteredIssues.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-medium text-slate-800">
                No civic reports match the current filters.
              </p>
              <p className="text-xs text-slate-500">
                Try clearing your category, status, or search filter.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
              {filteredIssues.map((issue) => {
                const catMeta = getCategoryMeta(issue.category);
                const isSelected = selectedIssueId === issue.id;
                return (
                  <div
                    key={issue.id}
                    className={`px-4 py-3.5 transition-colors hover:bg-slate-50 ${
                      isSelected ? 'bg-indigo-50/70' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectIssue(issue)}
                        className="min-w-0 flex-1 text-left space-y-1"
                      >
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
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
                        <div className="font-medium text-sm text-slate-900 line-clamp-1">
                          {issue.title}
                        </div>
                      </button>

                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <StatusIndicator status={issue.status} />
                        <button
                          type="button"
                          onClick={() =>
                            setFocusCenter({ lat: issue.lat, lng: issue.lng, zoom: 16 })
                          }
                          title="Center map on this report"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-700 hover:text-indigo-900"
                        >
                          <Crosshair className="h-3 w-3" aria-hidden="true" />
                          <span>Zoom Pin</span>
                        </button>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">{issue.locationLabel}</span>
                      </span>
                      <span className="font-mono tabular-nums shrink-0">
                        Priority {issue.priorityScore} · {formatTimestamp(issue.createdAt)}
                      </span>
                    </div>

                    {issue.possibleDuplicates.length > 0 && (
                      <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-amber-800">
                        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>
                          {issue.possibleDuplicates.length} nearby related report(s) flagged
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

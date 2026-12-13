import { useMemo, useState } from 'react';
import { AlertCircle, Crosshair, ExternalLink, Layers, MapPin } from 'lucide-react';
import { CityMap } from '../components/CityMap';
import {
  formatTimestamp,
  getCategoryMeta,
  SeverityIndicator,
  StatusIndicator,
} from '../components/StatusIndicator';
import { useSettings } from '../context/SettingsContext';
import { detectHotspots } from '../services/api.js';
import type { CivicIssue, HotspotCluster } from '../types/citysphere';

interface EnvironmentPageProps {
  issues: CivicIssue[];
  onSelectIssue: (issue: CivicIssue) => void;
}

const ENV_CATEGORIES = ['waste', 'drainage', 'waterlogging'];

export function EnvironmentPage({ issues, onSelectIssue }: EnvironmentPageProps) {
  const { t } = useSettings();
  const [selectedEnvFilter, setSelectedEnvFilter] = useState<'all' | 'waste' | 'drainage' | 'waterlogging'>('all');
  const [focusCenter, setFocusCenter] = useState<{ lat: number; lng: number; zoom?: number } | null>(
    null
  );

  const envIssues = useMemo(() => {
    return issues.filter((item) => {
      if (!ENV_CATEGORIES.includes(item.category)) return false;
      if (selectedEnvFilter !== 'all' && item.category !== selectedEnvFilter) return false;
      return true;
    });
  }, [issues, selectedEnvFilter]);

  const envHotspots: HotspotCluster[] = useMemo(
    () =>
      detectHotspots(
        issues,
        selectedEnvFilter === 'all' ? ENV_CATEGORIES : [selectedEnvFilter]
      ),
    [issues, selectedEnvFilter]
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {t('env.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Filtered sanitation, drainage, and waterlogging reports grouped by spatial proximity to help administrators review recurring local issues.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1">
          {[
            { id: 'all', label: 'All Environmental' },
            { id: 'waste', label: t('cat.waste') },
            { id: 'drainage', label: t('cat.drainage') },
            { id: 'waterlogging', label: t('cat.waterlogging') },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                setSelectedEnvFilter(tab.id as 'all' | 'waste' | 'drainage' | 'waterlogging')
              }
              className={`rounded px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                selectedEnvFilter === tab.id
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Suggested Hotspot Clusters */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900">
            {t('env.hotspotsHeading')} ({envHotspots.length})
          </h2>
          <span className="text-xs text-slate-500">
            Grouped within 450m radius · Advisory clusters only
          </span>
        </div>

        {envHotspots.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-5 text-xs text-slate-600">
            No multi-report clusters detected for the selected filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {envHotspots.map((hs) => (
              <div
                key={hs.id}
                className="rounded-xl border border-teal-200 bg-gradient-to-br from-teal-50/70 to-emerald-50/40 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-900">
                      <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{hs.title}</span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {hs.reportCount} related reports ({hs.openCount} active) within{' '}
                      {hs.radiusMeters}m
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setFocusCenter({ lat: hs.center.lat, lng: hs.center.lng, zoom: 16 })
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-teal-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-teal-900 hover:bg-teal-50 shrink-0"
                  >
                    <Crosshair className="h-3 w-3" aria-hidden="true" />
                    <span>Focus Cluster</span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  {hs.issues.map((issue) => (
                    <button
                      key={issue.id}
                      type="button"
                      onClick={() => onSelectIssue(issue)}
                      className="flex w-full items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-left text-xs hover:border-teal-300 hover:bg-slate-50 transition-colors"
                    >
                      <div className="min-w-0 truncate">
                        <span className="font-mono font-semibold text-slate-900 mr-2">
                          {issue.id}
                        </span>
                        <span className="text-slate-700">{issue.title}</span>
                      </div>
                      <StatusIndicator status={issue.status} />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <CityMap
            mode="view"
            issues={envIssues}
            hotspots={envHotspots}
            focusCenter={focusCenter}
            onSelectIssue={onSelectIssue}
            heightClass="h-[460px]"
          />
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Environmental Reports ({envIssues.length})
            </h2>
            <span className="text-xs text-slate-500">Waste · Drainage · Waterlogging</span>
          </div>

          <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
            {envIssues.map((issue) => {
              const catMeta = getCategoryMeta(issue.category);
              return (
                <div key={issue.id} className="p-4 space-y-2 hover:bg-slate-50">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-slate-900">{issue.id}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold" style={{ color: catMeta.color }}>
                          {t(`cat.${issue.category}`, catMeta.label)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <SeverityIndicator severity={issue.severity} />
                      </div>
                      <div className="text-sm font-medium text-slate-900">{issue.title}</div>
                    </div>
                    <StatusIndicator status={issue.status} />
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                      <span>{issue.locationLabel}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectIssue(issue)}
                      className="inline-flex items-center gap-1 font-semibold text-teal-800 hover:text-teal-950"
                    >
                      <span>Inspect</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>

                  {issue.possibleDuplicates.length > 0 && (
                    <div className="inline-flex items-center gap-1 text-[11px] text-amber-800">
                      <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>
                        Part of local cluster ({issue.possibleDuplicates.length} nearby related) ·{' '}
                        {formatTimestamp(issue.createdAt)}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

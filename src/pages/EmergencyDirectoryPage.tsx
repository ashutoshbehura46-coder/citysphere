import { useMemo, useState } from 'react';
import { AlertCircle, CalendarCheck2, MapPin, Phone, Search } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import type { EmergencyResource } from '../types/citysphere';

interface EmergencyDirectoryPageProps {
  resources: EmergencyResource[];
}

export function EmergencyDirectoryPage({ resources }: EmergencyDirectoryPageProps) {
  const { t } = useSettings();
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const resourceTypes = useMemo(
    () => Array.from(new Set(resources.map((r) => r.resourceType))),
    [resources]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return resources.filter((res) => {
      if (typeFilter !== 'all' && res.resourceType !== typeFilter) return false;
      if (
        q &&
        !res.name.toLowerCase().includes(q) &&
        !res.address.toLowerCase().includes(q) &&
        !res.resourceType.toLowerCase().includes(q) &&
        !res.phone.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [resources, searchQuery, typeFilter]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {t('emergency.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Searchable civic directory of sample Bhubaneswar hospitals, fire stations, and emergency helplines with last-verified dates.
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500">
          Sample Directory Records · Pilot City Reference
        </span>
      </div>

      {/* Explicit Non-Dispatch Disclaimer */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3.5 text-sm text-rose-950"
      >
        <AlertCircle className="h-5 w-5 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-0.5">
          <div className="font-semibold">{t('emergency.disclaimerTitle')}</div>
          <p className="text-xs leading-relaxed text-rose-900">
            {t('emergency.disclaimerBody')}
          </p>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search hospital, fire station, helpline, or area..."
            className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setTypeFilter('all')}
            className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
              typeFilter === 'all'
                ? 'bg-rose-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All ({resources.length})
          </button>
          {resourceTypes.map((rt) => (
            <button
              key={rt}
              type="button"
              onClick={() => setTypeFilter(rt)}
              className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                typeFilter === rt
                  ? 'bg-rose-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {rt}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          No emergency resources match your search query.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((res) => (
            <article
              key={res.id}
              className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <div className="h-1 w-full bg-gradient-to-r from-rose-600 to-amber-500" />
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-rose-700">{res.resourceType}</span>
                    <span>Sample Verified Record</span>
                  </div>

                  <h2 className="font-display text-base font-semibold text-slate-900">
                    {res.name}
                  </h2>

                  <p className="text-xs font-medium text-slate-700">{res.availability}</p>

                  <div className="flex items-start gap-2 text-xs text-slate-600 pt-1">
                    <MapPin className="h-3.5 w-3.5 text-rose-500 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{res.address}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <a
                    href={`tel:${res.phone.replace(/[^0-9+]/g, '')}`}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 font-mono text-sm font-bold text-rose-900 hover:bg-rose-100 transition-colors tabular-nums"
                  >
                    <Phone className="h-4 w-4 text-rose-700" aria-hidden="true" />
                    <span>{res.phone}</span>
                  </a>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <CalendarCheck2 className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                      <span>Last Verified: {res.lastVerified}</span>
                    </span>
                    <span className="font-mono">{res.id}</span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

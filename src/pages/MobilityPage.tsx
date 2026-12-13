import { useState } from 'react';
import { Clock, Crosshair, MapPin, Navigation } from 'lucide-react';
import { CityMap } from '../components/CityMap';
import { useSettings } from '../context/SettingsContext';
import type { MobilityAlert } from '../types/citysphere';

interface MobilityPageProps {
  alerts: MobilityAlert[];
}

export function MobilityPage({ alerts }: MobilityPageProps) {
  const { t } = useSettings();
  const [focusCenter, setFocusCenter] = useState<{ lat: number; lng: number; zoom?: number } | null>(
    null
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {t('mobility.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Planned lane closures, utility trench advisories, and transit stop diversions across Bhubaneswar corridors.
          </p>
        </div>
        <span className="rounded-md border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
          {t('mobility.badge')}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-2">
          <CityMap
            mode="view"
            mobilityAlerts={alerts}
            focusCenter={focusCenter}
            heightClass="h-[460px]"
          />
          <p className="text-xs text-slate-500">
            Amber markers indicate sample corridor advisories. Click “Focus” on any alert card to center the map.
          </p>
        </div>

        <div className="lg:col-span-5 space-y-3">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white transition-all hover:border-amber-300"
            >
              <div className="h-1 w-full bg-gradient-to-r from-amber-500 to-orange-500" />
              <div className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-800">{alert.id}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-amber-800">{alert.alertType}</span>
                      <span aria-hidden="true">·</span>
                      <span>Sample Data</span>
                    </div>
                    <h2 className="font-display text-sm font-semibold text-slate-900">
                      {alert.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setFocusCenter({ lat: alert.lat, lng: alert.lng, zoom: 15 })
                    }
                    className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 shrink-0"
                  >
                    <Crosshair className="h-3 w-3" aria-hidden="true" />
                    <span>Focus</span>
                  </button>
                </div>

                <p className="text-xs leading-relaxed text-slate-600">{alert.description}</p>

                <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Navigation className="h-3 w-3 text-amber-600" aria-hidden="true" />
                    <span>{alert.corridor}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3 text-slate-400" aria-hidden="true" />
                    <span>{alert.timeWindow}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <MapPin className="h-3 w-3 text-slate-400" aria-hidden="true" />
                    <span>
                      {alert.lat.toFixed(4)}, {alert.lng.toFixed(4)}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

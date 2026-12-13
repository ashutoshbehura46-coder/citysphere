import { Check, Globe, Map as MapIcon, RotateCcw, ShieldCheck, User, X } from 'lucide-react';
import { useSettings, type MapModePreference } from '../context/SettingsContext';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import type { UserRole } from '../types/citysphere';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  currentRole: UserRole;
  onSwitchRole: (role: UserRole) => void;
  onResetDemo: () => void;
}

export function SettingsModal({
  open,
  onClose,
  currentRole,
  onSwitchRole,
  onResetDemo,
}: SettingsModalProps) {
  const { language, setLanguage, defaultMapMode, setDefaultMapMode, t } = useSettings();

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('settings.title')}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with vibrant civic gradient strip */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-gradient-to-r from-indigo-900 via-blue-800 to-teal-700 px-6 py-4 text-white">
          <div>
            <h2 className="font-display text-lg font-bold">{t('settings.title')}</h2>
            <p className="mt-0.5 text-xs text-sky-100">{t('settings.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('settings.close')}
            className="rounded-md bg-white/15 p-1.5 text-white hover:bg-white/25 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[78vh] overflow-y-auto p-6 space-y-6">
          {/* Multi-Language Selector */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-indigo-700" aria-hidden="true" />
              <h3 className="font-display text-sm font-semibold text-slate-900">
                {t('settings.languageHeading')}
              </h3>
            </div>
            <p className="text-xs text-slate-600">{t('settings.languageDesc')}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const active = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setLanguage(lang.code)}
                    className={`relative flex flex-col items-start rounded-lg border p-3.5 text-left transition-all ${
                      active
                        ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className="font-display text-base font-bold"
                        style={{ color: active ? lang.accentColor : '#0f172a' }}
                      >
                        {lang.nativeName}
                      </span>
                      {active && (
                        <span
                          className="flex h-5 w-5 items-center justify-center rounded-full text-white"
                          style={{ backgroundColor: lang.accentColor }}
                        >
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <span className="mt-0.5 text-xs font-medium text-slate-700">
                      {lang.englishName}
                    </span>
                    <span className="mt-1 text-[11px] text-slate-500">{lang.regionNote}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Default Map Preference */}
          <section className="space-y-2.5 pt-4 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <MapIcon className="h-4 w-4 text-teal-700" aria-hidden="true" />
              <h3 className="font-display text-sm font-semibold text-slate-900">
                {t('settings.mapHeading')}
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(
                [
                  { id: 'tiles', label: t('settings.mapTiles') },
                  { id: 'grid', label: t('settings.mapGrid') },
                ] as { id: MapModePreference; label: string }[]
              ).map((opt) => {
                const active = defaultMapMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDefaultMapMode(opt.id)}
                    className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {active && <Check className="h-4 w-4 text-teal-700 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Demo Session Controls */}
          <section className="space-y-2.5 pt-4 border-t border-slate-100">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              {t('settings.demoHeading')}
            </h3>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onSwitchRole('citizen')}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium ${
                  currentRole === 'citizen'
                    ? 'border-indigo-700 bg-indigo-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <User className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('role.citizen')}</span>
              </button>
              <button
                type="button"
                onClick={() => onSwitchRole('admin')}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium ${
                  currentRole === 'admin'
                    ? 'border-teal-700 bg-teal-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('role.admin')}</span>
              </button>
              <button
                type="button"
                onClick={onResetDemo}
                className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 hover:bg-rose-100"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('nav.resetDemo')}</span>
              </button>
            </div>
          </section>
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-indigo-700 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-800 transition-colors"
          >
            {t('settings.close')}
          </button>
        </div>
      </div>
    </div>
  );
}

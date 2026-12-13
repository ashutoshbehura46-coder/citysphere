import { useState } from 'react';
import { Globe, Menu, RotateCcw, ShieldCheck, User, X } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import type { DemoAccount, PageId, UserRole } from '../types/citysphere';

interface NavbarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  currentRole: UserRole;
  currentAccount: DemoAccount;
  onSwitchRole: (role: UserRole) => void;
  onResetDemo: () => void;
  onOpenSettings: () => void;
  resetNotice: string | null;
}

const NAV_ITEMS: { id: PageId; labelKey: string; accentClass: string }[] = [
  { id: 'home', labelKey: 'nav.home', accentClass: 'bg-indigo-700 text-white' },
  { id: 'report', labelKey: 'nav.report', accentClass: 'bg-sky-700 text-white' },
  { id: 'map', labelKey: 'nav.map', accentClass: 'bg-teal-700 text-white' },
  { id: 'my-reports', labelKey: 'nav.myReports', accentClass: 'bg-violet-700 text-white' },
  { id: 'admin', labelKey: 'nav.admin', accentClass: 'bg-blue-800 text-white' },
  { id: 'mobility', labelKey: 'nav.mobility', accentClass: 'bg-amber-600 text-white' },
  { id: 'environment', labelKey: 'nav.environment', accentClass: 'bg-emerald-700 text-white' },
  { id: 'emergency', labelKey: 'nav.emergency', accentClass: 'bg-rose-700 text-white' },
  { id: 'weather-solar', labelKey: 'nav.weatherSolar', accentClass: 'bg-emerald-800 text-white' },
];

export function Navbar({
  activePage,
  onNavigate,
  currentRole,
  onSwitchRole,
  onResetDemo,
  onOpenSettings,
  resetNotice,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { language, t } = useSettings();
  const activeLangMeta =
    SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0];

  const handleNav = (page: PageId) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  return (
    <div className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-2xs">
      {/* Subtle Civic Spectrum Accent Line */}
      <div className="h-1 w-full bg-gradient-to-r from-indigo-600 via-teal-500 to-amber-500" />

      <header className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-lg font-bold tracking-tight bg-gradient-to-r from-indigo-800 via-sky-700 to-teal-700 bg-clip-text text-transparent whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 rounded"
        >
          CitySphere
        </button>

        {/* Primary Desktop Navigation */}
        <nav
          aria-label="Primary sections"
          className="hidden xl:flex items-center gap-1 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`px-2.5 py-1.5 text-[13px] font-medium rounded-md transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 ${
                  isActive
                    ? `${item.accentClass} shadow-xs`
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {item.id === 'weather-solar' ? 'Weather & Solar' : t(item.labelKey)}
              </button>
            );
          })}
        </nav>

        {/* Role Switcher, Settings & Reset Demo Controls */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Switch demo role"
            className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 p-0.5"
          >
            <button
              type="button"
              onClick={() => onSwitchRole('citizen')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                currentRole === 'citizen'
                  ? 'bg-indigo-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('role.citizen')}</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchRole('admin')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                currentRole === 'admin'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('role.admin')}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            title={t('settings.title')}
            className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('nav.settings')}</span>
            <span className="text-indigo-600 font-normal">({activeLangMeta.nativeName})</span>
          </button>

          <button
            type="button"
            onClick={onResetDemo}
            title={t('nav.resetDemo')}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('nav.resetDemo')}</span>
          </button>
        </div>

        {/* Mobile Actions */}
        <div className="flex xl:hidden items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t('nav.settings')}
            className="md:hidden inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-2 text-xs font-semibold text-indigo-800 min-h-[40px]"
          >
            <Globe className="h-4 w-4" aria-hidden="true" />
            <span>{activeLangMeta.nativeName}</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
            className="inline-flex items-center justify-center rounded-md border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 min-h-[40px] min-w-[40px]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Tablet Secondary Nav Strip (md to xl) */}
      <div className="hidden md:flex xl:hidden border-t border-slate-100 bg-slate-50/80 px-6 py-1.5 gap-1 overflow-x-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? item.accentClass
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
            >
              {item.id === 'weather-solar' ? 'Weather & Solar' : t(item.labelKey)}
            </button>
          );
        })}
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-3">
          <div className="grid grid-cols-2 gap-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`px-3 py-2 text-left text-sm font-medium rounded-md min-h-[44px] ${
                    isActive
                      ? item.accentClass
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.id === 'weather-solar' ? 'Weather & Solar' : t(item.labelKey)}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onSwitchRole('citizen');
                  setMobileMenuOpen(false);
                }}
                className={`px-3 py-2 text-xs font-medium rounded-md border min-h-[44px] text-left ${
                  currentRole === 'citizen'
                    ? 'border-indigo-700 bg-indigo-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {t('role.citizen')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSwitchRole('admin');
                  setMobileMenuOpen(false);
                }}
                className={`px-3 py-2 text-xs font-medium rounded-md border min-h-[44px] text-left ${
                  currentRole === 'admin'
                    ? 'border-teal-700 bg-teal-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {t('role.admin')}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onOpenSettings();
                  setMobileMenuOpen(false);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800 min-h-[44px]"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('nav.settings')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  setMobileMenuOpen(false);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 min-h-[44px]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('nav.resetDemo')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Honest Prototype Disclosure Strip */}
      <div className="border-t border-slate-100 bg-slate-50/90 px-4 py-1.5 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-semibold text-indigo-900">
              {t('banner.sampleData')}
            </span>
            <span aria-hidden="true">·</span>
            <span>{t('banner.pilotCity')}</span>
            <span aria-hidden="true">·</span>
            <span>
              {t('banner.activeAccount')}:{' '}
              {currentRole === 'admin' ? t('role.admin') : t('role.citizen')}
            </span>
          </div>
          {resetNotice ? (
            <span className="font-medium text-emerald-700">{resetNotice}</span>
          ) : (
            <span className="text-slate-500">{t('banner.advisoryNote')}</span>
          )}
        </div>
      </div>
    </div>
  );
}

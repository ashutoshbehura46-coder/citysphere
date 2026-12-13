import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  HeartPulse,
  Leaf,
  Map as MapIcon,
  Megaphone,
  Route,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useSettings } from '../context/SettingsContext';
import { CATEGORIES } from '../data/seedData.js';
import type { CivicIssue, HotspotCluster, IssueCategory, PageId, UserRole } from '../types/citysphere';

interface HomePageProps {
  issues: CivicIssue[];
  hotspots: HotspotCluster[];
  currentRole: UserRole;
  onNavigate: (page: PageId) => void;
  onNavigateMapCategory: (category: IssueCategory) => void;
  onSwitchRole: (role: UserRole) => void;
}

export function HomePage({
  issues,
  hotspots,
  currentRole,
  onNavigate,
  onNavigateMapCategory,
  onSwitchRole,
}: HomePageProps) {
  const { t } = useSettings();
  const openCount = issues.filter(
    (i) => i.status !== 'Resolved' && i.status !== 'Rejected'
  ).length;
  const resolvedCount = issues.filter((i) => i.status === 'Resolved').length;

  const modules: {
    id: PageId;
    titleKey: string;
    descKey: string;
    tag: string;
    Icon: typeof Megaphone;
    actionLabel: string;
    iconBg: string;
    iconText: string;
    borderHover: string;
  }[] = [
    {
      id: 'report',
      titleKey: 'home.modReportingTitle',
      descKey: 'home.modReportingDesc',
      tag: 'Core Workflow',
      Icon: Megaphone,
      actionLabel: t('home.ctaReport'),
      iconBg: 'bg-sky-100',
      iconText: 'text-sky-700',
      borderHover: 'hover:border-sky-300',
    },
    {
      id: 'mobility',
      titleKey: 'home.modMobilityTitle',
      descKey: 'home.modMobilityDesc',
      tag: 'Sample Data View',
      Icon: Route,
      actionLabel: t('nav.mobility'),
      iconBg: 'bg-amber-100',
      iconText: 'text-amber-700',
      borderHover: 'hover:border-amber-300',
    },
    {
      id: 'environment',
      titleKey: 'home.modEnvTitle',
      descKey: 'home.modEnvDesc',
      tag: 'Hotspot Intelligence',
      Icon: Leaf,
      actionLabel: t('nav.environment'),
      iconBg: 'bg-emerald-100',
      iconText: 'text-emerald-700',
      borderHover: 'hover:border-emerald-300',
    },
    {
      id: 'emergency',
      titleKey: 'home.modEmergencyTitle',
      descKey: 'home.modEmergencyDesc',
      tag: 'Directory Info',
      Icon: HeartPulse,
      actionLabel: t('nav.emergency'),
      iconBg: 'bg-rose-100',
      iconText: 'text-rose-700',
      borderHover: 'hover:border-rose-300',
    },
    {
      id: 'admin',
      titleKey: 'home.modAdminTitle',
      descKey: 'home.modAdminDesc',
      tag: 'Municipal Control',
      Icon: ShieldCheck,
      actionLabel: t('nav.admin'),
      iconBg: 'bg-indigo-100',
      iconText: 'text-indigo-700',
      borderHover: 'hover:border-indigo-300',
    },
  ];

  const steps: {
    num: string;
    titleKey: string;
    descKey: string;
    color: string;
    onClick: () => void;
  }[] = [
    {
      num: '1',
      titleKey: 'home.step1Title',
      descKey: 'home.step1Desc',
      color: 'bg-sky-600 text-white',
      onClick: () => onNavigate('report'),
    },
    {
      num: '2',
      titleKey: 'home.step2Title',
      descKey: 'home.step2Desc',
      color: 'bg-teal-600 text-white',
      onClick: () => onNavigate('map'),
    },
    {
      num: '3',
      titleKey: 'home.step3Title',
      descKey: 'home.step3Desc',
      color: 'bg-indigo-600 text-white',
      onClick: () => {
        onSwitchRole('admin');
        onNavigate('admin');
      },
    },
    {
      num: '4',
      titleKey: 'home.step4Title',
      descKey: 'home.step4Desc',
      color: 'bg-violet-600 text-white',
      onClick: () => onNavigate('my-reports'),
    },
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-10 space-y-10">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-950 via-blue-900 to-teal-800 p-6 sm:p-8 text-white shadow-sm space-y-6"
        >
          <div className="space-y-4">
            <div className="text-xs font-medium text-sky-200">
              {t('home.kicker')}
            </div>

            <h1
              className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-white leading-[1.15]"
              style={{ textWrap: 'balance' }}
            >
              {t('home.heroTitle')}
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-sky-100/90">
              {t('home.heroDesc')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('report')}
              className="inline-flex items-center gap-2 rounded-md bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors shadow-xs"
            >
              <span>{t('home.ctaReport')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="inline-flex items-center gap-2 rounded-md border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/20 transition-colors"
            >
              <MapIcon className="h-4 w-4 text-teal-200" aria-hidden="true" />
              <span>{t('home.ctaMap')}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('my-reports')}
              className="inline-flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium text-sky-100 hover:text-white hover:bg-white/10 transition-colors"
            >
              <ClipboardCheck className="h-4 w-4 text-sky-200" aria-hidden="true" />
              <span>{t('home.ctaTrack')}</span>
            </button>
          </div>
        </motion.div>

        {/* Right Panel: Interactive Clickable 4-Step Demo Workflow */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {t('home.walkthroughTitle')}
            </h2>
            <p className="text-xs leading-relaxed text-slate-500">
              {t('home.walkthroughDesc')}
            </p>
          </div>

          <div className="space-y-2.5">
            {steps.map((step) => (
              <button
                key={step.num}
                type="button"
                onClick={step.onClick}
                className="group flex w-full items-start gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-left hover:border-indigo-300 hover:bg-indigo-50/50 transition-all"
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold ${step.color}`}
                >
                  {step.num}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm text-slate-900 group-hover:text-indigo-800">
                      {t(step.titleKey)}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-indigo-700 group-hover:translate-x-0.5 transition-transform shrink-0" />
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">{t(step.descKey)}</p>
                </div>
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              {t('banner.activeAccount')}:{' '}
              <strong className="text-slate-900">
                {currentRole === 'admin' ? t('role.admin') : t('role.citizen')}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => onSwitchRole(currentRole === 'admin' ? 'citizen' : 'admin')}
              className="font-semibold text-indigo-700 hover:text-indigo-900 underline underline-offset-2"
            >
              Switch Role
            </button>
          </div>
        </div>
      </section>

      {/* Colorful 4-Column Snapshot Stats */}
      <section aria-label="Prototype snapshot metrics">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: t('home.statTotal'),
              value: issues.length,
              note: 'Bhubaneswar sample dataset',
              accent: 'from-indigo-600 to-blue-500',
              valueColor: 'text-indigo-900',
            },
            {
              label: t('home.statOpen'),
              value: openCount,
              note: 'Awaiting review or active',
              accent: 'from-amber-500 to-orange-500',
              valueColor: 'text-amber-900',
            },
            {
              label: t('home.statResolved'),
              value: resolvedCount,
              note: 'Verified audit timelines',
              accent: 'from-emerald-500 to-teal-500',
              valueColor: 'text-emerald-900',
            },
            {
              label: t('home.statHotspots'),
              value: hotspots.length,
              note: 'Clusters within 450m radius',
              accent: 'from-violet-600 to-fuchsia-500',
              valueColor: 'text-violet-900',
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <div className={`h-1 w-full bg-gradient-to-r ${stat.accent}`} />
              <div className="px-5 py-4">
                <div className="text-xs font-medium text-slate-500">{stat.label}</div>
                <div
                  className={`mt-1 font-display text-2xl font-bold tabular-nums ${stat.valueColor}`}
                >
                  {stat.value}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">{stat.note}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Quick Category Explorer */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {t('home.categoryExplorer')}
            </h2>
            <p className="text-xs text-slate-600">{t('home.categoryExplorerDesc')}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="text-xs font-semibold text-indigo-700 hover:text-indigo-900"
          >
            {t('home.ctaMap')} →
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {CATEGORIES.map((cat) => {
            const count = issues.filter((i) => i.category === cat.id).length;
            const open = issues.filter(
              (i) => i.category === cat.id && i.status !== 'Resolved' && i.status !== 'Rejected'
            ).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onNavigateMapCategory(cat.id as IssueCategory)}
                className="group rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-left hover:bg-white hover:shadow-xs transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                    {count}
                  </span>
                </div>
                <div className="mt-2 font-display text-sm font-semibold text-slate-900 group-hover:text-indigo-800 truncate">
                  {t(`cat.${cat.id}`, cat.label)}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                  {open} open
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Five Connected Platform Modules */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              {t('home.modulesTitle')}
            </h2>
            <p className="text-sm text-slate-600">{t('home.modulesDesc')}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {modules.map((mod) => {
            const Icon = mod.Icon;
            return (
              <div
                key={mod.id}
                className={`flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:shadow-sm ${mod.borderHover}`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-lg ${mod.iconBg} ${mod.iconText}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-medium text-slate-500">{mod.tag}</span>
                  </div>
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {t(mod.titleKey)}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {t(mod.descKey)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onNavigate(mod.id)}
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${mod.iconText} hover:underline`}
                  >
                    <span>{mod.actionLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-indigo-50/40 p-5">
            <div className="space-y-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white border border-slate-200 text-indigo-700">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Prototype Transparency & Guardrails
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4">
                <li>AI category hints and priority scores are advisory only; officials decide.</li>
                <li>Possible duplicates are flagged for review, never silently merged.</li>
                <li>Emergency directory is informational and does not dispatch ambulances.</li>
                <li>No private phone numbers or home addresses are collected or exposed.</li>
              </ul>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-200/70 text-[11px] text-slate-500">
              Multilingual prototype · English · ଓଡ଼ିଆ · हिन्दी · বাংলা · తెలుగు
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ImagePlus,
  MapPin,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CityMap } from '../components/CityMap';
import { useSettings } from '../context/SettingsContext';
import { CATEGORIES, SEVERITIES } from '../data/seedData.js';
import { detectPossibleDuplicates, suggestCategory } from '../services/api.js';
import type {
  CivicIssue,
  DemoAccount,
  IssueCategory,
  IssueSeverity,
} from '../types/citysphere';

interface ReportIssuePageProps {
  issues: CivicIssue[];
  currentAccount: DemoAccount;
  onSubmitIssue: (payload: {
    category: IssueCategory;
    title: string;
    description: string;
    severity: IssueSeverity;
    lat: number;
    lng: number;
    locationLabel: string;
    photoUrl: string | null;
  }) => Promise<CivicIssue>;
  onSuccessRedirect: (createdId: string) => void;
}

const PRESET_LOCATIONS = [
  { name: 'Saheed Nagar (Near Active Cluster)', lat: 20.2917, lng: 85.8455 },
  { name: 'Unit-4 Market / Master Canteen', lat: 20.2692, lng: 85.8432 },
  { name: 'Jayadev Vihar Square', lat: 20.2994, lng: 85.8247 },
  { name: 'Patia KIIT Square', lat: 20.3525, lng: 85.8264 },
  { name: 'Rasulgarh Square', lat: 20.2884, lng: 85.8645 },
];

export function ReportIssuePage({
  issues,
  currentAccount,
  onSubmitIssue,
  onSuccessRedirect,
}: ReportIssuePageProps) {
  const { t } = useSettings();
  const [category, setCategory] = useState<IssueCategory>('pothole');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<IssueSeverity>('Medium');
  const [locationLabel, setLocationLabel] = useState('Saheed Nagar, Bhubaneswar');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: 20.2917,
    lng: 85.8455,
  });
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const categorySuggestion = useMemo(
    () => suggestCategory(title, description),
    [title, description]
  );

  const duplicateMatches = useMemo(
    () =>
      detectPossibleDuplicates(
        {
          category,
          title,
          description,
          lat: coords.lat,
          lng: coords.lng,
        },
        issues
      ),
    [category, title, description, coords.lat, coords.lng, issues]
  );

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Only image files (JPG, PNG, WebP) are accepted for photo evidence.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setErrorMsg('Photo file size must be 3 MB or smaller for demo upload.');
      return;
    }

    setErrorMsg(null);
    setPhotoName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSelectPreset = (preset: { name: string; lat: number; lng: number }) => {
    setCoords({ lat: preset.lat, lng: preset.lng });
    setLocationLabel(preset.name);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const created = await onSubmitIssue({
        category,
        title,
        description,
        severity,
        lat: coords.lat,
        lng: coords.lng,
        locationLabel,
        photoUrl,
      });
      onSuccessRedirect(created.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {t('report.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {t('report.subtitle')} <strong className="text-slate-900">{currentAccount.name}</strong> ·{' '}
            {t('report.privacyHint')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setCategory('drainage');
            setTitle('Clogged roadside storm drain near Saheed Nagar');
            setDescription('Water is backing up around the blocked drainage grate after rain near Janpath service lane.');
            setSeverity('High');
            handleSelectPreset(PRESET_LOCATIONS[0]);
          }}
          className="rounded-md border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 transition-colors"
        >
          Fill Sample Quick-Test Report
        </button>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              {errorMsg}
            </div>
          )}

          {/* Colorful Category Selector */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-900">
              {t('report.categoryLabel')}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CATEGORIES.map((cat) => {
                const selected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id as IssueCategory)}
                    style={{
                      borderColor: selected ? cat.color : undefined,
                      backgroundColor: selected ? `${cat.color}14` : undefined,
                    }}
                    className={`rounded-lg border px-3 py-2.5 text-left text-xs font-semibold transition-all min-h-[42px] ${selected
                        ? 'text-slate-900 shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{t(`cat.${cat.id}`, cat.label)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="issue-title" className="block text-sm font-medium text-slate-900">
              {t('report.titleLabel')}
            </label>
            <input
              id="issue-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Overflowing garbage bin or blocked drainage grate"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-700 focus:outline-none focus:ring-1 focus:ring-indigo-700"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="issue-desc" className="block text-sm font-medium text-slate-900">
              {t('report.descLabel')}
            </label>
            <textarea
              id="issue-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the civic issue, visible impact, and nearest public landmark or junction..."
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-700 focus:outline-none focus:ring-1 focus:ring-indigo-700"
            />
          </div>

          {/* Live AI Assistant Preview */}
          <div className="rounded-lg border border-indigo-200 bg-gradient-to-br from-indigo-50/70 to-sky-50/70 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-950">
                <Sparkles className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
                <span>{t('report.aiPreview')}</span>
              </div>
              <span className="text-[11px] text-slate-500">{t('report.aiHint')}</span>
            </div>

            {categorySuggestion ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-indigo-200 bg-white px-3 py-2">
                <div className="text-xs text-slate-700">
                  Suggested:{' '}
                  <strong className="text-indigo-900">
                    {t(`cat.${categorySuggestion.category}`, categorySuggestion.category)}
                  </strong>{' '}
                  <span className="text-slate-500">
                    ({categorySuggestion.matchedKeywords.join(', ')})
                  </span>
                </div>
                {category !== categorySuggestion.category ? (
                  <button
                    type="button"
                    onClick={() => setCategory(categorySuggestion.category as IssueCategory)}
                    className="rounded border border-indigo-300 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-900 hover:bg-indigo-100"
                  >
                    {t('report.applySuggestion')}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Matches selected</span>
                  </span>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-600">
                Type keywords like “garbage”, “pothole”, “drain”, “waterlogging”, or “streetlight” to preview live category hints.
              </p>
            )}

            {duplicateMatches.length > 0 && (
              <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2.5 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-950">
                  <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" aria-hidden="true" />
                  <span>
                    Possible duplicate detected {duplicateMatches[0].distanceMeters}m away — will still submit for admin review
                  </span>
                </div>
                <div className="text-xs text-amber-900">
                  Closest match:{' '}
                  <span className="font-mono font-semibold">{duplicateMatches[0].id}</span> ·{' '}
                  {duplicateMatches[0].title}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-900">
                {t('report.severityLabel')}
              </label>
              <div className="grid grid-cols-3 gap-1.5 rounded-md border border-slate-200 bg-slate-100 p-1">
                {SEVERITIES.map((sev) => {
                  const active = severity === sev;
                  const activeTone =
                    sev === 'High'
                      ? 'bg-rose-600 text-white'
                      : sev === 'Medium'
                        ? 'bg-amber-500 text-white'
                        : 'bg-teal-600 text-white';
                  return (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setSeverity(sev as IssueSeverity)}
                      className={`rounded py-1.5 text-xs font-semibold transition-colors ${active ? activeTone : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                      {sev}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-900">
                {t('report.photoLabel')}
              </label>
              {!photoUrl ? (
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-indigo-300 bg-indigo-50/40 px-3 py-2 text-xs font-medium text-indigo-900 hover:bg-indigo-50 min-h-[40px]">
                  <ImagePlus className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                  <span>{t('report.uploadPhoto')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
              ) : (
                <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                  <span className="truncate font-medium text-slate-700">
                    {photoName || 'Attached image'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoUrl(null);
                      setPhotoName(null);
                    }}
                    className="inline-flex items-center gap-1 text-rose-700 hover:text-rose-900 shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {photoUrl && (
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
              <img
                src={photoUrl}
                alt="Uploaded evidence preview"
                className="h-40 w-full object-cover"
              />
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-gradient-to-r from-indigo-700 to-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:from-indigo-800 hover:to-sky-800 disabled:opacity-60 transition-all min-h-[44px]"
            >
              {submitting ? t('report.submittingBtn') : t('report.submitBtn')}
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                {t('report.pinHeading')}
              </h2>
              <p className="text-xs text-slate-600">{t('report.pinDesc')}</p>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-mono text-xs font-semibold text-indigo-900 tabular-nums">
              <MapPin className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
              <span>
                {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="location-label" className="block text-xs font-medium text-slate-700">
              Public Area / Junction Name
            </label>
            <input
              id="location-label"
              type="text"
              value={locationLabel}
              onChange={(e) => setLocationLabel(e.target.value)}
              placeholder="e.g., Rupali Square, Saheed Nagar"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-700 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PRESET_LOCATIONS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-900 transition-colors"
              >
                {preset.name}
              </button>
            ))}
          </div>

          <CityMap
            mode="picker"
            issues={issues}
            pickedLocation={coords}
            onPickLocation={(newCoords) => setCoords(newCoords)}
            heightClass="h-[380px]"
          />

          <p className="text-[11px] text-slate-500">
            Existing open reports are shown as reference markers so you can spot nearby clusters before submitting.
          </p>
        </div>
      </form>
    </div>
  );
}

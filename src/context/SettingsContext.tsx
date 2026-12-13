import { createContext, useContext, useEffect, useState } from 'react';
import { TRANSLATIONS, type LanguageCode } from '../i18n/translations';

export type MapModePreference = 'tiles' | 'grid';

interface SettingsContextValue {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  defaultMapMode: MapModePreference;
  setDefaultMapMode: (mode: MapModePreference) => void;
  t: (key: string, fallback?: string) => string;
}

const LANG_STORAGE_KEY = 'citysphere_language_v1';
const MAP_STORAGE_KEY = 'citysphere_map_mode_v1';

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY) as LanguageCode | null;
      if (saved && saved in TRANSLATIONS) return saved;
    } catch {
      // Ignore storage errors
    }
    return 'en';
  });

  const [defaultMapMode, setDefaultMapModeState] = useState<MapModePreference>(() => {
    try {
      const saved = window.localStorage.getItem(MAP_STORAGE_KEY) as MapModePreference | null;
      if (saved === 'tiles' || saved === 'grid') return saved;
    } catch {
      // Ignore storage errors
    }
    return 'tiles';
  });

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  };

  const setDefaultMapMode = (mode: MapModePreference) => {
    setDefaultMapModeState(mode);
    try {
      window.localStorage.setItem(MAP_STORAGE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  };

  const t = (key: string, fallback?: string) => {
    const dict = TRANSLATIONS[language] || TRANSLATIONS.en;
    return dict[key] || TRANSLATIONS.en[key] || fallback || key;
  };

  return (
    <SettingsContext.Provider
      value={{ language, setLanguage, defaultMapMode, setDefaultMapMode, t }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used inside SettingsProvider');
  }
  return ctx;
}

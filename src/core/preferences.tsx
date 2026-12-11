import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { browserStorage, readJson } from './storage';

export const palettes = {
  blue: { label: '海屿蓝', color: '#245eea', darkText: '#9fb8f6' },
  violet: { label: '暮云紫', color: '#7547dd', darkText: '#c2aef0' },
  teal: { label: '松石青', color: '#087e75', darkText: '#92c6c2' },
} as const;

export type Scheme = 'light' | 'dark' | 'system';
export type Palette = keyof typeof palettes;
export interface Preferences {
  scheme: Scheme;
  palette: Palette;
  compactNav: boolean;
  showTabs: boolean;
  denseTables: boolean;
}

export const defaults: Preferences = {
  scheme: 'light',
  palette: 'blue',
  compactNav: false,
  showTabs: true,
  denseTables: false,
};

const storageKey = 'qadmin.preferences.v1';

export function sanitizePreferences(input: unknown): Preferences {
  if (!input || typeof input !== 'object') return { ...defaults };
  const { scheme, palette, compactNav, showTabs, denseTables } = input as Partial<Preferences>;
  return {
    scheme: scheme === 'dark' || scheme === 'system' ? scheme : defaults.scheme,
    palette: typeof palette === 'string' && Object.hasOwn(palettes, palette) ? palette : defaults.palette,
    compactNav: typeof compactNav === 'boolean' ? compactNav : defaults.compactNav,
    showTabs: typeof showTabs === 'boolean' ? showTabs : defaults.showTabs,
    denseTables: typeof denseTables === 'boolean' ? denseTables : defaults.denseTables,
  };
}

const darkQuery = '(prefers-color-scheme: dark)';
const systemIsDark = () => window.matchMedia(darkQuery).matches;
const subscribeToScheme = (listener: () => void) => {
  const media = window.matchMedia(darkQuery);
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
};

const PreferencesContext = createContext<{
  settings: Preferences;
  dark: boolean;
  update: (patch: Partial<Preferences>) => void;
  reset: () => void;
} | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(() => sanitizePreferences(readJson(browserStorage, storageKey)));
  const systemDark = useSyncExternalStore(subscribeToScheme, systemIsDark);
  const dark = settings.scheme === 'dark' || (settings.scheme === 'system' && systemDark);
  const update = useCallback((patch: Partial<Preferences>) => setSettings((current) => ({ ...current, ...patch })), []);
  const reset = useCallback(() => setSettings({ ...defaults }), []);

  useEffect(() => {
    browserStorage.setItem(storageKey, JSON.stringify(settings));
  }, [settings]);

  const context = useMemo(() => ({ settings, dark, update, reset }), [settings, dark, update, reset]);
  return <PreferencesContext.Provider value={context}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error('usePreferences 需要 PreferencesProvider。');
  return context;
}

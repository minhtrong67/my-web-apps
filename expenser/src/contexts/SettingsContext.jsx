import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { I18nContext, LANGUAGES, createT, detectLanguage } from '../i18n';
import { setFormatLocale } from '../utils/format';
import {
  AUTO_ACCENT,
  DEFAULT_ACCENT,
  LEGACY_ACCENTS,
  applyBrowserThemeColor,
  applyTheme,
  isValidAccent,
} from '../theme';

const SettingsContext = createContext(null);

// Appearance changes (theme mode, accent colour, text size) cross-fade through the browser's
// View Transitions API: it snapshots the old page, applies the change, and blends the snapshots on the
// GPU. That stays smooth on big screens, unlike transitioning every element's colour on the main thread.
// Browsers without it (or users who prefer reduced motion) simply get the instant change.
let transitionActive = false;
function runWithTransition(apply) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduce || transitionActive) {
    apply();
    return;
  }
  transitionActive = true;
  const vt = document.startViewTransition(() => {
    flushSync(apply); // the new DOM must be complete when the callback returns
  });
  vt.finished.finally(() => {
    transitionActive = false;
  });
}
let lastAccentChange = 0;

// Remembers the applied palette so index.html can paint the splash in the user's colours before JS runs.
function cachePaint(dark) {
  try {
    const style = document.documentElement.style;
    const css = [...style].filter((n) => n.startsWith('--md-')).map((n) => `${n}:${style.getPropertyValue(n)};`).join('');
    localStorage.setItem('qlct:paint', JSON.stringify({ dark, css }));
  } catch {
    /* storage unavailable */
  }
}

const FONT_SCALES = { sm: 0.92, md: 1, lg: 1.1 };

// Shared metadata for the 3 theme modes so any component (Topbar quick
// toggle, Settings page selector, ...) stays in sync.
export const THEME_MODES = [
  { id: 'light', labelKey: 'settings.mode.light', icon: 'light_mode' },
  { id: 'dark', labelKey: 'settings.mode.dark', icon: 'dark_mode' },
  { id: 'system', labelKey: 'settings.mode.system', icon: 'brightness_auto' },
];

const DEFAULT_SETTINGS = {
  themeMode: 'system', // light | dark | system
  fontSize: 'md', // sm | md | lg
  language: 'system', // system | vi | en
  accentColor: DEFAULT_ACCENT, // 'auto' = device accent (default) | any #RRGGBB
};

const LANGUAGE_CHOICES = ['system', ...LANGUAGES.map((l) => l.id)];

function getSystemPrefersDark() {
  return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}

export function SettingsProvider({ children }) {
  const [stored, setStored] = useLocalStorage('qlct:settings', DEFAULT_SETTINGS);
  // Older installs saved extra fields (font, reminder): keep only what still exists,
  // and merge over the defaults so every field is always defined.
  const settings = useMemo(() => {
    const merged = {};
    Object.keys(DEFAULT_SETTINGS).forEach((key) => {
      merged[key] = stored?.[key] ?? DEFAULT_SETTINGS[key];
    });
    if (!LANGUAGE_CHOICES.includes(merged.language)) merged.language = 'system';
    if (!merged.accentColor || !isValidAccent(merged.accentColor)) merged.accentColor = DEFAULT_ACCENT; // '' = the old "default"
    merged.accentColor = LEGACY_ACCENTS[merged.accentColor?.toUpperCase()] || merged.accentColor;
    if (merged.fontSize === 'xl') merged.fontSize = 'lg'; // removed size
    if (!FONT_SCALES[merged.fontSize]) merged.fontSize = 'md';
    return merged;
  }, [stored]);

  const [systemDark, setSystemDark] = useState(getSystemPrefersDark);
  const [systemLang, setSystemLang] = useState(detectLanguage);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onScheme = (e) => setSystemDark(e.matches);
    const onLang = () => setSystemLang(detectLanguage());
    mq.addEventListener('change', onScheme);
    window.addEventListener('languagechange', onLang);
    return () => {
      mq.removeEventListener('change', onScheme);
      window.removeEventListener('languagechange', onLang);
    };
  }, []);

  const isDark = settings.themeMode === 'system' ? systemDark : settings.themeMode === 'dark';

  // ---- Theme: M3 tokens come from theme.css / colors.css; the accent is an optional seed override ----
  const accent = settings.accentColor;
  // Resolved synchronously on the first render, so charts never paint with a stale palette.
  const [colors, setColors] = useState(() => applyTheme(isDark, accent));
  // Bumped when the device accent may have changed (tab refocused), so "auto" follows the OS.
  const [deviceTick, setDeviceTick] = useState(0);

  useLayoutEffect(() => {
    const sync = (resolved) => {
      applyBrowserThemeColor(resolved.surface); // status bar / browser chrome follows the page surface
      setColors(resolved);
      cachePaint(isDark);
    };
    sync(applyTheme(isDark, accent, document.documentElement, sync)); // a custom seed re-syncs once its scheme is generated
  }, [isDark, accent, deviceTick]);

  useEffect(() => {
    if (accent !== AUTO_ACCENT) return undefined;
    const refresh = () => document.visibilityState === 'visible' && setDeviceTick((n) => n + 1);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [accent]);

  useEffect(() => {
    document.documentElement.style.setProperty('--font-scale', String(FONT_SCALES[settings.fontSize] || 1));
  }, [settings.fontSize]);

  // ---- Language ----------------------------------------------------------------
  const lang = settings.language === 'system' ? systemLang : settings.language;
  const i18n = useMemo(() => {
    // Render-time on purpose: formatters must follow the new language before
    // any child renders with it.
    setFormatLocale(lang);
    return { lang, locale: LANGUAGES.find((l) => l.id === lang)?.locale, t: createT(lang) };
  }, [lang]);

  useEffect(() => {
    document.documentElement.lang = lang;
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', i18n.t('meta.description'));
  }, [lang, i18n]);

  // ---- Actions -----------------------------------------------------------------
  const update = useCallback(
    (patch) => {
      const apply = () => {
        setStored((prev) => ({ ...DEFAULT_SETTINGS, ...prev, ...patch }));
        if (patch.fontSize) document.documentElement.style.setProperty('--font-scale', String(FONT_SCALES[patch.fontSize] || 1));
      };
      let animate = 'themeMode' in patch || 'fontSize' in patch;
      if ('accentColor' in patch) {
        // A colour dragged in the native picker fires continuously - only animate the first change of a burst.
        const now = Date.now();
        animate = animate || now - lastAccentChange > 1500;
        lastAccentChange = now;
      }
      if (animate) runWithTransition(apply);
      else apply();
    },
    [setStored],
  );

  const cycleThemeMode = useCallback(() => {
    runWithTransition(() =>
      setStored((prev) => {
        const order = THEME_MODES.map((m) => m.id);
        const current = { ...DEFAULT_SETTINGS, ...prev }.themeMode;
        return { ...DEFAULT_SETTINGS, ...prev, themeMode: order[(order.indexOf(current) + 1) % order.length] };
      }),
    );
  }, [setStored]);

  // Quick switch (login screen, command palette): flips between the two languages.
  const toggleLanguage = useCallback(() => {
    setStored((prev) => ({ ...DEFAULT_SETTINGS, ...prev, language: lang === 'vi' ? 'en' : 'vi' }));
  }, [setStored, lang]);

  // Resets appearance only - the language is an explicit choice, so it stays.
  const resetSettings = useCallback(
    () => runWithTransition(() => setStored((prev) => ({ ...DEFAULT_SETTINGS, language: { ...DEFAULT_SETTINGS, ...prev }.language }))),
    [setStored],
  );

  const value = useMemo(
    () => ({ settings, update, cycleThemeMode, toggleLanguage, resetSettings, isDark, colors, FONT_SCALES }),
    [settings, update, cycleThemeMode, toggleLanguage, resetSettings, isDark, colors],
  );

  return (
    <SettingsContext.Provider value={value}>
      <I18nContext.Provider value={i18n}>{children}</I18nContext.Provider>
    </SettingsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}

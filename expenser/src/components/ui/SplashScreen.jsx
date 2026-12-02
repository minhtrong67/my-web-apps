import { useT } from '../../i18n';
import Logo from './Logo';

/**
 * The one full-screen loading state (auth gate + top-level Suspense).
 * Its styles (.splash, .splash-logo, .splash-spinner) live in index.html so the
 * same splash is already on screen before the JS bundle loads; the page
 * background comes from <html> (light/dark set by the inline script there).
 */
export default function SplashScreen() {
  const t = useT();

  return (
    <div className="splash" role="status" aria-live="polite">
      <Logo size={96} className="splash-logo" />
      <div className="splash-spinner" />
      <span className="sr-only">{t('common.loading')}</span>
    </div>
  );
}

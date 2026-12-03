import Logo from '../components/ui/Logo';
import Icon from '../components/ui/Icon';
import { useSettings, THEME_MODES } from '../contexts/SettingsContext';
import { useI18n } from '../i18n';
import { useSeo } from '../hooks/useSeo';
import { useCountUp } from '../hooks/useCountUp';
import { formatMoney } from '../utils/format';

const POINTS = ['auth.p1', 'auth.p2', 'auth.p3', 'auth.p4'];

/** Split-screen layout for the sign-in / register / reset screens. */
export default function AuthLayout({ children }) {
  const { t, lang } = useI18n();
  const { settings, cycleThemeMode, toggleLanguage } = useSettings();
  const mode = THEME_MODES.find((m) => m.id === settings.themeMode) || THEME_MODES[2];
  const balance = useCountUp(33500000, 1500, 700);
  const income = useCountUp(21150000, 1500, 800);
  const expense = useCountUp(9395000, 1500, 900);
  useSeo({ title: t('meta.title'), description: t('meta.description'), locale: lang });

  const controls = (
    <div className="flex items-center gap-1">
      <button onClick={toggleLanguage} aria-label={t('topbar.switchLanguage')} className="state-layer flex h-12 items-center gap-1 rounded-full px-3 text-label-lg">
        <Icon name="translate" size={18} />
        {lang.toUpperCase()}
      </button>
      <button onClick={cycleThemeMode} aria-label={`${t('topbar.themeMode')}: ${t(mode.labelKey)}`} className="state-layer flex h-12 w-12 items-center justify-center rounded-full">
        <Icon name={mode.icon} size={22} />
      </button>
    </div>
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-background lg:h-auto lg:min-h-dvh lg:overflow-visible">
      {/* Brand panel (large screens) */}
      <aside className="relative hidden w-[46%] max-w-[44rem] shrink-0 flex-col justify-between overflow-hidden bg-primary-container p-12 text-on-primary-container lg:flex">
        {/* Big, faint mark as the backdrop */}
        <Logo size={560} className="auth-spin pointer-events-none absolute -bottom-40 -right-40 opacity-[0.12]" />
        {/* Soft shapes that keep morphing and drifting */}
        <span className="auth-shape pointer-events-none absolute -left-16 top-1/4 h-56 w-56 bg-primary/20" aria-hidden="true" />
        <span className="auth-shape pointer-events-none absolute right-10 top-24 h-32 w-32 bg-tertiary/25" style={{ '--d': '-4s' }} aria-hidden="true" />
        <span className="auth-shape pointer-events-none absolute bottom-24 left-1/3 h-40 w-40 bg-secondary/25" style={{ '--d': '-8s' }} aria-hidden="true" />

        <div className="auth-rise relative flex w-fit items-center gap-3 text-title-lg font-bold tracking-tight">
          <Logo size={44} className="auth-logo" />
          Expenser
        </div>

        <div className="relative">
          <h2 className="auth-rise max-w-md text-[2rem] font-bold leading-tight tracking-tight" style={{ '--d': '120ms' }}>{t('auth.heroTitle')}</h2>
          <ul className="mt-8 space-y-3.5">
            {POINTS.map((p, i) => (
              <li key={p} className="auth-rise flex items-center gap-3 text-body-lg" style={{ '--d': `${260 + i * 90}ms` }}>
                <span className="auth-pop flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary" style={{ '--d': `${380 + i * 90}ms` }}>
                  <Icon name="check" size={14} />
                </span>
                {t(p)}
              </li>
            ))}
          </ul>

          <div className="auth-pop mt-10 w-full max-w-sm rounded-3xl bg-surface/70 p-5 text-on-surface shadow-elev-1 backdrop-blur-md" style={{ '--d': '600ms' }}>
            <p className="text-label-md text-on-surface-variant">{t('dashboard.totalBalance')}</p>
            <p className="mt-1 text-headline-sm font-bold tabular-nums">{formatMoney(balance)}</p>
            <div className="mt-4 flex items-center gap-4 text-body-md text-on-surface-variant">
              <span className="flex items-center gap-1.5">
                <Icon name="arrow_upward" size={16} /> {formatMoney(income)}
              </span>
              <span className="flex items-center gap-1.5 opacity-80">
                <Icon name="arrow_downward" size={16} /> {formatMoney(expense)}
              </span>
            </div>
            <div className="mt-4 flex h-10 items-end gap-1.5" aria-hidden="true">
              {[40, 65, 50, 85, 60, 95, 72].map((h, i) => (
                <span key={i} className="auth-bar flex-1 rounded-t-lg bg-primary" style={{ height: `${h}%`, opacity: i % 2 ? 0.55 : 0.9, '--d': `${900 + i * 70}ms` }} />
              ))}
            </div>
          </div>
        </div>

        <p className="auth-rise relative text-body-sm opacity-75" style={{ '--d': '1200ms' }}>{t('auth.cardCaption')}</p>
      </aside>

      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Phones / tablets: animated hero in place of the brand panel */}
        <div className="relative overflow-hidden rounded-b-[2.5rem] bg-primary-container pb-16 text-on-primary-container lg:hidden" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}>
          <Logo size={300} className="auth-spin pointer-events-none absolute -bottom-24 -right-20 opacity-[0.12]" />
          <span className="auth-shape pointer-events-none absolute -left-10 top-16 h-32 w-32 bg-primary/25" aria-hidden="true" />
          <span className="auth-shape pointer-events-none absolute right-6 top-6 h-20 w-20 bg-tertiary/30" style={{ '--d': '-5s' }} aria-hidden="true" />
          <span className="auth-shape pointer-events-none absolute bottom-6 left-1/2 h-24 w-24 bg-secondary/30" style={{ '--d': '-9s' }} aria-hidden="true" />
          <div className="relative flex items-center justify-between px-4 sm:px-6">
            <div className="auth-rise flex items-center gap-2.5 text-title-md font-bold">
              <Logo size={36} className="auth-logo" />
              Expenser
            </div>
            {controls}
          </div>
          <div className="relative px-6 pt-5 sm:px-10 sm:pt-7">
            <h2 className="auth-rise max-w-md text-headline-sm font-bold leading-tight tracking-tight sm:text-headline-md" style={{ '--d': '120ms' }}>{t('auth.heroTitle')}</h2>
            <div className="mt-3 flex flex-wrap gap-2 [@media(max-height:700px)]:hidden">
              {POINTS.slice(0, 2).map((p, i) => (
                <span key={p} className="auth-pop inline-flex items-center gap-1.5 rounded-full bg-surface/60 px-3 py-1.5 text-label-md text-on-surface backdrop-blur-sm" style={{ '--d': `${300 + i * 110}ms` }}>
                  <Icon name="check" size={14} className="text-primary" />
                  {t(p)}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="hidden items-center justify-end px-6 lg:flex" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}>
          {controls}
        </div>

        <div className="relative z-10 -mt-10 flex min-h-0 flex-1 items-center justify-center px-5 pb-4 sm:px-10 lg:mt-0 lg:py-8">
          <div className="auth-pop w-full max-w-[26rem]" style={{ '--d': '150ms' }}>{children}</div>
        </div>

        <p className="hidden px-6 pb-6 text-center text-body-sm text-on-surface-variant lg:block" style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}>
          © 2026 Expenser · MIT
        </p>
      </div>
    </div>
  );
}

export function AuthCard({ children }) {
  return <div className="rounded-[28px] bg-surface-container-low p-6 shadow-elev-1 sm:p-9">{children}</div>;
}

import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { notify } from '../utils/notify';
import Icon from '../components/ui/Icon';
import Button from '../components/ui/Button';
import TextInput from '../components/ui/TextInput';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import SegmentedButton from '../components/ui/SegmentedButton';
import AuthorCredit from '../components/ui/AuthorCredit';
import { useAuth } from '../contexts/AuthContext';
import { useSettings, THEME_MODES } from '../contexts/SettingsContext';
import { useData } from '../contexts/DataContext';
import { useI18n } from '../i18n';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { isNonEmpty, isStrongPassword } from '../utils/validators';
import { ACCENT_PRESETS, AUTO_ACCENT, DEFAULT_ACCENT, getDeviceAccent, isLightColor, isValidHex } from '../theme';

const FONT_SIZES = ['sm', 'md', 'lg'];
const LANGUAGE_OPTIONS = [
  { id: 'en', label: 'English' },
  { id: 'vi', label: 'Tiếng Việt' },
  { id: 'system', labelKey: 'settings.language.system' },
];

/** A titled card. Children are rows separated by hairlines. */
function Section({ title, icon, children }) {
  return (
    <section className="overflow-hidden rounded-3xl bg-surface-container-low">
      <header className="flex items-center gap-3 px-4 pb-1 pt-4 sm:px-5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
          <Icon name={icon} size={20} />
        </span>
        <h2 className="text-title-md text-on-surface">{title}</h2>
      </header>
      <div className="divide-y divide-outline-variant/60 px-4 pb-2 sm:px-5">{children}</div>
    </section>
  );
}

/** Label + hint on the left, control on the right (stacked on phones when `stack`). */
function Row({ label, hint, stack = false, children }) {
  return (
    <div className={`flex gap-3 py-3.5 ${stack ? 'flex-col sm:flex-row sm:items-center sm:justify-between' : 'items-center justify-between'}`}>
      <div className="min-w-0 flex-1">
        <p className="text-title-sm text-on-surface">{label}</p>
        {hint && <p className="mt-0.5 text-body-sm text-on-surface-variant">{hint}</p>}
      </div>
      <div className={stack ? 'sm:w-80 sm:shrink-0' : 'shrink-0'}>{children}</div>
    </div>
  );
}

function ThemeColorPicker({ value, onChange }) {
  const { t } = useI18n();
  const current = (value || '').toLowerCase();
  const isAuto = value === AUTO_ACCENT;
  const isCustom = !isAuto && !ACCENT_PRESETS.some((p) => p.hex.toLowerCase() === current);
  const deviceColor = getDeviceAccent() || '#4CAF50';
  const ring = 'ring-2 ring-primary ring-offset-2 ring-offset-surface-container-low';
  const mode = 'state-layer flex min-w-0 items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-[background-color,box-shadow] duration-200 ease-emphasized';

  return (
    <div className="space-y-3" role="radiogroup" aria-label={t('settings.color')}>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" role="radio" aria-checked={isAuto} onClick={() => onChange(AUTO_ACCENT)} className={`${mode} ${isAuto ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container text-on-surface'}`}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white" style={{ backgroundColor: deviceColor }}>
            <Icon name={isAuto ? 'check' : 'smartphone'} size={20} className={isLightColor(deviceColor) ? 'text-black/70' : ''} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-title-sm">{t('settings.colors.autoShort')}</span>
            <span className="block truncate text-body-sm opacity-75">{t('settings.colorAutoShort')}</span>
          </span>
        </button>
        <label className={`${mode} relative cursor-pointer ${isCustom ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container text-on-surface'}`}>
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${isCustom ? (isLightColor(value) ? 'text-black/70' : 'text-white') : 'border border-outline text-on-surface-variant'}`}
            style={isCustom ? { backgroundColor: value } : undefined}
          >
            <Icon name={isCustom ? 'check' : 'colorize'} size={20} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-title-sm">{t('settings.colors.customShort')}</span>
            <span className="block truncate text-body-sm opacity-75">{isCustom ? value : t('settings.colorCustomHint')}</span>
          </span>
          <input
            type="color"
            value={isCustom ? value : deviceColor}
            aria-label={t('settings.colors.custom')}
            onChange={(e) => isValidHex(e.target.value) && onChange(e.target.value.toUpperCase())}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>
      </div>

      <div className="grid grid-cols-6 gap-2">
        {ACCENT_PRESETS.map((p) => {
          const active = !isAuto && p.hex.toLowerCase() === current;
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={t(`settings.colors.${p.id}`)}
              title={t(`settings.colors.${p.id}`)}
              onClick={() => onChange(p.hex)}
              className={`state-layer relative flex h-11 w-full items-center justify-center rounded-xl transition-[transform,box-shadow] duration-200 ease-emphasized active:scale-95 sm:h-12 ${isLightColor(p.swatch) ? 'text-black/70' : 'text-white'} ${active ? ring : ''}`}
              style={{ backgroundColor: p.swatch }}
            >
              {active && <Icon name="check" size={20} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const { t } = useI18n();
  const { user, logout, changePassword } = useAuth();
  const { settings, update, resetSettings } = useSettings();
  const data = useData();
  const { loading: dataLoading, importBackup } = data;
  const { canInstall, installed, promptInstall } = usePwaInstall();
  const navigate = useNavigate();

  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [pwSaving, setPwSaving] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [busy, setBusy] = useState(null); // 'json' | 'csv' | 'import'
  const fileRef = useRef(null);

  const isGoogleUser = user?.providerData?.[0]?.providerId === 'google.com';
  const isIos = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);
  const showInstall = !installed && (canInstall || isIos);

  const accent = settings.accentColor;
  const accentName =
    accent === AUTO_ACCENT
      ? t('settings.colorAutoHint')
      : ACCENT_PRESETS.find((p) => p.hex.toLowerCase() === (accent || '').toLowerCase())
        ? t(`settings.colors.${ACCENT_PRESETS.find((p) => p.hex.toLowerCase() === (accent || '').toLowerCase()).id}`)
        : t('settings.colors.customShort');

  async function handleChangePassword(e) {
    e.preventDefault();
    const errs = {};
    if (!isNonEmpty(pwForm.current)) errs.current = t('settings.pwCurrentRequired');
    if (!isStrongPassword(pwForm.next)) errs.next = t('settings.pwMin');
    if (pwForm.confirm !== pwForm.next) errs.confirm = t('settings.pwMismatch');
    setPwErrors(errs);
    if (Object.keys(errs).length) return;
    setPwSaving(true);
    const res = await changePassword(pwForm.current, pwForm.next);
    setPwSaving(false);
    if (res.success) {
      notify.success(t('settings.pwChanged'));
      setPwForm({ current: '', next: '', confirm: '' });
      setPwOpen(false);
    } else {
      notify.error(res.error);
    }
  }

  async function handleInstallClick() {
    setInstalling(true);
    await promptInstall();
    setInstalling(false);
  }

  async function handleExport(format) {
    if (data.transactions.length + data.categories.length + data.wallets.length === 0) {
      notify.warning(t('settings.exportEmpty'));
      return;
    }
    setBusy(format);
    try {
      const { exportBackup } = await import('../utils/backup');
      exportBackup(data, format);
    } catch (err) {
      console.error(err);
      notify.error(t('settings.exportError'));
    } finally {
      setBusy(null);
    }
  }

  async function handleImport(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy('import');
    try {
      const { parseBackupFile } = await import('../utils/backup');
      const parsed = await parseBackupFile(file, t);
      if (parsed.error) {
        notify.error(parsed.error);
        return;
      }
      const added = await importBackup(parsed.data);
      const total = added.transactions + added.categories + added.wallets + added.cafeShops + added.cafeDrinks;
      if (total > 0) notify.success(t('settings.imported', { n: total }));
      else notify.info(t('settings.importNothing'));
      if (parsed.errors.length) notify.warning(t('settings.importSkipped', { n: parsed.errors.length }));
    } catch (err) {
      console.error(err);
      notify.error(t('settings.importError'));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-3 pb-4 sm:space-y-4">
      {showInstall && (
        <section className="flex flex-col gap-3 rounded-3xl bg-primary-container p-4 text-on-primary-container sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15">
              <Icon name="install_mobile" size={22} />
            </span>
            <div className="min-w-0">
              <h2 className="text-title-md">{t('settings.installTitle')}</h2>
              <p className="mt-0.5 text-body-md opacity-85">{canInstall ? t('settings.installDesc') : t('settings.installIos')}</p>
            </div>
          </div>
          {canInstall && (
            <Button onClick={handleInstallClick} loading={installing} icon="download" className="shrink-0 self-stretch sm:self-auto">
              {t('settings.installNow')}
            </Button>
          )}
        </section>
      )}

      <Section title={t('settings.account')} icon="person">
        <div className="flex items-center gap-3 py-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-container text-title-lg font-bold text-on-primary-container">
            {user?.photoURL ? <img src={user.photoURL} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" /> : (user?.displayName || user?.email || '?')[0]?.toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="wrap-any text-title-md text-on-surface">{user?.displayName || t('settings.noName')}</p>
            <p className="wrap-any text-body-sm text-on-surface-variant">{user?.email}</p>
          </div>
        </div>

        {!isGoogleUser && (
          <div>
            <Row label={t('settings.password')}>
              <Button variant="tonal" size="sm" onClick={() => setPwOpen((o) => !o)}>
                {pwOpen ? t('common.close') : t('settings.changePassword')}
              </Button>
            </Row>
            {pwOpen && (
              <form onSubmit={handleChangePassword} className="mb-3 grid animate-slide-up grid-cols-1 gap-3 rounded-2xl bg-surface-container p-4" noValidate>
                <TextInput type="password" icon="lock" label={t('settings.pwCurrent')} value={pwForm.current} onChange={(e) => setPwForm((f) => ({ ...f, current: e.target.value }))} error={pwErrors.current} autoComplete="current-password" />
                <TextInput type="password" icon="lock_reset" label={t('settings.pwNew')} hint={t('settings.pwMinHint')} value={pwForm.next} onChange={(e) => setPwForm((f) => ({ ...f, next: e.target.value }))} error={pwErrors.next} autoComplete="new-password" />
                <TextInput type="password" icon="lock_reset" label={t('settings.pwConfirm')} value={pwForm.confirm} onChange={(e) => setPwForm((f) => ({ ...f, confirm: e.target.value }))} error={pwErrors.confirm} autoComplete="new-password" />
                <Button type="submit" icon="check" loading={pwSaving} className="sm:self-end">
                  {t('common.save')}
                </Button>
              </form>
            )}
          </div>
        )}

        <Row label={t('common.logout')}>
          <Button variant="outlined-danger" size="sm" icon="logout" onClick={() => setLogoutOpen(true)}>
            {t('common.logout')}
          </Button>
        </Row>
      </Section>

      <Section title={t('settings.language')} icon="translate">
        <div className="py-3.5">
          <SegmentedButton
            dense
            ariaLabel={t('settings.language')}
            value={settings.language}
            onChange={(language) => update({ language })}
            options={LANGUAGE_OPTIONS.map((o) => ({ id: o.id, label: o.labelKey ? t(o.labelKey) : o.label }))}
          />
        </div>
      </Section>

      <Section title={t('settings.appearance')} icon="palette">
        <div className="py-3.5">
          <p className="mb-2 text-title-sm text-on-surface">{t('settings.mode')}</p>
          <SegmentedButton dense ariaLabel={t('settings.mode')} value={settings.themeMode} onChange={(themeMode) => update({ themeMode })} options={THEME_MODES.map((m) => ({ id: m.id, label: t(m.labelKey), icon: m.icon }))} />
        </div>
        <div className="py-3.5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-title-sm text-on-surface">{t('settings.color')}</p>
              <p className="mt-0.5 text-body-sm text-on-surface-variant">{accentName}</p>
            </div>
            {accent !== DEFAULT_ACCENT && (
              <Button variant="text" size="sm" onClick={() => update({ accentColor: DEFAULT_ACCENT })} className="shrink-0">
                {t('settings.colorReset')}
              </Button>
            )}
          </div>
          <ThemeColorPicker value={accent} onChange={(accentColor) => update({ accentColor })} />
        </div>
        <div className="py-3.5">
          <p className="mb-2 text-title-sm text-on-surface">{t('settings.fontSize')}</p>
          <SegmentedButton dense ariaLabel={t('settings.fontSize')} value={settings.fontSize} onChange={(fontSize) => update({ fontSize })} options={FONT_SIZES.map((id) => ({ id, label: t(`settings.font.${id}`) }))} />
        </div>
        <Row label={t('settings.reset')}>
          <Button variant="text-danger" size="sm" icon="restart_alt" onClick={resetSettings}>
            {t('settings.resetBtn')}
          </Button>
        </Row>
      </Section>

      <Section title={t('settings.data')} icon="backup">
        <Row label={t('settings.exportAll')} hint={t('settings.exportAllHint')} stack>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="tonal" icon="download" loading={busy === 'json'} disabled={dataLoading || !!busy} onClick={() => handleExport('json')}>
              JSON
            </Button>
            <Button variant="tonal" icon="download" loading={busy === 'csv'} disabled={dataLoading || !!busy} onClick={() => handleExport('csv')}>
              CSV
            </Button>
          </div>
        </Row>
        <Row label={t('settings.import')} hint={t('settings.importHint')} stack>
          <input ref={fileRef} type="file" accept=".json,.csv,application/json,text/csv" className="hidden" onChange={handleImport} />
          <Button variant="outlined" icon="upload_file" loading={busy === 'import'} disabled={dataLoading || !!busy} onClick={() => fileRef.current?.click()} className="w-full">
            {t('settings.importBtn')}
          </Button>
        </Row>
      </Section>

      {/* The only place the author / AI credit appears in the app */}
      <AuthorCredit />
      <p className="pb-2 text-center text-body-sm text-on-surface-variant">Expenser v{__APP_VERSION__} · MIT</p>

      <ConfirmDialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={async () => {
          setLoggingOut(true);
          try {
            navigate('/login', { replace: true });
            await logout();
          } finally {
            setLoggingOut(false);
            setLogoutOpen(false);
          }
        }}
        loading={loggingOut}
        confirmText={t('common.logout')}
        confirmIcon="logout"
        message={t('settings.logoutConfirm')}
      />
    </div>
  );
}

import Icon from '../ui/Icon';
import IconButton from '../ui/IconButton';
import { useSettings, THEME_MODES } from '../../contexts/SettingsContext';
import { useI18n } from '../../i18n';

export default function Topbar({ title, scrolled, onSearchClick, onMenuClick }) {
  const { t } = useI18n();
  const { settings, cycleThemeMode } = useSettings();
  const currentMode = THEME_MODES.find((m) => m.id === settings.themeMode) || THEME_MODES[2];

  return (
    <header
      className={`sticky top-0 z-20 box-content flex h-16 items-center gap-1 px-2 transition-colors duration-300 sm:gap-2 sm:px-4 lg:px-6 ${scrolled ? 'bg-surface-container' : 'bg-surface'
        }`}
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      <IconButton icon="menu" label={t('nav.toggleMenu')} onClick={onMenuClick} className="min-[600px]:max-lg:hidden" />
      <h1 className="min-w-0 flex-1 wrap-any text-title-lg text-on-surface sm:text-headline-sm">{title}</h1>

      <button
        onClick={onSearchClick}
        className="state-layer hidden h-10 items-center gap-2 rounded-full bg-surface-container-high px-4 text-body-md text-on-surface-variant sm:flex"
      >
        <Icon name="search" size={18} />
        <span>{t('common.search')}</span>
        <kbd className="rounded-xs bg-surface-container-highest px-1.5 py-0.5 text-label-sm">Ctrl K</kbd>
      </button>
      <IconButton icon="search" label={t('common.search')} onClick={onSearchClick} className="sm:hidden" />
      <IconButton
        icon={currentMode.icon}
        label={`${t('topbar.themeMode')}: ${t(currentMode.labelKey)}`}
        onClick={cycleThemeMode}
      />
    </header>
  );
}

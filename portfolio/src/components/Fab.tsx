import { createSignal, For } from 'solid-js';
import { t, lang, setLangPref } from '../i18n';
import { S, setSettingsOpen } from '../settings';
import { Icon } from './Icon';

export function Fab(props: { showTop: boolean }) {
  const [open, setOpen] = createSignal(false);
  const cycle = () => S.theme[1](S.theme[0]() === 'light' ? 'dark' : S.theme[0]() === 'dark' ? 'system' : 'light');
  const icon = () => (S.theme[0]() === 'light' ? 'sun' : S.theme[0]() === 'dark' ? 'moon' : 'monitor');
  const items: [() => string, () => void, () => string][] = [
    [() => t('settings'), () => { setSettingsOpen(true); setOpen(false); }, () => 'sliders'],
    [() => t('theme'), cycle, icon],
    [() => (lang() === 'en' ? 'Tiếng Việt' : 'English'), () => setLangPref(lang() === 'en' ? 'vi' : 'en'), () => 'lang'],
  ];
  return (
    <div class={['fabm', { open: open() }]}>
      <For each={items}>{(it, i) => (
        <div class="fabi" style={{ '--i': i() }}>
          <button class="btn btn-t" tabindex={open() ? 0 : -1} onClick={it[1]}><Icon n={it[2]()} size={20} />{it[0]()}</button>
        </div>)}</For>
      <div class={['fabtop', { show: props.showTop }]}><div><div class="pad">
        <button class={['fab', 'sm', { show: props.showTop }]} aria-label={t('top')} tabindex={props.showTop ? 0 : -1} onClick={() => scrollTo({ top: 0, behavior: 'smooth' })}><Icon n="up" size={22} /></button>
      </div></div></div>
      <button class="fab" aria-label={t('menu')} aria-expanded={open() ? 'true' : 'false'} onClick={() => setOpen((o) => !o)}><Icon n="plus" size={28} /></button>
    </div>
  );
}

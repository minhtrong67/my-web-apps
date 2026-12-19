import { createEffect, For } from 'solid-js';
import { t, lang, setLang, type Key } from '../i18n';
import { mode, setMode, hue, setHue, shape, setShape, calm, setCalm, settingsOpen, setSettingsOpen, type Mode, type Shape } from '../settings';
import { SEEDS } from '../data/site';
import { Icon, bool } from './Icon';

export function Settings() {
  let dlg!: HTMLDialogElement;
  createEffect(() => settingsOpen(), (o) => {
    if (o && !dlg.open) dlg.showModal();
    if (!o && dlg.open) dlg.close();
  });
  const row = (label: Key, body: any) => (
    <div class="mb-5"><p class="lab mb-2" style={{ color: 'var(--osv)' }}>{t(label)}</p>{body}</div>
  );
  const modes: [Mode, string][] = [['light', 'sun'], ['dark', 'moon'], ['system', 'monitor']];
  const shapes: Shape[] = ['sharp', 'soft', 'expressive'];
  return (
    <dialog ref={dlg} class="dlg" aria-label={t('settings')} onClose={() => setSettingsOpen(false)}
      onClick={(e) => e.target === dlg && setSettingsOpen(false)}>
      <div class="p-7">
        <div class="mb-5 flex items-center justify-between">
          <h2 class="text-2xl font-extrabold">{t('settings')}</h2>
          <button class="btn ibtn" aria-label={t('close')} onClick={() => setSettingsOpen(false)}><Icon n="x" /></button>
        </div>
        {row('theme', <div class="seg"><For each={modes}>{(m) => (
          <button class="chip" aria-pressed={bool(mode() === m[0])} onClick={() => setMode(m[0])}><Icon n={m[1]} size={16} />{t(m[0] as Key)}</button>)}</For></div>)}
        {row('accent', <div class="seg"><For each={[...SEEDS]}>{(s) => (
          <button class="sw" aria-label={s[0]} aria-pressed={bool(hue() === s[1])} style={{ background: `oklch(.65 .17 ${s[1]})` }} onClick={() => setHue(s[1])} />)}</For></div>)}
        {row('shape', <div class="seg"><For each={shapes}>{(s) => (
          <button class="chip" aria-pressed={bool(shape() === s)} onClick={() => setShape(s)}><Icon n="shapes" size={16} />{t(s as Key)}</button>)}</For></div>)}
        {row('lang', <div class="seg"><For each={['en', 'vi'] as const}>{(l) => (
          <button class="chip" aria-pressed={bool(lang() === l)} onClick={() => setLang(l)}><Icon n="lang" size={16} />{l === 'en' ? 'English' : 'Tiếng Việt'}</button>)}</For></div>)}
        {row('motion', <button class="chip" aria-pressed={bool(calm())} onClick={() => setCalm((c) => !c)}><Icon n={calm() ? 'check' : 'zap'} size={16} />{t('calm')}</button>)}
      </div>
    </dialog>
  );
}

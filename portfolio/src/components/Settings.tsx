import { createEffect, For } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { t, langPref, setLangPref, type Key } from '../i18n';
import { S, resetAll, settingsOpen, setSettingsOpen, type Sig } from '../settings';
import { AVATAR_SHAPES } from '../shapes';
import { FONTS, loadFont } from '../fonts';
import { avatarHue, fileHue, systemHue } from '../color';
import { AVATAR } from '../data/site';
import { Icon, bool } from './Icon';

const SEEDS = [['Rose', 355], ['Plum', 320], ['Coral', 28], ['Amber', 75], ['Teal', 190], ['Blue', 255]] as const;
type Opt = [string, string, string?, boolean?]; // value, label (i18n key or raw), icon, raw
function Group(p: { s: Sig<any>; o: Opt[]; cols?: number }) {
  return (
    <div class="grp g" role="group" style={{ '--c': p.cols ?? p.o.length }}>
      <For each={p.o}>{(o) => (
        <button aria-pressed={bool(p.s[0]() === o[0])} onClick={() => p.s[1](o[0])}>
          {o[2] && <Icon n={o[2]} size={16} />}{o[3] ? o[1] : t(o[1] as Key)}
        </button>)}</For>
    </div>
  );
}
function Switch(p: { s: Sig<boolean>; label: Key }) {
  return (
    <div class="flex items-center justify-between gap-4">
      <span class="text-sm font-semibold">{t(p.label)}</span>
      <button class="swt" role="switch" aria-checked={bool(p.s[0]())} aria-label={t(p.label)} onClick={() => p.s[1](!p.s[0]())}>
        <i>{p.s[0]() && <Icon n="check" size={14} />}</i>
      </button>
    </div>
  );
}
const Row = (p: { label: Key; children: JSX.Element }) => (
  <section class="mb-7"><h3 class="lab mb-3 mt-0" style={{ color: 'var(--osv)' }}>{t(p.label)}</h3>{p.children}</section>
);
const Sub = (p: { k: Key }) => <p class="sub mb-2 mt-0 text-sm">{t(p.k)}</p>;

export function Settings() {
  let dlg!: HTMLDialogElement;
  let file!: HTMLInputElement;
  createEffect(() => settingsOpen(), (o) => {
    if (o && !dlg.open) { Object.keys(FONTS).forEach(loadFont); dlg.showModal(); }
    if (!o && dlg.open) dlg.close();
  });
  const pick = (h: number | null, src: string) => { if (h != null) { S.hue[1](h); S.source[1](src); } };
  return (
    <dialog ref={dlg} class="sheet" aria-label={t('settings')} onClose={() => setSettingsOpen(false)} onClick={(e) => e.target === dlg && setSettingsOpen(false)}>
      <header class="flex items-center justify-between px-5 pb-3 pt-5 sm:px-6 sm:pt-6">
        <h2 class="disp m-0 text-2xl font-extrabold">{t('settings')}</h2>
        <button class="btn btn-s ibtn" aria-label={t('close')} onClick={() => setSettingsOpen(false)}><Icon n="x" /></button>
      </header>
      <div class="overflow-y-auto px-5 pb-8 sm:px-6">
        <div class="card mb-7 flex items-center gap-4 p-4" aria-label={t('preview')} style={{ '--n': 0 }}>
          <span class="tile" style={{ background: 'var(--p)', color: 'var(--on-p)' }}><Icon n="palette" /></span>
          <div class="min-w-0 flex-1"><b class="disp block">Minh Trong</b>
            <div class="mt-2 flex flex-wrap gap-2"><span class="btn btn-f" style={{ height: '34px', padding: '0 1rem' }}>Button</span><span class="btn btn-t" style={{ height: '34px', padding: '0 1rem' }}>Tonal</span></div></div>
        </div>
        <Row label="theme"><Group cols={3} s={S.theme} o={[['light', 'light', 'sun'], ['dark', 'dark', 'moon'], ['system', 'system', 'monitor']]} /></Row>
        <Row label="color">
          <Sub k="my" />
          <div class="mb-5 grid grid-cols-3 gap-2">
            <button class="chip v" aria-pressed={bool(S.source[0]() === 'avatar')} onClick={() => avatarHue(AVATAR).then((h) => pick(h, 'avatar')).catch(() => {})}><Icon n="user" size={15} />{t('my_avatar')}</button>
            <button class="chip v" aria-pressed={bool(S.source[0]() === 'system')} onClick={() => pick(systemHue(), 'system')}><Icon n="monitor" size={15} />{t('my_system')}</button>
            <button class="chip v" aria-pressed={bool(S.source[0]() === 'image')} onClick={() => file.click()}><Icon n="image" size={15} />{t('my_image')}</button>
            <input ref={file} type="file" accept="image/*" class="sr" tabindex="-1" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) fileHue(f).then((h) => pick(h, 'image')).catch(() => {}); e.currentTarget.value = ''; }} />
          </div>
          <div class="mb-5 grid grid-cols-6 justify-items-center gap-2">
            <For each={[...SEEDS]}>{(c) => (
              <button class="sw" aria-label={c[0]} aria-pressed={bool(S.source[0]() === 'preset' && S.hue[0]() === c[1])} style={{ background: `oklch(.65 .17 ${c[1]})` }} onClick={() => { S.hue[1](c[1]); S.source[1]('preset'); }}>
                {S.source[0]() === 'preset' && S.hue[0]() === c[1] && <Icon n="check" size={18} />}</button>)}</For>
          </div>
          <label class="mb-5 block"><span class="sub mb-2 block text-sm">{t('hue')} · {S.hue[0]()}°</span>
            <input class="rng" type="range" min="0" max="360" value={S.hue[0]()} onInput={(e) => { S.hue[1](Number(e.currentTarget.value)); S.source[1]('preset'); }} /></label>
          <Sub k="variant" />
          <div class="mb-5"><Group cols={2} s={S.variant} o={[['tonal', 'tonal'], ['vibrant', 'vibrant'], ['neutral', 'neutral'], ['expressive', 'expressive']]} /></div>
          <Sub k="contrast" />
          <Group cols={3} s={S.contrast} o={[['standard', 'standard', 'contrast'], ['medium', 'medium'], ['high', 'high']]} />
        </Row>
        <Row label="font">
          <div class="fgrid"><For each={Object.entries(FONTS)}>{(f) => (
            <button class="ft" aria-pressed={bool(S.font[0]() === f[0])} onClick={() => S.font[1](f[0])} style={{ 'font-family': f[1].stack }}>
              <b>Aa</b><span>{f[0] === 'system' ? t('system') : f[1].name}</span></button>)}</For></div>
        </Row>
        <Row label="shape">
          <div class="mb-5"><Group cols={3} s={S.shape} o={[['sharp', 'sharp'], ['soft', 'soft'], ['expressive', 'expressive']]} /></div>
          <Sub k="avatar" />
          <div class="grid grid-cols-3 gap-2">
            <button class="av" aria-pressed={bool(S.avatar[0]() === 'auto')} onClick={() => S.avatar[1]('auto')} aria-label={t('auto')}><Icon n="wand" size={22} /></button>
            <For each={AVATAR_SHAPES}>{(a) => <button class="av" aria-label={a} aria-pressed={bool(S.avatar[0]() === a)} onClick={() => S.avatar[1](a)}><i style={{ '--x': `var(--sh-${a})` }} /></button>}</For>
          </div>
        </Row>
        <Row label="motion">
          <div class="mb-5"><Group cols={3} s={S.motion} o={[['expressive', 'm_exp', 'zap'], ['reduced', 'm_red'], ['off', 'm_off']]} /></div>
          <div class="flex flex-col gap-3"><Switch s={S.bg} label="bg" /><Switch s={S.glow} label="glow" /></div>
        </Row>
        <Row label="size"><Group cols={3} s={S.size} o={[['s', 's', 'type'], ['m', 'm'], ['l', 'l']]} /></Row>
        <Row label="density"><Group cols={2} s={S.density} o={[['comfortable', 'comfy', 'rows'], ['compact', 'compact']]} /></Row>
        <Row label="lang"><Group cols={3} s={[langPref, setLangPref, 'system'] as Sig<string>} o={[['system', 'system', 'lang'], ['en', 'English', undefined, true], ['vi', 'Tiếng Việt', undefined, true]]} /></Row>
        <button class="btn btn-o w-full" onClick={resetAll}><Icon n="refresh" size={18} />{t('reset')}</button>
      </div>
    </dialog>
  );
}

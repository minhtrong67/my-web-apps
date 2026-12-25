import { createEffect, For, Show } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { t, langPref, setLangPref, type Key } from '../i18n';
import { S, resetAll, settingsOpen, setSettingsOpen, type Sig } from '../settings';
import { AVATAR_SHAPES } from '../shapes';
import { FONTS, loadFont } from '../fonts';
import { avatarHue, fileHue } from '../color';
import { applyColor, refreshSource, syncSystem, pickFromScreen, hasDropper, canInstall, install, isInstalled } from '../system';
import { SEEDS, VARIANTS, WIN } from '../data/palettes';
import { AVATAR } from '../data/site';
import { Icon, bool } from './Icon';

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
function Switch(p: { s: Sig<boolean>; label: Key; cls?: string }) {
  return (
    <button class={p.cls ?? 'swt'} role="switch" aria-checked={bool(p.s[0]())} aria-label={t(p.label)} onClick={() => p.s[1](!p.s[0]())}>
      <i>{p.cls ? null : p.s[0]() && <Icon n="check" size={14} />}</i>
    </button>
  );
}
const Toggle = (p: { s: Sig<boolean>; label: Key }) => (
  <div class="flex items-center justify-between gap-4"><span class="text-sm font-semibold">{t(p.label)}</span><Switch s={p.s} label={p.label} /></div>
);
const Row = (p: { label: Key; children: JSX.Element }) => (
  <section class="mb-7"><h3 class="lab mb-3 mt-0" style={{ color: 'var(--osv)' }}>{t(p.label)}</h3>{p.children}</section>
);
const Sub = (p: { k: Key }) => <p class="sub mb-2 mt-0 text-sm">{t(p.k)}</p>;
const LANGS: Opt[] = [['system', 'system', 'lang'], ['en', 'English', undefined, true], ['vi', 'Tiếng Việt', undefined, true]];
const langSig = [langPref, setLangPref, 'system'] as Sig<string>;

// Image / system / screen color sources, shared by both styles.
function Sources(p: { current: string }) {
  let file!: HTMLInputElement;
  let note!: HTMLDivElement;
  const system = () => { if (!syncSystem()) note.hidden = false; };
  const hue = (h: number | null, src: string) => h != null && applyColor(`oklch(.6 .16 ${h})`, src);
  const chip = (src: string, icon: string, label: Key, run: () => void) => (
    <button class="chip v" aria-pressed={bool(p.current === src)} onClick={run}><Icon n={icon} size={15} />{t(label)}</button>
  );
  return (
    <>
      <div class="grid grid-cols-2 gap-2">
        {chip('system', 'monitor', S.design[0]() === 'fluent' ? 'winaccent' : 'my_system', system)}
        {chip('avatar', 'user', 'my_avatar', () => avatarHue(AVATAR).then((h) => hue(h, 'avatar')).catch(() => {}))}
        {chip('image', 'image', 'my_image', () => file.click())}
        {hasDropper() && chip('screen', 'wand', 'dropper', pickFromScreen)}
      </div>
      <input ref={file} type="file" accept="image/*" class="sr" tabindex="-1" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) fileHue(f).then((h) => hue(h, 'image')).catch(() => {}); e.currentTarget.value = ''; }} />
      <div ref={note} class="note mt-2" hidden={true}>
        <p class="m-0">{t('sys_note')}</p>
        <Show when={canInstall() && !isInstalled()}><button class="btn btn-f mt-2" style={{ height: '36px' }} onClick={install}><Icon n="down" size={16} />{t('install')}</button></Show>
      </div>
    </>
  );
}

function M3Panel() {
  const pickSeed = (hex: string | null) => { if (hex) applyColor(hex, 'preset'); else { S.hue[1](320); S.cs[1](1); S.source[1]('preset'); } };
  const seedOn = (hex: string | null) => S.source[0]() === 'preset' && (hex ? S.seed[0]() === hex : !S.seed[0]());
  return (
    <>
      <Row label="theme"><Group cols={3} s={S.theme} o={[['light', 'light', 'sun'], ['dark', 'dark', 'moon'], ['system', 'system', 'monitor']]} /></Row>
      <Row label="color">
        <Sub k="my" /><div class="mb-5"><Sources current={S.source[0]()} /></div>
        <div class="mb-5 grid grid-cols-7 justify-items-center gap-y-3">
          <For each={SEEDS}>{(c) => (
            <button class="sw" aria-label={c[0]} aria-pressed={bool(seedOn(c[1]))} style={{ background: c[1] ?? 'oklch(.65 .2 320)' }} onClick={() => { S.seed[1](c[1] ?? ''); pickSeed(c[1]); }}>
              {seedOn(c[1]) && <Icon n="check" size={16} />}</button>)}</For>
        </div>
        <label class="mb-5 block"><span class="sub mb-2 block text-sm">{t('hue')} · {S.hue[0]()}°</span>
          <input class="rng" type="range" min="0" max="360" value={S.hue[0]()} onInput={(e) => { S.hue[1](Number(e.currentTarget.value)); S.cs[1](1); S.source[1]('custom'); }} /></label>
        <Sub k="variant" />
        <div class="mb-5"><Group cols={3} s={S.variant} o={VARIANTS.map((v) => [v, v] as Opt)} /></div>
        <Sub k="contrast" />
        <Group cols={3} s={S.contrast} o={[['standard', 'standard', 'contrast'], ['medium', 'medium'], ['high', 'high']]} />
      </Row>
      <Row label="effects"><div class="flex flex-col gap-3"><Toggle s={S.frost} label="frost" /><Toggle s={S.bg} label="bg" /><Toggle s={S.glow} label="glow" /></div></Row>
      <Row label="font">
        <div class="fgrid"><For each={Object.entries(FONTS).filter((f) => !f[1].fluent)}>{(f) => (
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
      <Row label="motion"><Group cols={3} s={S.motion} o={[['expressive', 'm_exp', 'zap'], ['reduced', 'm_red'], ['off', 'm_off']]} /></Row>
      <Row label="size"><Group cols={3} s={S.size} o={[['s', 's', 'type'], ['m', 'm'], ['l', 'l']]} /></Row>
      <Row label="density"><Group cols={2} s={S.density} o={[['comfortable', 'comfy', 'rows'], ['compact', 'compact']]} /></Row>
      <Row label="lang"><Group cols={3} s={langSig} o={LANGS} /></Row>
    </>
  );
}

// Windows 11 Settings-style rows.
const FxRow = (p: { title: Key; desc?: Key; children: JSX.Element }) => (
  <div class="fx"><span><b>{t(p.title)}</b>{p.desc && <small>{t(p.desc)}</small>}</span>{p.children}</div>
);
function Radios(p: { s: Sig<any>; o: Opt[] }) {
  return (
    <div role="radiogroup" class="fx block">
      <For each={p.o}>{(o) => (
        <button class="frad" role="radio" aria-checked={bool(p.s[0]() === o[0])} onClick={() => p.s[1](o[0])}><i />{o[3] ? o[1] : t(o[1] as Key)}</button>)}</For>
    </div>
  );
}
const Head = (p: { k: Key }) => <h3 class="mb-2 mt-5 text-sm font-semibold">{t(p.k)}</h3>;

function FluentPanel() {
  return (
    <>
      <section><Head k="mode" /><Radios s={S.theme} o={[['light', 'light'], ['dark', 'dark'], ['system', 'system']]} /></section>
      <section>
        <Head k="accent" /><Sources current={S.fsource[0]()} />
        <Head k="wincolors" />
        <div class="grid grid-cols-8 gap-1">
          <For each={WIN}>{(c) => (
            <button class="wsw" aria-label={c.toUpperCase()} aria-pressed={bool(S.fsource[0]() === 'preset' && S.faccent[0]() === c)} style={{ background: c }} onClick={() => { S.faccent[1](c); S.fsource[1]('preset'); }}>
              {S.faccent[0]() === c && <Icon n="check" size={14} />}</button>)}</For>
        </div>
      </section>
      <section><Head k="effects" />
        <FxRow title="mica" desc="mica_d"><Switch cls="fsw" s={S.mica} label="mica" /></FxRow>
        <FxRow title="reveal" desc="reveal_d"><Switch cls="fsw" s={S.reveal} label="reveal" /></FxRow>
        <FxRow title="anim"><Switch cls="fsw" s={S.fanim} label="anim" /></FxRow>
      </section>
      <section><Head k="settings" />
        <FxRow title="rounded"><button class="fsw" role="switch" aria-label={t('rounded')} aria-checked={bool(S.fcorner[0]() === 'round')} onClick={() => S.fcorner[1](S.fcorner[0]() === 'round' ? 'square' : 'round')}><i /></button></FxRow>
        <FxRow title="compactf"><Switch cls="fsw" s={S.fcompact} label="compactf" /></FxRow>
        <FxRow title="size"><input class="fsl" type="range" min="90" max="125" step="5" aria-label={`${t('size')} ${S.fsize[0]()}%`} value={S.fsize[0]()} onChange={(e) => S.fsize[1](Number(e.currentTarget.value))} /></FxRow>
        <FxRow title="font">
          <select aria-label={t('font')} value={S.ffont[0]()} onChange={(e) => S.ffont[1](e.currentTarget.value)} class="h-8 px-2" style={{ background: 'var(--sl)', color: 'inherit', border: '1px solid var(--ov)', 'border-radius': 'var(--rs)' }}>
            <option value="segoe">Segoe UI Variable</option><option value="cascadia">Cascadia Code</option><option value="system">{t('system')}</option>
          </select>
        </FxRow>
      </section>
      <section class="mb-5"><Head k="lang" /><Radios s={langSig} o={LANGS} /></section>
    </>
  );
}

export function Settings() {
  let dlg!: HTMLDialogElement;
  const fluent = () => S.design[0]() === 'fluent';
  createEffect(() => settingsOpen(), (o) => {
    if (o && !dlg.open) { Object.keys(FONTS).forEach(loadFont); dlg.showModal(); }
    if (!o && dlg.open) dlg.close();
  });
  return (
    <dialog ref={dlg} class="sheet" aria-label={t('settings')} onClose={() => setSettingsOpen(false)} onClick={(e) => e.target === dlg && setSettingsOpen(false)}>
      <header class="flex items-center justify-between px-5 pb-3 pt-5 sm:px-6 sm:pt-6">
        <h2 class="disp m-0 text-2xl font-extrabold">{t(fluent() ? 'personalize' : 'settings')}</h2>
        <button class="btn btn-s ibtn" aria-label={t('close')} onClick={() => setSettingsOpen(false)}><Icon n="x" /></button>
      </header>
      <div class="overflow-y-auto px-5 pb-8 sm:px-6">
        <Row label="design"><Group cols={2} s={S.design} o={[['m3e', 'd_m3e', 'shapes'], ['fluent', 'd_fluent', 'grid']]} /></Row>
        <Show when={fluent()} fallback={<M3Panel />}><FluentPanel /></Show>
        <button class="btn btn-o mt-2 w-full" onClick={() => { resetAll(); setLangPref('system'); try { localStorage.removeItem('lang'); } catch {} refreshSource(AVATAR); }}><Icon n="refresh" size={18} />{t('reset')}</button>
      </div>
    </dialog>
  );
}

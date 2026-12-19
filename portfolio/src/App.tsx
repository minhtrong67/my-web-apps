import { createSignal, createEffect, onSettled, Loading, Errored, For } from 'solid-js';
import './styles.css';
import { t, lang, setLang, type Key } from './i18n';
import { mode, setMode, hue, shape, calm, setSettingsOpen } from './settings';
import { EMAIL, GH, AVATAR, CATS, STACK } from './data/site';
import { projects } from './data/projects';
import { Icon, Logo, bool } from './components/Icon';
import { Settings } from './components/Settings';
import { Projects } from './components/Projects';
import { GithubStats } from './components/Github';
import type { Cat } from './types';

// 12-lobed "cookie" shape for the hero ring.
const COOKIE = `polygon(${Array.from({ length: 144 }, (_, i) => {
  const a = (i / 144) * Math.PI * 2, r = 46 + 4 * Math.sin(a * 12);
  return `${(50 + r * Math.cos(a)).toFixed(2)}% ${(50 + r * Math.sin(a)).toFixed(2)}%`;
}).join(',')})`;
const NAV = [['home', 'home'], ['about', 'user'], ['projects', 'grid'], ['stack', 'code'], ['github', 'github'], ['contact', 'mail']] as const;
const MARQ = ['React', 'SolidJS', 'TypeScript', 'Tauri', 'Rust', 'Kotlin', 'Jetpack Compose', 'Firebase', 'Tailwind CSS', 'Material 3 Expressive', 'Fluent Design', 'ASP.NET Core'];

function Hero() {
  const [r, setR] = createSignal(0);
  onSettled(() => { const id = setInterval(() => setR((v) => (v + 1) % 4), 2200); return () => clearInterval(id); });
  const orbit = [['globe', 'c_web', 'left-0 top-10', '0s'], ['monitor', 'c_desktop', 'right-0 top-24', '.8s'], ['phone', 'c_android', 'left-2 bottom-12', '1.6s'], ['box', 'c_extension', 'right-4 bottom-2', '2.4s']] as const;
  return (
    <section id="home" class="grid min-h-screen items-center gap-8 pb-16 pt-28 md:grid-cols-[1.35fr_1fr]">
      <div>
        <p class="lab mb-3" style={{ animation: 'pop .6s both' }}>{t('hello')}</p>
        <h1 class="disp font-extrabold leading-[.9]" style={{ 'font-size': 'clamp(3.6rem, 12vw, 9.5rem)', animation: 'pop .7s .1s both' }}>
          Minh<br />Trong<span style={{ color: 'var(--p)' }}>.</span></h1>
        <div class="disp mt-4 grid text-2xl font-bold md:text-3xl" style={{ color: 'var(--p)', 'min-height': '2.4rem' }} aria-live="off">
          <For each={[0, 1, 2, 3]}>{(i) => <span class={['role', { on: r() === i }]}>{t(`role${i}` as Key)}</span>}</For>
        </div>
        <p class="mt-5 max-w-xl text-lg" style={{ animation: 'pop .7s .25s both' }}>{t('lead')}</p>
        <p class="sub mt-2 max-w-xl" style={{ animation: 'pop .7s .3s both' }}>{t('sub')}</p>
        <div class="mt-8 flex flex-wrap gap-3" style={{ animation: 'pop .7s .4s both' }}>
          <a href="#projects" class="btn btn-f"><Icon n="grid" size={18} />{t('cta_work')}</a>
          <a href={GH} target="_blank" rel="noopener noreferrer" class="btn btn-t"><Icon n="github" size={18} />{t('cta_gh')}</a>
          <a href="#contact" class="btn btn-o"><Icon n="mail" size={18} />{t('cta_hi')}</a>
        </div>
      </div>
      <div class="relative mx-auto aspect-square w-[min(80vw,430px)]" style={{ animation: 'pop .9s .2s both' }}>
        <div class="spin absolute inset-0" style={{ background: 'var(--pc)', 'clip-path': COOKIE }} />
        <div class="blob absolute inset-[13%]" style={{ background: 'var(--p)' }}>
          <img src={AVATAR} alt="Minh Trong" width="400" height="400" class="h-full w-full object-cover" style={{ opacity: '.96' }} />
        </div>
        <For each={orbit}>{(o) => (
          <span class={`float card absolute flex items-center gap-2 px-3 py-2 text-sm font-semibold ${o[2]}`}
            style={{ 'animation-delay': o[3], 'border-radius': 'var(--rp)', background: 'var(--sh)' }}><Icon n={o[0]} size={16} />{t(o[1] as Key)}</span>)}</For>
      </div>
    </section>
  );
}

function About() {
  const hl = [['code', 'hl0', 'sh-a', 'pc'], ['zap', 'hl1', 'sh-b', 'tc'], ['palette', 'hl2', 'sh-c', 'sc'], ['user', 'hl3', 'sh-d', 'ec']] as const;
  return (
    <section id="about" class="py-20">
      <div class="grid gap-4 md:grid-cols-[1.3fr_1fr]">
        <div class="card sh-a p-8 md:p-12" data-r>
          <p class="lab mb-2">{t('nav_about')}</p>
          <h2 class="mb-4 text-3xl font-extrabold md:text-5xl">{t('about_t')}</h2>
          <p class="mb-3 text-lg">{t('about_p1')}</p><p class="sub">{t('about_p2')}</p>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <For each={hl}>{(h, i) => (
            <div class={`${h[2]} flex flex-col justify-between p-5`} data-r style={{ '--i': i() + 1, background: `var(--${h[3]})`, color: `var(--on-${h[3]})`, 'min-height': '9rem' }}>
              <Icon n={h[0]} size={28} /><b class="disp text-lg leading-tight">{t(h[1] as Key)}</b></div>)}</For>
        </div>
      </div>
      <div class="mt-20">
        <h2 class="mb-2 text-3xl font-extrabold md:text-5xl" data-r>{t('plat_t')}</h2>
        <p class="sub mb-8" data-r>{t('plat_s')}</p>
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <For each={['web', 'desktop', 'android', 'extension'] as Cat[]}>{(c, i) => (
            <a href={`${GH}/${CATS[c].repo}`} target="_blank" rel="noopener noreferrer" data-r style={{ '--i': i(), background: `var(--${['pc', 'tc', 'sc', 'ec'][i()]})`, color: `var(--on-${['pc', 'tc', 'sc', 'ec'][i()]})`, 'text-decoration': 'none' }}
              class={`lift ${['sh-a', 'sh-b', 'sh-c', 'sh-a'][i()]} flex flex-col gap-3 p-6`}>
              <span class="flex items-center justify-between"><Icon n={CATS[c].icon} size={34} /><Icon n="out" /></span>
              <h3 class="text-2xl font-extrabold">{t(`c_${c}` as Key)}</h3>
              <p class="text-sm">{t(`p_${c}` as Key)}</p>
              <div class="mt-auto flex flex-wrap gap-1.5"><For each={CATS[c].tech.slice(0, 4)}>{(x) => <span class="tag" style={{ background: 'color-mix(in oklab, currentColor 12%, transparent)' }}>{x}</span>}</For></div>
              <b class="disp text-3xl">{projects.filter((p) => p.cat === c).length} <span class="text-sm font-semibold">{t('apps')}</span></b>
            </a>)}</For>
        </div>
      </div>
    </section>
  );
}

function Stack() {
  const tones = ['pc', 'tc', 'sc', 'ec'];
  return (
    <section id="stack" class="py-20">
      <p class="lab" data-r>{t('nav_stack')}</p>
      <h2 class="mb-2 text-4xl font-extrabold md:text-6xl" data-r>{t('stack_t')}</h2>
      <p class="sub mb-8" data-r>{t('stack_s')}</p>
      <div class="grid gap-4 md:grid-cols-3">
        <For each={STACK}>{(g, i) => (
          <div class={`card ${['sh-a', 'sh-d', 'sh-b'][i() % 3]} p-6`} data-r style={{ '--i': i() % 3 }}>
            <div class="mb-4 flex items-center gap-3"><span class="grid h-11 w-11 place-items-center sh-c" style={{ background: `var(--${tones[i() % 4]})`, color: `var(--on-${tones[i() % 4]})` }}><Icon n={g[1]} /></span>
              <h3 class="text-lg font-bold">{t(g[0] as Key)}</h3></div>
            <div class="flex flex-wrap gap-2"><For each={g[2]}>{(x) => <span class="chip" style={{ cursor: 'default' }}>{x}</span>}</For></div>
          </div>)}</For>
      </div>
      <div class="mt-20">
        <h2 class="mb-2 text-3xl font-extrabold md:text-5xl" data-r>{t('design_t')}</h2>
        <p class="sub mb-8" data-r>{t('design_s')}</p>
        <div class="grid gap-4 md:grid-cols-2">
          <div class="sh-a p-8" data-r style={{ background: 'var(--pc)', color: 'var(--on-pc)' }}>
            <h3 class="disp mb-2 text-3xl font-extrabold">Material 3 Expressive</h3><p class="mb-6">{t('m3_p')}</p>
            <div class="flex flex-wrap items-center gap-3">
              <span class="btn btn-f">Button</span>
              <span class="grid h-14 w-14 place-items-center blob" style={{ background: 'var(--p)', color: 'var(--on-p)' }}><Icon n="star" /></span>
              <For each={['p', 'sc', 'tc', 'ec']}>{(c) => <span class="h-9 w-9 rounded-full" style={{ background: `var(--${c})` }} />}</For>
            </div>
          </div>
          <div class="sh-d p-8" data-r style={{ '--i': 1, background: 'linear-gradient(135deg,var(--sh),var(--sm))', 'box-shadow': 'inset 0 0 0 1px var(--ov)' }}>
            <h3 class="disp mb-2 text-3xl font-extrabold">Fluent Design</h3><p class="sub mb-6">{t('fl_p')}</p>
            <div class="flex items-center gap-3 p-3" style={{ background: 'color-mix(in oklab,var(--s) 70%,transparent)', 'border-radius': '8px', 'box-shadow': '0 4px 14px -6px #0005, inset 0 0 0 1px var(--ov)' }}>
              <Icon n="monitor" /><span class="flex-1 text-sm font-semibold">Mica · Depth · Light</span>
              <span class="px-3 py-1 text-sm" style={{ background: 'var(--p)', color: 'var(--on-p)', 'border-radius': '4px' }}>Accept</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  const [active, setActive] = createSignal('home');
  const [ready, setReady] = createSignal(false);
  const [showTop, setShowTop] = createSignal(false);
  const [copied, setCopied] = createSignal(false);
  let navUl!: HTMLUListElement;
  let ind!: HTMLSpanElement;

  createEffect(() => [mode(), hue(), shape(), calm()] as const, ([m, h, s, c]) => {
    const d = document.documentElement;
    d.dataset.theme = m === 'dark' || (m === 'system' && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    d.style.setProperty('--h', String(h));
    d.dataset.shape = s;
    c ? d.setAttribute('data-calm', 'on') : d.removeAttribute('data-calm');
    try { localStorage.setItem('theme', m); localStorage.setItem('hue', String(h)); localStorage.setItem('shape', s); localStorage.setItem('calm', c ? '1' : '0'); } catch {}
  });
  createEffect(() => lang(), (l) => { document.documentElement.lang = l; try { localStorage.setItem('lang', l); } catch {} });
  const place = () => {
    const el = navUl?.querySelector<HTMLElement>(`[data-id="${active()}"]`);
    if (el && ind) { ind.style.width = `${el.offsetWidth}px`; ind.style.transform = `translateX(${el.offsetLeft}px)`; }
  };
  createEffect(() => [active(), lang()] as const, place);

  onSettled(() => {
    setReady(true);
    document.fonts?.ready.then(place);
    const reveal = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('in')), { threshold: 0.12 });
    document.querySelectorAll('[data-r]').forEach((el) => reveal.observe(el));
    const spy = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-40% 0px -55% 0px' });
    NAV.forEach(([id]) => { const el = document.getElementById(id); el && spy.observe(el); });
    const onScroll = () => setShowTop(scrollY > 700);
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', place);
    return () => { reveal.disconnect(); spy.disconnect(); removeEventListener('scroll', onScroll); removeEventListener('resize', place); };
  });

  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  const copy = async () => { await navigator.clipboard.writeText(EMAIL); setCopied(true); setTimeout(() => setCopied(false), 1600); };
  const cycle = () => setMode((m) => (m === 'light' ? 'dark' : m === 'dark' ? 'system' : 'light'));

  return (
    <>
      <div class={['boot', { off: ready() }]} aria-hidden="true"><Logo size={84} /></div>
      <nav class="nav" aria-label="Main">
        <a href="#home" class="brand mr-2 flex items-center gap-2 font-extrabold no-underline" style={{ color: 'inherit' }}><Logo size={30} />minhtrong67</a>
        <ul ref={navUl}>
          <span class="ind" ref={ind} />
          <For each={NAV}>{(n) => (
            <li><button data-id={n[0]} aria-current={bool(active() === n[0])} onClick={() => go(n[0])}><Icon n={n[1]} size={18} /><span class="lbl">{t(`nav_${n[0]}` as Key)}</span></button></li>)}</For>
        </ul>
        <button class="btn ibtn" aria-label="Theme" onClick={cycle}><Icon n={mode() === 'light' ? 'sun' : mode() === 'dark' ? 'moon' : 'monitor'} /></button>
      </nav>

      <main class="mx-auto max-w-6xl px-5">
        <Hero />
      </main>
      <div class="overflow-hidden py-5" style={{ background: 'var(--p)', color: 'var(--on-p)', transform: 'rotate(-1.2deg)', margin: '0 -2%' }} aria-hidden="true">
        <div class="marq disp text-2xl font-extrabold"><For each={[...MARQ, ...MARQ]}>{(x) => <span class="flex items-center gap-10">{x}<Icon n="star" size={18} /></span>}</For></div>
      </div>
      <main class="mx-auto max-w-6xl px-5">
        <About />
        <Projects />
        <Stack />
        <section id="github" class="py-20">
          <p class="lab" data-r>{t('nav_github')}</p>
          <h2 class="mb-8 text-4xl font-extrabold md:text-6xl" data-r>{t('gh_t')}</h2>
          <Errored fallback={<p role="alert">{t('error')}</p>}><Loading fallback={<p>{t('loading')}</p>}><GithubStats /></Loading></Errored>
        </section>
        <section id="contact" class="sh-b mb-20 p-8 md:p-14" data-r style={{ background: 'var(--tc)', color: 'var(--on-tc)' }}>
          <h2 class="mb-3 text-4xl font-extrabold md:text-6xl">{t('contact_t')}</h2>
          <p class="mb-2 max-w-xl">{t('contact_s')}</p><p class="disp mb-8 text-2xl font-bold">{EMAIL}</p>
          <div class="flex flex-wrap gap-3">
            <button class="btn btn-f" onClick={copy}><Icon n={copied() ? 'check' : 'copy'} size={18} />{copied() ? t('copied') : t('copy')}</button>
            <a class="btn btn-t" href={`mailto:${EMAIL}`}><Icon n="mail" size={18} />{t('mail')}</a>
            <a class="btn btn-o" href={GH} target="_blank" rel="noopener noreferrer"><Icon n="github" size={18} />GitHub</a>
          </div>
        </section>
      </main>

      <footer class="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-5 pb-28 pt-4 text-sm md:pb-10">
        <Logo size={34} /><b>Minh Trong</b><span class="sub">{t('footer')} © {new Date().getFullYear()}</span>
        <span class="ml-auto flex gap-2">
          <a class="btn ibtn" href={GH} aria-label="GitHub" target="_blank" rel="noopener noreferrer"><Icon n="github" /></a>
          <a class="btn ibtn" href={`mailto:${EMAIL}`} aria-label="Email"><Icon n="mail" /></a>
        </span>
      </footer>

      <div class="fixed bottom-24 right-4 z-20 flex flex-col gap-3 md:bottom-6 md:right-6">
        <button class={['btn btn-t ibtn', { hidden: !showTop() }]} aria-label={t('top')} onClick={() => scrollTo({ top: 0, behavior: 'smooth' })}><Icon n="up" /></button>
        <button class="btn btn-f ibtn" style={{ width: '56px', height: '56px' }} aria-label={t('settings')} onClick={() => setSettingsOpen(true)}><Icon n="sliders" /></button>
      </div>
      <Settings />
    </>
  );
}

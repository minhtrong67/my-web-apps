import { createSignal, createEffect, onSettled, Loading, Errored, For } from 'solid-js';
import './styles.css';
import { t, lang, type Key } from './i18n';
import { loadFont } from './fonts';
import { toRgb, refreshSource, syncSystem } from './system';
import { S } from './settings';
import { SHAPE_VARS, AVATAR_SHAPES } from './shapes';
import { EMAIL, DISCORD, GH, AVATAR, CATS, STACK, type Cat } from './data/site';
import { Icon, Logo, bool } from './components/Icon';
import { Settings } from './components/Settings';
import { Fab } from './components/Fab';
import { GithubStats } from './components/Github';
import { TechChip } from './components/Tech';
import { Tooltip } from './components/Tooltip';

const NAV = [['home', 'home'], ['about', 'user'], ['projects', 'grid'], ['stack', 'code'], ['github', 'github'], ['contact', 'mail']] as const;
const MARQ = ['React', 'SolidJS', 'TypeScript', 'Tauri', 'Rust', 'Kotlin', 'Jetpack Compose', 'Firebase', 'Tailwind CSS', 'Material 3 Expressive', 'Fluent Design', 'ASP.NET Core'];
const TONES = ['pc', 'tc', 'sc', 'ec'] as const;
const tone = (i: number) => ({ background: `var(--${TONES[i % 4]})`, color: `var(--on-${TONES[i % 4]})` });

const Head = (p: { id: Key; title: Key; sub?: Key }) => (
  <header class="sec-head" data-r><p class="lab">{t(p.id)}</p><h2>{t(p.title)}</h2>{p.sub && <p class="sub m-0 text-lg">{t(p.sub)}</p>}</header>
);

function Hero() {
  const [r, setR] = createSignal(0);
  const [si, setSi] = createSignal(0);
  onSettled(() => {
    const a = setInterval(() => setR((v) => (v + 1) % 4), 2300);
    const b = setInterval(() => S.avatar[0]() === 'auto' && setSi((v) => (v + 1) % AVATAR_SHAPES.length), 3400);
    return () => { clearInterval(a); clearInterval(b); };
  });
  const cur = () => (S.avatar[0]() === 'auto' ? AVATAR_SHAPES[si()] : S.avatar[0]());
  const letters = (w: string, o = 0) => <For each={w.split('')}>{(c, i) => <span class="ltr" style={{ '--i': i() + o }}>{c}</span>}</For>;
  const chips = [['globe', 'c_web', 'left-0 top-0'], ['monitor', 'c_desktop', 'right-0 top-0'], ['phone', 'c_android', 'bottom-0 left-0'], ['box', 'c_extension', 'bottom-0 right-0']] as const;
  return (
    <section id="home" class="hero wrap grid items-center gap-8 pb-10 md:min-h-svh md:grid-cols-12 md:gap-12 md:pb-20">
      <div class="md:col-span-7">
        <p class="lab mb-4 in-up">{t('hello')}</p>
        <h1 class="m-0 font-extrabold leading-[.92]" style={{ 'font-size': 'clamp(3.4rem, 13vw, 8.2rem)' }}>
          <span class="block">{letters('Minh')}</span>
          <span class="block">{letters('Trong', 4)}<span style={{ color: 'var(--p)' }} class="ltr" >.</span></span>
        </h1>
        <div class="disp mt-4 grid text-xl font-bold sm:text-2xl md:text-3xl" style={{ color: 'var(--p)', 'min-height': '2.2rem' }}>
          <For each={[0, 1, 2, 3]}>{(i) => <span class={['role', { on: r() === i }]}>{t(`role${i}` as Key)}</span>}</For>
        </div>
        <p class="in-up mt-5 max-w-xl text-lg sm:text-xl" style={{ '--d': '.3s' }}>{t('lead')}</p>
        <p class="sub in-up mt-2 max-w-xl" style={{ '--d': '.38s' }}>{t('sub')}</p>
        <div class="in-up mt-7 grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-3 md:mt-9" style={{ '--d': '.46s' }}>
          <a href="#projects" class="btn btn-f col-span-2 sm:col-span-1" data-tip={t('tip_work')}><Icon n="grid" size={18} />{t('cta_work')}</a>
          <a href={GH} target="_blank" rel="noopener noreferrer" class="btn btn-t" data-tip={t('tip_gh')}><Icon n="github" size={18} />{t('cta_gh')}</a>
          <a href="#contact" class="btn btn-o" data-tip={t('tip_hi')}><Icon n="mail" size={18} />{t('cta_hi')}</a>
        </div>
      </div>
      <div class="md:col-span-5">
        <button class="in-up relative mx-auto block aspect-square w-full max-w-[min(72vw,420px)] cursor-pointer border-0 bg-transparent p-0" style={{ '--d': '.2s' }}
          aria-label="Minh Trong" data-tip={t('tip_shape')} onClick={() => S.avatar[0]() === 'auto' && setSi((v) => (v + 1) % AVATAR_SHAPES.length)}>
          <span class="spin absolute inset-0" style={{ background: 'var(--pc)', 'clip-path': 'var(--sh-burst)' }} />
          <span class="avs absolute inset-[9%]" style={{ background: 'var(--p)', 'clip-path': `var(--sh-${cur()})` }} />
          <img src={AVATAR} crossorigin="anonymous" alt="Minh Trong" width="400" height="400" class="avs absolute inset-[13%] h-[74%] w-[74%] object-cover" style={{ 'clip-path': `var(--sh-${cur()})` }} />
          <For each={chips}>{(c, i) => (
            <span class={`float card absolute flex items-center gap-2 px-3 py-2 text-sm font-semibold ${c[2]}`} style={{ 'animation-delay': `${i() * 0.7}s`, 'border-radius': 'var(--rp)', background: 'var(--sh)' }}>
              <Icon n={c[0]} size={16} />{t(c[1] as Key)}</span>)}</For>
        </button>
      </div>
    </section>
  );
}

function About() {
  const hl = [['code', 'hl0'], ['zap', 'hl1'], ['palette', 'hl2'], ['user', 'hl3']] as const;
  return (
    <section id="about" class="wrap sec">
      <div class="grid-a items-stretch md:grid-cols-12">
        <div class="card flex flex-col justify-center p-6 sm:p-8 md:col-span-7 md:p-12" data-r style={{ 'border-radius': 'var(--r-xl)' }}>
          <p class="lab mb-3">{t('nav_about')}</p>
          <h2 class="mb-4 mt-0 text-3xl font-extrabold leading-tight sm:text-4xl md:text-5xl">{t('about_t')}</h2>
          <p class="mb-3 mt-0 text-base sm:text-lg">{t('about_p1')}</p><p class="sub m-0">{t('about_p2')}</p>
        </div>
        <div class="grid-a grid-cols-2 md:col-span-5">
          <For each={hl}>{(h, i) => (
            <div class="card lift flex flex-col justify-between p-5 sm:p-6" data-r style={{ '--i': i() + 1, ...tone(i()), 'min-height': '9.5rem' }}>
              <span class="tile" style={{ background: 'color-mix(in oklab, currentColor 14%, transparent)', 'clip-path': `var(--sh-${['cookie9', 'sunny', 'gem', 'cookie6'][i()]})` }}><Icon n={h[0]} size={26} /></span>
              <b class="disp text-lg leading-tight sm:text-xl">{t(h[1] as Key)}</b></div>)}</For>
        </div>
      </div>
    </section>
  );
}

function Projects() {
  return (
    <section id="projects" class="wrap sec">
      <Head id="nav_projects" title="proj_t" sub="proj_s" />
      <div class="grid-a md:grid-cols-2">
        <For each={['web', 'desktop', 'android', 'extension'] as Cat[]}>{(c, i) => (
          <article class="card lift flex flex-col gap-5 p-5 sm:p-7" data-r style={{ '--i': i() % 2 }}>
            <div class="flex items-start justify-between gap-4">
              <span class="tile" style={{ ...tone(i()), width: '4.5rem', height: '4.5rem' }}><Icon n={CATS[c].icon} size={30} /></span>
              <div class="text-right"><div class="disp text-5xl font-extrabold leading-none" style={{ color: 'var(--p)' }}>{CATS[c].apps}</div><div class="sub text-sm">{t('apps')}</div></div>
            </div>
            <div><h3 class="m-0 text-2xl font-extrabold">{t(`c_${c}` as Key)}</h3>
              <code class="sub text-sm">{CATS[c].repo}</code><p class="mb-0 mt-3">{t(`p_${c}` as Key)}</p></div>
            <div class={['cgrid', 'pg', { c3: CATS[c].tech.length !== 4 }]}><For each={CATS[c].tech}>{(x) => <TechChip name={x} />}</For></div>
            <div class="mt-auto grid grid-cols-2 gap-3 pt-2">
              <a class={['btn btn-f', { 'col-span-2': !CATS[c].live && !CATS[c].dl }]} data-tip={t('tip_source')} href={`${GH}/${CATS[c].repo}`} target="_blank" rel="noopener noreferrer"><Icon n="github" size={18} />{t('source')}</a>
              {CATS[c].live && <a class="btn btn-t" data-tip={t('tip_open')} href={CATS[c].live} target="_blank" rel="noopener noreferrer"><Icon n="out" size={18} />{t('live')}</a>}
              {CATS[c].dl && <a class="btn btn-t" data-tip={t('tip_dl')} href={CATS[c].dl} target="_blank" rel="noopener noreferrer"><Icon n="down" size={18} />{t('download')}</a>}
            </div>
          </article>)}</For>
      </div>
    </section>
  );
}

function Stack() {
  return (
    <section id="stack" class="wrap sec">
      <Head id="nav_stack" title="stack_t" sub="stack_s" />
      <div class="grid-a sm:grid-cols-2 lg:grid-cols-3">
        <For each={STACK}>{(g, i) => (
          <div class="card lift flex flex-col gap-4 p-5 sm:p-6" data-r style={{ '--i': i() % 3 }}>
            <div class="flex items-center gap-3">
              <span class="tile" style={{ ...tone(i()), width: '3rem', height: '3rem' }}><Icon n={g[1]} size={22} /></span>
              <h3 class="m-0 text-xl font-bold">{t(g[0] as Key)}</h3></div>
            <div class="cgrid" style={{ 'grid-template-columns': 'repeat(2, 1fr)' }}><For each={g[2]}>{(x) => <TechChip name={x} />}</For></div>
          </div>)}</For>
      </div>
      <div class="mt-24">
        <Head id="nav_stack" title="design_t" sub="design_s" />
        <div class="grid-a md:grid-cols-2">
          <div class="flex flex-col gap-6 p-6 sm:p-8" data-r style={{ background: 'var(--pc)', color: 'var(--on-pc)', 'border-radius': 'var(--r-xl)' }}>
            <div><h3 class="m-0 text-3xl font-extrabold">Material 3 Expressive</h3><p class="mb-0 mt-2">{t('m3_p')}</p></div>
            <div class="grid grid-cols-3 gap-3 sm:grid-cols-6">
              <For each={['cookie9', 'sunny', 'gem', 'pentagon', 'squircle', 'cookie4']}>{(s, i) => <span class="tile aspect-square w-full" style={{ background: `var(--${i() % 2 ? 'p' : 'on-pc'})`, 'clip-path': `var(--sh-${s})`, height: 'auto' }} />}</For>
            </div>
            <div class="grp g" style={{ '--c': 3 }}><button aria-pressed="true">Going</button><button>Maybe</button><button>No</button></div>
          </div>
          <div class="flex flex-col gap-6 p-6 sm:p-8" data-r style={{ '--i': 1, background: 'linear-gradient(145deg,var(--sh),var(--sm))', 'box-shadow': 'inset 0 0 0 1px var(--ov)', 'border-radius': 'var(--r-xl)' }}>
            <div><h3 class="m-0 text-3xl font-extrabold">Fluent Design</h3><p class="sub mb-0 mt-2">{t('fl_p')}</p></div>
            <div class="flex items-center gap-3 p-4" style={{ background: 'color-mix(in oklab,var(--s) 65%,transparent)', 'border-radius': '8px', 'box-shadow': '0 6px 18px -8px #0006, inset 0 0 0 1px var(--ov)' }}>
              <Icon n="monitor" /><span class="flex-1 text-sm font-semibold">Mica · Depth · Light</span>
              <span class="px-4 py-1.5 text-sm font-semibold" style={{ background: 'var(--p)', color: 'var(--on-p)', 'border-radius': '4px' }}>Accept</span>
            </div>
            <div class="flex gap-2">{['p', 'pc', 'sc', 'tc', 'ec'].map((c) => <span class="h-9 flex-1" style={{ background: `var(--${c})`, 'border-radius': '6px' }} />)}</div>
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
  const [copied, setCopied] = createSignal('');
  let navUl!: HTMLUListElement;
  let ind!: HTMLSpanElement;

  createEffect(() => Object.fromEntries(Object.entries(S).map(([k, [get]]) => [k, get()])) as Record<string, any>, (v) => {
    const d = document.documentElement, f = v.design === 'fluent';
    d.dataset.theme = v.theme === 'dark' || (v.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    d.style.setProperty('--h', String(v.hue)); d.style.setProperty('--cs', String(v.cs));
    const [r, g, b] = toRgb(v.faccent);
    d.style.setProperty('--fa', v.faccent); d.style.setProperty('--fon', 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#000' : '#fff');
    d.style.setProperty('--ffs', String(v.fsize / 100));
    const data = { design: v.design, variant: v.variant, contrast: v.contrast, shape: v.shape, frost: v.frost, mica: v.mica, fcorner: v.fcorner,
      motion: f ? (v.fanim ? 'expressive' : 'off') : v.motion, font: f ? v.ffont : v.font, size: f ? 'm' : v.size,
      density: f ? (v.fcompact ? 'compact' : 'comfortable') : v.density, bg: f ? false : v.bg, glow: f ? v.reveal : v.glow };
    for (const [k, x] of Object.entries(data)) d.dataset[k] = String(x);
    loadFont(data.font);
  });
  createEffect(() => lang(), (l) => { document.documentElement.lang = l; });
  // Re-read the live color source when the design style changes.
  createEffect(() => S.design[0](), () => { refreshSource(AVATAR); });
  const place = () => {
    const el = navUl?.querySelector<HTMLElement>(`[data-id="${active()}"]`);
    if (el && ind) { ind.style.width = `${el.offsetWidth}px`; ind.style.transform = `translateX(${el.offsetLeft}px)`; }
  };
  createEffect(() => [active(), lang(), S.size[0](), S.font[0](), S.design[0](), S.ffont[0](), S.fsize[0]()] as const, () => { place(); setTimeout(place, 250); });

  onSettled(() => {
    // Keep the boot screen until the avatar color is ready (1.5s max).
    Promise.race([refreshSource(AVATAR), new Promise((r) => setTimeout(r, 1500))]).finally(() => setReady(true));
    const refocus = () => document.visibilityState === 'visible' && syncIf();
    const syncIf = () => { if ((S.design[0]() === 'fluent' ? S.fsource[0]() : S.source[0]()) === 'system') syncSystem(); };
    addEventListener('focus', syncIf); document.addEventListener('visibilitychange', refocus);
    if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
    document.fonts?.ready.then(place);
    const reveal = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('in')), { threshold: 0.1 });
    const watch = () => document.querySelectorAll('[data-r]:not(.w)').forEach((el) => { el.classList.add('w'); reveal.observe(el); });
    watch();
    const mo = new MutationObserver(watch); mo.observe(document.body, { childList: true, subtree: true });
    const spy = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-40% 0px -55% 0px' });
    NAV.forEach(([id]) => { const el = document.getElementById(id); el && spy.observe(el); });
    const onScroll = () => {
      const h = document.documentElement; setShowTop(scrollY > 700);
      h.style.setProperty('--prog', `${(scrollY / Math.max(1, h.scrollHeight - innerHeight)) * 100}%`);
    };
    const down = (e: PointerEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>('.btn,.chip:not(.st),.grp>button,.fab');
      if (!el) return;
      const r = el.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2, s = document.createElement('span');
      s.className = 'ripple'; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
      el.appendChild(s); s.addEventListener('animationend', () => s.remove());
    };
    const move = (e: PointerEvent) => {
      const c = (e.target as HTMLElement).closest<HTMLElement>('.card'); if (!c) return;
      const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', place);
    addEventListener('pointerdown', down); addEventListener('pointermove', move, { passive: true });
    onScroll();
    return () => { reveal.disconnect(); spy.disconnect(); mo.disconnect(); removeEventListener('scroll', onScroll); removeEventListener('resize', place); removeEventListener('pointerdown', down); removeEventListener('focus', syncIf); document.removeEventListener('visibilitychange', refocus); removeEventListener('pointermove', move); };
  });

  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  const copy = async (k: string, v: string) => { try { await navigator.clipboard.writeText(v); } catch {} setCopied(k); setTimeout(() => setCopied(''), 1600); };
  const cycle = () => S.theme[1](S.theme[0]() === 'light' ? 'dark' : S.theme[0]() === 'dark' ? 'system' : 'light');

  return (
    <div class="app" style={SHAPE_VARS}>
      <div class={['boot', { off: ready() }]} aria-hidden="true"><Logo size={84} /></div>
      <div class="prog" aria-hidden="true" />
      <div class="bgs" aria-hidden="true">
        <i style={{ width: '46vmin', height: '46vmin', left: '-10vmin', top: '12vh', background: 'var(--pc)', 'clip-path': 'var(--sh-cookie9)' }} />
        <i style={{ width: '36vmin', height: '36vmin', right: '-8vmin', top: '70vh', background: 'var(--tc)', 'clip-path': 'var(--sh-sunny)' }} />
        <i style={{ width: '28vmin', height: '28vmin', left: '40vw', top: '120vh', background: 'var(--sc)', 'clip-path': 'var(--sh-gem)' }} />
      </div>
      <nav class="nav" aria-label="Main">
        <a href="#home" class="brand"><Logo size={30} />minhtrong67</a>
        <ul ref={navUl}>
          <span class="ind" ref={ind} />
          <For each={NAV}>{(n) => (
            <li><button data-id={n[0]} data-tip={t(`nav_${n[0]}` as Key)} aria-current={bool(active() === n[0])} onClick={() => go(n[0])}><Icon n={n[1]} size={18} /><span class="lbl">{t(`nav_${n[0]}` as Key)}</span></button></li>)}</For>
        </ul>
        <button class="btn btn-s ibtn themebtn" style={{ height: '42px', width: '42px' }} aria-label={t('theme')} data-tip={`${t('theme')}: ${t(S.theme[0]() as Key)}`} onClick={cycle}><Icon n={S.theme[0]() === 'light' ? 'sun' : S.theme[0]() === 'dark' ? 'moon' : 'monitor'} /></button>
      </nav>

      <main>
        <Hero />
        <div class="mq overflow-hidden py-5" style={{ background: 'var(--p)', color: 'var(--on-p)' }} aria-hidden="true">
          <div class="marq disp text-2xl font-extrabold"><For each={[...MARQ, ...MARQ]}>{(x) => <span class="flex items-center gap-10">{x}<i class="dotc" /></span>}</For></div>
        </div>
        <About />
        <Projects />
        <Stack />
        <section id="github" class="wrap sec">
          <Head id="nav_github" title="gh_t" sub="gh_s" />
          <Errored fallback={<p role="alert">{t('error')}</p>}><Loading fallback={<p>{t('loading')}</p>}><GithubStats /></Loading></Errored>
        </section>
        <section id="contact" class="wrap sec">
          <div class="p-6 sm:p-8 md:p-14" data-r style={{ background: 'var(--tc)', color: 'var(--on-tc)', 'border-radius': 'var(--r-xl)' }}>
            <h2 class="m-0 mb-2 text-3xl font-extrabold sm:text-4xl md:text-6xl">{t('contact_t')}</h2>
            <p class="m-0 mb-7 max-w-xl text-base sm:text-lg">{t('contact_s')}</p>
            <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
              <For each={[['email', 'mail', EMAIL, `mailto:${EMAIL}`], ['discord', 'chat', DISCORD, ''], ['github', 'github', 'minhtrong67', GH]] as const}>{(c) => (
                <div class="flex min-w-0 items-center gap-3 p-3 sm:p-4" style={{ background: 'var(--s)', color: 'var(--os)', 'border-radius': 'var(--r-l)' }}>
                  <span class="tile" style={{ background: 'var(--p)', color: 'var(--on-p)', width: '3rem', height: '3rem' }}><Icon n={c[1]} size={20} /></span>
                  <span class="min-w-0 flex-1"><span class="sub block text-xs">{c[0] === 'github' ? 'GitHub' : t(c[0] as Key)}</span><b class="block break-all text-sm leading-tight sm:text-base">{c[2]}</b></span>
                  {c[3] ? <a class="btn btn-t ibtn" style={{ width: '44px', height: '44px' }} aria-label={t('open')} href={c[3]} target={c[0] === 'github' ? '_blank' : undefined} rel="noopener noreferrer"><Icon n="out" size={18} /></a> : null}
                  {c[0] !== 'github' ? <button class="btn btn-f ibtn" style={{ width: '44px', height: '44px' }} aria-label={t('copy')} onClick={() => copy(c[0], c[2])}><Icon n={copied() === c[0] ? 'check' : 'copy'} size={18} /></button> : null}
                </div>)}</For>
            </div>
          </div>
        </section>
      </main>

      <footer class="wrap pb-28 pt-2 text-sm md:pb-12">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-3">
          <Logo size={34} /><b>Minh Trong</b><span class="sub">{t('footer')} © {new Date().getFullYear()}</span>
          <span class="flex gap-2 sm:ml-auto">
            <a class="btn btn-s ibtn" href={GH} aria-label="GitHub" target="_blank" rel="noopener noreferrer"><Icon n="github" /></a>
            <a class="btn btn-s ibtn" href={`mailto:${EMAIL}`} aria-label="Email"><Icon n="mail" /></a>
          </span>
        </div>
        <a class="chip mt-4" href="https://www.anthropic.com/claude" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--osv)' }}><Icon n="sparkle" size={14} />{t('credit')}</a>
      </footer>
      <Fab showTop={showTop()} />
      <Settings />
      <Tooltip />
    </div>
  );
}

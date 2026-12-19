import { createSignal, createMemo, createEffect, For, Show } from 'solid-js';
import type { Cat, Project } from '../types';
import { projects } from '../data/projects';
import { CATS, GH } from '../data/site';
import { t, type Key } from '../i18n';
import { Icon, bool } from './Icon';

const CAT_KEYS = ['web', 'desktop', 'android', 'extension'] as const;
const COLOR: Record<Cat, string> = { web: 'pc', desktop: 'tc', android: 'sc', extension: 'ec' };
const SHAPES = ['sh-a', 'sh-b', 'sh-c', 'sh-d'];
const TECH = ['React', 'Firebase', 'PWA', 'Tailwind', 'Tauri 2', 'Compose', 'Manifest V3'];
const tone = (c: Cat) => ({ background: `var(--${COLOR[c]})`, color: `var(--on-${COLOR[c]})` });
const src = (p: Project) => `${GH}/${p.repo}/tree/main/${p.folder}`;

export function Projects() {
  const [q, setQ] = createSignal('');
  const [cat, setCat] = createSignal<Cat | 'all'>('all');
  const [tech, setTech] = createSignal('');
  const [sort, setSort] = createSignal<'featured' | 'az' | 'cat'>('featured');
  const [n, setN] = createSignal(12);
  const [sel, setSel] = createSignal<Project | null>(null);
  let dlg!: HTMLDialogElement;

  const list = createMemo(() => {
    const s = q().trim().toLowerCase();
    const r = projects.filter((p) => (cat() === 'all' || p.cat === cat()) && (!tech() || p.tags.some((x) => x.includes(tech())))
      && (!s || `${p.name} ${p.desc} ${p.tags.join(' ')}`.toLowerCase().includes(s)));
    const byName = (a: Project, b: Project) => a.name.localeCompare(b.name);
    return r.sort(sort() === 'az' ? byName : sort() === 'cat' ? (a, b) => a.cat.localeCompare(b.cat) || byName(a, b)
      : (a, b) => Number(b.featured) - Number(a.featured) || byName(a, b));
  });
  createEffect(() => sel(), (p) => { if (p && !dlg.open) dlg.showModal(); if (!p && dlg.open) dlg.close(); });
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setN(12); };
  const count = (c: Cat) => projects.filter((p) => p.cat === c).length;

  return (
    <section id="projects" class="py-20">
      <p class="lab" data-r>{t('nav_projects')}</p>
      <h2 class="mb-2 text-4xl font-extrabold md:text-6xl" data-r>{t('proj_t')}</h2>
      <p class="sub mb-8 max-w-2xl" data-r>{t('proj_s')}</p>

      <div class="mb-3 flex flex-wrap items-center gap-3" data-r>
        <label class="relative min-w-60 flex-1">
          <span class="sr-only">{t('search')}</span>
          <Icon n="search" class="absolute left-4 top-3.5 opacity-60" />
          <input type="search" value={q()} onInput={(e) => reset(setQ)(e.currentTarget.value)} placeholder={t('search')}
            class="h-12 w-full border-0 pl-12 pr-4 outline-none" style={{ background: 'var(--sh)', 'border-radius': 'var(--rp)', color: 'inherit' }} />
        </label>
        <label class="flex items-center gap-2 text-sm"><span class="sub">{t('sort')}</span>
          <select value={sort()} onChange={(e) => setSort(e.currentTarget.value as 'az')} class="h-12 px-3" style={{ background: 'var(--sh)', 'border-radius': 'var(--rs)', color: 'inherit' }}>
            <option value="featured">{t('s_featured')}</option><option value="az">{t('s_az')}</option><option value="cat">{t('s_cat')}</option>
          </select></label>
      </div>
      <div class="mb-3 flex flex-wrap gap-2" role="group" aria-label="Category" data-r>
        <button class="chip" aria-pressed={bool(cat() === 'all')} onClick={() => reset(setCat)('all')}>{cat() === 'all' && <Icon n="check" size={14} />}{t('all')} · {projects.length}</button>
        <For each={[...CAT_KEYS]}>{(c) => (
          <button class="chip" aria-pressed={bool(cat() === c)} onClick={() => reset(setCat)(c)}>
            {cat() === c ? <Icon n="check" size={14} /> : <Icon n={CATS[c].icon} size={14} />}{t(`c_${c}` as Key)} · {count(c)}</button>)}</For>
      </div>
      <div class="mb-8 flex gap-2 overflow-x-auto pb-1" role="group" aria-label={t('stack_l')} data-r>
        <button class="chip" aria-pressed={bool(!tech())} onClick={() => reset(setTech)('')}>{t('tech_all')}</button>
        <For each={TECH}>{(x) => <button class="chip" aria-pressed={bool(tech() === x)} onClick={() => reset(setTech)(tech() === x ? '' : x)}>{x}</button>}</For>
      </div>

      <p class="sub mb-4 text-sm" aria-live="polite">{list().length} {t('results')}</p>
      <ul class="grid grid-flow-dense gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <For each={list().slice(0, n())}>{(p, i) => (
          <li class={['pop', p.featured && sort() === 'featured' && 'lg:col-span-2']} style={{ '--i': i() % 12 }}>
            <button class={`card lift ${SHAPES[i() % 4]} flex h-full w-full cursor-pointer flex-col gap-3 border-0 p-5 text-left`} style={{ color: 'inherit', font: 'inherit' }} onClick={() => setSel(p)}>
              <div class="flex items-center gap-3">
                <span class={`grid h-12 w-12 shrink-0 place-items-center ${SHAPES[(i() + 1) % 4]}`} style={tone(p.cat)}><Icon n={CATS[p.cat].icon} /></span>
                <div class="min-w-0"><h3 class="truncate text-lg font-bold">{p.name}</h3>
                  <span class="sub text-xs">{t(`c_${p.cat}` as Key)}{p.featured ? ` · ★ ${t('featured')}` : ''}</span></div>
              </div>
              <p class="sub text-sm">{p.desc}</p>
              <div class="mt-auto flex flex-wrap gap-1.5"><For each={p.tags.slice(0, 4)}>{(x) => <span class="tag">{x}</span>}</For></div>
            </button>
          </li>)}</For>
      </ul>
      <Show when={list().length === 0}><p class="sub py-10 text-center">{t('empty')}</p></Show>
      <Show when={list().length > n()}>
        <div class="mt-8 text-center"><button class="btn btn-t" onClick={() => setN((v) => v + 12)}>{t('more')}</button></div>
      </Show>

      <dialog ref={dlg} class="dlg" aria-label={sel()?.name} onClose={() => setSel(null)} onClick={(e) => e.target === dlg && setSel(null)}>
        <Show when={sel()}>{(p) => (
          <div class="p-7">
            <div class="mb-5 flex items-start justify-between gap-3">
              <span class="grid h-20 w-20 place-items-center sh-a" style={tone(p().cat)}><Icon n={CATS[p().cat].icon} size={36} /></span>
              <button class="btn ibtn" aria-label={t('close')} onClick={() => setSel(null)}><Icon n="x" /></button>
            </div>
            <h2 class="text-3xl font-extrabold">{p().name}</h2>
            <p class="lab mb-3">{t(`c_${p().cat}` as Key)}</p>
            <p class="mb-4">{p().desc}</p>
            <p class="sub mb-2 text-sm">{t('stack_l')}</p>
            <div class="mb-6 flex flex-wrap gap-1.5"><For each={p().tags}>{(x) => <span class="tag">{x}</span>}</For></div>
            <div class="flex flex-wrap gap-3">
              <a class="btn btn-f" href={src(p())} target="_blank" rel="noopener noreferrer"><Icon n="github" size={18} />{t('source')}</a>
              <Show when={CATS[p().cat].live}><a class="btn btn-t" href={CATS[p().cat].live} target="_blank" rel="noopener noreferrer"><Icon n="out" size={18} />{t('live')}</a></Show>
              <Show when={CATS[p().cat].dl}><a class="btn btn-o" href={CATS[p().cat].dl} target="_blank" rel="noopener noreferrer"><Icon n="down" size={18} />{t('download')}</a></Show>
            </div>
          </div>)}</Show>
      </dialog>
    </section>
  );
}

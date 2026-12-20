import { createMemo, createSignal, For, Show, Errored, Loading } from 'solid-js';
import { getUser, getRepos, getEvents, type GhUser } from '../services/github';
import { CATS } from '../data/site';
import { t, lang, type Key } from '../i18n';
import { Icon, bool } from './Icon';

const LC: Record<string, string> = { JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572a5', Rust: '#dea584', Kotlin: '#a97bff', PowerShell: '#5391fe', HTML: '#e34c26', CSS: '#7e57c2', Java: '#b07219', 'C#': '#178600', Batchfile: '#c1f12e', Shell: '#89e051' };
const rel = (d: string) => {
  const s = (Date.parse(d) - Date.now()) / 1000, f = new Intl.RelativeTimeFormat(lang(), { numeric: 'auto' });
  for (const [u, v] of [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]] as const) if (Math.abs(s) >= v) return f.format(Math.round(s / v), u);
  return f.format(0, 'second');
};
const month = (d: string) => new Intl.DateTimeFormat(lang(), { month: 'short', year: 'numeric' }).format(new Date(d));
const LABEL: Record<string, [Key, string]> = { 'my-web-apps': ['c_web', 'globe'], 'my-desktop-apps': ['c_desktop', 'monitor'], 'my-mobile-apps': ['c_android', 'phone'], 'my-browser-extensions': ['c_extension', 'box'] };

function Activity() {
  const ev = createMemo(() => getEvents());
  const verb = (type: string): [Key, string] => (type === 'PushEvent' ? ['ev_push', 'code'] : type === 'CreateEvent' ? ['ev_create', 'plus'] : type === 'WatchEvent' ? ['ev_watch', 'star'] : ['ev_other', 'activity']);
  return (
    <>
      <ul class="m-0 flex list-none flex-col gap-3 p-0">
        <For each={ev().slice(0, 6)}>{(e) => (
          <li class="flex items-center gap-3">
            <span class="grid h-10 w-10 flex-none place-items-center" style={{ background: 'var(--sc)', color: 'var(--on-sc)', 'border-radius': 'calc(14px*var(--k))' }}><Icon n={verb(e.type)[1]} size={18} /></span>
            <span class="min-w-0 flex-1"><span class="block truncate text-sm font-semibold">{t(verb(e.type)[0])} {e.repo.name.split('/')[1]}</span>
              <span class="sub text-xs">{rel(e.created_at)}</span></span>
          </li>)}</For>
      </ul>
      <Show when={ev().length === 0}><p class="sub m-0 text-sm">{t('no_activity')}</p></Show>
    </>
  );
}

export function GithubStats() {
  const user = createMemo(() => getUser()) as unknown as () => GhUser;
  const repos = createMemo(() => getRepos());
  const [q, setQ] = createSignal('');
  const [lg, setLg] = createSignal('');
  const stars = () => repos().reduce((n, r) => n + r.stargazers_count, 0);
  const langs = () => [...new Set(repos().map((r) => r.language).filter(Boolean))].slice(0, 7) as string[];
  const list = () => repos().filter((r) => (!lg() || r.language === lg()) && (!q() || `${r.name} ${r.description ?? ''}`.toLowerCase().includes(q().toLowerCase())));
  const journey = () => [{ d: user().created_at, label: t('j_join'), icon: 'github' },
    ...repos().filter((r) => LABEL[r.name]).map((r) => ({ d: r.created_at, label: `${t(LABEL[r.name][0])} · ${r.name}`, icon: LABEL[r.name][1] }))]
    .filter((x) => x.d).sort((a, b) => Date.parse(a.d) - Date.parse(b.d));
  const stat = (icon: string, label: string, v: number, i: number) => (
    <div class="card flex items-center gap-3 p-4 sm:gap-4 sm:p-5" data-r style={{ '--i': i }}>
      <span class="tile" style={{ background: 'var(--pc)', color: 'var(--on-pc)', 'clip-path': `var(--sh-${['cookie9', 'sunny', 'gem', 'cookie6'][i]})` }}><Icon n={icon} /></span>
      <div><div class="disp text-3xl font-extrabold leading-none sm:text-4xl">{v}</div><div class="sub mt-1 text-xs sm:text-sm">{label}</div></div>
    </div>
  );
  return (
    <>
      <div class="grid-a grid-cols-2 lg:grid-cols-4">
        {stat('branch', t('repos'), user().public_repos, 0)}{stat('user', t('followers'), user().followers, 1)}
        {stat('user', t('following'), user().following, 2)}{stat('star', t('stars'), stars(), 3)}
      </div>
      <div class="grid-a mt-[var(--gap)] lg:grid-cols-2">
        <div class="card p-5 sm:p-7" data-r>
          <h3 class="disp mb-5 mt-0 text-xl font-extrabold">{t('journey')}</h3>
          <ul class="tl">
            <For each={journey()}>{(j) => (
              <li><span class="dot"><Icon n={j.icon} size={18} /></span>
                <span><span class="ctitle block">{j.label}</span><span class="sub text-sm">{month(j.d)}</span></span></li>)}</For>
          </ul>
        </div>
        <div class="card p-5 sm:p-7" data-r style={{ '--i': 1 }}>
          <h3 class="disp mb-5 mt-0 text-xl font-extrabold">{t('activity')}</h3>
          <Errored fallback={<p class="sub m-0 text-sm">{t('no_activity')}</p>}><Loading fallback={<p class="sub m-0 text-sm">{t('loading')}</p>}><Activity /></Loading></Errored>
        </div>
      </div>
      <h3 class="disp mb-4 mt-14 text-2xl font-extrabold sm:mb-5 sm:mt-16" data-r>{t('repo_t')}</h3>
      <div class="mb-5 flex flex-col gap-3" data-r>
        <label class="relative block">
          <span class="sr">{t('search_repos')}</span><Icon n="search" class="absolute left-4 top-3.5 opacity-60" />
          <input type="search" value={q()} onInput={(e) => setQ(e.currentTarget.value)} placeholder={t('search_repos')} class="h-12 w-full border-0 pl-12 pr-4 outline-none"
            style={{ background: 'var(--sh)', 'border-radius': 'var(--rp)', color: 'inherit' }} />
        </label>
        <div class="cgrid" role="group" style={{ '--m': '88px' }}>
          <button class="chip" aria-pressed={bool(!lg())} onClick={() => setLg('')}>{t('all')}</button>
          <For each={langs()}>{(l) => <button class="chip" aria-pressed={bool(lg() === l)} onClick={() => setLg(l)}>{l}</button>}</For>
        </div>
      </div>
      <ul class="grid-a m-0 list-none grid-cols-1 p-0 sm:grid-cols-2 lg:grid-cols-3">
        <For each={list()}>{(r, i) => (
          <li class="in-up" style={{ '--d': `${(i() % 9) * 50}ms` }}>
            <a href={r.html_url} target="_blank" rel="noopener noreferrer" class="card lift flex h-full flex-col gap-3 p-4 no-underline sm:p-5" style={{ color: 'inherit' }}>
              <div class="flex items-center gap-3">
                <span class="tile" style={{ width: '2.75rem', height: '2.75rem', background: 'var(--sc)', color: 'var(--on-sc)' }}><Icon n="branch" size={18} /></span>
                <b class="disp min-w-0 flex-1 truncate text-lg">{r.name}</b><Icon n="out" size={18} class="sub" />
              </div>
              <p class="sub m-0 line-clamp-2 text-sm">{r.description ?? '—'}</p>
              <div class="sub mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                <Show when={r.language}><span class="flex items-center gap-1.5"><i class="inline-block h-2.5 w-2.5 rounded-full" style={{ background: LC[r.language!] ?? 'var(--p)' }} />{r.language}</span></Show>
                <span class="flex items-center gap-1"><Icon n="star" size={13} />{r.stargazers_count}</span>
                <span class="flex items-center gap-1"><Icon n="clock" size={13} />{rel(r.updated_at)}</span>
              </div>
            </a>
          </li>)}</For>
      </ul>
      <Show when={list().length === 0}><p class="sub py-10 text-center">{t('no_repos')}</p></Show>
    </>
  );
}

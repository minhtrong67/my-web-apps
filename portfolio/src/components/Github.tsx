import { createMemo, For } from 'solid-js';
import { getUser, getRepos, type GhUser } from '../services/github';
import { t } from '../i18n';
import { Icon } from './Icon';

export function GithubStats() {
  const user = createMemo(() => getUser()) as unknown as () => GhUser;
  const repos = createMemo(() => getRepos());
  const stars = () => repos().reduce((n, r) => n + r.stargazers_count, 0);
  const shapes = ['sh-a', 'sh-b', 'sh-c', 'sh-d'];
  const cell = (label: string, v: number, i: number) => (
    <div class={`card ${shapes[i]} p-6`} data-r style={{ '--i': i }}>
      <div class="disp text-5xl font-extrabold" style={{ color: 'var(--p)' }}>{v}</div>
      <div class="sub text-sm">{label}</div>
    </div>
  );
  return (
    <>
      <div class="grid grid-cols-2 gap-4 md:grid-cols-4">
        {cell(t('repos'), user().public_repos, 0)}{cell(t('followers'), user().followers, 1)}
        {cell(t('following'), user().following, 2)}{cell(t('stars'), stars(), 3)}
      </div>
      <h3 class="mb-4 mt-10 text-xl font-bold">{t('recent')}</h3>
      <ul class="grid gap-3 md:grid-cols-2">
        <For each={repos().filter((r) => !r.fork).slice(0, 6)}>{(r, i) => (
          <li class="pop" style={{ '--i': i() }}>
            <a href={r.html_url} target="_blank" rel="noopener noreferrer" class="card lift sh-d flex items-start gap-3 p-4 no-underline" style={{ color: 'inherit' }}>
              <span class="grid h-10 w-10 shrink-0 place-items-center sh-c" style={{ background: 'var(--pc)', color: 'var(--on-pc)' }}><Icon n="github" size={18} /></span>
              <span class="min-w-0"><b>{r.name}</b>
                <span class="sub block truncate text-sm">{r.description ?? ''}</span>
                {r.language && <span class="tag mt-1 inline-block">{r.language}</span>}</span>
            </a>
          </li>)}</For>
      </ul>
    </>
  );
}

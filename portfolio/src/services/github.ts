const USER = 'minhtrong67';
const TTL = 10 * 60_000; // cache 10 min

async function cached<T>(key: string, url: string): Promise<T> {
  const k = `gh:${key}`;
  try {
    const hit = JSON.parse(localStorage.getItem(k) ?? 'null');
    if (hit && Date.now() - hit.at < TTL) return hit.data;
  } catch {}
  const res = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) {
    // fall back to stale cache on rate limit / errors
    try {
      const old = JSON.parse(localStorage.getItem(k) ?? 'null');
      if (old) return old.data;
    } catch {}
    throw new Error(res.status === 403 ? 'rate-limit' : `HTTP ${res.status}`);
  }
  const data = (await res.json()) as T;
  try { localStorage.setItem(k, JSON.stringify({ at: Date.now(), data })); } catch {}
  return data;
}

export interface GhUser { public_repos: number; followers: number; following: number; avatar_url: string }
export interface GhRepo { name: string; description: string | null; html_url: string; stargazers_count: number; language: string | null; updated_at: string; homepage: string | null; fork: boolean }

export const getUser = () => cached<GhUser>('user', `https://api.github.com/users/${USER}`);
export const getRepos = () => cached<GhRepo[]>('repos', `https://api.github.com/users/${USER}/repos?per_page=100&sort=updated`);

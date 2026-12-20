import { techIcon, FALLBACK } from '../techIcons';
import { Icon } from './Icon';

export function TechChip(p: { name: string }) {
  const i = techIcon(p.name);
  return (
    <span class="chip st">
      {i ? <svg class="ti" style={{ '--brand': `#${i.hex}` }} viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d={i.path} fill="currentColor" /></svg>
        : <Icon n={FALLBACK[p.name] ?? 'code'} size={16} class="ti" />}
      {p.name}
    </span>
  );
}

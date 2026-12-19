export type Cat = 'web' | 'desktop' | 'android' | 'extension';
export interface Project { id: string; name: string; cat: Cat; desc: string; tags: string[]; repo: string; folder: string; featured: boolean }

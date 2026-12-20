export type Cat = 'web' | 'desktop' | 'android' | 'extension';
export const GH = 'https://github.com/minhtrong67';
export const SITE_URL = (import.meta.env.VITE_SITE_URL as string | undefined) ?? 'https://minhtrong67.github.io/my-portfolio/';
export const DISCORD = 'gnort67';
export const EMAIL = 'minhtrong67@gmail.com';
export const AVATAR = 'https://avatars.githubusercontent.com/u/246208909?v=4';
export const CATS: Record<Cat, { icon: string; repo: string; apps: number; tech: string[]; live?: string; dl?: string }> = {
  web: { icon: 'globe', repo: 'my-web-apps', apps: 11, tech: ['React', 'Vite', 'Tailwind CSS', 'Firebase', 'PWA'], live: 'https://minhtrong67.github.io/my-web-apps/' },
  desktop: { icon: 'monitor', repo: 'my-desktop-apps', apps: 38, tech: ['Tauri 2', 'Rust', 'React', 'Tailwind CSS'], dl: 'https://mega.nz/folder/gQhygbSR#U1sZ5eMceyMRiswi_D58-A' },
  android: { icon: 'phone', repo: 'my-mobile-apps', apps: 7, tech: ['Kotlin', 'Jetpack Compose', 'Material 3 Expressive', 'Firebase'], dl: 'https://www.dropbox.com/scl/fo/9yxxfwig0z5puir0gyi53/AOXIFjM2KdmxREZaQQ8UViQ?rlkey=ntwupfo2udlh8o1trnnyndmpy&st=7d4fd86l&dl=0' },
  extension: { icon: 'box', repo: 'my-browser-extensions', apps: 18, tech: ['Manifest V3', 'JavaScript', 'Chrome APIs'] },
};
export const STACK: [string, string, string[]][] = [
  ['g_front', 'code', ['React', 'SolidJS', 'JavaScript', 'TypeScript', 'HTML', 'CSS', 'Tailwind CSS']],
  ['g_back', 'server', ['Node.js', 'Express.js', 'ASP.NET Core', 'Web API', 'MVC']],
  ['g_desk', 'monitor', ['Tauri', 'Rust']],
  ['g_and', 'phone', ['Kotlin', 'Jetpack Compose']],
  ['g_data', 'db', ['Firebase', 'Supabase', 'PostgreSQL', 'SQLite', 'MongoDB', 'SQL Server']],
  ['g_tools', 'tool', ['Git', 'GitHub', 'Figma', 'Postman', 'Vercel', 'Android Studio', 'Visual Studio', 'Claude']],
];

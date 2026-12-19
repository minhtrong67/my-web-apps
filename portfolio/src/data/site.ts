import type { Cat } from '../types';
export const GH = 'https://github.com/minhtrong67';
export const EMAIL = 'minhtrong67@gmail.com';
export const AVATAR = 'https://avatars.githubusercontent.com/u/246208909?v=4';
export const CATS: Record<Cat, { icon: string; repo: string; tech: string[]; live?: string; dl?: string }> = {
  web: { icon: 'globe', repo: 'my-web-apps', tech: ['React', 'Vite', 'Tailwind CSS', 'Firebase', 'Recharts', 'PWA'], live: 'https://minhtrong67.github.io/my-web-apps/' },
  desktop: { icon: 'monitor', repo: 'my-desktop-apps', tech: ['Tauri 2', 'Rust', 'React', 'Tailwind CSS'], dl: 'https://mega.nz/folder/gQhygbSR#U1sZ5eMceyMRiswi_D58-A' },
  android: { icon: 'phone', repo: 'my-mobile-apps', tech: ['Kotlin', 'Jetpack Compose', 'Material 3 Expressive', 'Firebase', 'Room'], dl: 'https://www.dropbox.com/scl/fo/9yxxfwig0z5puir0gyi53/AOXIFjM2KdmxREZaQQ8UViQ?rlkey=ntwupfo2udlh8o1trnnyndmpy&st=7d4fd86l&dl=0' },
  extension: { icon: 'box', repo: 'my-browser-extensions', tech: ['Manifest V3', 'JavaScript', 'Chrome APIs'] },
};
export const STACK: [string, string, string[]][] = [
  ['g_front', 'code', ['React', 'SolidJS', 'JavaScript', 'TypeScript', 'HTML', 'CSS', 'Tailwind CSS']],
  ['g_back', 'server', ['Node.js', 'Express.js', 'ASP.NET Core', 'Web API', 'MVC']],
  ['g_desk', 'monitor', ['Tauri', 'Rust']],
  ['g_and', 'phone', ['Kotlin', 'Jetpack Compose']],
  ['g_data', 'db', ['Firebase', 'Supabase', 'PostgreSQL', 'SQLite', 'MongoDB', 'SQL Server']],
  ['g_tools', 'tool', ['Git', 'GitHub', 'Figma', 'Postman', 'Vercel', 'Android Studio', 'Visual Studio', 'Claude']],
];
export const SEEDS = [['Rose', 355], ['Plum', 320], ['Coral', 28], ['Amber', 75], ['Teal', 190], ['Blue', 255]] as const;

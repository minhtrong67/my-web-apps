// Brand logos from Simple Icons (CC0). Unmapped names fall back to a generic icon.
import { siReact, siSolid, siJavascript, siTypescript, siHtml5, siCss, siTailwindcss, siNodedotjs, siExpress, siDotnet, siTauri, siRust, siKotlin, siJetpackcompose, siFirebase, siSupabase, siPostgresql, siSqlite, siMongodb, siGit, siGithub, siFigma, siPostman, siVercel, siAndroidstudio, siVite, siPwa, siGooglechrome, siClaude, siMaterialdesign } from 'simple-icons';

type I = { path: string; hex: string };
const M: Record<string, I> = {
  React: siReact, SolidJS: siSolid, JavaScript: siJavascript, TypeScript: siTypescript, HTML: siHtml5, CSS: siCss, 'Tailwind CSS': siTailwindcss,
  'Node.js': siNodedotjs, 'Express.js': siExpress, 'ASP.NET Core': siDotnet, 'Web API': siDotnet, MVC: siDotnet,
  Tauri: siTauri, 'Tauri 2': siTauri, Rust: siRust, Kotlin: siKotlin, 'Jetpack Compose': siJetpackcompose,
  Firebase: siFirebase, Supabase: siSupabase, PostgreSQL: siPostgresql, SQLite: siSqlite, MongoDB: siMongodb,
  Git: siGit, GitHub: siGithub, Figma: siFigma, Postman: siPostman, Vercel: siVercel, 'Android Studio': siAndroidstudio,
  Vite: siVite, PWA: siPwa, 'Chrome APIs': siGooglechrome, Claude: siClaude, 'Material 3 Expressive': siMaterialdesign,
};
export const techIcon = (n: string): I | undefined => M[n];
export const FALLBACK: Record<string, string> = { 'SQL Server': 'db', 'Visual Studio': 'code', 'Manifest V3': 'box' };

// Font options. Only the selected font is fetched from Google Fonts.
export const FONTS: Record<string, { name: string; stack: string; url?: string; fluent?: boolean }> = {
  m3e: { name: 'Google Sans Flex', stack: "'Google Sans Flex','Google Sans','Roboto Flex',system-ui,sans-serif", url: 'family=Google+Sans+Flex:wght@400;500;700;800' },
  'roboto-flex': { name: 'Roboto Flex', stack: "'Roboto Flex',system-ui,sans-serif", url: 'family=Roboto+Flex:wght@400;500;700;800' },
  'roboto-serif': { name: 'Roboto Serif', stack: "'Roboto Serif',Georgia,serif", url: 'family=Roboto+Serif:wght@400;500;700;800' },
  'roboto-mono': { name: 'Roboto Mono', stack: "'Roboto Mono',ui-monospace,monospace", url: 'family=Roboto+Mono:wght@400;500;700' },
  jakarta: { name: 'Plus Jakarta Sans', stack: "'Plus Jakarta Sans',system-ui,sans-serif", url: 'family=Plus+Jakarta+Sans:wght@400;500;700;800' },
  grotesk: { name: 'Space Grotesk', stack: "'Space Grotesk',system-ui,sans-serif", url: 'family=Space+Grotesk:wght@400;500;700' },
  inter: { name: 'Inter', stack: 'Inter,system-ui,sans-serif', url: 'family=Inter:wght@400;500;700;800' },
  segoe: { name: 'Segoe UI Variable', stack: "'Segoe UI Variable Text','Segoe UI Variable','Segoe UI',system-ui,sans-serif", fluent: true },
  cascadia: { name: 'Cascadia Code', stack: "'Cascadia Code','Cascadia Mono',ui-monospace,monospace", url: 'family=Cascadia+Code:wght@400;600;700', fluent: true },
  system: { name: 'System', stack: "system-ui,-apple-system,'Segoe UI',Roboto,sans-serif" },
};
export function loadFont(k: string) {
  const f = FONTS[k];
  if (!f?.url || document.getElementById(`f-${k}`)) return;
  const l = document.createElement('link');
  l.id = `f-${k}`; l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?${f.url}&display=swap`;
  document.head.appendChild(l);
}

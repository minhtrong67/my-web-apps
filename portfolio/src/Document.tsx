import type { ParentProps } from 'solid-js';
import { HydrationScript } from '@solidjs/web';

// Applies saved theme before first paint to avoid a flash.
const early = "try{var d=document.documentElement,l=localStorage,m=l.theme||'system';d.dataset.theme=m==='dark'||(m==='system'&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';d.style.setProperty('--h',l.hue||355);d.dataset.shape=l.shape||'soft'}catch(e){}";

export default function Document(props: ParentProps) {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Minh Trong — Developer & Designer</title>
        <meta name="description" content="Portfolio of Minh Trong (minhtrong67): web, desktop, Android and browser extension developer and designer." />
        <meta property="og:title" content="Minh Trong — Developer & Designer" />
        <meta property="og:description" content="Web, desktop, Android and browser extension apps with Material 3 Expressive design." />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary" />
        <meta name="theme-color" content="#9c3358" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Plus+Jakarta+Sans:wght@500;800&family=Space+Grotesk:wght@700&display=swap" rel="stylesheet" />
        <script innerHTML={early} />
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  );
}

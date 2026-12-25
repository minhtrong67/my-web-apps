import type { ParentProps } from 'solid-js';
import { HydrationScript } from '@solidjs/web';
import { SITE_URL, GH, AVATAR } from './data/site';

const B = import.meta.env.BASE_URL;
const TITLE = 'Minh Trong (minhtrong67) — Developer & Designer';
const DESC = 'Independent developer and designer from Vietnam. Web, desktop (Tauri, Rust), Android (Kotlin) apps and browser extensions with Material 3 Expressive design.';
const IMG = `${SITE_URL}og-image.png`;
// Applies saved settings before first paint to avoid a flash.
const early = "try{var d=document.documentElement,l=localStorage;if(l.sv!=='2'){['source','fsource','frost','mica','lang','hue','cs','seed','faccent'].forEach(function(k){l.removeItem(k)});l.sv='2'}var m=l.theme||'system';d.dataset.theme=m==='dark'||(m==='system'&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';d.style.setProperty('--h',l.hue||320);d.style.setProperty('--cs',l.cs||1);d.style.setProperty('--fa',l.faccent||'#0078d4');d.dataset.design=l.design||'m3e';d.dataset.frost=l.frost||'true';d.dataset.mica=l.mica||'true';var o={variant:'tonal',contrast:'standard',shape:'soft',motion:'expressive',font:'m3e',size:'m',density:'comfortable',bg:'true',glow:'true'};for(var k in o)d.dataset[k]=l[k]||o[k];var g=l.lang;if(g!=='en'&&g!=='vi')g=(navigator.language||'').toLowerCase().indexOf('vi')===0?'vi':'en';d.lang=g}catch(e){}";
const ld = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Person', '@id': `${SITE_URL}#me`, name: 'Minh Trong', alternateName: 'minhtrong67', url: SITE_URL, image: AVATAR, email: 'mailto:minhtrong67@gmail.com',
      jobTitle: 'Developer & Designer', address: { '@type': 'PostalAddress', addressCountry: 'VN' }, sameAs: [GH],
      knowsAbout: ['Web development', 'Desktop apps', 'Android development', 'Browser extensions', 'UI/UX design', 'Material Design 3', 'Fluent Design'] },
    { '@type': 'WebSite', '@id': `${SITE_URL}#site`, url: SITE_URL, name: 'Minh Trong — Portfolio', description: DESC, inLanguage: ['en', 'vi'], author: { '@id': `${SITE_URL}#me` } },
  ],
});

export default function Document(props: ParentProps) {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <title>{TITLE}</title>
        <meta name="description" content={DESC} />
        <meta name="keywords" content="Minh Trong, minhtrong67, developer portfolio, web developer, Tauri, Rust, Kotlin, Jetpack Compose, SolidJS, React, Material 3 Expressive, Vietnam" />
        <meta name="author" content="Minh Trong" />
        <meta name="robots" content="index, follow, max-image-preview:large" />
        <link rel="canonical" href={SITE_URL} />
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" content="#fdf8fe" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#141015" media="(prefers-color-scheme: dark)" />
        <meta name="application-name" content="Minh Trong" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Minh Trong" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Minh Trong" />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESC} />
        <meta property="og:url" content={SITE_URL} />
        <meta property="og:image" content={IMG} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Minh Trong — Developer & Designer" />
        <meta property="og:locale" content="en_US" />
        <meta property="og:locale:alternate" content="vi_VN" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={TITLE} />
        <meta name="twitter:description" content={DESC} />
        <meta name="twitter:image" content={IMG} />
        <meta name="twitter:image:alt" content="Minh Trong — Developer & Designer" />
        <link rel="icon" href={`${B}favicon.svg`} type="image/svg+xml" />
        <link rel="icon" href={`${B}favicon.ico`} sizes="48x48" />
        <link rel="apple-touch-icon" href={`${B}apple-touch-icon.png`} />
        <link rel="manifest" href={`${B}manifest.webmanifest`} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Google+Sans+Flex:wght@400;500;700;800&display=swap" />
        <script innerHTML={early} />
        <script type="application/ld+json" innerHTML={ld} />
        <HydrationScript />
      </head>
      <body><noscript>Minh Trong — Developer & Designer. Please enable JavaScript to view this portfolio.</noscript>{props.children}</body>
    </html>
  );
}

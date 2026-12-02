// App mark: a scalloped "cookie" with a wallet. Colours come from the theme roles, so the logo follows
// light / dark mode and the accent colour (including the device colour).
const COOKIE = (() => {
  const pts = [];
  for (let i = 0; i <= 360; i += 1) {
    const th = (i * Math.PI) / 180;
    const r = (232 * (1 + 0.045 * Math.cos(12 * th))) / 1.045;
    pts.push(`${(256 + r * Math.cos(th)).toFixed(1)},${(256 + r * Math.sin(th)).toFixed(1)}`);
  }
  return `M${pts.join(' L')}Z`;
})();

export default function Logo({ size = 32, className = '', inverse = false, style }) {
  const base = inverse ? 'var(--md-on-primary)' : 'var(--md-primary)';
  const glyph = inverse ? 'var(--md-primary)' : 'var(--md-on-primary)';
  return (
    <svg viewBox="0 0 512 512" width={size} height={size} aria-hidden="true" className={`shrink-0 ${className}`} style={style}>
      <path d={COOKIE} fill={base} />
      <path d="M150 190h196a26 26 0 0 1 26 26v8H150a14 14 0 0 1 0-28z" fill={glyph} opacity=".55" />
      <rect x="136" y="204" width="240" height="152" rx="34" fill={glyph} />
      <path d="M376 262h-62a30 30 0 0 0 0 60h62z" fill="var(--md-primary)" />
      <circle cx="316" cy="292" r="11" fill={glyph} />
    </svg>
  );
}

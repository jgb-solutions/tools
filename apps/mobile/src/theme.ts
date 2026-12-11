/** Dark theme shared by every screen — the same palette as the website (Tailwind slate + accents). */
export const colors = {
  bg: '#020617',
  surface: '#0f172a',
  surfaceRaised: '#1e293b',
  border: 'rgba(255,255,255,0.10)',
  borderStrong: 'rgba(255,255,255,0.18)',
  overlay: 'rgba(255,255,255,0.06)',
  text: '#ffffff',
  textSoft: '#e2e8f0',
  textMuted: '#cbd5e1',
  textFaint: '#94a3b8',
  textDim: '#64748b',
  input: 'rgba(0,0,0,0.45)',
  brand: ['#a855f7', '#ec4899'] as const,
  good: '#34d399',
  warn: '#fbbf24',
  bad: '#fb7185',
  info: '#7dd3fc',
}

export const radius = { sm: 10, md: 16, lg: 22, xl: 28, pill: 999 }

export const space = (n: number) => n * 4

export const font = {
  hero: { fontSize: 40, fontWeight: '900' as const, letterSpacing: -1.2, lineHeight: 42 },
  title: { fontSize: 28, fontWeight: '800' as const, letterSpacing: -0.6 },
  heading: { fontSize: 20, fontWeight: '700' as const, letterSpacing: -0.3 },
  body: { fontSize: 16, lineHeight: 23 },
  small: { fontSize: 14, lineHeight: 20 },
  tiny: { fontSize: 12, lineHeight: 16 },
  label: { fontSize: 12, fontWeight: '700' as const, letterSpacing: 1.6, textTransform: 'uppercase' as const },
  mono: { fontFamily: 'Menlo' },
}

/** "#rrggbb" + alpha (0–1) → "rgba(...)". */
export function alpha(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

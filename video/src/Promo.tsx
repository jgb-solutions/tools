import type React from 'react'
import { fade } from '@remotion/transitions/fade'
import { slide } from '@remotion/transitions/slide'
import { linearTiming, TransitionSeries } from '@remotion/transitions'
import { FaGift, FaLock, FaUserSlash } from 'react-icons/fa'
import { AbsoluteFill, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { Backdrop, Logo, ToolTile, useProgress } from './components'
import { COLORS, fontFamily, gradientCss, SITE_DOMAIN, TOOLS } from './theme'

/** Scene lengths in frames (30 fps). Transitions overlap neighbouring scenes by TRANSITION frames. */
const SLIDE = 26
const SCENES = { intro: 90, headline: 80, tools: SLIDE * TOOLS.length, grid: 84, pillars: 72, outro: 105 }
const TRANSITION = 15
export const PROMO_DURATION = Object.values(SCENES).reduce((a, b) => a + b, 0) - TRANSITION * (Object.keys(SCENES).length - 1)

const timing = linearTiming({ durationInFrames: TRANSITION })

export function Promo() {
  return (
    <AbsoluteFill style={{ fontFamily, color: COLORS.text, backgroundColor: COLORS.night }}>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={SCENES.intro}>
          <Intro />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={timing} />
        <TransitionSeries.Sequence durationInFrames={SCENES.headline}>
          <Headline />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={slide({ direction: 'from-right' })} timing={timing} />
        <TransitionSeries.Sequence durationInFrames={SCENES.tools}>
          <ToolReel />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={timing} />
        <TransitionSeries.Sequence durationInFrames={SCENES.grid}>
          <ToolGrid />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={slide({ direction: 'from-bottom' })} timing={timing} />
        <TransitionSeries.Sequence durationInFrames={SCENES.pillars}>
          <Pillars />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={timing} />
        <TransitionSeries.Sequence durationInFrames={SCENES.outro}>
          <Outro />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  )
}

const center = { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' } as const

/** Springs in from `delay` frames: returns 0→1 (may overshoot slightly). */
function useSpring(delay: number, damping = 14) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  return spring({ frame: frame - delay, fps, config: { damping, mass: 0.8 } })
}

/** 1. The logo draws itself: JGB outline, white fill, then TOOLS slides out. */
function Intro() {
  const draw = useProgress(0, 34)
  const fill = useProgress(24, 44)
  const reveal = useProgress(40, 62)
  const scale = interpolate(useProgress(0, 90), [0, 1], [0.94, 1.02])
  const domain = useProgress(58, 74)
  return (
    <AbsoluteFill>
      <Backdrop glow={COLORS.orange} />
      <AbsoluteFill style={center}>
        <div style={{ transform: `scale(${scale})` }}>
          <Logo id="intro-logo" width={1080} draw={draw} fill={fill} reveal={reveal} />
        </div>
        <div
          style={{
            marginTop: 64,
            fontSize: 38,
            fontWeight: 500,
            letterSpacing: '0.18em',
            color: COLORS.muted,
            opacity: domain,
            transform: `translateY(${(1 - domain) * 20}px)`,
          }}
        >
          {SITE_DOMAIN.toUpperCase()}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}

/** 2. The homepage headline: "Simple tools" word by word, then the gradient line. */
function Headline() {
  const line = useProgress(34, 52)
  const big = { fontSize: 168, fontWeight: 900, letterSpacing: '-0.04em', lineHeight: 1.02 } as const
  return (
    <AbsoluteFill>
      <Backdrop />
      <AbsoluteFill style={center}>
        <div style={{ display: 'flex', gap: 40, ...big }}>
          <Rise delay={2}>Simple</Rise>
          <Rise delay={7}>tools</Rise>
        </div>
        <Rise delay={14} style={{ ...big, paddingBottom: 12 }}>
          <span
            style={{
              backgroundImage: 'linear-gradient(90deg, #d8b4fe, #f472b6, #fdba74)',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              color: 'transparent',
            }}
          >
            that just work.
          </span>
        </Rise>
        <div
          style={{
            marginTop: 44,
            fontSize: 44,
            fontWeight: 500,
            color: '#cbd5e1',
            opacity: line,
            transform: `translateY(${(1 - line) * 24}px)`,
          }}
        >
          Free · No sign-up · No personal tracking
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}

function Rise({ children, delay, style }: { children: React.ReactNode; delay: number; style?: React.CSSProperties }) {
  const s = useSpring(delay, 16)
  return (
    <div style={{ display: 'inline-block', opacity: Math.min(1, s * 1.4), transform: `translateY(${(1 - s) * 90}px)`, ...style }}>
      {children}
    </div>
  )
}

/** 3. One tool after another: its tile, name and share-image tagline, tinted in its colors. */
function ToolReel() {
  const frame = useCurrentFrame()
  const current = Math.min(TOOLS.length - 1, Math.floor(frame / SLIDE))
  return (
    <AbsoluteFill>
      <Backdrop glow={TOOLS[current].colors.gradient[0]} />
      {TOOLS.map((tool, i) => (
        <Sequence key={tool.id} from={i * SLIDE} durationInFrames={SLIDE}>
          <ToolSlide index={i} last={i === TOOLS.length - 1} />
        </Sequence>
      ))}
      <Progress current={current} />
    </AbsoluteFill>
  )
}

function ToolSlide({ index, last }: { index: number; last: boolean }) {
  const tool = TOOLS[index]
  const frame = useCurrentFrame()
  const enter = useSpring(0, 18)
  const tile = useSpring(0, 11)
  const exit = last ? 0 : interpolate(frame, [SLIDE - 5, SLIDE], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 110,
        padding: '0 190px',
        opacity: Math.min(1, enter * 2) * (1 - exit),
        transform: `translateX(${(1 - enter) * 120 - exit * 120}px)`,
      }}
    >
      <ToolTile tool={tool} size={380} style={{ transform: `scale(${0.6 + 0.4 * tile}) rotate(${(1 - tile) * -14}deg)` }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ fontSize: 40, fontWeight: 700, color: tool.colors.accent, letterSpacing: '0.01em' }}>
          {String(index + 1).padStart(2, '0')} · {tool.name}
        </div>
        <div style={{ fontSize: 96, fontWeight: 900, lineHeight: 1.02, letterSpacing: '-0.03em', maxWidth: 1080, textWrap: 'balance' }}>
          {tool.ogTagline}
        </div>
        <div
          style={{
            alignSelf: 'flex-start',
            marginTop: 14,
            padding: '12px 26px',
            borderRadius: 999,
            background: 'rgba(255,255,255,0.08)',
            border: '1px solid rgba(255,255,255,0.15)',
            fontSize: 30,
            fontWeight: 700,
            color: '#e2e8f0',
          }}
        >
          {SITE_DOMAIN}
          {tool.path}
        </div>
      </div>
    </AbsoluteFill>
  )
}

function Progress({ current }: { current: number }) {
  return (
    <div style={{ position: 'absolute', bottom: 80, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 14 }}>
      {TOOLS.map((t, i) => (
        <div
          key={t.id}
          style={{
            width: i === current ? 64 : 14,
            height: 14,
            borderRadius: 7,
            background:
              i === current ? gradientCss(t.colors.gradient, 90) : i < current ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.15)',
          }}
        />
      ))}
    </div>
  )
}

/** 4. All tools together, popping into a grid. */
function ToolGrid() {
  const title = useSpring(0, 18)
  return (
    <AbsoluteFill>
      <Backdrop glow="#6366f1" />
      <AbsoluteFill style={{ ...center, gap: 70 }}>
        <div
          style={{
            fontSize: 92,
            fontWeight: 900,
            letterSpacing: '-0.03em',
            opacity: title,
            transform: `translateY(${(1 - title) * 40}px)`,
          }}
        >
          {TOOLS.length} tools. <span style={{ color: COLORS.orange }}>One place.</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 380px)', gap: 30 }}>
          {TOOLS.map((tool, i) => (
            <GridCard key={tool.id} index={i} />
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}

function GridCard({ index }: { index: number }) {
  const tool = TOOLS[index]
  const s = useSpring(8 + index * 3, 13)
  return (
    <div
      style={{
        height: 220,
        borderRadius: 34,
        background: 'rgba(255,255,255,0.05)',
        border: '1px solid rgba(255,255,255,0.1)',
        padding: 30,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        opacity: Math.min(1, s * 1.5),
        transform: `scale(${0.7 + 0.3 * s}) translateY(${(1 - s) * 40}px)`,
      }}
    >
      <ToolTile tool={tool} size={84} />
      <div style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.1 }}>{tool.name}</div>
    </div>
  )
}

/** 5. Why people can trust it (claims match the privacy policy). */
function Pillars() {
  const items = [
    { icon: FaGift, title: 'Free', body: 'Every tool, no paywall' },
    { icon: FaUserSlash, title: 'No sign-up', body: 'Open it and go' },
    { icon: FaLock, title: 'Private by design', body: 'Most tools run on your device' },
  ]
  return (
    <AbsoluteFill>
      <Backdrop glow="#10b981" />
      <AbsoluteFill style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 50 }}>
        {items.map((item, i) => (
          <Pillar key={item.title} delay={i * 6} {...item} />
        ))}
      </AbsoluteFill>
    </AbsoluteFill>
  )
}

function Pillar({ icon: Icon, title, body, delay }: { icon: typeof FaGift; title: string; body: string; delay: number }) {
  const s = useSpring(delay, 14)
  return (
    <div
      style={{
        ...center,
        width: 540,
        gap: 30,
        opacity: Math.min(1, s * 1.5),
        transform: `translateY(${(1 - s) * 70}px)`,
      }}
    >
      <div
        style={{
          ...center,
          width: 170,
          height: 170,
          borderRadius: 999,
          background: `${COLORS.orange}1f`,
          border: `2px solid ${COLORS.orange}66`,
          transform: `scale(${0.5 + 0.5 * s})`,
        }}
      >
        <Icon size={72} color={COLORS.orange} />
      </div>
      <div style={{ fontSize: 60, fontWeight: 900, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>{title}</div>
      <div style={{ fontSize: 34, fontWeight: 500, color: COLORS.muted, textAlign: 'center' }}>{body}</div>
    </div>
  )
}

/** 6. Logo, address and the parent company. */
function Outro() {
  const logo = useSpring(0, 15)
  const reveal = useProgress(6, 26)
  const url = useSpring(16, 15)
  const by = useProgress(34, 50)
  return (
    <AbsoluteFill>
      <Backdrop glow={COLORS.orange} />
      <AbsoluteFill style={center}>
        <div style={{ transform: `scale(${0.85 + 0.15 * logo})`, opacity: Math.min(1, logo * 1.5) }}>
          <Logo id="outro-logo" width={980} reveal={reveal} />
        </div>
        <div
          style={{
            marginTop: 70,
            padding: '22px 48px',
            borderRadius: 999,
            background: COLORS.orange,
            color: COLORS.ink,
            fontSize: 52,
            fontWeight: 900,
            letterSpacing: '-0.01em',
            boxShadow: `0 20px 80px ${COLORS.orange}55`,
            opacity: Math.min(1, url * 1.5),
            transform: `scale(${0.8 + 0.2 * url})`,
          }}
        >
          {SITE_DOMAIN}
        </div>
      </AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          bottom: 84,
          left: 0,
          right: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 22,
          opacity: by,
        }}
      >
        <span style={{ fontSize: 30, fontWeight: 500, color: COLORS.muted }}>A product by</span>
        <Logo id="by-logo" word="SOLUTIONS" width={300} />
      </div>
    </AbsoluteFill>
  )
}

import { evolvePath } from '@remotion/paths'
import type { CSSProperties } from 'react'
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion'
import { JGB_MARK, logoLayout, type LogoWord } from '../../packages/core/src/brand'
import { COLORS, gradientCss, type VideoTool } from './theme'

/**
 * The logo from @jgb/core/brand (never redrawn), with optional animation:
 * - `draw`: 0→1 traces the JGB letters' outline in orange;
 * - `fill`: 0→1 fades the letters' white fill in (the outline fades out as it does);
 * - `reveal`: 0→1 slides the word (TOOLS / SOLUTIONS) out from behind the letters.
 */
export function Logo({
  width,
  word = 'TOOLS',
  draw = 1,
  fill = 1,
  reveal = 1,
  id,
}: {
  width: number
  word?: LogoWord
  draw?: number
  fill?: number
  reveal?: number
  id: string
}) {
  const layout = logoLayout('horizontal', word === 'SOLUTIONS' ? { word, size: 0.427 } : { word })
  const [x, y, w, h] = layout.viewBox
  const stroke = evolvePath(draw, JGB_MARK.d)
  const wordStart = JGB_MARK.x + JGB_MARK.width
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} width={width} style={{ overflow: 'visible' }}>
      <defs>
        <clipPath id={id}>
          <rect x={wordStart} y={y - h} width={(x + w - wordStart) * reveal + 1} height={h * 3} />
        </clipPath>
      </defs>
      <path d={JGB_MARK.d} fillRule="evenodd" fill="#ffffff" fillOpacity={fill} />
      {fill < 1 && (
        <path
          d={JGB_MARK.d}
          fill="none"
          stroke={COLORS.orange}
          strokeWidth={5}
          strokeLinejoin="round"
          strokeOpacity={1 - fill}
          strokeDasharray={stroke.strokeDasharray}
          strokeDashoffset={stroke.strokeDashoffset}
        />
      )}
      <g clipPath={`url(#${id})`}>
        <path
          d={layout.toolsPath}
          fill={COLORS.orange}
          transform={`translate(${(reveal - 1) * 0.25 * (x + w - wordStart)} 0) ${layout.toolsTransform}`}
        />
      </g>
    </svg>
  )
}

/** A tool's icon on its brand gradient, like the homepage cards and share images. */
export function ToolTile({ tool, size, style }: { tool: VideoTool; size: number; style?: CSSProperties }) {
  const Icon = tool.icon
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.27,
        background: gradientCss(tool.colors.gradient),
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: `0 ${size * 0.12}px ${size * 0.35}px ${tool.colors.gradient[0]}55, inset 0 1px 0 rgba(255,255,255,0.35)`,
        flexShrink: 0,
        ...style,
      }}
    >
      <Icon size={size * 0.48} color="#ffffff" />
    </div>
  )
}

/**
 * The site's night background with two slow, drifting glows and a faint dot grid. `glow` tints the
 * main glow (e.g. with the current tool's color).
 */
export function Backdrop({ glow = '#a855f7' }: { glow?: string }) {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()
  const drift = (speed: number, range: number) => Math.sin(frame / speed) * range
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.night, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          width: 1400,
          height: 1400,
          left: width * 0.62 - 700 + drift(70, 60),
          top: height * 0.2 - 700 + drift(90, 40),
          background: `radial-gradient(circle, ${glow}38 0%, transparent 62%)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 1200,
          height: 1200,
          left: width * 0.18 - 600 + drift(80, -50),
          top: height * 0.85 - 600 + drift(60, 30),
          background: `radial-gradient(circle, ${COLORS.orange}26 0%, transparent 60%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.07) 1.5px, transparent 1.5px)',
          backgroundSize: '44px 44px',
          backgroundPosition: `${frame * 0.3}px ${frame * 0.15}px`,
          maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 80%)',
        }}
      />
    </AbsoluteFill>
  )
}

/** 0→1 over [start, end] frames with a smooth ease (clamped). */
export function useProgress(start: number, end: number) {
  const frame = useCurrentFrame()
  return interpolate(frame, [start, end], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: (t) => 1 - Math.pow(1 - t, 3),
  })
}

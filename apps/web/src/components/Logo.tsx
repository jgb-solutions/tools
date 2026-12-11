import { logoColors, logoLayout, type LogoVariant, type LogoWord } from '@jgb/core/brand'

/**
 * The Tools logo (see @jgb/core/brand): the orange wrench and a white TOOLS. Size it with a height
 * class; the width follows. `word="SOLUTIONS"` draws the parent company's logo, JGB Solutions.
 */
export function Logo({
  variant = 'horizontal',
  word = 'TOOLS',
  className,
}: {
  variant?: LogoVariant
  word?: LogoWord
  className?: string
}) {
  const layout = logoLayout(variant, { word })
  const colors = logoColors(word)
  return (
    <svg viewBox={layout.viewBox.join(' ')} className={className} role="img" aria-label={word === 'SOLUTIONS' ? 'JGB Solutions' : 'Tools'}>
      <path fill={colors.mark} fillRule={layout.markFillRule} d={layout.markPath} />
      {layout.wordPath && <path fill={colors.word} transform={layout.wordTransform} d={layout.wordPath} />}
    </svg>
  )
}

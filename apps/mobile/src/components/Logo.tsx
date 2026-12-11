import { logoColors, logoLayout, type LogoVariant, type LogoWord } from '@jgb/core/brand'
import Svg, { Path } from 'react-native-svg'

/**
 * The Tools logo (see @jgb/core/brand): the orange wrench and a white TOOLS. Width follows `height`.
 * `word="SOLUTIONS"` draws the parent company's logo, JGB Solutions.
 */
export function Logo({ height, variant = 'horizontal', word = 'TOOLS' }: { height: number; variant?: LogoVariant; word?: LogoWord }) {
  const layout = logoLayout(variant, { word })
  const colors = logoColors(word)
  const [, , w, h] = layout.viewBox
  return (
    <Svg
      width={(height * w) / h}
      height={height}
      viewBox={layout.viewBox.join(' ')}
      accessibilityRole="image"
      accessibilityLabel={word === 'SOLUTIONS' ? 'JGB Solutions' : 'Tools'}
    >
      <Path fill={colors.mark} fillRule={layout.markFillRule} d={layout.markPath} />
      {layout.wordPath ? <Path fill={colors.word} transform={layout.wordTransform} d={layout.wordPath} /> : null}
    </Svg>
  )
}

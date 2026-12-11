/**
 * The Tools logo, as data, so the website, the app and the image generators all draw the exact same
 * thing (the product is called Tools).
 *
 * - The mark is a wrench, drawn here as geometry (a round head with an open jaw, a straight handle
 *   with a hang hole, turned 45°). Orange.
 * - "TOOLS" is Saira Medium, converted to outlines so no font has to load. Tracking -0.02em.
 * - The parent company's logo, JGB Solutions (footer, about screen), keeps its own mark: the JGB
 *   letters with SOLUTIONS, at the original proportions.
 */

export const BRAND_COLORS = {
  orange: '#F7961D',
  ink: '#050708',
  /** The site/app background, for splash screens and dark tiles. */
  night: '#020617',
} as const

/**
 * The wrench, in a 426×426 box (the JGB letters' height, so both marks share one scale). Nonzero
 * fill: the jaw is cut out of the head's outline, the hang hole is wound the other way.
 */
export const WRENCH_MARK = {
  d: 'M416 60.9A105.8 105.8 0 1 1 365.1 10L294.8 80.4A36 36 0 0 0 345.6 131.2ZM300.8 176.1L61.4 415.5A36 36 0 0 1 10.5 364.6L249.9 125.2ZM52.4 394.5A14.8 14.8 0 0 0 31.5 373.6A14.8 14.8 0 0 0 52.4 394.5Z',
  x: 0,
  y: 0,
  width: 426,
  height: 426,
} as const

/** The JGB letters (the parent company's mark, for the JGB Solutions logo). Coordinates come from the original artwork (letters span x 61-1057, y 63-489). */
export const JGB_MARK = {
  d: 'M256 63H306V375C306 445 260 488 180 488H61V428H178C218 428 239 410 239 375V80C239 70 246 63 256 63ZM474 63H680L634 123H490C458 123 441 140 441 172V380C441 412 458 428 490 428H565C597 428 613 412 613 380V305H523L568 245H655C670 245 680 255 680 270V385C680 450 640 488 575 488H480C415 488 374 450 374 385V165C374 100 412 63 474 63ZM705 63H956C1018 63 1056 101 1056 165V205C1056 245 1035 270 1000 276C1035 282 1056 307 1056 345V390C1056 452 1015 488 946 488H749V265C749 254 756 245 768 245H945C973 245 988 230 988 203V165C988 138 973 123 945 123H660ZM817 305V428H945C973 428 988 413 988 385V348C988 320 973 305 945 305Z',
  x: 61,
  y: 63,
  width: 996,
  height: 426,
} as const

/**
 * The words set next to JGB, as Saira Medium outlines at 1000 units per em (baseline y=0, cap height
 * 688). TOOLS goes with the wrench (this product); SOLUTIONS with the JGB letters (the parent company).
 */
const WORDS = {
  TOOLS: {
    d: 'M347 0L234 0L234-589L25-589L25-688L555-688L555-589L347-589L347 0ZM915 8L915 8Q833 8 780-1.5Q727-11 696-34Q665-57 651-97Q637-137 633-197.5Q629-258 629-344L629-344Q629-430 633-490.5Q637-551 651-591Q665-631 696-654Q727-677 780-686.5Q833-696 915-696L915-696Q997-696 1050.5-686.5Q1104-677 1135-654Q1166-631 1180.5-591Q1195-551 1199-490.5Q1203-430 1203-344L1203-344Q1203-258 1199-197.5Q1195-137 1180.5-97Q1166-57 1135-34Q1104-11 1050.5-1.5Q997 8 915 8ZM915-88L915-88Q965-88 997.5-91Q1030-94 1048.5-106Q1067-118 1076-145.5Q1085-173 1087.5-220.5Q1090-268 1090-344L1090-344Q1090-420 1087.5-467.5Q1085-515 1076-542.5Q1067-570 1048.5-582Q1030-594 997.5-597Q965-600 915-600L915-600Q866-600 834-597Q802-594 783-582Q764-570 755.5-542.5Q747-515 744.5-467.5Q742-420 742-344L742-344Q742-268 744.5-220.5Q747-173 755.5-145.5Q764-118 783-106Q802-94 834-91Q866-88 915-88ZM1607 8L1607 8Q1525 8 1472-1.5Q1419-11 1388-34Q1357-57 1343-97Q1329-137 1325-197.5Q1321-258 1321-344L1321-344Q1321-430 1325-490.5Q1329-551 1343-591Q1357-631 1388-654Q1419-677 1472-686.5Q1525-696 1607-696L1607-696Q1689-696 1742.5-686.5Q1796-677 1827-654Q1858-631 1872.5-591Q1887-551 1891-490.5Q1895-430 1895-344L1895-344Q1895-258 1891-197.5Q1887-137 1872.5-97Q1858-57 1827-34Q1796-11 1742.5-1.5Q1689 8 1607 8ZM1607-88L1607-88Q1657-88 1689.5-91Q1722-94 1740.5-106Q1759-118 1768-145.5Q1777-173 1779.5-220.5Q1782-268 1782-344L1782-344Q1782-420 1779.5-467.5Q1777-515 1768-542.5Q1759-570 1740.5-582Q1722-594 1689.5-597Q1657-600 1607-600L1607-600Q1558-600 1526-597Q1494-594 1475-582Q1456-570 1447.5-542.5Q1439-515 1436.5-467.5Q1434-420 1434-344L1434-344Q1434-268 1436.5-220.5Q1439-173 1447.5-145.5Q1456-118 1475-106Q1494-94 1526-91Q1558-88 1607-88ZM2454 0L2036 0L2036-688L2149-688L2149-99L2454-99L2454 0ZM2789 8L2789 8Q2752 8 2707.5 6Q2663 4 2620.5 0.5Q2578-3 2543-7L2543-7L2543-100Q2579-97 2618.5-94Q2658-91 2694-89.5Q2730-88 2756-88L2756-88Q2809-88 2839-93Q2869-98 2887-109L2887-109Q2899-117 2904.5-129Q2910-141 2911.5-157.5Q2913-174 2913-194L2913-194Q2913-221 2911-239Q2909-257 2902-267Q2895-277 2880-281.5Q2865-286 2841-289L2841-289L2677-308Q2629-314 2598.5-328.5Q2568-343 2551.5-367Q2535-391 2529-424Q2523-457 2523-497L2523-497Q2523-564 2541-603Q2559-642 2592.5-662.5Q2626-683 2672-689.5Q2718-696 2774-696L2774-696Q2813-696 2854-693.5Q2895-691 2931.5-687.5Q2968-684 2992-678L2992-678L2992-587Q2967-591 2933.5-594Q2900-597 2864-598.5Q2828-600 2797-600L2797-600Q2745-600 2713.5-595.5Q2682-591 2665-581L2665-581Q2645-570 2641-550.5Q2637-531 2637-502L2637-502Q2637-468 2641.5-449.5Q2646-431 2662.5-424Q2679-417 2713-413L2713-413L2877-394Q2908-391 2933-384.5Q2958-378 2977.5-363Q2997-348 3008-320L3008-320Q3015-306 3018.5-288Q3022-270 3024.5-248.5Q3027-227 3027-200L3027-200Q3027-143 3015.5-105Q3004-67 2983.5-44.5Q2963-22 2933-10.5Q2903 1 2867 4.5Q2831 8 2789 8Z',
    left: 25,
    right: 3027,
  },
  SOLUTIONS: {
    d: 'M326 8L326 8Q289 8 244.5 6Q200 4 157.5 0.5Q115-3 80-7L80-7L80-100Q116-97 155.5-94Q195-91 231-89.5Q267-88 293-88L293-88Q346-88 376-93Q406-98 424-109L424-109Q436-117 441.5-129Q447-141 448.5-157.5Q450-174 450-194L450-194Q450-221 448-239Q446-257 439-267Q432-277 417-281.5Q402-286 378-289L378-289L214-308Q166-314 135.5-328.5Q105-343 88.5-367Q72-391 66-424Q60-457 60-497L60-497Q60-564 78-603Q96-642 129.5-662.5Q163-683 209-689.5Q255-696 311-696L311-696Q350-696 391-693.5Q432-691 468.5-687.5Q505-684 529-678L529-678L529-587Q504-591 470.5-594Q437-597 401-598.5Q365-600 334-600L334-600Q282-600 250.5-595.5Q219-591 202-581L202-581Q182-570 178-550.5Q174-531 174-502L174-502Q174-468 178.5-449.5Q183-431 199.5-424Q216-417 250-413L250-413L414-394Q445-391 470-384.5Q495-378 514.5-363Q534-348 545-320L545-320Q552-306 555.5-288Q559-270 561.5-248.5Q564-227 564-200L564-200Q564-143 552.5-105Q541-67 520.5-44.5Q500-22 470-10.5Q440 1 404 4.5Q368 8 326 8ZM959 8L959 8Q877 8 824-1.5Q771-11 740-34Q709-57 695-97Q681-137 677-197.5Q673-258 673-344L673-344Q673-430 677-490.5Q681-551 695-591Q709-631 740-654Q771-677 824-686.5Q877-696 959-696L959-696Q1041-696 1094.5-686.5Q1148-677 1179-654Q1210-631 1224.5-591Q1239-551 1243-490.5Q1247-430 1247-344L1247-344Q1247-258 1243-197.5Q1239-137 1224.5-97Q1210-57 1179-34Q1148-11 1094.5-1.5Q1041 8 959 8ZM959-88L959-88Q1009-88 1041.5-91Q1074-94 1092.5-106Q1111-118 1120-145.5Q1129-173 1131.5-220.5Q1134-268 1134-344L1134-344Q1134-420 1131.5-467.5Q1129-515 1120-542.5Q1111-570 1092.5-582Q1074-594 1041.5-597Q1009-600 959-600L959-600Q910-600 878-597Q846-594 827-582Q808-570 799.5-542.5Q791-515 788.5-467.5Q786-420 786-344L786-344Q786-268 788.5-220.5Q791-173 799.5-145.5Q808-118 827-106Q846-94 878-91Q910-88 959-88ZM1806 0L1388 0L1388-688L1501-688L1501-99L1806-99L1806 0ZM2167 8L2167 8Q2096 8 2048-0.5Q2000-9 1970.5-29Q1941-49 1925.5-84.5Q1910-120 1904.5-174Q1899-228 1899-304L1899-304L1899-688L2012-688L2012-269Q2012-211 2016-175Q2020-139 2034-120Q2048-101 2080-94.5Q2112-88 2167-88L2167-88Q2223-88 2254-94.5Q2285-101 2299.5-120Q2314-139 2317.5-175Q2321-211 2321-269L2321-269L2321-688L2434-688L2434-304Q2434-228 2428.5-174Q2423-120 2408-84.5Q2393-49 2363.5-29Q2334-9 2286-0.5Q2238 8 2167 8ZM2846 0L2733 0L2733-589L2524-589L2524-688L3054-688L3054-589L2846-589L2846 0ZM3264 0L3151 0L3151-688L3264-688L3264 0ZM3690 8L3690 8Q3608 8 3555-1.5Q3502-11 3471-34Q3440-57 3426-97Q3412-137 3408-197.5Q3404-258 3404-344L3404-344Q3404-430 3408-490.5Q3412-551 3426-591Q3440-631 3471-654Q3502-677 3555-686.5Q3608-696 3690-696L3690-696Q3772-696 3825.5-686.5Q3879-677 3910-654Q3941-631 3955.5-591Q3970-551 3974-490.5Q3978-430 3978-344L3978-344Q3978-258 3974-197.5Q3970-137 3955.5-97Q3941-57 3910-34Q3879-11 3825.5-1.5Q3772 8 3690 8ZM3690-88L3690-88Q3740-88 3772.5-91Q3805-94 3823.5-106Q3842-118 3851-145.5Q3860-173 3862.5-220.5Q3865-268 3865-344L3865-344Q3865-420 3862.5-467.5Q3860-515 3851-542.5Q3842-570 3823.5-582Q3805-594 3772.5-597Q3740-600 3690-600L3690-600Q3641-600 3609-597Q3577-594 3558-582Q3539-570 3530.5-542.5Q3522-515 3519.5-467.5Q3517-420 3517-344L3517-344Q3517-268 3519.5-220.5Q3522-173 3530.5-145.5Q3539-118 3558-106Q3577-94 3609-91Q3641-88 3690-88ZM4227 0L4119 0L4119-688L4236-688L4551-212L4555-212L4555-688L4663-688L4663 0L4555 0L4231-491L4227-491L4227 0ZM5061 8L5061 8Q5024 8 4979.5 6Q4935 4 4892.5 0.5Q4850-3 4815-7L4815-7L4815-100Q4851-97 4890.5-94Q4930-91 4966-89.5Q5002-88 5028-88L5028-88Q5081-88 5111-93Q5141-98 5159-109L5159-109Q5171-117 5176.5-129Q5182-141 5183.5-157.5Q5185-174 5185-194L5185-194Q5185-221 5183-239Q5181-257 5174-267Q5167-277 5152-281.5Q5137-286 5113-289L5113-289L4949-308Q4901-314 4870.5-328.5Q4840-343 4823.5-367Q4807-391 4801-424Q4795-457 4795-497L4795-497Q4795-564 4813-603Q4831-642 4864.5-662.5Q4898-683 4944-689.5Q4990-696 5046-696L5046-696Q5085-696 5126-693.5Q5167-691 5203.5-687.5Q5240-684 5264-678L5264-678L5264-587Q5239-591 5205.5-594Q5172-597 5136-598.5Q5100-600 5069-600L5069-600Q5017-600 4985.5-595.5Q4954-591 4937-581L4937-581Q4917-570 4913-550.5Q4909-531 4909-502L4909-502Q4909-468 4913.5-449.5Q4918-431 4934.5-424Q4951-417 4985-413L4985-413L5149-394Q5180-391 5205-384.5Q5230-378 5249.5-363Q5269-348 5280-320L5280-320Q5287-306 5290.5-288Q5294-270 5296.5-248.5Q5299-227 5299-200L5299-200Q5299-143 5287.5-105Q5276-67 5255.5-44.5Q5235-22 5205-10.5Q5175 1 5139 4.5Q5103 8 5061 8Z',
    left: 60,
    right: 5299,
  },
} as const
const CAP_HEIGHT = 688

export type LogoWord = keyof typeof WORDS

export type LogoVariant =
  /** One line: the mark, then the word (site header, share images, banners). */
  | 'horizontal'
  /** The word under the mark (splash screen, square posts). */
  | 'stacked'
  /** The mark alone (icons, watermarks). */
  | 'mark'

export type LogoLayout = {
  viewBox: [x: number, y: number, width: number, height: number]
  /** The mark's path, drawn as is (the viewBox is in its coordinates), and its fill rule. */
  markPath: string
  markFillRule: 'nonzero' | 'evenodd'
  /** Transform that places the word next to / under the mark; empty for the mark alone. */
  wordTransform: string
  wordPath: string
}

const round = (n: number) => Math.round(n * 100) / 100

export type LogoOptions = {
  /**
   * One-line only: the word's cap height as a share of the mark's height. Defaults: 0.42 for TOOLS
   * (the wrench is a diagonal, so it reads smaller than its box), 0.427 for SOLUTIONS (its original).
   */
  size?: number
  /** TOOLS (this product, with the wrench; default) or SOLUTIONS (JGB Solutions, with the JGB letters). */
  word?: LogoWord
}

const placeText = (tx: number, baseline: number, scale: number) =>
  `translate(${round(tx)} ${round(baseline)}) scale(${round(scale * 10000) / 10000})`

/** Where everything goes for each lockup, in the mark's coordinate space. */
export function logoLayout(variant: LogoVariant, { size, word = 'TOOLS' }: LogoOptions = {}): LogoLayout {
  const parent = word === 'SOLUTIONS'
  const mark = parent ? JGB_MARK : WRENCH_MARK
  const markParts = { markPath: mark.d, markFillRule: parent ? 'evenodd' : 'nonzero' } as const
  const { x, y, width, height } = mark
  const text = WORDS[word]
  const textWidth = text.right - text.left
  const right = x + width
  const bottom = y + height
  if (variant === 'mark') return { viewBox: [x, y, width, height], ...markParts, wordTransform: '', wordPath: '' }
  if (variant === 'horizontal') {
    const share = size ?? (parent ? 0.427 : 0.42)
    const scale = (share * height) / CAP_HEIGHT
    const gap = (parent ? 0.218 : 0.16) * height
    const tx = right + gap - text.left * scale
    const baseline = y + height / 2 + (CAP_HEIGHT * scale) / 2
    const end = tx + text.right * scale
    return { viewBox: [x, y, round(end - x), height], ...markParts, wordTransform: placeText(tx, baseline, scale), wordPath: text.d }
  }
  if (parent) {
    // The JGB Solutions stacked logo: SOLUTIONS small and right-aligned under the B.
    const scale = (0.235 * height) / CAP_HEIGHT
    const baseline = bottom + 0.141 * height + CAP_HEIGHT * scale
    return {
      viewBox: [x, y, width, round(baseline + 10 * scale - y)],
      ...markParts,
      wordTransform: placeText(right - text.right * scale, baseline, scale),
      wordPath: text.d,
    }
  }
  // Stacked Tools: TOOLS centred under the wrench, 1.5 times its width.
  const scale = (1.5 * width) / textWidth
  const baseline = bottom + 0.16 * height + CAP_HEIGHT * scale
  const left = x + width / 2 - (textWidth * scale) / 2
  return {
    viewBox: [round(left), y, round(textWidth * scale), round(baseline + 10 * scale - y)],
    ...markParts,
    wordTransform: placeText(left - text.left * scale, baseline, scale),
    wordPath: text.d,
  }
}

export type LogoColors = { mark: string; word: string }

/** The logo's colours on a dark background: orange wrench, white TOOLS (or white JGB, orange SOLUTIONS). */
export function logoColors(word: LogoWord = 'TOOLS', background: 'dark' | 'light' = 'dark'): LogoColors {
  const text = background === 'dark' ? '#ffffff' : BRAND_COLORS.ink
  return word === 'SOLUTIONS' ? { mark: text, word: BRAND_COLORS.orange } : { mark: BRAND_COLORS.orange, word: text }
}

function logoPaths(l: LogoLayout, colors: LogoColors) {
  return (
    `<path fill="${colors.mark}"${l.markFillRule === 'evenodd' ? ' fill-rule="evenodd"' : ''} d="${l.markPath}"/>` +
    (l.wordPath ? `<path fill="${colors.word}" transform="${l.wordTransform}" d="${l.wordPath}"/>` : '')
  )
}

/** Standalone SVG markup for a lockup (for image generators and static files). */
export function logoSvg(variant: LogoVariant, colors?: LogoColors, options?: LogoOptions) {
  const word = options?.word ?? 'TOOLS'
  const l = logoLayout(variant, options)
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${l.viewBox.join(' ')}" role="img" aria-label="${word === 'SOLUTIONS' ? 'JGB Solutions' : 'Tools'}">` +
    `${logoPaths(l, colors ?? logoColors(word))}</svg>`
  )
}

/** The wrench centred in a 100×100 square, `fill` of the way across. */
function wrench(color: string, fill: number) {
  const { x, y, width } = WRENCH_MARK
  const scale = (100 * fill) / width
  const offset = (100 - width * scale) / 2
  return (
    `<g transform="translate(${round(offset - x * scale)} ${round(offset - y * scale)}) scale(${round(scale * 100000) / 100000})">` +
    `<path fill="${color}" d="${WRENCH_MARK.d}"/></g>`
  )
}

/** Icon tiles: the orange wrench on ink (default), or an ink wrench on orange. */
export const ICON_TILES = {
  ink: { tile: BRAND_COLORS.ink, wrench: BRAND_COLORS.orange },
  orange: { tile: BRAND_COLORS.orange, wrench: BRAND_COLORS.ink },
} as const
export type IconTile = keyof typeof ICON_TILES

/**
 * The Tools icon (app icon, favicon, install icons, profile pictures): the wrench on a tile.
 * 100×100 viewBox.
 * - `rounded`: draw the tile's rounded corners (browsers). Leave off where the OS applies its own
 *   mask (iOS/Android app icons, Apple touch icon, maskable web icons).
 * - `fill`: how much of the tile the wrench spans. Lower it for masks that crop to a circle.
 */
export function iconSvg({ rounded = true, fill = 0.6, tile = 'ink' }: { rounded?: boolean; fill?: number; tile?: IconTile } = {}) {
  const c = ICON_TILES[tile]
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">` +
    `<rect width="100" height="100" rx="${rounded ? 22 : 0}" fill="${c.tile}"/>${wrench(c.wrench, fill)}</svg>`
  )
}

/** The wrench without the tile, for Android adaptive-icon foregrounds, monochrome icons and watermarks. */
export function markSvg(color: string = BRAND_COLORS.orange, fill = 0.5) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${wrench(color, fill)}</svg>`
}

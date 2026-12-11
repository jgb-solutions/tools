import AxeBuilder from '@axe-core/playwright'
import { expect, open, test } from './fixtures'

/**
 * Automated accessibility checks (axe) on the public pages: no serious or critical WCAG A/AA
 * violations, which includes color contrast — so the "pale" look can't creep back in.
 */
for (const path of [
  '/',
  '/text',
  '/is-it-down',
  '/qr',
  '/thumbnail',
  '/thumbnail/tiktok',
  '/password-generator',
  '/my-ip',
  '/image-compressor',
  '/link-preview',
  '/word-counter',
  '/proofreader',
  '/guides',
  '/privacy',
  '/terms',
  '/contact',
  // Translated pages (French stands in for the others: same frame, longer words).
  '/fr',
  '/fr/guides',
  '/admin/login',
]) {
  test(`no serious accessibility issues on ${path}`, async ({ page }) => {
    await open(page, path)
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .exclude('.TanStackRouterDevtools') // dev-only overlay
      .exclude('[class*="tsr-devtools"]')
      .analyze()
    const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    expect(
      serious.map(
        (v) =>
          `${v.id}: ${v.help} (${v.nodes.length}) → ${v.nodes
            .slice(0, 3)
            .map((n) => n.target.join(' '))
            .join(' | ')}`,
      ),
    ).toEqual([])
  })
}

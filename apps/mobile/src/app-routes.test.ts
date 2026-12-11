import { describe, expect, it } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// On first launch only the welcome screen may be reachable. expo-router never guards a route that the
// root layout doesn't name, so every top-level route must sit in one of its Stack.Protected blocks.
describe('first-launch guard', () => {
  const appDir = fileURLToPath(new URL('./app', import.meta.url))
  const layout = readFileSync(join(appDir, '_layout.tsx'), 'utf8')
  const routes = readdirSync(appDir)
    .filter((f) => f.endsWith('.tsx') && !f.startsWith('_') && !f.startsWith('+'))
    .map((f) => f.replace(/\.tsx$/, ''))

  it('names every top-level route in the root layout', () => {
    const named = new Set([...layout.matchAll(/name="([^"]+)"/g), ...layout.matchAll(/^\s+'([a-z-]+)',$/gm)].map((m) => m[1]))
    expect(routes.filter((r) => !named.has(r))).toEqual([])
  })
})

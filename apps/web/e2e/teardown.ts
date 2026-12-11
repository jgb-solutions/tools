import { rmSync } from 'node:fs'

/**
 * After the tests: delete the E2E build (dist/ and wrangler's deploy pointer), so a later
 * `wrangler deploy` can never ship it (its test vars and fake location).
 */
export default function teardown() {
  rmSync('dist', { recursive: true, force: true })
  rmSync('.wrangler/deploy', { recursive: true, force: true })
}

/**
 * Test-only settings for the end-to-end server: a production build running in workerd (`vite
 * preview`) on a fresh local D1 database in .wrangler/e2e. Throwaway values, never real secrets.
 */
export const E2E_PORT = 3100
export const BASE_URL = `http://127.0.0.1:${E2E_PORT}`

/** Separate server that Is It Down checks in tests (see target-server.ts). */
export const TARGET_PORT = 3199
export const TARGET_URL = `http://127.0.0.1:${TARGET_PORT}`

export const E2E_ADMIN = { username: 'e2e-admin', password: 'e2e correct horse battery staple' }

/** Vars of the E2E build's Worker (set in vite.config.ts when E2E=1). */
export const E2E_WORKER_VARS = {
  // Unlocks the test conveniences below in a production build (see src/server/test-mode.ts).
  E2E_TEST_SERVER: '1',
  ADMIN_USERNAME: E2E_ADMIN.username,
  ADMIN_PASSWORD: E2E_ADMIN.password,
  ADMIN_PASSWORD_PEPPER: 'e2e-pepper-not-secret-0123456789abcdef',
  IP_HASH_SECRET: 'e2e-ip-hash-secret',
  DEV_FAKE_GEO: 'HT-OU',
  DEV_FAKE_CITY: 'Port-au-Prince',
  DEV_FAKE_TIMEZONE: 'America/Port-au-Prince',
  // Let Is It Down check the local target server (still blocks every other private address).
  E2E_ALLOWED_HOSTS: '127.0.0.1',
}

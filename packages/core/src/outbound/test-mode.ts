/// <reference types="node" />
/**
 * Development, or the end-to-end test server (E2E_TEST_SERVER=1, set by playwright.config.ts).
 * The test server is a production build that may use test conveniences — in-memory database,
 * local target host, fake location — so the E2E suite runs against exactly what ships.
 * Never set E2E_TEST_SERVER on a real deployment.
 */
export const isDevOrTest = () => process.env.NODE_ENV !== 'production' || process.env.E2E_TEST_SERVER === '1'

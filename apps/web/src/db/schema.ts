import { index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core'

/**
 * Cloudflare D1 (SQLite). Times are stored as milliseconds since 1970 (`timestamp_ms`, read back as
 * Date); days as 'YYYY-MM-DD' text in UTC.
 */
const createdNow = (name: string) =>
  integer(name, { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date())
/** Today's day in UTC ('YYYY-MM-DD'), as stored in the usage tables. */
export const todayUtc = () => new Date().toISOString().slice(0, 10)

/**
 * Anonymous browser identity. Created the first time a tool needs to remember something server-side
 * (the id lives in a first-party cookie). `userId` is reserved for linking a device to an account later.
 */
export const devices = sqliteTable(
  'devices',
  {
    id: text('id').primaryKey(),
    userId: text('user_id'),
    createdAt: createdNow('created_at'),
    lastSeenAt: createdNow('last_seen_at'),
  },
  // Admin: devices active in the last N days.
  (t) => [index('devices_last_seen_idx').on(t.lastSeenAt)],
)

/** Generic per-device, per-tool key/value state, so new tools can persist data without new tables. */
export const toolState = sqliteTable(
  'tool_state',
  {
    deviceId: text('device_id')
      .notNull()
      .references(() => devices.id, { onDelete: 'cascade' }),
    tool: text('tool').notNull(),
    key: text('key').notNull(),
    value: text('value', { mode: 'json' }).$type<unknown>().notNull(),
    updatedAt: createdNow('updated_at'),
  },
  (t) => [primaryKey({ columns: [t.deviceId, t.tool, t.key] })],
)

/** Is It Down: every check a device ran — powers its "Recent checks" list. */
export const siteChecks = sqliteTable(
  'site_checks',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    deviceId: text('device_id')
      .notNull()
      .references(() => devices.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    domain: text('domain').notNull(),
    status: text('status', { enum: ['up', 'down', 'unreachable'] }).notNull(),
    httpStatus: integer('http_status'),
    responseMs: integer('response_ms').notNull(),
    finalUrl: text('final_url'),
    error: text('error'),
    /** Approximate location of the person who ran the check (ISO country + region code, never city/IP). */
    country: text('country'),
    region: text('region'),
    checkedAt: createdNow('checked_at'),
  },
  (t) => [
    index('site_checks_device_checked_idx').on(t.deviceId, t.checkedAt),
    // Newest first, and the admin's busiest domains in a period, both read from this index alone.
    index('site_checks_checked_domain_idx').on(t.checkedAt, t.domain),
    // Admin domain page: a domain's checks newest first, its daily chart and first-seen time.
    index('site_checks_domain_checked_idx').on(t.domain, t.checkedAt),
    // Admin lookups filtered or grouped by country.
    index('site_checks_country_checked_idx').on(t.country, t.checkedAt),
  ],
)

/** Is It Down: aggregate stats per domain across everyone. No per-person data. */
export const domainStats = sqliteTable(
  'domain_stats',
  {
    domain: text('domain').primaryKey(),
    checks: integer('checks').notNull().default(0),
    upCount: integer('up_count').notNull().default(0),
    downCount: integer('down_count').notNull().default(0),
    lastStatus: text('last_status', { enum: ['up', 'down', 'unreachable'] }).notNull(),
    lastHttpStatus: integer('last_http_status'),
    lastResponseMs: integer('last_response_ms'),
    lastCheckedAt: createdNow('last_checked_at'),
    lastDownAt: integer('last_down_at', { mode: 'timestamp_ms' }),
  },
  // Admin: most-checked domains, and those down most recently.
  (t) => [index('domain_stats_checks_idx').on(t.checks), index('domain_stats_last_down_idx').on(t.lastDownAt)],
)

/**
 * Anonymous usage counters: how often each tool/event happens per day, optionally split by a
 * non-personal dimension (e.g. messaging platform). Deliberately has no device, IP or URL column.
 */
export const usageDaily = sqliteTable(
  'usage_daily',
  {
    day: text('day').notNull().$defaultFn(todayUtc),
    tool: text('tool').notNull(),
    event: text('event').notNull(),
    dimension: text('dimension').notNull().default(''),
    count: integer('count').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.day, t.tool, t.event, t.dimension] })],
)

/**
 * Anonymous tool uses per day by approximate location (country + region). Like `usage_daily`,
 * no device, IP or URL — just counts.
 */
export const usageGeoDaily = sqliteTable(
  'usage_geo_daily',
  {
    day: text('day').notNull().$defaultFn(todayUtc),
    tool: text('tool').notNull(),
    country: text('country').notNull(),
    region: text('region').notNull().default(''),
    count: integer('count').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.day, t.tool, t.country, t.region] })],
)

// ---------------------------------------------------------------------------------------------
// Admin auth
// ---------------------------------------------------------------------------------------------

/**
 * Admin accounts. `passwordHash` is scrypt over HMAC(ADMIN_PASSWORD_PEPPER, password) with a
 * per-password random salt — see src/server/admin/password.ts. The pepper never touches the DB.
 */
export const admins = sqliteTable('admins', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  username: text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: createdNow('created_at'),
  passwordChangedAt: createdNow('password_changed_at'),
  lastLoginAt: integer('last_login_at', { mode: 'timestamp_ms' }),
})

/** Server-side sessions. `id` is the SHA-256 of the cookie token; the raw token is never stored. */
export const adminSessions = sqliteTable(
  'admin_sessions',
  {
    id: text('id').primaryKey(),
    adminId: integer('admin_id')
      .notNull()
      .references(() => admins.id, { onDelete: 'cascade' }),
    userAgent: text('user_agent'),
    createdAt: createdNow('created_at'),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (t) => [index('admin_sessions_admin_idx').on(t.adminId)],
)

/** Failed admin logins, keyed by a peppered hash of the client IP (the raw IP isn't stored). */
export const adminLoginFailures = sqliteTable(
  'admin_login_failures',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    ipHash: text('ip_hash').notNull(),
    createdAt: createdNow('created_at'),
  },
  (t) => [index('admin_login_failures_ip_idx').on(t.ipHash, t.createdAt)],
)

/**
 * Fixed-window rate-limit counters for public endpoints. `key` is `<bucket>:<hmac(ip)>` — the raw
 * IP is never stored. Old windows are pruned opportunistically.
 */
export const rateLimits = sqliteTable(
  'rate_limits',
  {
    key: text('key').notNull(),
    windowStart: integer('window_start', { mode: 'timestamp_ms' }).notNull(),
    count: integer('count').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.key, t.windowStart] }), index('rate_limits_window_idx').on(t.windowStart)],
)

/**
 * Phones with the app's push notes turned on (src/server/push.server.ts). `id` is the SHA-256 of
 * the Expo push token, so a token is stored once; `locale` is the language the notes are written
 * in. Nothing else about the phone or person is kept. Rows not seen for 180 days, and tokens Expo
 * reports as gone, are deleted by the daily cron (src/server/push-round.server.ts).
 */
export const pushDevices = sqliteTable(
  'push_devices',
  {
    id: text('id').primaryKey(),
    token: text('token').notNull(),
    locale: text('locale').notNull(),
    platform: text('platform').notNull(),
    createdAt: createdNow('created_at'),
    seenAt: createdNow('seen_at'),
  },
  // Cron: prune devices not seen for a long time.
  (t) => [index('push_devices_seen_idx').on(t.seenAt)],
)

/**
 * Which announcements (packages/core/src/announcements.ts) were sent, and when. `resumeAfter` is set
 * while a round is unfinished (one run's subrequest budget ran out): the last phone id reached, so
 * the next day's run carries on from there before anything new goes out.
 */
export const pushRounds = sqliteTable(
  'push_rounds',
  {
    announcementId: text('announcement_id').primaryKey(),
    sentAt: integer('sent_at', { mode: 'timestamp_ms' }).notNull(),
    resumeAfter: text('resume_after'),
  },
  // Cron: when did the last note go out?
  (t) => [index('push_rounds_sent_idx').on(t.sentAt)],
)

/**
 * Expo push tickets waiting for their receipt (checked by the next day's cron), so tokens Expo can
 * no longer deliver to are deleted.
 */
export const pushTickets = sqliteTable(
  'push_tickets',
  {
    id: text('id').primaryKey(),
    deviceId: text('device_id')
      .notNull()
      .references(() => pushDevices.id, { onDelete: 'cascade' }),
    sentAt: integer('sent_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (t) => [index('push_tickets_sent_idx').on(t.sentAt), index('push_tickets_device_idx').on(t.deviceId)],
)

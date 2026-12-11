/** Rough browser + OS from a user-agent string — for display only, never for feature detection. */
export function describeUserAgent(ua: string): { browser: string; os: string } {
  const browser =
    match(ua, /Edg(?:e|A|iOS)?\/(\d+)/, 'Edge') ??
    match(ua, /OPR\/(\d+)/, 'Opera') ??
    match(ua, /SamsungBrowser\/(\d+)/, 'Samsung Internet') ??
    match(ua, /Firefox\/(\d+)/, 'Firefox') ??
    match(ua, /FxiOS\/(\d+)/, 'Firefox') ??
    match(ua, /CriOS\/(\d+)/, 'Chrome') ??
    match(ua, /Chrome\/(\d+)/, 'Chrome') ??
    (/Safari\//.test(ua) ? (match(ua, /Version\/(\d+(?:\.\d+)?)/, 'Safari') ?? 'Safari') : null) ??
    'Unknown browser'

  const os = /Windows NT/.test(ua)
    ? 'Windows'
    : /iPhone|iPad|iPod/.test(ua)
      ? 'iOS'
      : /Android/.test(ua)
        ? 'Android'
        : /CrOS/.test(ua)
          ? 'ChromeOS'
          : /Mac OS X|Macintosh/.test(ua)
            ? 'macOS'
            : /Linux/.test(ua)
              ? 'Linux'
              : 'Unknown OS'

  return { browser, os }
}

function match(ua: string, re: RegExp, name: string): string | null {
  const m = ua.match(re)
  return m ? `${name} ${m[1]}` : null
}

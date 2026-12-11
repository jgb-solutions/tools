/**
 * Tell the IndexNow search engines (Bing, Yandex, Naver, Seznam, Yep…) about every page in the
 * live sitemap, so changes are crawled within hours. Google doesn't take part in IndexNow; it uses
 * the sitemap and Search Console.
 *   bun run indexnow
 * Runs automatically after each production deploy (.github/workflows/indexnow.yml). The key is
 * public by design: the engines check it against public/<key>.txt on the site.
 */
import { SITE } from '../src/site'

const KEY = '7bb6fa19079b127e2cd7f1cd3a8cc411'
const ENDPOINT = 'https://api.indexnow.org/indexnow'

/** Page URLs listed in the live sitemap. */
async function sitemapUrls(): Promise<string[]> {
  const res = await fetch(`${SITE.url}/sitemap.xml`)
  if (!res.ok) throw new Error(`Couldn't read the sitemap (HTTP ${res.status}).`)
  const urls = [...(await res.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim())
  const host = new URL(SITE.url).host
  return urls.filter((url) => new URL(url).host === host)
}

async function checkKeyFile() {
  const res = await fetch(`${SITE.url}/${KEY}.txt`)
  const body = res.ok ? (await res.text()).trim() : ''
  if (body !== KEY) throw new Error(`The key file ${SITE.url}/${KEY}.txt isn't live yet (HTTP ${res.status}).`)
}

await checkKeyFile()
const urlList = await sitemapUrls()
if (urlList.length === 0) throw new Error('The sitemap lists no pages.')

const res = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(SITE.url).host, key: KEY, keyLocation: `${SITE.url}/${KEY}.txt`, urlList }),
})
// 200 = received, 202 = received, key check pending. Anything else is an error.
if (res.status !== 200 && res.status !== 202) {
  throw new Error(`IndexNow refused the submission (HTTP ${res.status}): ${(await res.text()).slice(0, 300)}`)
}
console.log(`IndexNow: submitted ${urlList.length} pages (HTTP ${res.status}).`)

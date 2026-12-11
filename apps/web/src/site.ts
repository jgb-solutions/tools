import { DEFAULT_LOCALE, localizedPath } from '@jgb-solutions/kit/i18n'
import { SITE_LOCALES, type SiteLocale, siteAlternates } from '@jgb/core/site-locales'
import { OG_LOCALE } from '@jgb/core/locale-path'
import type { I18n } from './lib/i18n'
import type { ThumbnailPage } from './lib/thumbnail-pages'
import { isTranslated } from './lib/translated-pages'
import { TOOLS, type Tool } from './tools'

/** Public site settings. Everything that needs the canonical URL reads it from here. */
export const SITE = {
  name: 'Tools',
  url: 'https://tools.jgb.solutions',
  title: 'Tools: Free Online Tools, No Sign-up',
  description:
    'Free, privacy-friendly online tools: message any number, check if a site is down, make QR codes and strong passwords, compress images, test link previews and more.',
  twitter: '@jgb_solutions',
  locale: 'en_US',
  /** Who builds the site — credited in the footer and in structured data. */
  builder: { name: 'JGB Solutions', url: 'https://jgb.solutions' },
  /** Operator named in the privacy policy and terms; also the support/privacy contact. */
  company: { name: 'JGB Solutions', country: 'Canada' },
  email: 'services@jgb.solutions',
  /** Google AdSense: publisher ID (also in public/ads.txt) and ad unit IDs. */
  adsense: {
    client: 'ca-pub-1452812638164042',
    /** Display ad unit used by every slot on the site (AdSense > Ads > By ad unit). */
    displaySlot: '1059814617',
  },
} as const

export const absoluteUrl = (path: string) => new URL(path, SITE.url).toString()

/** Social share image for a page: public/og/<name>.jpg, 1200×630 (see scripts/generate-og-images.ts). */
const ogImagePath = (name: string) => `/og/${name}.jpg`
/** A page's share image as an absolute URL (Pinterest pins it). */
export const ogImageUrl = (name: string) => absoluteUrl(ogImagePath(name))
const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const

type SeoInput = {
  /** The page's path without a language prefix, e.g. '/qr'. */
  path: string
  /** The page's language: its own canonical, og:locale and (once translated) hreflang. */
  locale: SiteLocale
  /** Full <title>; defaults to the site title. */
  title?: string
  description?: string
  /** Share image name under /og (defaults to the homepage image). */
  image?: string
  imageAlt?: string
  /** Structured data (schema.org) emitted as JSON-LD, one script per item; the page's own type first. */
  jsonLd?: Record<string, unknown>[]
}

/** A page's address in a language, absolute. */
export const localUrl = (path: string, locale: SiteLocale) => absoluteUrl(localizedPath(path, locale))

/**
 * Per-page <head>: title, description, canonical link, Open Graph + Twitter large-image cards and
 * optional JSON-LD. Every URL is absolute, as social networks require.
 *
 * A translated page (lib/translated-pages.ts) is its own canonical in each language and names all
 * three languages and x-default in hreflang. Until a page is translated, its French and Spanish
 * addresses are noindex, follow, with the English page as their canonical .
 */
function seo({ path, locale, title = SITE.title, description = SITE.description, image = 'home', imageAlt, jsonLd }: SeoInput) {
  const translated = isTranslated(path)
  const noindex = !translated && locale !== DEFAULT_LOCALE
  const url = localUrl(path, noindex ? 'en' : locale)
  const imageUrl = absoluteUrl(ogImagePath(image))
  const alt = imageAlt ?? title
  return {
    meta: [
      { title },
      { name: 'description', content: description },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: SITE.name },
      { property: 'og:locale', content: OG_LOCALE[locale] },
      ...(translated
        ? SITE_LOCALES.filter((l) => l !== locale).map((l) => ({ property: 'og:locale:alternate', content: OG_LOCALE[l] }))
        : []),
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:url', content: url },
      { property: 'og:image', content: imageUrl },
      { property: 'og:image:type', content: 'image/jpeg' },
      { property: 'og:image:width', content: String(OG_IMAGE_SIZE.width) },
      { property: 'og:image:height', content: String(OG_IMAGE_SIZE.height) },
      { property: 'og:image:alt', content: alt },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:site', content: SITE.twitter },
      { name: 'twitter:title', content: title },
      { name: 'twitter:description', content: description },
      { name: 'twitter:image', content: imageUrl },
      { name: 'twitter:image:alt', content: alt },
      ...(noindex ? [{ name: 'robots', content: 'noindex, follow' }] : []),
    ],
    links: [
      { rel: 'canonical', href: url },
      ...(translated ? siteAlternates(path, SITE.url).map(({ hreflang, href }) => ({ rel: 'alternate', hrefLang: hreflang, href })) : []),
    ],
    scripts: (jsonLd ?? []).map((item) => ({ type: 'application/ld+json', children: JSON.stringify(item).replace(/</g, '\\u003c') })),
  }
}

/** Home › page, so search results show where a page sits on the site. */
const breadcrumbs = (path: string, name: string, locale: SiteLocale) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: SITE.name, item: localUrl('/', locale) },
    { '@type': 'ListItem', position: 2, name, item: localUrl(path, locale) },
  ],
})

const toolJsonLd = (tool: Tool, locale: SiteLocale) => ({
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: tool.name,
  url: localUrl(tool.path, locale),
  description: tool.seoDescription,
  image: absoluteUrl(ogImagePath(tool.slug)),
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Any',
  browserRequirements: 'Requires JavaScript',
  isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  creator: { '@type': 'Organization', name: SITE.builder.name, url: SITE.builder.url },
})

/** <head> for a tool page, driven entirely by its registry entry (English until the tool pages are translated). */
export function toolSeo(id: Tool['id'], locale: SiteLocale) {
  const tool = TOOLS.find((t) => t.id === id)!
  return seo({
    path: tool.path,
    locale,
    title: `${tool.seoTitle} | ${SITE.name}`,
    description: tool.seoDescription,
    image: tool.slug,
    imageAlt: `${tool.name}: ${tool.ogTagline}`,
    jsonLd: [toolJsonLd(tool, locale), breadcrumbs(tool.path, tool.name, locale)],
  })
}

/** <head> for a Thumbnail page of one site (/thumbnail/<slug>): its own title and h1, the tool's share image. */
export function thumbnailSiteSeo(page: ThumbnailPage, locale: SiteLocale) {
  const tool = TOOLS.find((t) => t.id === 'youtube')!
  const path = `${tool.path}/${page.slug}`
  return seo({
    path,
    locale,
    title: `${page.seoTitle} | ${SITE.name}`,
    description: page.seoDescription,
    image: tool.slug,
    imageAlt: `${page.h1}: ${tool.ogTagline}`,
    jsonLd: [
      { ...toolJsonLd(tool, locale), name: page.h1, url: localUrl(path, locale), description: page.seoDescription },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE.name, item: localUrl('/', locale) },
          { '@type': 'ListItem', position: 2, name: tool.name, item: localUrl(tool.path, locale) },
          { '@type': 'ListItem', position: 3, name: page.h1, item: localUrl(path, locale) },
        ],
      },
    ],
  })
}

/** <head> for /guides: how to use every tool. */
export function guidesSeo({ t, locale }: I18n) {
  const name = SITE.name
  return seo({
    path: '/guides',
    locale,
    title: `${t('site.guides.seoTitle')} | ${name}`,
    description: t('site.guides.seoDescription', { name }),
    imageAlt: `${name}: ${t('site.guides.breadcrumb')}`,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: t('site.guides.collection', { name }),
        url: localUrl('/guides', locale),
        inLanguage: locale,
        hasPart: TOOLS.map((tool) => {
          const toolName = t(`tools.${tool.id}.name`)
          return {
            '@type': 'WebPage',
            name: t('site.guides.collection', { name: toolName }),
            url: `${localUrl('/guides', locale)}#${tool.slug}`,
          }
        }),
      },
      breadcrumbs('/guides', t('site.guides.breadcrumb'), locale),
    ],
  })
}

/** <head> for a plain text page (privacy policy, terms, contact): English until translated. */
export function pageSeo(path: string, title: string, description: string, locale: SiteLocale, type: 'WebPage' | 'ContactPage' = 'WebPage') {
  const page = {
    '@context': 'https://schema.org',
    '@type': type,
    name: title,
    url: localUrl(path, locale),
    description,
    isPartOf: { '@type': 'WebSite', name: SITE.name, url: SITE.url },
    publisher: { '@type': 'Organization', name: SITE.builder.name, url: SITE.builder.url, email: SITE.email },
  }
  return seo({
    path,
    locale,
    title: `${title} | ${SITE.name}`,
    description,
    imageAlt: SITE.name,
    jsonLd: [page, breadcrumbs(path, title, locale)],
  })
}

/** <head> for the homepage: the site plus the list of tools. */
export function homeSeo({ t, locale }: I18n) {
  const description = t('site.home.seoDescription')
  return seo({
    path: '/',
    locale,
    title: t('site.home.seoTitle'),
    description,
    imageAlt: t('site.home.imageAlt', { name: SITE.name }),
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebSite',
            name: SITE.name,
            url: localUrl('/', locale),
            description,
            inLanguage: locale,
            creator: { '@type': 'Organization', name: SITE.builder.name, url: SITE.builder.url },
          },
          {
            '@type': 'ItemList',
            name: `${SITE.name}: ${t('site.home.toolsLabel')}`,
            itemListElement: TOOLS.map((tool, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              url: localUrl(tool.path, locale),
              name: t(`tools.${tool.id}.name`),
            })),
          },
        ],
      },
    ],
  })
}

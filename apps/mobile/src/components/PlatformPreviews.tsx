import type { PageMeta } from '@jgb/core/link-meta'
import { Image } from 'expo-image'
import { useState, type ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useT } from '@/lib/i18n'
import { colors, font, space } from '@/theme'
import { Icon } from './Icon'

/**
 * Close mock-ups of how each app shows a shared link (same rules as the website's version: X uses
 * twitter:* tags first, Google uses the page title and description). Not pixel-exact.
 */
type CardData = {
  title: string | null
  description: string | null
  image: string | null
  domain: string
  siteName: string | null
  url: string
}

function cardFrom(meta: PageMeta, finalUrl: string, twitter = false): CardData {
  const tw = twitter ? meta.twitter : null
  let domain = finalUrl
  try {
    domain = new URL(meta.og.url ?? meta.canonical ?? finalUrl).hostname.replace(/^www\./, '')
  } catch {
    // keep the raw URL
  }
  return {
    title: tw?.title ?? meta.og.title ?? meta.title,
    description: tw?.description ?? meta.og.description ?? meta.description,
    image: tw?.image ?? meta.og.image,
    domain,
    siteName: meta.og.siteName,
    url: meta.canonical ?? finalUrl,
  }
}

/** Remote image that disappears if it fails to load. */
function Img({ uri, style }: { uri: string; style: object }) {
  const [failed, setFailed] = useState(false)
  if (failed) return null
  return <Image source={uri} style={style} contentFit="cover" onError={() => setFailed(true)} />
}

function Frame({ icon, name, color, children }: { icon: string; name: string; color: string; children: ReactNode }) {
  return (
    <View accessible={false} style={{ gap: space(2) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon name={icon} size={13} color={color} />
        <Text style={[font.label, { color: colors.textSoft, marginBottom: 0 }]}>{name}</Text>
      </View>
      {children}
    </View>
  )
}

const wide = { width: '100%', aspectRatio: 1.91 }

export function PlatformPreviews({ meta, finalUrl }: { meta: PageMeta; finalUrl: string }) {
  const t = useT()
  const og = cardFrom(meta, finalUrl)
  const x = cardFrom(meta, finalUrl, true)
  const large = (meta.twitter.card ?? '').toLowerCase() === 'summary_large_image'
  return (
    <View style={{ gap: space(6) }}>
      <Frame icon="whatsapp" name="WhatsApp" color="#34d399">
        <View style={{ backgroundColor: '#005c4b', borderRadius: 12, padding: 4 }}>
          <View style={{ backgroundColor: '#025144', borderRadius: 9, overflow: 'hidden' }}>
            {og.image && <Img uri={og.image} style={wide} />}
            <View style={{ padding: 10, gap: 2 }}>
              <Text numberOfLines={2} style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>
                {og.title ?? og.domain}
              </Text>
              {og.description && (
                <Text numberOfLines={2} style={{ color: 'rgba(236,253,245,0.8)', fontSize: 12 }}>
                  {og.description}
                </Text>
              )}
              <Text style={{ color: 'rgba(236,253,245,0.75)', fontSize: 12 }}>{og.domain}</Text>
            </View>
          </View>
          <Text numberOfLines={1} style={{ color: '#bae6fd', textDecorationLine: 'underline', fontSize: 14, padding: 8 }}>
            {og.url}
          </Text>
        </View>
      </Frame>

      <Frame icon="facebook" name="Facebook" color="#60a5fa">
        <View style={[styles.box, { backgroundColor: '#242526' }]}>
          {og.image && <Img uri={og.image} style={wide} />}
          <View style={{ backgroundColor: '#3a3b3c', padding: 10 }}>
            <Text numberOfLines={1} style={{ color: '#b0b3b8', fontSize: 12, textTransform: 'uppercase' }}>
              {og.domain}
            </Text>
            <Text numberOfLines={2} style={{ color: '#e4e6eb', fontWeight: '700', fontSize: 15 }}>
              {og.title ?? og.domain}
            </Text>
            {og.description && (
              <Text numberOfLines={1} style={{ color: '#b0b3b8', fontSize: 13 }}>
                {og.description}
              </Text>
            )}
          </View>
        </View>
      </Frame>

      <Frame icon="x-twitter" name={large ? t('linkPreview.xLargeCard') : t('linkPreview.xSummaryCard')} color="#fff">
        {large && x.image ? (
          <View>
            <View style={[styles.box, { borderColor: '#2f3336', borderRadius: 16 }]}>
              <Img uri={x.image} style={wide} />
              <Text numberOfLines={1} style={styles.xLabel}>
                {x.title ?? x.domain}
              </Text>
            </View>
            <Text style={{ color: '#71767b', fontSize: 12, marginTop: 4 }}>{t('linkPreview.from', { domain: x.domain })}</Text>
          </View>
        ) : (
          <View style={[styles.box, { flexDirection: 'row', borderColor: '#2f3336', borderRadius: 16, backgroundColor: '#000' }]}>
            {/* A square thumbnail that grows with the text: the image fills it (absolute), so its own
                height can never stretch the card (Android sized a '100%' height from the image). */}
            <View style={{ width: 96, minHeight: 96, backgroundColor: '#16181c', overflow: 'hidden' }}>
              {x.image && <Img uri={x.image} style={StyleSheet.absoluteFill} />}
            </View>
            <View style={{ flex: 1, padding: 10 }}>
              <Text numberOfLines={1} style={{ color: '#71767b', fontSize: 13 }}>
                {x.domain}
              </Text>
              <Text numberOfLines={1} style={{ color: '#e7e9ea', fontSize: 13 }}>
                {x.title ?? x.domain}
              </Text>
              {x.description && (
                <Text numberOfLines={2} style={{ color: '#71767b', fontSize: 13 }}>
                  {x.description}
                </Text>
              )}
            </View>
          </View>
        )}
      </Frame>

      <Frame icon="linkedin" name="LinkedIn" color="#38bdf8">
        <View style={[styles.box, { backgroundColor: '#1b1f23' }]}>
          {og.image && <Img uri={og.image} style={wide} />}
          <View style={{ padding: 10 }}>
            <Text numberOfLines={2} style={{ color: 'rgba(255,255,255,0.9)', fontWeight: '700', fontSize: 14 }}>
              {og.title ?? og.domain}
            </Text>
            <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12, marginTop: 2 }}>{og.domain}</Text>
          </View>
        </View>
      </Frame>

      <Frame icon="google" name={t('linkPreview.googleSearch')} color="#fcd34d">
        <View style={[styles.box, { backgroundColor: '#202124', padding: 14 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={styles.favicon}>{meta.favicon && <Img uri={meta.favicon} style={{ width: 16, height: 16 }} />}</View>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ color: '#dadce0', fontSize: 14 }}>
                {og.siteName ?? og.domain}
              </Text>
              <Text numberOfLines={1} style={{ color: '#bdc1c6', fontSize: 12 }}>
                https://{og.domain}
              </Text>
            </View>
          </View>
          <Text numberOfLines={1} style={{ color: '#8ab4f8', fontSize: 18, marginTop: 8 }}>
            {meta.title ?? og.title ?? og.domain}
          </Text>
          {(meta.description ?? og.description) && (
            <Text numberOfLines={2} style={{ color: '#bdc1c6', fontSize: 14 }}>
              {meta.description ?? og.description}
            </Text>
          )}
        </View>
      </Frame>
    </View>
  )
}

const styles = StyleSheet.create({
  box: { borderRadius: 10, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  xLabel: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    maxWidth: '90%',
    color: '#fff',
    fontSize: 12,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  favicon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
})

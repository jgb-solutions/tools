import { useState } from 'react'
import { Text, useWindowDimensions, View } from 'react-native'
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads'
import { AD_UNIT, useAdsReady } from '@/lib/ads'
import { useT } from '@/lib/i18n'
import { colors, space } from '@/theme'

/** Tallest the banner may be, in dp. Uncapped, an inline adaptive banner may be as tall as the screen. */
const AD_MAX_HEIGHT = 100

/**
 * An ad between content, labelled as one, like the website's. Nothing is shown
 * until consent allows ads, and the label goes away if no ad fills the slot, so a failed request
 * leaves no empty box. It fits the screen's side padding and is at most AD_MAX_HEIGHT tall.
 */
export function AdBanner() {
  const t = useT()
  const ready = useAdsReady()
  const { width } = useWindowDimensions()
  const bannerWidth = Math.floor(Math.min(width, 728) - space(4) * 2)
  const [failed, setFailed] = useState(false)
  if (!ready || failed) return null
  return (
    <View style={{ alignSelf: 'center', width: bannerWidth, paddingVertical: space(3), gap: 6 }}>
      <Text style={{ color: colors.textMuted, fontSize: 11 }}>{t('ads.advertisement')}</Text>
      <BannerAd
        unitId={AD_UNIT.banner}
        size={BannerAdSize.INLINE_ADAPTIVE_BANNER}
        width={bannerWidth}
        maxHeight={AD_MAX_HEIGHT}
        onAdFailedToLoad={() => setFailed(true)}
      />
    </View>
  )
}

/** The IAB TCF v2 API (`window.__tcfapi`): only the call used here. */
export type TcfApi = (
  command: 'addEventListener',
  version: 2,
  callback: (data: { gdprApplies?: boolean; eventStatus?: string } | null, success: boolean) => void,
) => void

declare global {
  interface Window {
    /** The IAB TCF v2 API that Google's consent message (a certified CMP) adds for EEA/UK/Swiss visitors. */
    __tcfapi?: TcfApi
  }
}

/**
 * Settles once the slot may ask for an ad, so no ad is requested in the EEA, UK or Switzerland before
 * the visitor answers Google's consent message (AdSense, 2026-11-25: "Consent requirement: low
 * coverage"). Called once the AdSense script has loaded.
 *
 * Only a confirmed "consent applies" holds the ad: TCF's `gdprApplies` true, until `tcloaded` (an
 * answer from an earlier visit) or `useractioncomplete` (answered now). Everything else lets it go
 * ahead, as before #233: `gdprApplies` false (outside those regions), no TCF API after 4 s (16 checks:
 * Google adds the message only where it applies), or a TCF API that doesn't answer within
 * `silentMs` (2 s; its consent tool blocked or broken, e.g. by a content blocker or an in-app
 * browser). Without that last rule, an API that never answered held the ad forever: North American
 * impressions fell from 3.3 per page view to 0.2 after #233 (Nov 23–29) while the EEA's rose.
 */
export function waitForConsent(
  tcfApi: () => TcfApi | undefined = () => window.__tcfapi,
  later: (fn: () => void, ms: number) => unknown = setTimeout,
  silentMs = 2000,
): Promise<void> {
  return new Promise((resolve) => {
    let checks = 0
    // Becomes true at the first answer saying consent applies: from then on only the visitor's answer settles it.
    let applies = false
    const check = () => {
      const api = tcfApi()
      if (api) {
        later(() => {
          if (!applies) resolve()
        }, silentMs)
        api('addEventListener', 2, (data, ok) => {
          if (!ok || data?.gdprApplies === false || /^(tcloaded|useractioncomplete)$/.test(data?.eventStatus ?? '')) resolve()
          else if (data?.gdprApplies === true) applies = true
        })
      } else if (++checks > 16) resolve()
      else later(check, 250)
    }
    check()
  })
}

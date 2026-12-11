/**
 * Fills our ad slots with Google's documented call only: `(adsbygoogle = window.adsbygoogle || []).push({})`.
 * The ad code itself is never changed (AdSense policy).
 *
 * A bare `push({})` fills the first unfilled `<ins class="adsbygoogle">` on the page, whichever it
 * is. So we push only when that first unfilled `<ins>` is one of ours and a slot wants it (or a slot
 * further down does: slots above fill in page order first). When the first unfilled `<ins>` belongs
 * to Google (a unit its page-level auto ads add), we don't push: a push then would go to Google's
 * unit, and the slot we meant would stay empty. We wait until
 * Google claims or removes its unit, then try again.
 */

/** What decides a push, for each unfilled `<ins class="adsbygoogle">` in page order. */
export type UnfilledIns = { ours: boolean; wanted: boolean }

/**
 * Whether a `push({})` now would fill one of our slots that should be filled: the first unfilled
 * `<ins>` is ours, and it or one of ours below it is wanted.
 */
export function shouldPush(unfilled: UnfilledIns[]): boolean {
  const [first] = unfilled
  if (!first?.ours) return false
  return unfilled.some((ins) => ins.ours && ins.wanted)
}

/** Marks our own `<ins>` (AdSlot's data-tools-ad), so Google's units are told apart from ours. */
const OUR_AD_ATTRIBUTE = 'data-tools-ad'

const wanted = new Set<Element>()
let watcher: MutationObserver | undefined

function unfilledIns(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('ins.adsbygoogle:not([data-adsbygoogle-status])')]
}

function pump() {
  for (const ad of wanted) if (!ad.isConnected || ad.hasAttribute('data-adsbygoogle-status')) wanted.delete(ad)
  // Each push fills one <ins>; Google marks it (data-adsbygoogle-status) as it takes it. A push that
  // didn't take one (or threw) waits for the page to change instead of looping.
  while (wanted.size > 0) {
    const ins = unfilledIns()
    if (!shouldPush(ins.map((el) => ({ ours: el.hasAttribute(OUR_AD_ATTRIBUTE), wanted: wanted.has(el) })))) break
    const first = ins[0]
    try {
      ;(window.adsbygoogle ??= []).push({})
    } catch {
      break
    }
    if (!first.hasAttribute('data-adsbygoogle-status')) break
    wanted.delete(first)
  }
  if (wanted.size === 0) {
    watcher?.disconnect()
    watcher = undefined
  } else if (!watcher) {
    watcher = new MutationObserver(pump)
    watcher.observe(document.body, { subtree: true, childList: true, attributeFilter: ['data-adsbygoogle-status'] })
  }
}

/** Asks for an ad in this slot, as soon as a `push({})` can only go to it (or to ours above it). */
export function requestAd(ad: HTMLElement) {
  if (ad.hasAttribute('data-adsbygoogle-status')) return
  wanted.add(ad)
  pump()
}

/** The slot left the page: forget it. */
export function cancelAd(ad: HTMLElement) {
  wanted.delete(ad)
  if (wanted.size === 0) {
    watcher?.disconnect()
    watcher = undefined
  }
}

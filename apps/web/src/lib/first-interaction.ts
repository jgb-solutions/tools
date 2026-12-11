/** What a person does and a page-loading robot doesn't: scroll, touch, click or type. */
export const INTERACTIONS = ['scroll', 'pointerdown', 'keydown', 'touchstart', 'wheel'] as const

const waiting = new WeakMap<EventTarget, Promise<void>>()

/**
 * Resolves on the first real interaction with `target` (the window), once per page load and shared
 * by every caller. AdSlot waits for this : headless browsers that run scripts
 * never scroll or touch, so they never load an ad, and AdSense counts no page view for them.
 */
export function firstInteraction(target: EventTarget): Promise<void> {
  const known = waiting.get(target)
  if (known) return known
  const promise = new Promise<void>((resolve) => {
    const done = () => {
      for (const name of INTERACTIONS) target.removeEventListener(name, done)
      resolve()
    }
    for (const name of INTERACTIONS) target.addEventListener(name, done, { passive: true })
  })
  waiting.set(target, promise)
  return promise
}

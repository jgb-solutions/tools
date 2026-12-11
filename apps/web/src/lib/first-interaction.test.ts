import { expect, test } from 'bun:test'
import { firstInteraction, INTERACTIONS } from './first-interaction'

const settled = async (promise: Promise<void>) => {
  let done = false
  void promise.then(() => (done = true))
  await new Promise((resolve) => setTimeout(resolve, 0))
  return done
}

test('nothing happens until the first scroll, touch, click or key; then every caller goes on', async () => {
  const page = new EventTarget()
  const first = firstInteraction(page)
  expect(await settled(first)).toBe(false)
  page.dispatchEvent(new Event('mousemove'))
  expect(await settled(first)).toBe(false)
  page.dispatchEvent(new Event('scroll'))
  expect(await settled(first)).toBe(true)
  // A slot added later doesn't wait for another interaction.
  expect(await settled(firstInteraction(page))).toBe(true)
})

test('each kind of interaction counts', async () => {
  for (const name of INTERACTIONS) {
    const page = new EventTarget()
    const waiting = firstInteraction(page)
    page.dispatchEvent(new Event(name))
    expect(await settled(waiting), name).toBe(true)
  }
})

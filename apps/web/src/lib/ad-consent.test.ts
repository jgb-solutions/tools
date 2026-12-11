import { expect, test } from 'bun:test'
import { type TcfApi, waitForConsent } from './ad-consent'

/** Runs the scheduled checks by hand, so the test controls time; counts what was scheduled. */
function clock() {
  const queue: Array<() => void> = []
  return {
    later: (fn: () => void) => queue.push(fn),
    tick: (n = 1) => Array.from({ length: n }, () => queue.shift()?.()),
    get scheduled() {
      return queue.length
    },
  }
}

async function settled(promise: Promise<void>) {
  let done = false
  void promise.then(() => (done = true))
  await Promise.resolve()
  await Promise.resolve()
  return done
}

test('waits for the visitor to answer the consent message, then settles', async () => {
  let listener: Parameters<TcfApi>[2] = () => {}
  const api: TcfApi = (_command, _version, callback) => (listener = callback)
  const promise = waitForConsent(() => api, clock().later)
  listener({ gdprApplies: true, eventStatus: 'cmpuishown' }, true)
  expect(await settled(promise)).toBe(false)
  listener({ gdprApplies: true, eventStatus: 'useractioncomplete' }, true)
  expect(await settled(promise)).toBe(true)
})

test('an answer from an earlier visit settles at once', async () => {
  const api: TcfApi = (_command, _version, callback) => callback({ gdprApplies: true, eventStatus: 'tcloaded' }, true)
  expect(await settled(waitForConsent(() => api, clock().later))).toBe(true)
})

test('outside the EEA, UK and Switzerland (gdprApplies false) the slot fills at once, with no 4 s wait', async () => {
  const time = clock()
  const api: TcfApi = (_command, _version, callback) => callback({ gdprApplies: false, eventStatus: 'cmpuishown' }, true)
  // Settled before any timer runs: no wait at all.
  expect(await settled(waitForConsent(() => api, time.later))).toBe(true)
})

test('a TCF API that never answers (its consent tool blocked or broken) lets the ad go ahead after 2 s', async () => {
  const time = clock()
  const api: TcfApi = () => {}
  const promise = waitForConsent(() => api, time.later)
  expect(await settled(promise)).toBe(false)
  time.tick()
  expect(await settled(promise)).toBe(true)
})

test("once consent is known to apply, only the visitor's answer settles it, not the 2 s", async () => {
  const time = clock()
  let listener: Parameters<TcfApi>[2] = () => {}
  const api: TcfApi = (_command, _version, callback) => (listener = callback)
  const promise = waitForConsent(() => api, time.later)
  listener({ gdprApplies: true, eventStatus: 'cmpuishown' }, true)
  time.tick()
  expect(await settled(promise)).toBe(false)
  listener({ gdprApplies: true, eventStatus: 'useractioncomplete' }, true)
  expect(await settled(promise)).toBe(true)
})

test('no TCF API 4 s after the script loaded: no message on this page, ads go ahead', async () => {
  const time = clock()
  const promise = waitForConsent(() => undefined, time.later)
  time.tick(15)
  expect(await settled(promise)).toBe(false)
  time.tick()
  expect(await settled(promise)).toBe(true)
})

test('a TCF API that turns up while waiting is used', async () => {
  const time = clock()
  let api: TcfApi | undefined = undefined
  const promise = waitForConsent(() => api, time.later)
  time.tick(3)
  api = (_command, _version, callback) => callback({ gdprApplies: true, eventStatus: 'tcloaded' }, true)
  time.tick()
  expect(await settled(promise)).toBe(true)
})

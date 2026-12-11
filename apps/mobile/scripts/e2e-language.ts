/**
 * End-to-end check of the app's languages on a running Android emulator (API 33+), with the app
 * installed (a preview or production build). Drives the real app through adb: per-app language
 * (`cmd locale set-app-locales`, what Android's "App languages" setting does), taps by visible text,
 * and reads the screen with uiautomator. Run it in the heavy slot:
 *
 *   bun run e2e:language            # ANDROID_SERIAL picks the device when several are attached
 *
 * Covers the language rule: the phone's language when the app has it, English otherwise;
 * the first-launch screen; switching in Settings → Language; the choice surviving a restart.
 */
import { $ } from 'bun'

const PKG = 'solutions.jgb.tools'
const ADB = process.env.ADB ?? `${process.env.HOME}/Library/Android/sdk/platform-tools/adb`

type Node = { text: string; desc: string; checked: boolean; selected: boolean; x: number; y: number }

async function screen(): Promise<Node[]> {
  await $`${ADB} shell uiautomator dump /sdcard/ui.xml`.quiet()
  const xml = await $`${ADB} shell cat /sdcard/ui.xml`.text()
  const nodes: Node[] = []
  for (const m of xml.matchAll(/<node [^>]*>/g)) {
    const attr = (name: string) => m[0].match(new RegExp(`${name}="([^"]*)"`))?.[1] ?? ''
    const [x1, y1, x2, y2] = (attr('bounds').match(/\d+/g) ?? ['0', '0', '0', '0']).map(Number)
    nodes.push({
      text: decode(attr('text')),
      desc: decode(attr('content-desc')),
      checked: attr('checked') === 'true',
      selected: attr('selected') === 'true',
      x: Math.round((x1 + x2) / 2),
      y: Math.round((y1 + y2) / 2),
    })
  }
  return nodes
}

const decode = (s: string) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')

const matches = (n: Node, label: string) => n.text === label || n.desc === label || n.desc.startsWith(`${label}, `)

/** Waits (up to 20 s) until a text or accessibility label is on screen, and returns its node. */
async function find(label: string, timeoutMs = 20_000): Promise<Node> {
  const until = Date.now() + timeoutMs
  for (;;) {
    const node = (await screen()).find((n) => matches(n, label))
    if (node) return node
    if (Date.now() > until) throw new Error(`Not on screen: "${label}"`)
    await Bun.sleep(700)
  }
}

async function tap(label: string) {
  const node = await find(label)
  await $`${ADB} shell input tap ${node.x} ${node.y}`.quiet()
}

async function launch() {
  await $`${ADB} shell am force-stop ${PKG}`.quiet()
  await $`${ADB} shell am start -W -S -f 0x10008000 -n ${PKG}/.MainActivity`.quiet()
}

/** A fresh install as far as the app knows (no stored language), with Android's app language set. */
async function freshStart(appLocale: string) {
  await $`${ADB} shell pm clear ${PKG}`.quiet()
  await $`${ADB} shell cmd locale set-app-locales ${PKG} --locales ${appLocale}`.quiet()
  await launch()
}

async function step(name: string, run: () => Promise<void>) {
  process.stdout.write(`• ${name} … `)
  await run()
  console.log('ok')
}

await step('a French phone gets the French first-launch screen, French preselected', async () => {
  await freshStart('fr-FR')
  await find('Choisissez votre langue', 60_000)
  const french = await find('Français, Français')
  if (!french.checked && !french.selected) throw new Error('Français is not preselected')
})

await step('Continue opens the app in French', async () => {
  await tap('Continuer')
  await find('Outils')
  await find('Ouvrir les paramètres')
})

await step('Settings → Language → Español switches the app at once', async () => {
  await tap('Ouvrir les paramètres')
  await tap('Langue')
  await tap('Español, Espagnol')
  await find('Español, Español')
  await $`${ADB} shell input keyevent KEYCODE_BACK`.quiet()
  await find('Guías')
})

await step('the choice survives a restart, even if the phone says French', async () => {
  await launch()
  await find('Herramientas')
})

await step('a German phone falls back to English', async () => {
  await freshStart('de-DE')
  await find('Choose your language')
  await tap('Continue')
  await find('Tools')
})

await step('a Haitian Creole phone gets French', async () => {
  await freshStart('ht')
  await find('Choisissez votre langue')
})

// Leave the emulator as we found it: the app follows the system language again.
await $`${ADB} shell cmd locale set-app-locales ${PKG} --locales ""`.quiet().nothrow()
console.log('All language checks passed.')

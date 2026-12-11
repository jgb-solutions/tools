import type { ToolId } from './tools'

/**
 * Step-by-step "How to use" guides, shown at the bottom of each tool page and together on /guides.
 * Keep steps short and name the buttons exactly as they appear on the page.
 */
export type Guide = {
  steps: { title: string; text: string }[]
  tips: string[]
}

/** Where the controls differ, `app` holds the mobile app's wording (buttons, taps, share sheet). */
type Step = { title: string; text: string; app?: { title?: string; text?: string } }
type Tip = string | { web: string; app: string }
/** One tool's guide in one language; translations (tool-guides-i18n.ts) have the same shape. */
export type GuideSource = { steps: Step[]; tips: Tip[] }

/** The guide for one tool, worded for the website or the mobile app (English). */
export function guideFor(id: ToolId, platform: 'web' | 'app'): Guide {
  return guideFrom(GUIDES[id], platform)
}

/** A guide's text for one platform. */
export function guideFrom(g: GuideSource, platform: 'web' | 'app'): Guide {
  return {
    steps: g.steps.map((s) =>
      platform === 'app' && s.app ? { title: s.app.title ?? s.title, text: s.app.text ?? s.text } : { title: s.title, text: s.text },
    ),
    tips: g.tips.map((t) => (typeof t === 'string' ? t : t[platform])),
  }
}

/** The English guides: the source the translations follow. */
export const GUIDES: Record<ToolId, GuideSource> = {
  text: {
    steps: [
      { title: 'Pick the app', text: 'Choose WhatsApp, Telegram, Signal, SMS or Viber.' },
      {
        title: 'Choose the country',
        text: 'Pick the country of the number, or paste a number that starts with + and it’s detected for you.',
      },
      { title: 'Enter the number', text: 'Type or paste the phone number. Spaces, dashes and brackets are fine.' },
      { title: 'Add a message (optional)', text: 'Write the first message to pre-fill it in the chat (WhatsApp and SMS).' },
      { title: 'Start the chat', text: 'Press “Chat on …”. The app opens with the number ready — nothing is added to your contacts.' },
    ],
    tips: [
      'Use “Copy link” to share a chat link, or turn a WhatsApp chat into a QR code.',
      'Your recent numbers stay on this device only, so you can reopen a chat in one tap.',
    ],
  },
  'is-it-down': {
    steps: [
      { title: 'Enter the website', text: 'Type an address like example.com — no need for https://.' },
      { title: 'Press “Check Status”', text: 'We contact the site from our server, so the result doesn’t depend on your connection.' },
      {
        title: 'Read the result',
        text: 'UP means it answered; DOWN means it answered with a server error (5xx); “Can’t reach it” means no answer at all.',
      },
    ],
    tips: [
      'If it’s UP for us but not for you, the problem is likely your network, DNS or browser — try another network or restart your router.',
      {
        web: 'Your recent checks show on the right; click one to check it again.',
        app: 'Your recent checks are listed below; tap one to check it again.',
      },
    ],
  },
  qr: {
    steps: [
      { title: 'Choose what it contains', text: 'Link, Text, Wi-Fi, WhatsApp, Email, Phone or Contact.' },
      { title: 'Fill in the details', text: 'The preview updates as you type. For Wi-Fi, enter the network name, security and password.' },
      {
        title: 'Style it (optional)',
        text: 'Change the colors, download size or error correction, or add your logo in the middle. Keep good contrast so phones can scan it.',
      },
      {
        title: 'Download or copy',
        text: 'Download a PNG for sharing or an SVG for printing, or copy the image.',
        app: {
          title: 'Share, save or copy',
          text: 'Tap “Share PNG” to send it or save it to Photos, “SVG” for printing, or copy the image.',
        },
      },
    ],
    tips: [
      'Scan the code with your own phone before printing it.',
      'QR codes made here never expire and have no tracking.',
      {
        web: 'To read a code, choose Scan, then Use camera or Scan an image. You see what it holds before anything opens.',
        app: 'To read a code, tap Scan, then Use camera or Scan a photo. You see what it holds before anything opens.',
      },
    ],
  },
  youtube: {
    steps: [
      {
        title: 'Copy the video or post link',
        text: 'On YouTube, TikTok, Instagram, Facebook, Vimeo, X or another supported site, use Share → Copy link.',
        app: { title: 'Copy the video link', text: 'From YouTube, use Share → Copy link (Shorts and live links work too).' },
      },
      {
        title: 'Paste it',
        text: 'The site is picked for you and the thumbnail appears, with every size there is. No link handy? Press “Try an example”.',
        app: { title: 'Paste it', text: 'The thumbnail appears right away, with every size the video has.' },
      },
      {
        title: 'Download a size',
        text: 'Press “Download” next to the size you want — Full HD is the sharpest when it exists.',
        app: {
          title: 'Save a size',
          text: 'Tap “Save” next to the size you want, then “Save Image”. Full HD is the sharpest when it exists.',
        },
      },
    ],
    tips: [
      { web: 'Use “Copy URL” to paste the image link somewhere else.', app: 'Tap the copy button to paste the image link somewhere else.' },
      {
        web: 'Your recent lookups, from every site, show under Recent for quick access.',
        app: 'Your recent videos are listed below for quick access.',
      },
    ],
  },
  password: {
    steps: [
      {
        title: 'Choose Password or Passphrase',
        text: 'Passwords are best in a password manager; passphrases are easier to type and remember.',
      },
      {
        title: 'Adjust the options',
        text: 'Set the length or number of words and which characters to use. A new one is made on every change.',
      },
      { title: 'Check the strength', text: 'Aim for “Strong” or “Very strong”. The estimate shows how long a fast attacker would need.' },
      { title: 'Copy it', text: 'Press “Copy” and paste it where you need it. Press “New” for another.' },
    ],
    tips: [
      'Use a different password for every account and save them in a password manager.',
      'Nothing you generate is sent or saved anywhere.',
    ],
  },
  ip: {
    steps: [
      { title: 'Open the page', text: 'Your public IP address shows at the top straight away — there’s nothing to type.' },
      { title: 'Copy it if needed', text: 'Press “Copy IP” to share it with support or add it to an allow-list.' },
      { title: 'Check the details', text: 'See your approximate location, time zone and device details, and whether they match.' },
    ],
    tips: [
      'Turned a VPN on or off? Press “Refresh” to see your new address.',
      'The location is an estimate based on your internet provider, not your exact address.',
    ],
  },
  image: {
    steps: [
      { title: 'Pick the settings', text: 'Choose the output format, quality and max size. WebP at 75% and 2560 px is a good default.' },
      {
        title: 'Add your images',
        text: 'Drag them onto the box or click to choose — up to 30 at once.',
        app: { text: 'Tap “Choose photos” and pick up to 30 at once.' },
      },
      { title: 'Compare the sizes', text: 'Each image shows its size before and after. Change a setting and every image is redone.' },
      {
        title: 'Download',
        text: 'Download images one by one, or all together with “Download all (ZIP)”.',
        app: {
          title: 'Save or share',
          text: 'Tap the share button on an image to save it to Photos or send it, or share them all as a ZIP.',
        },
      },
    ],
    tips: [
      'For websites, WebP with a max size of 1920 px usually cuts photos by 80% or more.',
      'Location and camera details are removed from the compressed copies; your originals are untouched.',
    ],
  },
  'link-preview': {
    steps: [
      { title: 'Paste a link', text: 'Enter the full address of the page you want to share.' },
      { title: 'Press “Check”', text: 'We read the page like WhatsApp and Facebook do, and check its share image.' },
      { title: 'Review the previews', text: 'See how the link will look on WhatsApp, Facebook, X, LinkedIn and Google.' },
      { title: 'Fix what’s listed', text: 'Work through “What to fix” on your site, then check again to confirm.' },
    ],
    tips: [
      'Apps cache previews: after fixing, use Facebook’s Sharing Debugger or add ?v=2 to the link to refresh it.',
      'Share the results page with your developer — the link includes the URL you checked.',
    ],
  },
  'word-counter': {
    steps: [
      {
        title: 'Type or paste your text',
        text: 'Click the box and type, or paste from anywhere. The counts update as you go.',
        app: { text: 'Tap the box and type, or paste from anywhere. The counts update as you go.' },
      },
      { title: 'Read the counts', text: 'See words, characters (with and without spaces), sentences and paragraphs.' },
      { title: 'Check the time', text: 'Reading time assumes 238 words a minute and speaking time 183, for speeches and videos.' },
      {
        title: 'Look at the top keywords',
        text: 'The words you use most are listed with their count and share, skipping common words like “the”.',
      },
      { title: 'Copy or clear', text: 'Press “Copy text” to copy it all, or “Clear” to start again.' },
    ],
    tips: [
      'Your text stays on your device: nothing is sent or saved, and it is gone when you close the page.',
      'Select a short passage and paste it alone to count just that part.',
    ],
  },
  proofreader: {
    steps: [
      {
        title: 'Type or paste your English text',
        text: 'Click the box and type, or paste an email, essay or post. The first time, the checker downloads once (about 7 MB).',
        app: { text: 'Tap the box and type, or paste an email, essay or post. The first time, the checker downloads once (about 7 MB).' },
      },
      {
        title: 'Look at the underlined words',
        text: 'Mistakes are underlined in color: spelling in red, grammar in blue, punctuation in amber and style in violet. Each one is listed beside the text.',
        app: {
          text: 'Mistakes are underlined in color: spelling in red, grammar in blue, punctuation in amber and style in violet. Each one is listed below the text.',
        },
      },
      {
        title: 'Fix in one click',
        text: 'Click a suggestion to apply it, or “Ignore” to leave it. “Fix all” applies the first suggestion of every issue at once.',
        app: {
          title: 'Fix in one tap',
          text: 'Tap a suggestion to apply it, or “Ignore” to leave it. “Fix all” applies the first suggestion of every issue at once.',
        },
      },
      {
        title: 'Choose your English',
        text: 'Pick US, UK, Australian, Canadian or Indian English, so “color” and “colour” are each right where they belong.',
      },
      {
        title: 'Copy the result',
        text: 'Press “Copy text” and paste it wherever you need it.',
        app: { text: 'Tap “Copy text” and paste it wherever you need it.' },
      },
    ],
    tips: [
      'Your text is checked on your device: it is never sent or saved, and it is gone when you close the page.',
      'It checks English only. Names and rare words may be flagged as spelling mistakes: just ignore them.',
    ],
  },
}

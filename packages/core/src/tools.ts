/**
 * Registry of every tool, shared by the web and mobile apps: names, copy, SEO text, category and
 * brand colors. Each app adds its own presentation (icons, classes or styles) keyed by `id`.
 * Adding a tool starts here.
 */
export type ToolId =
  'text' | 'is-it-down' | 'qr' | 'youtube' | 'password' | 'ip' | 'image' | 'link-preview' | 'word-counter' | 'proofreader'
export type ToolPath =
  | '/text'
  | '/is-it-down'
  | '/qr'
  | '/thumbnail'
  | '/password-generator'
  | '/my-ip'
  | '/image-compressor'
  | '/link-preview'
  | '/word-counter'
  | '/proofreader'

export type ToolInfo = {
  /** Stable id used for usage tracking (see usage-events.ts). */
  id: ToolId
  /** Homepage filter group (see CATEGORIES). */
  category: CategoryId
  /** URL segment in the admin panel: /admin/tools/<slug>/… */
  slug: string
  /** Web route; the mobile app uses the same names. */
  path: ToolPath
  name: string
  /** Short description for cards and "More tools". */
  description: string
  /**
   * Search/social <title>, before " | Tools": "<keywords>: Free, No Sign-up",
   * with as many search keywords as fit while the full title stays under 60 characters.
   * seoDescription is the meta description (~150 chars).
   */
  seoTitle: string
  seoDescription: string
  /** Big line on the social share image. */
  ogTagline: string
  /** Brand gradient (2–3 stops) and a light accent for text on dark backgrounds. */
  colors: { gradient: string[]; accent: string }
  /** false while the app has no screen for this tool yet: the app leaves it out. */
  inApp?: false
}

/** Tool categories for the homepage filter, in display order. */
export const CATEGORIES = [
  { id: 'messaging', label: 'Messaging & sharing', short: 'Messaging' },
  { id: 'web', label: 'Websites & network', short: 'Web' },
  { id: 'media', label: 'Images & video', short: 'Media' },
  { id: 'security', label: 'Security & privacy', short: 'Security' },
] as const

export type CategoryId = (typeof CATEGORIES)[number]['id']

export const categoryById = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)!

export const TOOL_INFO: ToolInfo[] = [
  {
    id: 'text',
    category: 'messaging',
    slug: 'text-anyone',
    path: '/text',
    name: 'Text Anyone',
    description: 'Message any number quickly, no need to save it on your device.',
    seoTitle: 'Text Any Number Without Saving It: Free, No Sign-up',
    seoDescription:
      'Start a WhatsApp, Telegram, Signal, SMS or Viber chat with any phone number without adding it to your contacts. Free, private, works in any country.',
    ogTagline: 'Chat on WhatsApp without saving the number',
    colors: { gradient: ['#a855f7', '#ec4899', '#f97316'], accent: '#d8b4fe' },
  },
  {
    id: 'is-it-down',
    category: 'web',
    slug: 'is-it-down',
    path: '/is-it-down',
    name: 'Is It Down?',
    description: 'Check if a website is down for everyone or just you.',
    seoTitle: 'Is It Down? Check Any Website Now: Free, No Sign-up',
    seoDescription:
      'Is a website down for everyone or just you? Check any site instantly: HTTP status, response time and redirects, plus recent outage history. Free.',
    ogTagline: 'Is it down for everyone, or just you?',
    colors: { gradient: ['#22d3ee', '#2563eb'], accent: '#67e8f9' },
  },
  {
    id: 'qr',
    category: 'messaging',
    slug: 'qr-code',
    path: '/qr',
    name: 'QR Code Generator',
    description: 'Make QR codes for links, Wi-Fi, WhatsApp and contacts, or scan one with your camera or a photo.',
    seoTitle: 'QR Code Generator & Scanner: Free, No Sign-up',
    seoDescription:
      'Make free QR codes for links, Wi-Fi, WhatsApp, email, phone and contacts, or scan one with your camera or a photo. All on your device. No sign-up.',
    ogTagline: 'QR codes for links, Wi-Fi & WhatsApp',
    colors: { gradient: ['#8b5cf6', '#4f46e5'], accent: '#c4b5fd' },
  },
  {
    id: 'youtube',
    category: 'media',
    slug: 'thumbnail',
    path: '/thumbnail',
    name: 'Thumbnail',
    description: 'Paste a video or post link from YouTube, TikTok, Instagram and more to get its thumbnail in every size.',
    seoTitle: 'Video Thumbnail Downloader: Free, No Sign-up',
    seoDescription:
      'Download the thumbnail of a YouTube, TikTok, Instagram, Facebook, Vimeo, X or Pinterest video or post, up to HD. Free, no sign-up.',
    ogTagline: 'Download any video thumbnail in HD',
    colors: { gradient: ['#ef4444', '#be123c'], accent: '#fca5a5' },
  },
  {
    id: 'password',
    category: 'security',
    slug: 'password-generator',
    path: '/password-generator',
    name: 'Password Generator',
    description: 'Strong passwords and easy-to-remember passphrases, generated on your device.',
    seoTitle: 'Strong Random Password Generator: Free, No Sign-up',
    seoDescription:
      'Generate strong random passwords or memorable passphrases on your device with secure randomness. Strength meter included. Free, no sign-up.',
    ogTagline: 'Strong passwords, made on your device',
    colors: { gradient: ['#10b981', '#15803d'], accent: '#6ee7b7' },
  },
  {
    id: 'ip',
    category: 'web',
    slug: 'my-ip',
    path: '/my-ip',
    name: "What's My IP",
    description: 'See your public IP address and approximate location instantly.',
    seoTitle: "What's My IP Address & Location: Free, No Sign-up",
    seoDescription:
      'Instantly see your public IP address (IPv4 or IPv6), approximate location, time zone and browser details. Shown only to you and never stored.',
    ogTagline: "What's my IP address?",
    colors: { gradient: ['#3b82f6', '#4338ca'], accent: '#7dd3fc' },
  },
  {
    id: 'image',
    category: 'media',
    slug: 'image-compressor',
    path: '/image-compressor',
    name: 'Image Compressor',
    description: 'Shrink and resize photos on your device: JPEG, WebP or PNG.',
    seoTitle: 'JPEG, PNG & WebP Image Compressor: Free, No Sign-up',
    seoDescription:
      'Compress and resize images in your browser: JPEG, PNG and WebP, with batch ZIP download. Photos never leave your device and location data is removed.',
    ogTagline: 'Smaller images, right in your browser',
    colors: { gradient: ['#ec4899', '#a21caf'], accent: '#f9a8d4' },
  },
  {
    id: 'link-preview',
    category: 'web',
    slug: 'link-preview',
    path: '/link-preview',
    name: 'Link Preview Checker',
    description: 'See how a link looks when shared on WhatsApp, Facebook, X and Google.',
    seoTitle: 'Link Preview & Open Graph Checker: Free, No Sign-up',
    seoDescription:
      'See how any link will look when shared on WhatsApp, Facebook, X, LinkedIn and Google. Checks Open Graph and Twitter tags, image size and file weight. Free.',
    ogTagline: 'How will your link look when shared?',
    colors: { gradient: ['#f59e0b', '#ea580c'], accent: '#fcd34d' },
  },
  {
    id: 'word-counter',
    category: 'messaging',
    slug: 'word-counter',
    path: '/word-counter',
    name: 'Word Counter',
    description: 'Count words, characters, sentences and reading time as you type.',
    seoTitle: 'Word & Character Counter: Free, No Sign-up',
    seoDescription:
      'Count words, characters, sentences and reading time as you type. Free, instant and private: your text never leaves your device.',
    ogTagline: 'Count words and characters instantly',
    colors: { gradient: ['#a3e635', '#4d7c0f'], accent: '#bef264' },
  },
  {
    id: 'proofreader',
    category: 'messaging',
    slug: 'proofreader',
    path: '/proofreader',
    name: 'Proofreader',
    description: 'Check English spelling, grammar and punctuation, and fix mistakes in one tap.',
    seoTitle: 'Proofreader & Grammar Checker: Free, No Sign-up',
    seoDescription:
      'Check English spelling, grammar, punctuation and style, then fix each mistake in one tap. Free and private: your text is checked on your device.',
    ogTagline: 'Catch typos and grammar mistakes',
    colors: { gradient: ['#2dd4bf', '#0f766e'], accent: '#5eead4' },
    // The app's proofreader comes after the website's (hidden WebView, same checker).
    inApp: false,
  },
]

export const toolInfoById = (id: ToolId) => TOOL_INFO.find((t) => t.id === id)!

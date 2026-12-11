/** The privacy page in English (the source). */
export const privacy = {
  seoTitle: 'Privacy Policy',
  seoDescription: 'What {site} stores and why, in plain words: most tools run on your device, there is no account and we never sell data.',
  title: 'Privacy Policy',
  updated: 'December 8, 2026',
  intro:
    '{site} (this website and the {site} app) is run by {company}, based in {country}. We built it to collect as little as possible. Here is exactly what that means.',
  short: {
    title: 'The short version',
    b1: 'No account and no sign-up. We never ask for your name, email or phone number.',
    b2: 'Most tools run entirely on your device. Nothing you type into them reaches us.',
    b3: 'We collect a small amount of data, mostly anonymous counts, to understand how the tools are used and make them better.',
    b4: 'We never sell or rent your information. The website shows ads from Google; in the EU, UK and Switzerland they are only personalised if you agree.',
  },
  why: {
    title: 'Why we collect data',
    p1: 'The data described on this page has one purpose: making {site} better. It helps us see which tools people use and how, find and fix problems, decide what to improve or build next, and protect the service from abuse.',
    p2: 'We use this data internally only, to improve the platform. If we ever want to collect something new, we will update this policy first.',
  },
  tools: {
    title: 'What each tool does with your data',
    toolHeading: 'Tool',
    dataHeading: 'What happens to what you enter',
    clear: 'You can wipe any saved history with the {clearLabel} button next to it. In the app, history is kept on your device only.',
    clearLabel: 'Clear',
    data: {
      text: 'Runs on your device. The number and message go straight to the messaging app you pick. Your recent numbers are saved only on your device.',
      'is-it-down':
        'The address you enter is sent to our server, which visits the site to test it. We keep your 50 most recent checks (site, result, time and your approximate country and region) so you can see them again. Each site also gets anonymous totals, like how often it was checked and found down.',
      qr: 'Runs entirely on your device. What you put in a QR code, and any logo you add, is never sent to us. When you scan a code, the camera picture and any image you choose are read on your device and never sent anywhere; the camera is used only after you tap “Use camera” and allow it, and stops when the code is read. We only count that a code was scanned and what kind it was (a link, Wi-Fi…), never what it contains.',
      youtube:
        'For a YouTube, Vimeo, Dailymotion, TikTok, Pinterest, Bluesky, Loom, Streamable, X, Kick, LinkedIn, Instagram or Facebook link, our server asks that site’s public service for the thumbnails, so the site sees our server, not you. We keep the answer (the link’s thumbnails and title, nothing about you) for up to 6 hours, to answer the same link faster. Thumbnails then load directly from the site, which receives those requests; when you download one, our server fetches it for you and keeps nothing. On the website we keep your 12 most recent lookups, from any of these sites (the site, the video or post ID, a link to it, its title and author; never the images) so you can reopen them.',
      password: 'Runs entirely on your device. Passwords are never sent to us or stored.',
      ip: 'We read your IP address and approximate location from your request only to show them to you. They are not saved.',
      image: 'Runs entirely on your device. Your photos are never uploaded.',
      'link-preview':
        'The address you enter is sent to our server, which loads that page the way social apps do. On the website we keep your 10 most recent links so you can check them again.',
      'word-counter': 'Runs entirely on your device. Your text is never sent to us or stored.',
      proofreader:
        'Checks your text on your device. The checker is downloaded once from our own site; your text is never sent to us or stored.',
    },
  },
  usage: {
    title: 'Usage counts',
    p1: 'To know which tools are useful, we count actions per day, for example “3 QR codes downloaded” or “5 chats opened on WhatsApp”. Counts can be split by approximate country and region. They never include your IP address, a device ID, or anything you typed.',
    p2: 'On the website we also use Cloudflare Web Analytics to count page visits and measure how fast pages load on visitors’ devices. It uses no cookies and doesn’t record anything after the page address (such as a site you are checking).',
  },
  ads: {
    title: 'Ads',
    p1: 'The website is free because it shows ads, provided by Google AdSense: three on each tool page, two on the home page and three on the guides, always labelled “Advertisement” and never next to a tool’s own buttons. There are no ads on these legal pages, the contact page or the admin area.',
    p2: 'The Android and iPhone app is free for the same reason. It shows ads from Google AdMob: a banner on the home screen and below each tool, labelled “Advertisement”, and now and then a full-screen ad when you open a tool (never in your first minute, and at most once every five minutes). To show and measure them, AdMob collects your phone’s advertising ID (which you can reset or turn off in your phone’s settings), your IP address (for your approximate location), and how you interact with the ads, along with technical diagnostics.',
    p3: 'Google and its partners use cookies and similar technologies to show these ads, limit how often you see the same one, measure them and prevent fraud. If you allow it, they can also personalise ads based on your visits to this and other websites. Visitors in the European Economic Area, the United Kingdom and Switzerland are asked first, in Google’s consent message (on the website and in the app), and can say no; non-personalised ads are then shown instead. In the app, you can change your answer at any time under {adPrivacyPath}.',
    p4: 'Ads never receive what you type into a tool or the files you use in one: we never send Google your tool content. What Google’s ad services collect on their own is described above. Learn {partnerLink}. You can turn off personalised ads from Google in {adCenterLink}, and from many other ad companies at {adChoicesLink}.',
    partnerLinkText: 'how Google uses information from sites that use its services',
    adCenterLinkText: 'My Ad Center',
    adChoicesLinkText: 'youradchoices.com',
  },
  errors: {
    title: 'Error reports',
    p1: 'When something goes wrong on the website or in the app, we record technical details about the error, such as the page it happened on and the type of browser, or in the app its version and your phone’s operating system, so we can fix it. These reports don’t include cookies, your device’s name, an ID or anything you typed into a tool, and are kept for a few days (see “Your IP address” below).',
  },
  push: {
    title: 'Notifications (app)',
    p1: 'The app can send a short note when a new tool or language arrives, at most one a week. It is off until you turn it on: the app asks once, and you can switch it on or off at any time in its Settings menu, or in your phone’s settings.',
    p2: 'When it is on, the app sends us a push token (a random address for your phone that Expo, Google and Apple use to deliver the note), your phone’s system (Android or iPhone) and the app’s language, so the note arrives in your language. Nothing else: no name, no account, no location. Turning notifications off deletes the token from our database; a token that stops working is deleted automatically, and so is one the app hasn’t confirmed for six months.',
  },
  cookies: {
    title: 'Cookies and storage on your device',
    b1: '{name}: a random ID with no information about you. It is only set once you use a tool that keeps a history on the website ({isItDown}, {youtube} or {linkPreview}), so we can show you your own history. It lasts one year and isn’t used to follow you on other sites.',
    b2: '{name}: the language you picked from the language menu (en, fr or es), so the site opens in it next time. It is only set when you choose a language, or when the site first opens in your browser’s language; it lasts one year and holds nothing else.',
    b3: 'Browser storage (local storage): {text} keeps your recent numbers here, on your device only.',
    b4: 'Ads (tool pages, the home page and the guides): Google sets its own cookies, for example __gads, __gpi and __eoi, to show and measure ads, and it stores your answer to its consent message. See the Ads section above.',
    b5: 'The admin area uses its own sign-in cookie. It only affects the site’s administrator.',
    p1: 'Deleting this site’s cookies and storage in your browser removes the link between you and any saved history.',
  },
  ip: {
    title: 'Your IP address',
    p1: 'Like every website, our servers see your IP address when you connect. We use it to:',
    b1: 'show it to you in {ip} (not saved);',
    b2: 'keep technical logs of requests and errors for a few days, to find and fix problems;',
    b3: 'work out your approximate country and region for the usage counts and {isItDown} history (the city and IP are not saved);',
    b4: 'stop abuse by limiting how often requests can be repeated. For this we keep a coded form of your IP that can’t be turned back into it, for a few days, never the IP itself.',
  },
  providers: {
    title: 'Who else handles data',
    p1: 'We rely on a few service providers, who only process data to run the service for us:',
    b1: 'Hosting providers: run the website, the API and our database, and keep our server logs.',
    b2: 'Google (AdSense): shows the ads on tool pages, under Google’s own privacy policy.',
    b3: 'YouTube: serves the thumbnails you look up.',
    b4: 'Expo, Google (Firebase Cloud Messaging) and Apple (Push Notification service): deliver the app’s notifications, if you turn them on.',
    b5: 'The messaging apps you open from {text} (WhatsApp, Telegram, Signal, SMS, Viber) under their own policies.',
    p2: 'These providers may store or process data outside {country}, including in the United States, where it is subject to local laws.',
  },
  retention: {
    title: 'How long we keep it',
    b1: 'Tool history: until it is replaced by newer entries (the limits above) or you clear it.',
    b2: 'Push token (app notifications): until you turn notifications off, the token stops working, or six months without the app confirming it.',
    b3: 'Rate-limit data: a few days.',
    b4: 'Error reports and server logs: a few days.',
    b5: 'Usage counts: kept, since they don’t identify anyone.',
  },
  rights: {
    title: 'Your choices and rights',
    p1: 'You can use every tool without giving us any personal information. You can clear saved history yourself at any time. You may also ask us to access, correct or delete information related to you, or ask a question about this policy, by writing to {emailLink}. If you’re not satisfied with our answer, you can contact the privacy regulator where you live, such as the Office of the Privacy Commissioner of Canada.',
    emailSubject: 'Privacy question',
  },
  children: {
    title: 'Children',
    p1: '{site} is a general-audience service. It isn’t aimed at children under 13, and we don’t knowingly collect their information.',
  },
  changes: {
    title: 'Changes',
    p1: 'If we change what we collect, we will update this page and the date above before the change takes effect.',
  },
  contact: {
    title: 'Contact',
    p1: 'The person responsible for privacy at {company} can be reached at {emailLink}. See also our {termsLink}.',
    termsLinkText: 'Terms of Use',
    emailSubject: 'Privacy question',
  },
} as const

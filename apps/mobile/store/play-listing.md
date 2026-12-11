# Google Play listing: Tools (Android)

Texts to paste in Play Console → Tools → **Grow users → Store presence → Main store listing**, and
the answers for **Monitor and improve → Policy and programs → App content**. They describe what the
app does today (v1.1.0, versionCode 14: 9 tools in English, French and Spanish, no account, an
optional weekly note about new tools, history kept on the phone, ads by AdMob, error reports); update them with each release that changes that.

## Main store listing

**App name** (30 max): `Tools: Everyday Utilities` (25; after Play rejected "Free" in other apps' names). French listings: `Tools : outils du quotidien`; Spanish listings: `Tools: herramientas diarias`.

**Short description** (80 max): `9 handy tools: QR codes, passwords, is it down, word counter and more.` (70)

**Full description** (4,000 max):

```
Tools puts the small utilities you reach for every day in one app. No account, no sign-up, and most tools run entirely on your phone. The app is in English, French and Spanish.

TEXT ANYONE
Start a WhatsApp, Telegram, Signal, Viber or SMS chat with any number, without saving it to your contacts first.

QR CODE GENERATOR AND SCANNER
Make QR codes for links, Wi-Fi networks, WhatsApp chats, emails, phone numbers and plain text. Pick the colours, add a logo and save or share it. Scan any QR code with your camera or from a photo: you see what it holds before anything opens, with a warning when a link looks unsafe, and Wi-Fi codes give you the password to copy.

IS IT DOWN?
Check whether a website is down for everyone or just for you, with its response time.

PASSWORD GENERATOR
Create strong, random passwords and passphrases in one tap. They're made on your phone and never sent anywhere.

IMAGE COMPRESSOR
Shrink photos to JPEG, PNG or WebP before you send or upload them. Your photos never leave your phone.

WORD COUNTER
Count words, characters, sentences and paragraphs, with reading and speaking time.

WHAT'S MY IP
See your public IP address and its approximate location.

LINK PREVIEW CHECKER
See how a link will look when you share it on social apps and chats, with its title, description and image.

YOUTUBE THUMBNAIL DOWNLOADER
Get the full-size thumbnail of any YouTube video.

PRIVATE BY DESIGN
Most tools run entirely on your phone. Your recent history stays on your phone, and you can clear it at any time. If you allow it, the app sends you a short note when a new tool arrives, at most once a week. The app is supported by ads.

Also on the web: https://tools.jgb.solutions
```

**Release notes** (500 max, "What's new" for 1.1.0 (14); entered in Play for en-US, fr-FR and es-ES only, from this file and the fr and es files):

```
The first release of Tools: 9 everyday utilities in one app. Text any number without saving it, make and scan QR codes, Is It Down, passwords, image compressor, word counter, your IP, link previews and YouTube thumbnails. In English, French and Spanish: the app follows your phone's language, and you can change it from the gear in the top corner. Turn on notifications to hear about new tools, at most once a week.
```

**App icon**: `branding/play-store-icon-512.png` (512×512)
**Feature graphic**: `branding/play-feature-graphic-1024x500.png` (1024×500)
**Phone screenshots** (5, portrait, 1080×1920): `apps/mobile/store/screenshots/`, uploaded in order (1 to 5): QR (Wi-Fi), Is It Down, Password, Image Compressor, Word Counter. Taken on an Android emulator from the production build, with ads off through AdGuard's Private DNS (never painted over). Captions are in `apps/web/scripts/store-shots.ts`. Left out on purpose: the home screen and YouTube Thumbnail (YouTube's logo and video artwork), Text Anyone (the messaging apps' logos), Link Preview (other sites' images) and What's My IP (a real IP address).

**App category**: Tools · **Tags**: Utilities, Productivity
**Contact details**: website `https://tools.jgb.solutions`, email `services@jgb.solutions` (as in the privacy policy)
**Privacy policy**: `https://tools.jgb.solutions/privacy` · **Terms**: `https://tools.jgb.solutions/terms`

## App content (answers)

| Section                                              | Answer                                                                                     |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Privacy policy                                       | `https://tools.jgb.solutions/privacy`                                                      |
| App access                                           | All functionality is available without special access (no account, no sign-in)             |
| Ads                                                  | Yes, my app contains ads                                                                   |
| Content rating                                       | Fill the IARC questionnaire (below)                                                        |
| Target audience and content                          | Ages 13–15, 16–17 and 18+ (not 12 and under); the app isn't designed to appeal to children |
| News app                                             | No                                                                                         |
| COVID-19, Health, Financial features, Government app | No / not applicable                                                                        |
| Data safety                                          | See below                                                                                  |
| Advertising ID                                       | Yes, the app uses the advertising ID: Advertising or marketing                             |
| AI-generated assets declaration                      | Don't label                                                                                |

### Content rating questionnaire (IARC)

- Category: **All other app types** (utility).
- Violence, sexuality, language, controlled substances, gambling: **No**.
- Users interact or share content with each other: **No**. Text Anyone and Share open other apps through the phone's own share sheet or links; Tools itself carries no messages between users.
- Shares the user's location: **No**. What's My IP shows the user their own approximate location and doesn't save it.
- Digital purchases: **No**. Web browsing or unrestricted internet: **No**. Link Preview and Is It Down fetch a page on our server and show a summary; they don't open a browser inside the app.

### Data safety

For the v1.1.0 (14) release (ads, error reports and optional push notes ship in it; no account):

| Data type                                                                               | Collected | Shared             | Why                                        | Optional | Processed ephemerally |
| --------------------------------------------------------------------------------------- | --------- | ------------------ | ------------------------------------------ | -------- | --------------------- |
| Device or other IDs (advertising ID)                                                    | Yes       | Yes (Google AdMob) | Advertising or marketing, fraud prevention | No       | No                    |
| Approximate location (from the IP address, by AdMob)                                    | Yes       | Yes (Google AdMob) | Advertising or marketing                   | No       | No                    |
| App interactions (ad views and taps, by AdMob)                                          | Yes       | Yes (Google AdMob) | Advertising or marketing, analytics        | No       | No                    |
| Diagnostics (by the AdMob SDK)                                                          | Yes       | Yes (Google AdMob) | Advertising or marketing                   | No       | No                    |
| Crash logs and diagnostics (Tools' own error reports)                                   | Yes       | No                 | App functionality                          | No       | No                    |
| Device or other IDs (push token, only when notifications are turned on)                 | Yes       | No                 | App functionality                          | Yes      | No                    |
| Other user-generated content (website addresses entered in Is It Down and Link Preview) | Yes       | No                 | App functionality                          | Yes      | Yes                   |

From vc9 (push notes), one more row; the form answers above stay:

| Data type                                 | Collected | Shared | Why               | Optional | Processed ephemerally |
| ----------------------------------------- | --------- | ------ | ----------------- | -------- | --------------------- |
| Device or other IDs (the Expo push token) | Yes       | No     | App functionality | Yes      | No                    |

- The push token goes only to our server (with the app's language and Android or iPhone), and only after the user turns notes on. Expo and Firebase Cloud Messaging deliver the notes as our service providers, which Play doesn't count as "shared". Turning notes off deletes the token; dead tokens and tokens unseen for 180 days are deleted by the daily cron.
- vc9 adds the `POST_NOTIFICATIONS` permission (Android 13+), asked only when the user taps Turn on.

- Is all data encrypted in transit? **Yes** (every request uses HTTPS).
- Can users ask for their data to be deleted? **Yes**, by email at services@jgb.solutions (see the privacy policy). There's no account. History stays on the phone and is removed with the app or the Clear button. The advertising ID is reset or deleted in Android's settings.
- **Not "collected"** under Play's definition:
  - QR, passwords, images, word counts and Text Anyone numbers never leave the phone.
  - The QR scanner reads the camera and chosen photos on the phone. No frame, photo or scanned content is sent anywhere, so camera data isn't "collected". The camera is used only after the user taps Use camera and allows it.
  - My IP reads the IP address only to show it, and doesn't save it.
  - YouTube thumbnails load straight from YouTube.
  - Usage is counted only as anonymous daily totals, with no device ID and nothing typed.
- In the EEA, the UK and Switzerland, Google's consent form (UMP) asks before any ad is requested. Settings (the side menu) offers **Ad privacy options** there, to open it again.

## The build

- AAB: built locally with `eas build --local --profile production` (production EAS environment, the remote keystore), version 1.1.0, versionCode 8, from commit b1d40bf. It replaces the held 1.0.0 (6) build, never released, and the 1.1.0 (7) build made before the Creole review, never uploaded.
- Package: `solutions.jgb.tools`. Permissions: internet, the advertising ID (AdMob) and the camera (for the QR scanner). Android asks for the camera only when Use camera is tapped. Photos are chosen through the system photo picker, which needs no permission. Microphone, overlay and storage permissions are blocked, and there is no location permission.
- Over-the-air updates: expo-updates on the production channel, with the runtime version from the native fingerprint. JavaScript-only fixes can ship without a new store build, while the fingerprint matches.

## Before submitting

1. Upload the production .aab from EAS (one build), internal track first, or production review.
2. After the first upload: Play Console → App integrity → note both SHA-256 fingerprints (app signing and upload key) for App Links later.

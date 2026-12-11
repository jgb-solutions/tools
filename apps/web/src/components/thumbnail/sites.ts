import { FaLinkedin, FaPlayCircle } from 'react-icons/fa'
import {
  SiBluesky,
  SiDailymotion,
  SiFacebook,
  SiInstagram,
  SiKick,
  SiLoom,
  SiPinterest,
  SiTiktok,
  SiVimeo,
  SiX,
  SiYoutube,
} from 'react-icons/si'
import { THUMBNAIL_SITE_NAMES, THUMBNAIL_SITES, type ThumbnailSite } from '@jgb/core/thumbnail-sites'
import type { PickerOption } from '@/components/tool/OptionPicker'

/**
 * How each site looks and reads in the Thumbnail tool: its logo (Simple Icons, bundled; Streamable
 * has none there, so a play icon), the picker's tint, and the input's placeholder, example and help.
 * Picking a site, pasting one of its links or opening /thumbnail/<site> all use this.
 */
type SiteUi = PickerOption<ThumbnailSite> & {
  placeholder: string
  /** A real public link, filled in by "Try an example". */
  example: string
  /** The kinds of links that work, under the input. */
  hint: string
  /** Site-specific questions for its own page's FAQ. */
  faq: { q: string; a: string }[]
}

const ui = (
  id: ThumbnailSite,
  icon: SiteUi['icon'],
  color: string,
  placeholder: string,
  example: string,
  hint: string,
  faq: SiteUi['faq'],
): SiteUi => ({
  id,
  name: THUMBNAIL_SITE_NAMES[id],
  icon,
  tint: `bg-${color}-500/15 border-${color}-400/40`,
  text: `text-${color}-300`,
  placeholder,
  example,
  hint,
  faq,
})

// Tailwind only sees whole class names, so every tint used above is listed here once.
// bg-red-500/15 border-red-400/40 text-red-300 bg-sky-500/15 border-sky-400/40 text-sky-300
// bg-blue-500/15 border-blue-400/40 text-blue-300 bg-pink-500/15 border-pink-400/40 text-pink-300
// bg-rose-500/15 border-rose-400/40 text-rose-300 bg-indigo-500/15 border-indigo-400/40 text-indigo-300
// bg-violet-500/15 border-violet-400/40 text-violet-300 bg-cyan-500/15 border-cyan-400/40 text-cyan-300
// bg-slate-500/15 border-slate-400/40 text-slate-300 bg-lime-500/15 border-lime-400/40 text-lime-300
// bg-teal-500/15 border-teal-400/40 text-teal-300 bg-fuchsia-500/15 border-fuchsia-400/40 text-fuchsia-300
// bg-emerald-500/15 border-emerald-400/40 text-emerald-300

export const SITE_UI: Record<ThumbnailSite, SiteUi> = {
  youtube: ui(
    'youtube',
    SiYoutube,
    'red',
    'https://www.youtube.com/watch?v=…  or  youtu.be/…',
    'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    'Works with watch, youtu.be, Shorts, embed and live links.',
    [
      {
        q: 'Why is there no Full HD version?',
        a: 'YouTube only creates the 1280×720 thumbnail for videos uploaded in HD. Older or low-resolution videos top out at 640×480 or 480×360.',
      },
      {
        q: 'Does it work with Shorts?',
        a: 'Yes. Paste a youtube.com/shorts/… link and you get the Short’s thumbnail in every size it has.',
      },
    ],
  ),
  vimeo: ui(
    'vimeo',
    SiVimeo,
    'sky',
    'https://vimeo.com/…',
    'https://vimeo.com/76979871',
    'Works with vimeo.com, channel and player.vimeo.com links, private links included.',
    [
      {
        q: 'Does it work with unlisted Vimeo videos?',
        a: 'Yes, if you paste the full link with its hash (vimeo.com/<number>/<hash>). Videos that need a password or a sign-in can’t be read.',
      },
    ],
  ),
  dailymotion: ui(
    'dailymotion',
    SiDailymotion,
    'blue',
    'https://www.dailymotion.com/video/…  or  dai.ly/…',
    'https://www.dailymotion.com/video/xc3ozu2',
    'Works with dailymotion.com/video, dai.ly and embed links.',
    [
      {
        q: 'Which sizes can I get?',
        a: 'Every size Dailymotion made for the video, up to 1080 pixels tall when the video is HD.',
      },
    ],
  ),
  tiktok: ui(
    'tiktok',
    SiTiktok,
    'pink',
    'https://www.tiktok.com/@user/video/…  or  vm.tiktok.com/…',
    'https://www.tiktok.com/@tiktok/video/7106594312292453675',
    'Works with full video links and vm.tiktok.com or tiktok.com/t short links.',
    [
      {
        q: 'Why does the TikTok link stop working after a while?',
        a: 'TikTok’s image links expire after a few hours. Download the cover when you find it, or paste the video link again later for a fresh one.',
      },
      {
        q: 'Is a watermark added?',
        a: 'No. You get the cover image exactly as TikTok serves it; we add nothing to it.',
      },
    ],
  ),
  pinterest: ui(
    'pinterest',
    SiPinterest,
    'rose',
    'https://www.pinterest.com/pin/…  or  pin.it/…',
    'https://www.pinterest.com/pin/99360735500167749/',
    'Works with pinterest.com/pin links (any country) and pin.it short links.',
    [
      {
        q: 'Do I get the original image?',
        a: 'Yes, when Pinterest has it: the original upload comes first, then the smaller sizes Pinterest made from it.',
      },
    ],
  ),
  bluesky: ui(
    'bluesky',
    SiBluesky,
    'indigo',
    'https://bsky.app/profile/…/post/…',
    'https://bsky.app/profile/bsky.app/post/3n2opitysuc2j',
    'Works with bsky.app post links. Posts with a video give its thumbnail; posts with photos give the photos.',
    [
      {
        q: 'Can I download photos from a Bluesky post?',
        a: 'Yes. A post with photos gives each photo at full size; a post with a video gives the video’s thumbnail.',
      },
    ],
  ),
  loom: ui(
    'loom',
    SiLoom,
    'violet',
    'https://www.loom.com/share/…',
    'https://www.loom.com/share/0281766fa2d04bb788eaf19e65135184',
    'Works with loom.com/share and loom.com/embed links of public videos.',
    [
      {
        q: 'Does it work with private Loom videos?',
        a: 'No. Only videos shared with “anyone with the link” can be read; private workspace videos need a sign-in.',
      },
    ],
  ),
  streamable: ui(
    'streamable',
    FaPlayCircle,
    'cyan',
    'https://streamable.com/…',
    'https://streamable.com/moo',
    'Works with streamable.com links, including /e/ and /o/ links.',
    [
      {
        q: 'Why does the Streamable image link stop working?',
        a: 'Streamable’s image links expire after a while. Download the thumbnail when you find it, or paste the video link again later.',
      },
    ],
  ),
  x: ui(
    'x',
    SiX,
    'slate',
    'https://x.com/user/status/…',
    'https://x.com/elonmusk/status/1585341984679469056',
    'Works with x.com and twitter.com post links. Videos give their thumbnail; photos come in every size.',
    [
      {
        q: 'Can I get the photos from an X post too?',
        a: 'Yes. Each photo in the post comes in X’s sizes up to the original upload, and a video gives its thumbnail.',
      },
    ],
  ),
  kick: ui(
    'kick',
    SiKick,
    'lime',
    'https://kick.com/channel/clips/…',
    'https://kick.com/xqc/clips/clip_01H811MXG4FBR62FXPE1AXABDH',
    'Works with Kick clip links (kick.com/<channel>/clips/… or ?clip=…).',
    [
      {
        q: 'Does it work with Kick streams or VODs?',
        a: 'Clips only for now. Paste a clip link; live streams and past broadcasts don’t have a public thumbnail link.',
      },
    ],
  ),
  linkedin: ui(
    'linkedin',
    FaLinkedin,
    'teal',
    'https://www.linkedin.com/posts/…  or  /feed/update/urn:li:activity:…',
    'https://www.linkedin.com/posts/microsoft_how-to-transform-activity-7120309466125807618-8E0D',
    'Works with public LinkedIn post links (linkedin.com/posts/… or /feed/update/…).',
    [
      {
        q: 'Why doesn’t my LinkedIn post work?',
        a: 'Only public posts can be read. Posts visible to connections only, or in groups, need a sign-in, so there’s no image we can get.',
      },
    ],
  ),
  instagram: ui(
    'instagram',
    SiInstagram,
    'fuchsia',
    'https://www.instagram.com/p/…  or  /reel/…',
    'https://www.instagram.com/p/BsOGulcndj-/',
    'Works with public Instagram post, reel and IGTV links.',
    [
      {
        q: 'Why is the Instagram image small?',
        a: 'Instagram only shares a preview of each post (usually up to 640 pixels, sometimes cropped square). That preview is what you get here, at its real size; the full-size photo stays on Instagram.',
      },
      {
        q: 'Why doesn’t my Instagram link work?',
        a: 'Only public posts can be read. Private accounts, deleted posts, stories and posts Instagram only shows after you sign in have no image we can get.',
      },
    ],
  ),
  facebook: ui(
    'facebook',
    SiFacebook,
    'emerald',
    'https://www.facebook.com/<page>/videos/…  or  /reel/…',
    'https://www.facebook.com/facebook/videos/10155278547321729/',
    'Works with public Facebook video, reel and watch links.',
    [
      {
        q: 'Which Facebook links work?',
        a: 'Public videos and reels (facebook.com/<page>/videos/…, /reel/… and /watch/?v=…). Photos, ordinary posts and fb.watch or share links need a sign-in on Facebook, so they don’t work here yet.',
      },
      {
        q: 'Why is the image sometimes small?',
        a: 'Facebook shares one cover image per video. For many videos it’s HD, but for some, reels especially, it’s only a small preview; we show its real size so you know before you download.',
      },
    ],
  ),
}

export const SITE_OPTIONS: readonly SiteUi[] = THUMBNAIL_SITES.map((s) => SITE_UI[s])

import { createTranslator } from '@jgb-solutions/kit/i18n'
import { describe, expect, it } from 'bun:test'
import { ANNOUNCEMENTS, type Announcement, dueAnnouncements, pushNote } from './announcements'
import type { Messages } from './i18n'
import { en } from './messages/en'
import { fr } from './messages/fr'
import { TOOL_INFO } from './tools'

const DAY = 86_400_000
const NOW = Date.parse('2026-12-20T15:00:00Z')
const tool: Announcement = { id: 'tool:qr', date: '2026-12-18', kind: 'tool', tool: 'qr' }
const lang: Announcement = { id: 'language:es', date: '2026-12-20', kind: 'language', locale: 'es' }

describe('dueAnnouncements', () => {
  it('sends what shipped, recently, and was never sent', () => {
    const future: Announcement = { ...tool, id: 'tool:later', date: '2026-12-21' }
    const old: Announcement = { ...tool, id: 'tool:old', date: '2026-12-05' }
    const due = dueAnnouncements([tool, lang, future, old], new Set(['language:es']), null, NOW)
    expect(due.map((a) => a.id)).toEqual(['tool:qr'])
  })

  it('waits a week after the last note', () => {
    expect(dueAnnouncements([tool], new Set(), NOW - 6 * DAY, NOW)).toEqual([])
    expect(dueAnnouncements([tool], new Set(), NOW - 7 * DAY, NOW)).toEqual([tool])
  })
})

describe('pushNote', () => {
  const t = createTranslator<Messages>('en', en)
  it('names one tool and opens it', () => {
    expect(pushNote([tool], t)).toEqual({ title: 'New in Tools: QR Code Generator', body: expect.any(String), url: '/qr' })
  })
  it('announces a language in the reader’s language and opens Language', () => {
    const note = pushNote([lang], createTranslator<Messages>('fr', fr, en))
    expect(note.url).toBe('/language')
    expect(note.title).toContain('Tools')
  })
})

describe('ANNOUNCEMENTS', () => {
  it('has unique ids, real days and tools the app has', () => {
    expect(new Set(ANNOUNCEMENTS.map((a) => a.id)).size).toBe(ANNOUNCEMENTS.length)
    for (const a of ANNOUNCEMENTS) {
      expect(a.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      if (a.kind === 'tool') expect(TOOL_INFO.find((i) => i.id === a.tool)?.inApp).not.toBe(false)
    }
  })
})

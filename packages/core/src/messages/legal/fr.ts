import { defineCatalog } from '@jgb-solutions/kit/i18n'
import { contact } from './fr/contact'
import { privacy } from './fr/privacy'
import { terms } from './fr/terms'
import type { legal as en } from './en'

/** The legal pages in French. Source: ./en.ts, which prevails. */
export const legal = defineCatalog<typeof en>()({
  frame: {
    updated: 'Dernière mise à jour : {date}',
    englishPrevails: 'Cette page est une traduction de la version anglaise. En cas de différence, la version anglaise fait foi.',
    englishLink: 'Lire la version anglaise',
  },
  privacy,
  terms,
  contact,
})

import { defineCatalog } from '@jgb-solutions/kit/i18n'
import { contact } from './es/contact'
import { privacy } from './es/privacy'
import { terms } from './es/terms'
import type { legal as en } from './en'

/** The legal pages in Spanish. Source: ./en.ts, which prevails. */
export const legal = defineCatalog<typeof en>()({
  frame: {
    updated: 'Última actualización: {date}',
    englishPrevails: 'Esta página es una traducción de la versión en inglés. En caso de diferencia, prevalece la versión en inglés.',
    englishLink: 'Leer la versión en inglés',
  },
  privacy,
  terms,
  contact,
})

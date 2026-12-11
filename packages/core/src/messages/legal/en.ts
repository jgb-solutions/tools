import { contact } from './en/contact'
import { privacy } from './en/privacy'
import { terms } from './en/terms'

/** The legal pages' text in English, the version that prevails. One file per page in ./en. */
export const legal = {
  frame: {
    updated: 'Last updated {date}',
    englishPrevails: 'This page is a translation of the English version. If they differ, the English version prevails.',
    englishLink: 'Read it in English',
  },
  privacy,
  terms,
  contact,
} as const

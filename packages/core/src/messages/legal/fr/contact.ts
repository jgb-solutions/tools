import type { Catalog } from '@jgb-solutions/kit/i18n'
import type { contact as en } from '../en/contact'

export const contact: Catalog<typeof en> = {
  seoTitle: 'Nous joindre',
  seoDescription:
    'Des questions, des signalements de bogues, des demandes liées à la vie privée ou des idées de nouveaux outils ? Écrivez à l’équipe {site}.',
  title: 'Nous joindre',
  intro:
    'Des questions, des problèmes ou des idées ? Écrivez-nous et une vraie personne vous répondra, généralement en quelques jours ouvrables.',
  emailLabel: 'Courriel',
  topics: {
    bug: {
      title: 'Quelque chose ne fonctionne pas',
      text: 'Dites-nous quel outil, ce que vous avez fait et ce qui s’est passé. Une capture d’écran aide.',
      subject: 'Signalement de bogue',
    },
    idea: {
      title: 'Idées d’outils',
      text: 'Il vous manque un outil que vous utiliseriez chaque semaine ? Nous serions ravis de le savoir.',
      subject: 'Idée d’outil',
    },
    privacy: {
      title: 'Demandes liées à la vie privée',
      text: 'Des questions sur vos données, ou une demande pour y accéder ou les supprimer.',
      subject: 'Question sur la vie privée',
    },
  },
  footer: '{site} est exploité par {company}, {country}. Consultez notre {privacyLink} et nos {termsLink}.',
  privacyLink: 'politique de confidentialité',
  termsLink: 'conditions d’utilisation',
}

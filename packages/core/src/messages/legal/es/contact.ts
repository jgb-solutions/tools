import type { Catalog } from '@jgb-solutions/kit/i18n'
import type { contact as en } from '../en/contact'

export const contact: Catalog<typeof en> = {
  seoTitle: 'Contacto',
  seoDescription:
    '¿Preguntas, informes de errores, solicitudes de privacidad o ideas para nuevas herramientas? Escriba al equipo de {site}.',
  title: 'Contáctenos',
  intro: '¿Preguntas, problemas o ideas? Escríbanos y una persona real le responderá, normalmente en unos pocos días laborables.',
  emailLabel: 'Correo electrónico',
  topics: {
    bug: {
      title: 'Algo no funciona',
      text: 'Díganos qué herramienta, qué hizo y qué ocurrió. Una captura de pantalla ayuda.',
      subject: 'Informe de error',
    },
    idea: {
      title: 'Ideas para herramientas',
      text: '¿Le falta una herramienta que usaría cada semana? Nos encantaría saberlo.',
      subject: 'Idea de herramienta',
    },
    privacy: {
      title: 'Solicitudes de privacidad',
      text: 'Preguntas sobre sus datos, o una solicitud para acceder a ellos o eliminarlos.',
      subject: 'Pregunta sobre privacidad',
    },
  },
  footer: '{site} está gestionado por {company}, {country}. Lea nuestra {privacyLink} y nuestros {termsLink}.',
  privacyLink: 'política de privacidad',
  termsLink: 'términos de uso',
}

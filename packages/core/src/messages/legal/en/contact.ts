/** The contact page in English (the source). */
export const contact = {
  seoTitle: 'Contact Us',
  seoDescription: 'Questions, bug reports, privacy requests or ideas for new tools? Email the {site} team.',
  title: 'Contact us',
  intro: 'Questions, problems or ideas? Email us and a real person will reply, usually within a few business days.',
  emailLabel: 'Email',
  topics: {
    bug: {
      title: 'Something isn’t working',
      text: 'Tell us which tool, what you did and what happened. A screenshot helps.',
      subject: 'Bug report',
    },
    idea: {
      title: 'Ideas for tools',
      text: 'Missing a tool you’d use every week? We’d love to hear it.',
      subject: 'Tool idea',
    },
    privacy: {
      title: 'Privacy requests',
      text: 'Questions about your data, or a request to access or delete it.',
      subject: 'Privacy question',
    },
  },
  footer: '{site} is run by {company}, {country}. Read our {privacyLink} and {termsLink}.',
  privacyLink: 'Privacy Policy',
  termsLink: 'Terms of Use',
} as const

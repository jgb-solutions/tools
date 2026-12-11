import type { Catalog } from '@jgb-solutions/kit/i18n'
import type { terms as en } from '../en/terms'

export const terms: Catalog<typeof en> = {
  seoTitle: 'Conditions d’utilisation',
  seoDescription:
    'Les règles d’utilisation de {site} : des outils gratuits fournis tels quels, utilisés à vos propres risques et à des fins licites uniquement.',
  title: 'Conditions d’utilisation',
  updated: '8 décembre 2026',
  intro:
    'Ces conditions s’appliquent à {site}, au site web tools.jgb.solutions et à l’application {site}, exploités par {company}. En les utilisant, vous acceptez ces conditions.',
  shortVersion: {
    title: 'En bref',
    b1: '{site} est gratuit et fourni {asIs}. Vous l’utilisez à vos propres risques.',
    b1Strong: 'tel quel',
    b2: '{strong} et de ce que vous faites de leurs résultats. {company} n’est pas responsable de l’usage que les utilisateurs choisissent d’en faire.',
    b2Strong: 'Vous êtes responsable de la manière dont vous utilisez les outils',
    b3: 'Merci d’utiliser les outils à bon escient : pour vous aider et aider les autres, jamais pour nuire à quiconque ni pour quoi que ce soit d’illégal.',
  },
  service: {
    title: 'Le service',
    p1: '{site} propose des outils en ligne gratuits. Aucun compte n’est nécessaire. Nous pouvons ajouter, modifier ou retirer des outils à tout moment, et nous pouvons afficher de la publicité pour que le service reste gratuit.',
  },
  asIs: {
    title: 'Utilisation à vos propres risques',
    p1: 'Les outils sont fournis « tels quels » et « selon leur disponibilité », sans garantie d’aucune sorte, expresse ou implicite, notamment quant à l’exactitude, à la fiabilité, à la disponibilité ou à l’adéquation à un usage particulier. Nous nous efforçons de les maintenir exacts et en service, mais nous ne pouvons pas promettre qu’ils fonctionneront toujours, qu’ils seront exempts d’erreurs ou qu’ils répondront à vos besoins. Par exemple, un site signalé comme inaccessible peut l’être uniquement pour vous, et un mot de passe généré n’est aussi sûr que la façon dont vous le conservez. Vérifiez tout ce qui est important avant de vous y fier.',
  },
  responsibility: {
    title: 'Vous êtes responsable de la manière dont vous utilisez les outils',
    p1: 'Vous décidez de la manière d’utiliser {site}, et vous êtes seul responsable de cet usage, de ce que vous créez ou envoyez avec les outils (par exemple des codes QR, des messages et des images téléchargées) et de ses conséquences. {company} ne contrôle, ne vérifie ni n’approuve ce que les utilisateurs font avec les outils, et n’est responsable d’aucun acte d’un utilisateur.',
    p2: 'Nous avons créé ces outils pour faciliter les tâches du quotidien, et nous vous demandons de les utiliser de bonne foi : respectez les autres, leur vie privée et leurs biens, et suivez la loi du lieu où vous vivez.',
  },
  acceptableUse: {
    title: 'Ce que vous ne devez pas faire',
    lead: 'Vous vous engagez à ne pas utiliser {site}, ni à aider quelqu’un d’autre à l’utiliser :',
    b1: 'pour quoi que ce soit d’illégal, de criminel ou de frauduleux ;',
    b2: 'pour harceler, menacer, usurper l’identité de quiconque, envoyer du spam ou escroquer quelqu’un, ou pour envoyer des messages que les gens n’ont pas accepté de recevoir ;',
    b3: 'pour porter atteinte à la vie privée de quelqu’un ou collecter des informations sur des personnes sans leur consentement ;',
    b4: 'pour attaquer, surcharger ou sonder des sites web ou des réseaux (par exemple avec {isItDown} ou {linkPreview}) ;',
    b5: 'pour contourner les limites de débit, ou inonder le site web ou son API de requêtes automatisées ;',
    b6: 'pour s’introduire dans le service, le perturber ou le décompiler.',
    p1: 'Nous pouvons bloquer ou limiter l’accès de quiconque enfreint ces règles, sans préavis, et nous pouvons signaler toute activité illégale aux autorités. Si vous constatez une utilisation abusive des outils, merci de nous en informer à {email}.',
    misuseSubject: 'Signalement d’abus',
  },
  content: {
    title: 'Les droits des autres',
    p1: 'Les miniatures de vidéos et de publications appartiennent à leurs propriétaires : téléchargez-les pour un usage personnel, et obtenez une autorisation avant de réutiliser les images de quelqu’un d’autre. Il en va de même pour tout contenu que vous saisissez dans un outil.',
  },
  thirdParties: {
    title: 'Autres services',
    p1: 'Certains outils ouvrent ou chargent d’autres services, comme WhatsApp, Telegram, Signal, Viber, votre application de SMS et YouTube. Nous ne les contrôlons pas, nous n’en sommes pas responsables, et leurs propres conditions s’appliquent.',
  },
  liability: {
    title: 'Limitation de responsabilité',
    p1: 'Dans toute la mesure permise par la loi, {company} et les personnes qui en font partie ne sont responsables d’aucune perte ni d’aucun dommage de quelque nature que ce soit (direct, indirect, accessoire ou consécutif, y compris la perte de données, de profits ou d’activité) résultant de l’utilisation de {site}, de l’impossibilité de l’utiliser ou de son utilisation abusive, de la confiance accordée à ses résultats, ou des actes d’un utilisateur. Si notre responsabilité devait malgré tout être retenue, elle serait limitée au total à 50 $ CA.',
    p2: 'Rien dans ces conditions ne limite les droits dont vous disposez en vertu des lois de protection des consommateurs auxquels il est impossible de renoncer. Lorsque la loi n’autorise pas une limite, notre responsabilité est limitée autant qu’elle le permet.',
  },
  indemnity: {
    title: 'Si votre utilisation donne lieu à une réclamation',
    p1: 'Si quelqu’un présente une réclamation contre {company} en raison de la façon dont vous avez utilisé {site}, de ce que vous avez créé ou envoyé avec celui-ci, ou parce que vous avez enfreint ces conditions ou la loi, vous acceptez de couvrir les coûts et pertes qui en résultent, y compris les honoraires juridiques raisonnables.',
  },
  privacy: {
    title: 'Confidentialité',
    p1: 'Notre {privacyLink} explique ce que nous conservons et pourquoi.',
    linkText: 'politique de confidentialité',
  },
  changes: {
    title: 'Modifications et droit applicable',
    p1: 'Nous pouvons mettre à jour ces conditions ; la date ci-dessus indique la version la plus récente. Ces conditions sont régies par les lois applicables en {country}.',
  },
  contact: {
    title: 'Contact',
    p1: 'Questions sur ces conditions : {email}.',
    subject: 'Conditions d’utilisation',
  },
}

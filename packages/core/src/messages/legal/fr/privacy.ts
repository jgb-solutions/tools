import type { Catalog } from '@jgb-solutions/kit/i18n'
import type { privacy as en } from '../en/privacy'

export const privacy: Catalog<typeof en> = {
  seoTitle: 'Politique de confidentialité',
  seoDescription:
    'Ce que {site} conserve et pourquoi, en termes simples : la plupart des outils fonctionnent sur votre appareil, il n’y a aucun compte et nous ne vendons jamais de données.',
  title: 'Politique de confidentialité',
  updated: '8 décembre 2026',
  intro:
    '{site} (ce site web et l’application {site}) est exploité par {company}, établie au {country}. Nous l’avons conçu pour collecter le moins de données possible. Voici exactement ce que cela signifie.',
  short: {
    title: 'En bref',
    b1: 'Aucun compte et aucune inscription. Nous ne vous demandons jamais votre nom, votre adresse e-mail ni votre numéro de téléphone.',
    b2: 'La plupart des outils fonctionnent entièrement sur votre appareil. Rien de ce que vous y saisissez ne nous parvient.',
    b3: 'Nous collectons une petite quantité de données, surtout des compteurs anonymes, pour comprendre comment les outils sont utilisés et les améliorer.',
    b4: 'Nous ne vendons ni ne louons jamais vos informations. Le site affiche des publicités de Google ; dans l’UE, au Royaume-Uni et en Suisse, elles ne sont personnalisées que si vous y consentez.',
  },
  why: {
    title: 'Pourquoi nous collectons des données',
    p1: 'Les données décrites sur cette page ont un seul but : améliorer {site}. Elles nous aident à voir quels outils les gens utilisent et comment, à trouver et corriger les problèmes, à décider quoi améliorer ou créer ensuite, et à protéger le service contre les abus.',
    p2: 'Nous utilisons ces données uniquement en interne, pour améliorer la plateforme. Si nous souhaitons un jour collecter quelque chose de nouveau, nous mettrons d’abord à jour cette politique.',
  },
  tools: {
    title: 'Ce que chaque outil fait de vos données',
    toolHeading: 'Outil',
    dataHeading: 'Ce qu’il advient de ce que vous saisissez',
    clear:
      'Vous pouvez effacer tout historique enregistré avec le bouton {clearLabel} placé à côté. Dans l’application, l’historique reste uniquement sur votre appareil.',
    clearLabel: 'Effacer',
    data: {
      text: 'Fonctionne sur votre appareil. Le numéro et le message vont directement à l’application de messagerie que vous choisissez. Vos numéros récents sont enregistrés uniquement sur votre appareil.',
      'is-it-down':
        'L’adresse que vous saisissez est envoyée à notre serveur, qui visite le site pour le tester. Nous conservons vos 50 vérifications les plus récentes (site, résultat, heure ainsi que votre pays et votre région approximatifs) afin que vous puissiez les revoir. Chaque site reçoit aussi des totaux anonymes, par exemple le nombre de fois où il a été vérifié et trouvé en panne.',
      qr: 'Fonctionne entièrement sur votre appareil. Ce que vous mettez dans un code QR, ainsi que tout logo que vous ajoutez, ne nous est jamais envoyé. Lorsque vous scannez un code, l’image de la caméra et toute image que vous choisissez sont lues sur votre appareil et ne sont envoyées nulle part ; la caméra n’est utilisée qu’après que vous avez touché « Utiliser la caméra » et donné votre autorisation, et elle s’arrête dès que le code est lu. Nous comptons seulement qu’un code a été scanné et de quel type il était (un lien, un Wi-Fi…), jamais ce qu’il contient.',
      youtube:
        'Pour un lien YouTube, Vimeo, Dailymotion, TikTok, Pinterest, Bluesky, Loom, Streamable, X, Kick, LinkedIn, Instagram ou Facebook, notre serveur demande les miniatures au service public de ce site : le site voit donc notre serveur, pas vous. Nous gardons la réponse (les miniatures et le titre du lien, rien sur vous) jusqu’à 6 heures, pour répondre plus vite au même lien. Les miniatures se chargent ensuite directement depuis le site, qui reçoit ces requêtes ; quand vous en téléchargez une, notre serveur la récupère pour vous et ne garde rien. Sur le site, nous conservons vos 12 recherches les plus récentes, sur n’importe lequel de ces sites (le site, l’identifiant de la vidéo ou du post, un lien vers celui-ci, son titre et son auteur ; jamais les images) afin que vous puissiez les rouvrir.',
      password: 'Fonctionne entièrement sur votre appareil. Les mots de passe ne nous sont jamais envoyés ni conservés.',
      ip: 'Nous lisons votre adresse IP et votre localisation approximative dans votre requête uniquement pour vous les afficher. Elles ne sont pas enregistrées.',
      image: 'Fonctionne entièrement sur votre appareil. Vos photos ne sont jamais téléversées.',
      'link-preview':
        'L’adresse que vous saisissez est envoyée à notre serveur, qui charge cette page comme le font les applications sociales. Sur le site, nous conservons vos 10 liens les plus récents afin que vous puissiez les vérifier de nouveau.',
      'word-counter': 'Fonctionne entièrement sur votre appareil. Votre texte ne nous est jamais envoyé ni conservé.',
      proofreader:
        'Vérifie votre texte sur votre appareil. Le correcteur est téléchargé une seule fois depuis notre propre site ; votre texte ne nous est jamais envoyé ni conservé.',
    },
  },
  usage: {
    title: 'Compteurs d’utilisation',
    p1: 'Pour savoir quels outils sont utiles, nous comptons les actions par jour, par exemple « 3 codes QR téléchargés » ou « 5 conversations ouvertes sur WhatsApp ». Les compteurs peuvent être ventilés par pays et région approximatifs. Ils n’incluent jamais votre adresse IP, un identifiant d’appareil ni rien de ce que vous avez saisi.',
    p2: 'Sur le site, nous utilisons aussi Cloudflare Web Analytics pour compter les visites de pages et mesurer la vitesse de chargement des pages sur les appareils des visiteurs. Il n’utilise aucun cookie et n’enregistre rien après l’adresse de la page (comme un site que vous vérifiez).',
  },
  ads: {
    title: 'Publicités',
    p1: 'Le site est gratuit parce qu’il affiche des publicités, fournies par Google AdSense : trois sur chaque page d’outil, deux sur la page d’accueil et trois sur les guides, toujours signalées par la mention « Publicité » et jamais à côté des boutons d’un outil. Il n’y a aucune publicité sur ces pages juridiques, sur la page de contact ni dans la zone d’administration.',
    p2: 'L’application Android et iPhone est gratuite pour la même raison. Elle affiche des publicités de Google AdMob : une bannière sur l’écran d’accueil et sous chaque outil, signalée par la mention « Publicité », et de temps à autre une publicité plein écran lorsque vous ouvrez un outil (jamais pendant votre première minute, et au plus une fois toutes les cinq minutes). Pour les afficher et les mesurer, AdMob collecte l’identifiant publicitaire de votre téléphone (que vous pouvez réinitialiser ou désactiver dans les réglages de votre téléphone), votre adresse IP (pour votre localisation approximative) et la façon dont vous interagissez avec les publicités, ainsi que des diagnostics techniques.',
    p3: 'Google et ses partenaires utilisent des cookies et des technologies similaires pour afficher ces publicités, limiter la fréquence à laquelle vous voyez la même, les mesurer et prévenir la fraude. Si vous l’autorisez, ils peuvent aussi personnaliser les publicités en fonction de vos visites sur ce site et sur d’autres. Les visiteurs de l’Espace économique européen, du Royaume-Uni et de la Suisse sont d’abord interrogés, dans le message de consentement de Google (sur le site et dans l’application), et peuvent refuser ; des publicités non personnalisées sont alors affichées à la place. Dans l’application, vous pouvez modifier votre réponse à tout moment sous {adPrivacyPath}.',
    p4: 'Les publicités ne reçoivent jamais ce que vous saisissez dans un outil ni les fichiers que vous y utilisez : nous n’envoyons jamais à Google le contenu de vos outils. Ce que les services publicitaires de Google collectent par eux-mêmes est décrit ci-dessus. Découvrez {partnerLink}. Vous pouvez désactiver les annonces personnalisées de Google dans {adCenterLink}, et celles de nombreuses autres sociétés publicitaires sur {adChoicesLink}.',
    partnerLinkText: 'comment Google utilise les informations provenant des sites qui utilisent ses services',
    adCenterLinkText: 'My Ad Center',
    adChoicesLinkText: 'youradchoices.com',
  },
  errors: {
    title: 'Rapports d’erreur',
    p1: 'Lorsqu’un problème survient sur le site ou dans l’application, nous enregistrons des détails techniques sur l’erreur, comme la page concernée et le type de navigateur, ou, dans l’application, sa version et le système d’exploitation de votre téléphone, afin de pouvoir la corriger. Ces rapports n’incluent ni cookies, ni nom de votre appareil, ni identifiant, ni rien de ce que vous avez saisi dans un outil, et sont conservés quelques jours (voir « Votre adresse IP » ci-dessous).',
  },
  push: {
    title: 'Notifications (application)',
    p1: 'L’application peut envoyer un court message lorsqu’un nouvel outil ou une nouvelle langue arrive, au plus un par semaine. Elle est désactivée tant que vous ne l’activez pas : l’application demande une fois, et vous pouvez l’activer ou la désactiver à tout moment dans son menu Réglages ou dans les réglages de votre téléphone.',
    p2: 'Lorsqu’elle est activée, l’application nous envoie un jeton de notification (une adresse aléatoire de votre téléphone qu’Expo, Google et Apple utilisent pour remettre le message), le système de votre téléphone (Android ou iPhone) et la langue de l’application, afin que le message arrive dans votre langue. Rien d’autre : ni nom, ni compte, ni localisation. Désactiver les notifications supprime le jeton de notre base de données ; un jeton qui cesse de fonctionner est supprimé automatiquement, de même que celui que l’application n’a pas confirmé depuis six mois.',
  },
  cookies: {
    title: 'Cookies et stockage sur votre appareil',
    b1: '{name} : un identifiant aléatoire ne contenant aucune information sur vous. Il n’est défini que lorsque vous utilisez un outil qui conserve un historique sur le site (« {isItDown} », « {youtube} » ou « {linkPreview} »), afin que nous puissions vous montrer votre propre historique. Il dure un an et n’est pas utilisé pour vous suivre sur d’autres sites.',
    b2: '{name} : la langue que vous avez choisie dans le menu des langues (en, fr ou es), afin que le site s’ouvre dans cette langue la prochaine fois. Il n’est défini que lorsque vous choisissez une langue, ou lorsque le site s’ouvre pour la première fois dans la langue de votre navigateur ; il dure un an et ne contient rien d’autre.',
    b3: 'Stockage du navigateur (stockage local) : « {text} » y conserve vos numéros récents, uniquement sur votre appareil.',
    b4: 'Publicités (pages d’outils, page d’accueil et guides) : Google définit ses propres cookies, par exemple __gads, __gpi et __eoi, pour afficher et mesurer les publicités, et il enregistre votre réponse à son message de consentement. Voir la section Publicités ci-dessus.',
    b5: 'La zone d’administration utilise son propre cookie de connexion. Il ne concerne que l’administrateur du site.',
    p1: 'Supprimer les cookies et le stockage de ce site dans votre navigateur rompt le lien entre vous et tout historique enregistré.',
  },
  ip: {
    title: 'Votre adresse IP',
    p1: 'Comme tout site web, nos serveurs voient votre adresse IP lorsque vous vous connectez. Nous l’utilisons pour :',
    b1: 'vous l’afficher dans « {ip} » (non enregistrée) ;',
    b2: 'conserver quelques jours des journaux techniques des requêtes et des erreurs, afin de trouver et corriger les problèmes ;',
    b3: 'déterminer votre pays et votre région approximatifs pour les compteurs d’utilisation et l’historique de « {isItDown} » (la ville et l’adresse IP ne sont pas enregistrées) ;',
    b4: 'empêcher les abus en limitant la fréquence à laquelle les requêtes peuvent être répétées. Pour cela, nous conservons quelques jours une forme codée de votre adresse IP qui ne peut pas être reconvertie en celle-ci, jamais l’adresse IP elle-même.',
  },
  providers: {
    title: 'Qui d’autre traite des données',
    p1: 'Nous faisons appel à quelques prestataires de services, qui ne traitent des données que pour faire fonctionner le service à notre place :',
    b1: 'Hébergeurs : font fonctionner le site, l’API et notre base de données, et conservent nos journaux de serveur.',
    b2: 'Google (AdSense) : affiche les publicités sur les pages d’outils, selon la politique de confidentialité propre à Google.',
    b3: 'YouTube : fournit les miniatures que vous recherchez.',
    b4: 'Expo, Google (Firebase Cloud Messaging) et Apple (Push Notification service) : remettent les notifications de l’application, si vous les activez.',
    b5: 'Les applications de messagerie que vous ouvrez depuis « {text} » (WhatsApp, Telegram, Signal, SMS, Viber), selon leurs propres politiques.',
    p2: 'Ces prestataires peuvent stocker ou traiter des données en dehors du {country}, notamment aux États-Unis, où elles sont soumises aux lois locales.',
  },
  retention: {
    title: 'Combien de temps nous les conservons',
    b1: 'Historique des outils : jusqu’à ce qu’il soit remplacé par des entrées plus récentes (les limites ci-dessus) ou que vous l’effaciez.',
    b2: 'Jeton de notification (notifications de l’application) : jusqu’à ce que vous désactiviez les notifications, que le jeton cesse de fonctionner, ou que six mois s’écoulent sans que l’application le confirme.',
    b3: 'Données de limitation de débit : quelques jours.',
    b4: 'Rapports d’erreur et journaux de serveur : quelques jours.',
    b5: 'Compteurs d’utilisation : conservés, car ils n’identifient personne.',
  },
  rights: {
    title: 'Vos choix et vos droits',
    p1: 'Vous pouvez utiliser chaque outil sans nous fournir aucune information personnelle. Vous pouvez effacer vous-même l’historique enregistré à tout moment. Vous pouvez aussi nous demander d’accéder aux informations vous concernant, de les corriger ou de les supprimer, ou poser une question sur cette politique, en écrivant à {emailLink}. Si notre réponse ne vous satisfait pas, vous pouvez contacter l’autorité de protection de la vie privée de votre lieu de résidence, comme le Commissariat à la protection de la vie privée du Canada.',
    emailSubject: 'Question sur la confidentialité',
  },
  children: {
    title: 'Enfants',
    p1: '{site} est un service grand public. Il ne s’adresse pas aux enfants de moins de 13 ans, et nous ne collectons pas sciemment leurs informations.',
  },
  changes: {
    title: 'Modifications',
    p1: 'Si nous modifions ce que nous collectons, nous mettrons à jour cette page et la date ci-dessus avant que la modification ne prenne effet.',
  },
  contact: {
    title: 'Contact',
    p1: 'La personne responsable de la confidentialité chez {company} peut être jointe à {emailLink}. Consultez aussi nos {termsLink}.',
    termsLinkText: 'Conditions d’utilisation',
    emailSubject: 'Question sur la confidentialité',
  },
}

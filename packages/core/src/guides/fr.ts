import type { GuideSource } from '../tool-guides'
import type { ToolId } from '../tools'

/** French guides. Source: ../tool-guides.ts. Button names match ../messages/fr.ts. */
export const fr: Record<ToolId, GuideSource> = {
  text: {
    steps: [
      { title: 'Choisissez l’app', text: 'Choisissez WhatsApp, Telegram, Signal, SMS ou Viber.' },
      {
        title: 'Choisissez le pays',
        text: 'Choisissez le pays du numéro, ou collez un numéro qui commence par + et il sera détecté pour vous.',
      },
      {
        title: 'Saisissez le numéro',
        text: 'Saisissez ou collez le numéro de téléphone. Les espaces, tirets et parenthèses ne posent pas de problème.',
      },
      {
        title: 'Ajoutez un message (facultatif)',
        text: 'Écrivez le premier message pour le préremplir dans la discussion (WhatsApp et SMS).',
      },
      {
        title: 'Lancez la discussion',
        text: 'Touchez « Discuter sur … ». L’app s’ouvre avec le numéro prêt : rien n’est ajouté à vos contacts.',
      },
    ],
    tips: [
      'Utilisez « Copier le lien » pour partager un lien de discussion, ou transformez une discussion WhatsApp en QR code.',
      'Vos numéros récents restent uniquement sur cet appareil, pour rouvrir une discussion d’un seul toucher.',
    ],
  },
  'is-it-down': {
    steps: [
      { title: 'Saisissez le site', text: 'Saisissez une adresse comme example.com : inutile d’ajouter https://.' },
      {
        title: 'Touchez « Vérifier le statut »',
        text: 'Nous contactons le site depuis notre serveur : le résultat ne dépend donc pas de votre connexion.',
      },
      {
        title: 'Lisez le résultat',
        text: '« En ligne » signifie qu’il a répondu ; « Hors service » qu’il a répondu avec une erreur serveur (5xx) ; « Injoignable » qu’il n’a pas répondu du tout.',
      },
    ],
    tips: [
      'Si le site est en ligne pour nous mais pas pour vous, le problème vient sans doute de votre réseau, de votre DNS ou de votre navigateur : essayez un autre réseau ou redémarrez votre box.',
      {
        web: 'Vos vérifications récentes s’affichent à droite ; cliquez sur l’une d’elles pour la refaire.',
        app: 'Vos vérifications récentes sont listées en dessous ; touchez-en une pour la refaire.',
      },
    ],
  },
  qr: {
    steps: [
      { title: 'Choisissez le contenu', text: 'Lien, Texte, Wi-Fi, WhatsApp, E-mail, Téléphone ou Contact.' },
      {
        title: 'Remplissez les détails',
        text: 'L’aperçu se met à jour pendant que vous écrivez. Pour le Wi-Fi, saisissez le nom du réseau, la sécurité et le mot de passe.',
      },
      {
        title: 'Personnalisez-le (facultatif)',
        text: 'Changez les couleurs, la taille du téléchargement ou la correction d’erreur, ou ajoutez votre logo au centre. Gardez un bon contraste pour que les téléphones puissent le lire.',
      },
      {
        title: 'Téléchargez ou copiez',
        text: 'Téléchargez un PNG pour le partage ou un SVG pour l’impression, ou copiez l’image.',
        app: {
          title: 'Partagez, enregistrez ou copiez',
          text: 'Touchez « Partager en PNG » pour l’envoyer ou l’enregistrer dans Photos, « SVG » pour l’impression, ou copiez l’image.',
        },
      },
    ],
    tips: [
      'Scannez le code avec votre propre téléphone avant de l’imprimer.',
      'Les QR codes créés ici n’expirent jamais et ne contiennent aucun suivi.',
      {
        web: 'Pour lire un code, choisissez Scanner, puis Utiliser l’appareil photo ou Scanner une image. Vous voyez ce qu’il contient avant que quoi que ce soit ne s’ouvre.',
        app: 'Pour lire un code, touchez Scanner, puis Utiliser l’appareil photo ou Scanner une photo. Vous voyez ce qu’il contient avant que quoi que ce soit ne s’ouvre.',
      },
    ],
  },
  youtube: {
    steps: [
      {
        title: 'Copiez le lien de la vidéo ou de la publication',
        text: 'Sur YouTube, TikTok, Instagram, Facebook, Vimeo, X ou un autre site pris en charge, utilisez Partager → Copier le lien.',
        app: {
          title: 'Copiez le lien de la vidéo',
          text: 'Dans YouTube, utilisez Partager → Copier le lien (les liens Shorts et live fonctionnent aussi).',
        },
      },
      {
        title: 'Collez-le',
        text: 'Le site est choisi pour vous et la miniature apparaît, dans toutes les tailles disponibles. Pas de lien sous la main ? Appuyez sur « Essayer un exemple ».',
        app: { title: 'Collez-le', text: 'La miniature apparaît tout de suite, dans toutes les tailles disponibles pour la vidéo.' },
      },
      {
        title: 'Téléchargez une taille',
        text: 'Touchez « Télécharger » à côté de la taille voulue : Full HD est la plus nette quand elle existe.',
        app: {
          title: 'Enregistrez une taille',
          text: 'Touchez « Enregistrer » à côté de la taille voulue, puis « Enregistrer l’image ». Full HD est la plus nette quand elle existe.',
        },
      },
    ],
    tips: [
      {
        web: 'Utilisez « Copier l’URL » pour coller le lien de l’image ailleurs.',
        app: 'Touchez le bouton de copie pour coller le lien de l’image ailleurs.',
      },
      {
        web: 'Vos recherches récentes, sur tous les sites, s’affichent sous « Récents » pour un accès rapide.',
        app: 'Vos vidéos récentes sont listées en dessous pour un accès rapide.',
      },
    ],
  },
  password: {
    steps: [
      {
        title: 'Choisissez Mot de passe ou Phrase secrète',
        text: 'Les mots de passe se gardent mieux dans un gestionnaire de mots de passe ; les phrases secrètes sont plus faciles à saisir et à retenir.',
      },
      {
        title: 'Réglez les options',
        text: 'Définissez la longueur ou le nombre de mots et les caractères à utiliser. Un nouveau est créé à chaque changement.',
      },
      {
        title: 'Vérifiez la solidité',
        text: 'Visez « Solide » ou « Très solide ». L’estimation indique le temps dont un attaquant rapide aurait besoin.',
      },
      { title: 'Copiez-le', text: 'Touchez « Copier » et collez-le où vous en avez besoin. Touchez « Nouveau » pour en obtenir un autre.' },
    ],
    tips: [
      'Utilisez un mot de passe différent pour chaque compte et enregistrez-les dans un gestionnaire de mots de passe.',
      'Rien de ce que vous générez n’est envoyé ni enregistré.',
    ],
  },
  ip: {
    steps: [
      { title: 'Ouvrez la page', text: 'Votre adresse IP publique s’affiche tout de suite en haut : il n’y a rien à saisir.' },
      {
        title: 'Copiez-la si besoin',
        text: 'Touchez « Copier l’IP » pour la transmettre à l’assistance ou l’ajouter à une liste d’autorisation.',
      },
      {
        title: 'Consultez les détails',
        text: 'Voyez votre position approximative, votre fuseau horaire et les détails de votre appareil, et s’ils concordent.',
      },
    ],
    tips: [
      'Vous avez activé ou désactivé un VPN ? Touchez « Actualiser » pour voir votre nouvelle adresse.',
      'La position est une estimation basée sur votre fournisseur d’accès, pas votre adresse exacte.',
    ],
  },
  image: {
    steps: [
      {
        title: 'Choisissez les réglages',
        text: 'Choisissez le format de sortie, la qualité et la taille maximale. WebP à 75 % et 2560 px est un bon réglage par défaut.',
      },
      {
        title: 'Ajoutez vos images',
        text: 'Glissez-les dans la zone ou cliquez pour les choisir, jusqu’à 30 à la fois.',
        app: { text: 'Touchez « Choisir des photos » et sélectionnez-en jusqu’à 30 à la fois.' },
      },
      {
        title: 'Comparez les tailles',
        text: 'Chaque image affiche sa taille avant et après. Changez un réglage et toutes les images sont refaites.',
      },
      {
        title: 'Téléchargez',
        text: 'Téléchargez les images une par une, ou toutes ensemble avec « Tout télécharger (ZIP) ».',
        app: {
          title: 'Enregistrez ou partagez',
          text: 'Touchez le bouton de partage d’une image pour l’enregistrer dans Photos ou l’envoyer, ou partagez-les toutes dans un ZIP.',
        },
      },
    ],
    tips: [
      'Pour les sites web, WebP avec une taille maximale de 1920 px réduit généralement les photos de 80 % ou plus.',
      'La position et les détails de l’appareil photo sont retirés des copies compressées ; vos originaux ne sont pas modifiés.',
    ],
  },
  'link-preview': {
    steps: [
      { title: 'Collez un lien', text: 'Saisissez l’adresse complète de la page que vous voulez partager.' },
      {
        title: 'Touchez « Vérifier »',
        text: 'Nous lisons la page comme le font WhatsApp et Facebook, et nous vérifions son image de partage.',
      },
      { title: 'Examinez les aperçus', text: 'Voyez l’aspect du lien sur WhatsApp, Facebook, X, LinkedIn et Google.' },
      {
        title: 'Corrigez ce qui est listé',
        text: 'Traitez la section « À corriger » sur votre site, puis vérifiez à nouveau pour confirmer.',
      },
    ],
    tips: [
      'Les apps mettent les aperçus en cache : après correction, utilisez le débogueur de partage de Facebook ou ajoutez ?v=2 au lien pour l’actualiser.',
      'Partagez la page de résultats avec votre développeur : le lien contient l’URL que vous avez vérifiée.',
    ],
  },
  'word-counter': {
    steps: [
      {
        title: 'Saisissez ou collez votre texte',
        text: 'Cliquez dans la zone et écrivez, ou collez depuis n’importe où. Les compteurs se mettent à jour au fur et à mesure.',
        app: { text: 'Touchez la zone et écrivez, ou collez depuis n’importe où. Les compteurs se mettent à jour au fur et à mesure.' },
      },
      {
        title: 'Lisez les compteurs',
        text: 'Voyez les mots, les caractères (avec et sans espaces), les phrases et les paragraphes.',
      },
      {
        title: 'Vérifiez la durée',
        text: 'Le temps de lecture suppose 238 mots par minute et le temps de parole 183, pour les discours et les vidéos.',
      },
      {
        title: 'Regardez les mots-clés principaux',
        text: 'Les mots que vous utilisez le plus sont listés avec leur nombre et leur part, sans les mots courants comme « le ».',
      },
      { title: 'Copiez ou effacez', text: 'Touchez « Copier le texte » pour tout copier, ou « Effacer » pour recommencer.' },
    ],
    tips: [
      'Votre texte reste sur votre appareil : rien n’est envoyé ni enregistré, et tout disparaît quand vous fermez la page.',
      'Sélectionnez un court passage et collez-le seul pour compter uniquement cette partie.',
    ],
  },
  proofreader: {
    steps: [
      {
        title: 'Saisissez ou collez votre texte en anglais',
        text: 'Cliquez dans la zone et écrivez, ou collez un e-mail, une dissertation ou une publication. La première fois, le correcteur se télécharge une seule fois (environ 7 Mo).',
        app: {
          text: 'Touchez la zone et écrivez, ou collez un e-mail, une dissertation ou une publication. La première fois, le correcteur se télécharge une seule fois (environ 7 Mo).',
        },
      },
      {
        title: 'Regardez les mots soulignés',
        text: 'Les fautes sont soulignées en couleur : l’orthographe en rouge, la grammaire en bleu, la ponctuation en ambre et le style en violet. Chacune est listée à côté du texte.',
        app: {
          text: 'Les fautes sont soulignées en couleur : l’orthographe en rouge, la grammaire en bleu, la ponctuation en ambre et le style en violet. Chacune est listée sous le texte.',
        },
      },
      {
        title: 'Corrigez en un clic',
        text: 'Cliquez sur une suggestion pour l’appliquer, ou sur « Ignore » pour la laisser. « Fix all » applique la première suggestion de chaque problème d’un coup.',
        app: {
          title: 'Corrigez en un geste',
          text: 'Touchez une suggestion pour l’appliquer, ou « Ignore » pour la laisser. « Fix all » applique la première suggestion de chaque problème d’un coup.',
        },
      },
      {
        title: 'Choisissez votre anglais',
        text: 'Choisissez l’anglais américain, britannique, australien, canadien ou indien, pour que « color » et « colour » soient chacun corrects au bon endroit.',
      },
      {
        title: 'Copiez le résultat',
        text: 'Cliquez sur « Copy text » et collez-le où vous voulez.',
        app: { text: 'Touchez « Copy text » et collez-le où vous voulez.' },
      },
    ],
    tips: [
      'Votre texte est vérifié sur votre appareil : rien n’est envoyé ni enregistré, et tout disparaît quand vous fermez la page.',
      'Le correcteur ne vérifie que l’anglais. Les noms propres et les mots rares peuvent être signalés comme fautes d’orthographe : ignorez-les simplement.',
    ],
  },
}

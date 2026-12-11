import type { Catalog } from '@jgb-solutions/kit/i18n'
import type { privacy as en } from '../en/privacy'

export const privacy: Catalog<typeof en> = {
  seoTitle: 'Política de privacidad',
  seoDescription:
    'Lo que {site} almacena y por qué, en palabras sencillas: la mayoría de las herramientas funcionan en su dispositivo, no hay cuentas y nunca vendemos datos.',
  title: 'Política de privacidad',
  updated: '8 de diciembre de 2026',
  intro:
    '{site} (este sitio web y la aplicación {site}) está gestionado por {company}, con sede en {country}. Lo diseñamos para recopilar lo mínimo posible. Esto es exactamente lo que significa.',
  short: {
    title: 'En resumen',
    b1: 'Sin cuenta y sin registro. Nunca le pedimos su nombre, correo electrónico ni número de teléfono.',
    b2: 'La mayoría de las herramientas funcionan por completo en su dispositivo. Nada de lo que escriba en ellas nos llega.',
    b3: 'Recopilamos una pequeña cantidad de datos, sobre todo recuentos anónimos, para entender cómo se usan las herramientas y mejorarlas.',
    b4: 'Nunca vendemos ni alquilamos su información. El sitio web muestra anuncios de Google; en la UE, el Reino Unido y Suiza solo se personalizan si usted lo acepta.',
  },
  why: {
    title: 'Por qué recopilamos datos',
    p1: 'Los datos descritos en esta página tienen un único propósito: mejorar {site}. Nos ayudan a ver qué herramientas usa la gente y cómo, a encontrar y corregir problemas, a decidir qué mejorar o crear a continuación y a proteger el servicio contra abusos.',
    p2: 'Usamos estos datos solo internamente, para mejorar la plataforma. Si alguna vez queremos recopilar algo nuevo, actualizaremos primero esta política.',
  },
  tools: {
    title: 'Qué hace cada herramienta con sus datos',
    toolHeading: 'Herramienta',
    dataHeading: 'Qué ocurre con lo que usted introduce',
    clear:
      'Puede borrar cualquier historial guardado con el botón {clearLabel} que aparece junto a él. En la aplicación, el historial se guarda únicamente en su dispositivo.',
    clearLabel: 'Borrar',
    data: {
      text: 'Funciona en su dispositivo. El número y el mensaje van directamente a la aplicación de mensajería que usted elija. Sus números recientes se guardan solo en su dispositivo.',
      'is-it-down':
        'La dirección que usted introduce se envía a nuestro servidor, que visita el sitio para probarlo. Conservamos sus 50 comprobaciones más recientes (sitio, resultado, hora y su país y región aproximados) para que pueda volver a verlas. Cada sitio también recibe totales anónimos, como cuántas veces se comprobó y se encontró caído.',
      qr: 'Funciona por completo en su dispositivo. Lo que usted pone en un código QR, y cualquier logotipo que añada, nunca se nos envía. Cuando escanea un código, la imagen de la cámara y cualquier imagen que elija se leen en su dispositivo y no se envían a ninguna parte; la cámara solo se usa después de que usted toque «Usar cámara» y la autorice, y se detiene cuando se lee el código. Solo contamos que se escaneó un código y de qué tipo era (un enlace, una red Wi-Fi…), nunca lo que contiene.',
      youtube:
        'Para un enlace de YouTube, Vimeo, Dailymotion, TikTok, Pinterest, Bluesky, Loom, Streamable, X, Kick, LinkedIn, Instagram o Facebook, nuestro servidor pide las miniaturas al servicio público de ese sitio, así que el sitio ve nuestro servidor, no a usted. Guardamos la respuesta (las miniaturas y el título del enlace, nada sobre usted) hasta 6 horas, para responder más rápido al mismo enlace. Después, las miniaturas se cargan directamente desde el sitio, que recibe esas solicitudes; cuando descarga una, nuestro servidor la obtiene por usted y no guarda nada. En el sitio web conservamos sus 12 búsquedas más recientes, de cualquiera de estos sitios (el sitio, el ID del vídeo o la publicación, un enlace a ella, su título y su autor; nunca las imágenes) para que pueda volver a abrirlas.',
      password: 'Funciona por completo en su dispositivo. Las contraseñas nunca se nos envían ni se almacenan.',
      ip: 'Leemos su dirección IP y su ubicación aproximada a partir de su solicitud únicamente para mostrárselas. No se guardan.',
      image: 'Funciona por completo en su dispositivo. Sus fotos nunca se suben.',
      'link-preview':
        'La dirección que usted introduce se envía a nuestro servidor, que carga esa página como lo hacen las aplicaciones sociales. En el sitio web conservamos sus 10 enlaces más recientes para que pueda comprobarlos de nuevo.',
      'word-counter': 'Funciona por completo en su dispositivo. Su texto nunca se nos envía ni se almacena.',
      proofreader:
        'Revisa su texto en su dispositivo. El corrector se descarga una sola vez desde nuestro propio sitio; su texto nunca se nos envía ni se almacena.',
    },
  },
  usage: {
    title: 'Recuentos de uso',
    p1: 'Para saber qué herramientas son útiles, contamos las acciones por día, por ejemplo «3 códigos QR descargados» o «5 chats abiertos en WhatsApp». Los recuentos pueden desglosarse por país y región aproximados. Nunca incluyen su dirección IP, un identificador de dispositivo ni nada de lo que haya escrito.',
    p2: 'En el sitio web también usamos Cloudflare Web Analytics para contar las visitas a las páginas y medir la velocidad con que se cargan en los dispositivos de los visitantes. No utiliza cookies y no registra nada después de la dirección de la página (como un sitio que esté comprobando).',
  },
  ads: {
    title: 'Anuncios',
    p1: 'El sitio web es gratuito porque muestra anuncios, proporcionados por Google AdSense: tres en cada página de herramienta, dos en la página de inicio y tres en las guías, siempre rotulados como «Publicidad» y nunca junto a los botones de una herramienta. No hay anuncios en estas páginas legales, en la página de contacto ni en el área de administración.',
    p2: 'La aplicación para Android y iPhone es gratuita por la misma razón. Muestra anuncios de Google AdMob: un banner en la pantalla de inicio y debajo de cada herramienta, rotulado como «Publicidad», y de vez en cuando un anuncio a pantalla completa al abrir una herramienta (nunca durante su primer minuto, y como máximo una vez cada cinco minutos). Para mostrarlos y medirlos, AdMob recopila el identificador de publicidad de su teléfono (que puede restablecer o desactivar en los ajustes del teléfono), su dirección IP (para su ubicación aproximada) y cómo interactúa con los anuncios, junto con diagnósticos técnicos.',
    p3: 'Google y sus socios utilizan cookies y tecnologías similares para mostrar estos anuncios, limitar cuántas veces ve el mismo, medirlos y prevenir el fraude. Si usted lo permite, también pueden personalizar los anuncios según sus visitas a este y otros sitios web. A los visitantes del Espacio Económico Europeo, el Reino Unido y Suiza se les pregunta primero, en el mensaje de consentimiento de Google (en el sitio web y en la aplicación), y pueden decir que no; entonces se muestran anuncios no personalizados. En la aplicación, puede cambiar su respuesta en cualquier momento en {adPrivacyPath}.',
    p4: 'Los anuncios nunca reciben lo que usted escribe en una herramienta ni los archivos que usa en ella: nunca enviamos a Google el contenido de sus herramientas. Lo que los servicios publicitarios de Google recopilan por su cuenta se describe más arriba. Obtenga información sobre {partnerLink}. Puede desactivar los anuncios personalizados de Google en {adCenterLink}, y los de muchas otras empresas de publicidad en {adChoicesLink}.',
    partnerLinkText: 'cómo utiliza Google la información de los sitios que usan sus servicios',
    adCenterLinkText: 'My Ad Center',
    adChoicesLinkText: 'youradchoices.com',
  },
  errors: {
    title: 'Informes de errores',
    p1: 'Cuando algo falla en el sitio web o en la aplicación, registramos detalles técnicos del error, como la página en la que ocurrió y el tipo de navegador, o, en la aplicación, su versión y el sistema operativo de su teléfono, para poder corregirlo. Estos informes no incluyen cookies, el nombre de su dispositivo, un identificador ni nada de lo que haya escrito en una herramienta, y se conservan unos días (véase «Su dirección IP» más abajo).',
  },
  push: {
    title: 'Notificaciones (aplicación)',
    p1: 'La aplicación puede enviar un breve aviso cuando llega una herramienta o un idioma nuevo, como máximo uno por semana. Está desactivada hasta que usted la active: la aplicación pregunta una vez, y puede activarla o desactivarla en cualquier momento en su menú de Ajustes o en los ajustes de su teléfono.',
    p2: 'Cuando está activada, la aplicación nos envía un token de notificaciones (una dirección aleatoria de su teléfono que Expo, Google y Apple usan para entregar el aviso), el sistema de su teléfono (Android o iPhone) y el idioma de la aplicación, para que el aviso llegue en su idioma. Nada más: ni nombre, ni cuenta, ni ubicación. Al desactivar las notificaciones se elimina el token de nuestra base de datos; un token que deja de funcionar se elimina automáticamente, y también el que la aplicación no ha confirmado en seis meses.',
  },
  cookies: {
    title: 'Cookies y almacenamiento en su dispositivo',
    b1: '{name}: un identificador aleatorio sin ninguna información sobre usted. Solo se establece cuando usa una herramienta que guarda un historial en el sitio web («{isItDown}», «{youtube}» o «{linkPreview}»), para que podamos mostrarle su propio historial. Dura un año y no se utiliza para seguirle en otros sitios.',
    b2: '{name}: el idioma que eligió en el menú de idiomas (en, fr o es), para que el sitio se abra en él la próxima vez. Solo se establece cuando usted elige un idioma, o cuando el sitio se abre por primera vez en el idioma de su navegador; dura un año y no contiene nada más.',
    b3: 'Almacenamiento del navegador (almacenamiento local): «{text}» guarda aquí sus números recientes, solo en su dispositivo.',
    b4: 'Anuncios (páginas de herramientas, página de inicio y guías): Google establece sus propias cookies, por ejemplo __gads, __gpi y __eoi, para mostrar y medir los anuncios, y guarda su respuesta a su mensaje de consentimiento. Véase la sección Anuncios más arriba.',
    b5: 'El área de administración utiliza su propia cookie de inicio de sesión. Solo afecta al administrador del sitio.',
    p1: 'Eliminar las cookies y el almacenamiento de este sitio en su navegador rompe el vínculo entre usted y cualquier historial guardado.',
  },
  ip: {
    title: 'Su dirección IP',
    p1: 'Como cualquier sitio web, nuestros servidores ven su dirección IP cuando usted se conecta. La usamos para:',
    b1: 'mostrársela en «{ip}» (no se guarda);',
    b2: 'conservar durante unos días registros técnicos de solicitudes y errores, para encontrar y corregir problemas;',
    b3: 'calcular su país y región aproximados para los recuentos de uso y el historial de «{isItDown}» (la ciudad y la IP no se guardan);',
    b4: 'evitar abusos limitando la frecuencia con que pueden repetirse las solicitudes. Para ello conservamos durante unos días una forma codificada de su IP que no puede convertirse de nuevo en ella, nunca la IP en sí.',
  },
  providers: {
    title: 'Quién más trata datos',
    p1: 'Contamos con algunos proveedores de servicios, que solo tratan datos para hacer funcionar el servicio por nosotros:',
    b1: 'Proveedores de alojamiento: hacen funcionar el sitio web, la API y nuestra base de datos, y conservan los registros de nuestros servidores.',
    b2: 'Google (AdSense): muestra los anuncios en las páginas de herramientas, conforme a la propia política de privacidad de Google.',
    b3: 'YouTube: sirve las miniaturas que usted busca.',
    b4: 'Expo, Google (Firebase Cloud Messaging) y Apple (Push Notification service): entregan las notificaciones de la aplicación, si usted las activa.',
    b5: 'Las aplicaciones de mensajería que abre desde «{text}» (WhatsApp, Telegram, Signal, SMS, Viber), conforme a sus propias políticas.',
    p2: 'Estos proveedores pueden almacenar o tratar datos fuera de {country}, incluso en Estados Unidos, donde están sujetos a las leyes locales.',
  },
  retention: {
    title: 'Cuánto tiempo los conservamos',
    b1: 'Historial de las herramientas: hasta que sea sustituido por entradas más recientes (los límites indicados más arriba) o usted lo borre.',
    b2: 'Token de notificaciones (notificaciones de la aplicación): hasta que desactive las notificaciones, el token deje de funcionar o pasen seis meses sin que la aplicación lo confirme.',
    b3: 'Datos de limitación de frecuencia: unos días.',
    b4: 'Informes de errores y registros del servidor: unos días.',
    b5: 'Recuentos de uso: se conservan, ya que no identifican a nadie.',
  },
  rights: {
    title: 'Sus opciones y derechos',
    p1: 'Puede usar todas las herramientas sin darnos ninguna información personal. Puede borrar usted mismo el historial guardado en cualquier momento. También puede pedirnos que le demos acceso a la información que le concierne, que la corrijamos o que la eliminemos, o hacer una pregunta sobre esta política, escribiendo a {emailLink}. Si no queda satisfecho con nuestra respuesta, puede ponerse en contacto con la autoridad de protección de la privacidad del lugar donde vive, como la Oficina del Comisionado de Privacidad de Canadá (Office of the Privacy Commissioner of Canada).',
    emailSubject: 'Pregunta sobre privacidad',
  },
  children: {
    title: 'Menores',
    p1: '{site} es un servicio de público general. No está dirigido a menores de 13 años y no recopilamos a sabiendas su información.',
  },
  changes: {
    title: 'Cambios',
    p1: 'Si cambiamos lo que recopilamos, actualizaremos esta página y la fecha indicada arriba antes de que el cambio surta efecto.',
  },
  contact: {
    title: 'Contacto',
    p1: 'La persona responsable de la privacidad en {company} puede ser contactada en {emailLink}. Consulte también nuestras {termsLink}.',
    termsLinkText: 'Condiciones de uso',
    emailSubject: 'Pregunta sobre privacidad',
  },
}

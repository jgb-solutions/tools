import type { GuideSource } from '../tool-guides'
import type { ToolId } from '../tools'

/** Spanish how-to guides. Same shape as GUIDES in ../tool-guides.ts; button names match messages/es.ts. */
export const es: Record<ToolId, GuideSource> = {
  text: {
    steps: [
      { title: 'Elige la app', text: 'Escoge WhatsApp, Telegram, Signal, SMS o Viber.' },
      {
        title: 'Elige el país',
        text: 'Selecciona el país del número, o pega un número que empiece por + y se detecta solo.',
      },
      { title: 'Introduce el número', text: 'Escribe o pega el número de teléfono. Los espacios, guiones y paréntesis no importan.' },
      { title: 'Añade un mensaje (opcional)', text: 'Escribe el primer mensaje para que aparezca ya escrito en el chat (WhatsApp y SMS).' },
      { title: 'Inicia el chat', text: 'Pulsa “Chatear en …”. La app se abre con el número listo; no se añade nada a tus contactos.' },
    ],
    tips: [
      'Usa “Copiar enlace” para compartir un enlace al chat, o convierte un chat de WhatsApp en un código QR.',
      'Tus números recientes se quedan solo en este dispositivo, así puedes volver a abrir un chat con un toque.',
    ],
  },
  'is-it-down': {
    steps: [
      { title: 'Introduce el sitio web', text: 'Escribe una dirección como example.com; no hace falta https://.' },
      {
        title: 'Pulsa “Comprobar estado”',
        text: 'Contactamos con el sitio desde nuestro servidor, así que el resultado no depende de tu conexión.',
      },
      {
        title: 'Lee el resultado',
        text: '“Activo” significa que respondió; “Caído” significa que respondió con un error del servidor (5xx); “No se puede acceder” significa que no hubo ninguna respuesta.',
      },
    ],
    tips: [
      'Si está activo para nosotros pero no para ti, el problema probablemente es tu red, tu DNS o tu navegador: prueba con otra red o reinicia el router.',
      {
        web: 'Tus comprobaciones recientes aparecen a la derecha; haz clic en una para volver a comprobarla.',
        app: 'Tus comprobaciones recientes aparecen debajo; toca una para volver a comprobarla.',
      },
    ],
  },
  qr: {
    steps: [
      { title: 'Elige qué contiene', text: 'Enlace, Texto, Wi-Fi, WhatsApp, Correo, Teléfono o Contacto.' },
      {
        title: 'Rellena los datos',
        text: 'La vista previa se actualiza mientras escribes. Para Wi-Fi, introduce el nombre de la red, la seguridad y la contraseña.',
      },
      {
        title: 'Dale estilo (opcional)',
        text: 'Cambia los colores, el tamaño de descarga o la corrección de errores, o añade tu logotipo en el centro. Mantén un buen contraste para que los teléfonos puedan escanearlo.',
      },
      {
        title: 'Descarga o copia',
        text: 'Descarga un PNG para compartir o un SVG para imprimir, o copia la imagen.',
        app: {
          title: 'Comparte, guarda o copia',
          text: 'Toca “Compartir PNG” para enviarlo o guardarlo en Fotos, “SVG” para imprimir, o copia la imagen.',
        },
      },
    ],
    tips: [
      'Escanea el código con tu propio teléfono antes de imprimirlo.',
      'Los códigos QR creados aquí nunca caducan y no tienen rastreo.',
      {
        web: 'Para leer un código, elige Escanear y luego Usar la cámara o Escanear una imagen. Verás lo que contiene antes de que se abra nada.',
        app: 'Para leer un código, toca Escanear y luego Usar la cámara o Escanear una foto. Verás lo que contiene antes de que se abra nada.',
      },
    ],
  },
  youtube: {
    steps: [
      {
        title: 'Copia el enlace del video o la publicación',
        text: 'En YouTube, TikTok, Instagram, Facebook, Vimeo, X u otro sitio compatible, usa Compartir → Copiar enlace.',
        app: {
          title: 'Copia el enlace del video',
          text: 'En YouTube, usa Compartir → Copiar enlace (también funcionan los enlaces de Shorts y de directos).',
        },
      },
      {
        title: 'Pégalo',
        text: 'El sitio se elige solo y la miniatura aparece, con todos los tamaños disponibles. ¿No tienes un enlace a mano? Pulsa “Probar un ejemplo”.',
        app: { title: 'Pégalo', text: 'La miniatura aparece al instante, con todos los tamaños que tenga el video.' },
      },
      {
        title: 'Descarga un tamaño',
        text: 'Pulsa “Descargar” junto al tamaño que quieras; Full HD es el más nítido cuando existe.',
        app: {
          title: 'Guarda un tamaño',
          text: 'Toca “Guardar” junto al tamaño que quieras y luego “Guardar imagen”. Full HD es el más nítido cuando existe.',
        },
      },
    ],
    tips: [
      {
        web: 'Usa “Copiar URL” para pegar el enlace de la imagen en otro sitio.',
        app: 'Toca el botón de copiar para pegar el enlace de la imagen en otro sitio.',
      },
      {
        web: 'Tus búsquedas recientes, de todos los sitios, aparecen en «Recientes» para acceder rápido.',
        app: 'Tus videos recientes aparecen debajo para acceder rápido.',
      },
    ],
  },
  password: {
    steps: [
      {
        title: 'Elige Contraseña o Frase de contraseña',
        text: 'Las contraseñas es mejor guardarlas en un gestor de contraseñas; las frases son más fáciles de escribir y recordar.',
      },
      {
        title: 'Ajusta las opciones',
        text: 'Define la longitud o el número de palabras y qué caracteres usar. Se crea una nueva con cada cambio.',
      },
      {
        title: 'Revisa la seguridad',
        text: 'Procura que sea “Fuerte” o “Muy fuerte”. La estimación indica cuánto tardaría un atacante rápido.',
      },
      { title: 'Cópiala', text: 'Pulsa “Copiar” y pégala donde la necesites. Pulsa “Nueva” para obtener otra.' },
    ],
    tips: [
      'Usa una contraseña distinta para cada cuenta y guárdalas en un gestor de contraseñas.',
      'Nada de lo que generes se envía ni se guarda en ningún sitio.',
    ],
  },
  ip: {
    steps: [
      { title: 'Abre la página', text: 'Tu dirección IP pública aparece arriba al instante; no hay nada que escribir.' },
      { title: 'Cópiala si lo necesitas', text: 'Pulsa “Copiar IP” para compartirla con soporte o añadirla a una lista de permitidos.' },
      {
        title: 'Revisa los detalles',
        text: 'Mira tu ubicación aproximada, tu zona horaria y los datos de tu dispositivo, y si coinciden.',
      },
    ],
    tips: [
      '¿Activaste o desactivaste una VPN? Pulsa “Actualizar” para ver tu nueva dirección.',
      'La ubicación es una estimación basada en tu proveedor de internet, no tu dirección exacta.',
    ],
  },
  image: {
    steps: [
      {
        title: 'Elige los ajustes',
        text: 'Escoge el formato de salida, la calidad y el tamaño máximo. WebP al 75 % y 2560 px es un buen punto de partida.',
      },
      {
        title: 'Añade tus imágenes',
        text: 'Arrástralas al recuadro o haz clic para elegirlas: hasta 30 a la vez.',
        app: { text: 'Toca “Elegir fotos” y selecciona hasta 30 a la vez.' },
      },
      { title: 'Compara los tamaños', text: 'Cada imagen muestra su peso antes y después. Cambia un ajuste y todas se rehacen.' },
      {
        title: 'Descarga',
        text: 'Descarga las imágenes una a una, o todas juntas con “Descargar todo (ZIP)”.',
        app: {
          title: 'Guarda o comparte',
          text: 'Toca el botón de compartir de una imagen para guardarla en Fotos o enviarla, o compártelas todas en un ZIP.',
        },
      },
    ],
    tips: [
      'Para sitios web, WebP con un tamaño máximo de 1920 px suele reducir el peso de las fotos un 80 % o más.',
      'Se eliminan los datos de ubicación y de cámara de las copias comprimidas; tus originales no se tocan.',
    ],
  },
  'link-preview': {
    steps: [
      { title: 'Pega un enlace', text: 'Introduce la dirección completa de la página que quieres compartir.' },
      { title: 'Pulsa “Comprobar”', text: 'Leemos la página como lo hacen WhatsApp y Facebook, y revisamos su imagen para compartir.' },
      { title: 'Revisa las vistas previas', text: 'Mira cómo se verá el enlace en WhatsApp, Facebook, X, LinkedIn y Google.' },
      { title: 'Corrige lo indicado', text: 'Resuelve los puntos de “Qué corregir” en tu sitio y vuelve a comprobar para confirmarlo.' },
    ],
    tips: [
      'Las apps guardan las vistas previas en caché: tras corregir, usa el Depurador de uso compartido de Facebook o añade ?v=2 al enlace para actualizarla.',
      'Comparte la página de resultados con tu desarrollador: el enlace incluye la URL que comprobaste.',
    ],
  },
  'word-counter': {
    steps: [
      {
        title: 'Escribe o pega tu texto',
        text: 'Haz clic en el recuadro y escribe, o pega desde cualquier sitio. Los recuentos se actualizan mientras escribes.',
        app: { text: 'Toca el recuadro y escribe, o pega desde cualquier sitio. Los recuentos se actualizan mientras escribes.' },
      },
      { title: 'Lee los recuentos', text: 'Mira las palabras, los caracteres (con y sin espacios), las oraciones y los párrafos.' },
      {
        title: 'Revisa el tiempo',
        text: 'El tiempo de lectura supone 238 palabras por minuto y el de habla 183, para discursos y videos.',
      },
      {
        title: 'Mira las palabras clave principales',
        text: 'Las palabras que más usas aparecen con su recuento y su porcentaje, sin contar las comunes como “el”.',
      },
      { title: 'Copia o borra', text: 'Pulsa “Copiar texto” para copiarlo todo, o “Borrar” para empezar de nuevo.' },
    ],
    tips: [
      'Tu texto se queda en tu dispositivo: no se envía ni se guarda, y desaparece al cerrar la página.',
      'Selecciona un fragmento corto y pégalo solo para contar únicamente esa parte.',
    ],
  },
  proofreader: {
    steps: [
      {
        title: 'Escribe o pega tu texto en inglés',
        text: 'Haz clic en el recuadro y escribe, o pega un correo, un ensayo o una publicación. La primera vez, el corrector se descarga una sola vez (unos 7 MB).',
        app: {
          text: 'Toca el recuadro y escribe, o pega un correo, un ensayo o una publicación. La primera vez, el corrector se descarga una sola vez (unos 7 MB).',
        },
      },
      {
        title: 'Mira las palabras subrayadas',
        text: 'Los errores se subrayan con color: la ortografía en rojo, la gramática en azul, la puntuación en ámbar y el estilo en violeta. Cada uno aparece en una lista junto al texto.',
        app: {
          text: 'Los errores se subrayan con color: la ortografía en rojo, la gramática en azul, la puntuación en ámbar y el estilo en violeta. Cada uno aparece en una lista debajo del texto.',
        },
      },
      {
        title: 'Corrige con un clic',
        text: 'Haz clic en una sugerencia para aplicarla, o en “Ignore” para dejarla. “Fix all” aplica de una vez la primera sugerencia de cada problema.',
        app: {
          title: 'Corrige con un toque',
          text: 'Toca una sugerencia para aplicarla, o “Ignore” para dejarla. “Fix all” aplica de una vez la primera sugerencia de cada problema.',
        },
      },
      {
        title: 'Elige tu inglés',
        text: 'Elige inglés estadounidense, británico, australiano, canadiense o indio, para que “color” y “colour” sean correctos cada uno donde corresponde.',
      },
      {
        title: 'Copia el resultado',
        text: 'Pulsa “Copy text” y pégalo donde lo necesites.',
        app: { text: 'Toca “Copy text” y pégalo donde lo necesites.' },
      },
    ],
    tips: [
      'Tu texto se revisa en tu dispositivo: no se envía ni se guarda, y desaparece al cerrar la página.',
      'Solo revisa inglés. Los nombres y las palabras poco comunes pueden marcarse como errores de ortografía: simplemente ignóralos.',
    ],
  },
}

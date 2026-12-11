import type { Catalog } from '@jgb-solutions/kit/i18n'
import type { terms as en } from '../en/terms'

export const terms: Catalog<typeof en> = {
  seoTitle: 'Términos de uso',
  seoDescription:
    'Las reglas para usar {site}: herramientas gratuitas ofrecidas tal cual, usadas bajo su propia responsabilidad y solo con fines lícitos.',
  title: 'Términos de uso',
  updated: '8 de diciembre de 2026',
  intro:
    'Estos términos se aplican a {site}, al sitio web tools.jgb.solutions y a la aplicación {site}, gestionados por {company}. Al usarlos, usted acepta estos términos.',
  shortVersion: {
    title: 'En resumen',
    b1: '{site} es gratuito y se ofrece {asIs}. Usted lo usa bajo su propia responsabilidad.',
    b1Strong: 'tal cual',
    b2: '{strong} y de lo que haga con sus resultados. {company} no es responsable de lo que los usuarios decidan hacer con ellas.',
    b2Strong: 'Usted es responsable de cómo usa las herramientas',
    b3: 'Le pedimos que use las herramientas con buenos fines: para ayudarse a sí mismo y a los demás, nunca para perjudicar a nadie y nunca para nada ilegal.',
  },
  service: {
    title: 'El servicio',
    p1: '{site} ofrece herramientas en línea gratuitas. No se necesita una cuenta. Podemos añadir, modificar o retirar herramientas en cualquier momento, y podemos mostrar publicidad para que el servicio siga siendo gratuito.',
  },
  asIs: {
    title: 'Uso bajo su propia responsabilidad',
    p1: 'Las herramientas se ofrecen «tal cual» y «según disponibilidad», sin garantías de ningún tipo, ya sean expresas o implícitas, incluidas las de exactitud, fiabilidad, disponibilidad o idoneidad para un fin determinado. Nos esforzamos por mantenerlas exactas y en funcionamiento, pero no podemos prometer que siempre funcionarán, que estarán libres de errores o que se ajustarán a sus necesidades. Por ejemplo, un sitio que se indica como caído puede estar disponible para otras personas, y una contraseña generada es tan segura como la forma en que la guarde. Compruebe todo lo importante antes de confiar en ello.',
  },
  responsibility: {
    title: 'Usted es responsable de cómo usa las herramientas',
    p1: 'Usted decide cómo usar {site} y es el único responsable de ese uso, de lo que cree o envíe con las herramientas (como códigos QR, mensajes e imágenes descargadas) y de sus consecuencias. {company} no controla, revisa ni aprueba lo que los usuarios hacen con las herramientas, y no es responsable de los actos de ningún usuario.',
    p2: 'Creamos estas herramientas para facilitar las tareas cotidianas y le pedimos que las use de buena fe: respete a los demás, su privacidad y sus bienes, y cumpla la ley del lugar donde vive.',
  },
  acceptableUse: {
    title: 'Lo que no debe hacer',
    lead: 'Usted se compromete a no usar {site}, ni a ayudar a otra persona a usarlo:',
    b1: 'para nada ilegal, delictivo o fraudulento;',
    b2: 'para acosar, amenazar, suplantar la identidad de alguien, enviar spam o estafar a nadie, ni para enviar mensajes que las personas no aceptaron recibir;',
    b3: 'para invadir la privacidad de alguien o recopilar información sobre personas sin su consentimiento;',
    b4: 'para atacar, sobrecargar o sondear sitios web o redes (por ejemplo, con {isItDown} o {linkPreview});',
    b5: 'para eludir los límites de uso, o saturar el sitio web o su API con solicitudes automatizadas;',
    b6: 'para acceder sin autorización al servicio, interrumpirlo o aplicarle ingeniería inversa.',
    p1: 'Podemos bloquear o limitar el acceso de quien incumpla estas reglas, sin previo aviso, y podemos denunciar la actividad ilegal ante las autoridades. Si ve que se hace un mal uso de las herramientas, le rogamos que nos lo comunique en {email}.',
    misuseSubject: 'Denuncia de uso indebido',
  },
  content: {
    title: 'Derechos de otras personas',
    p1: 'Las miniaturas de videos y publicaciones pertenecen a sus propietarios: descárguelas para uso personal y obtenga permiso antes de reutilizar las imágenes de otra persona. Lo mismo vale para cualquier contenido que introduzca en una herramienta.',
  },
  thirdParties: {
    title: 'Otros servicios',
    p1: 'Algunas herramientas abren o cargan otros servicios, como WhatsApp, Telegram, Signal, Viber, su aplicación de SMS y YouTube. No los controlamos, no somos responsables de ellos y se aplican sus propios términos.',
  },
  liability: {
    title: 'Limitación de responsabilidad',
    p1: 'En la máxima medida que permita la ley, {company} y las personas que están detrás de ella no son responsables de ninguna pérdida o daño de ningún tipo (directo, indirecto, incidental o consecuente, incluida la pérdida de datos, beneficios o negocio) que resulte de usar {site}, de no poder usarlo o de hacer un mal uso de él, de confiar en sus resultados o de los actos de cualquier usuario. Si, aun así, se nos declarara responsables, nuestra responsabilidad total se limita a 50 $ CAD.',
    p2: 'Nada en estos términos limita los derechos que usted tiene según las leyes de protección del consumidor a los que no se puede renunciar. Cuando la ley no permita un límite, nuestra responsabilidad se limita en la medida máxima que esta permita.',
  },
  indemnity: {
    title: 'Si su uso da lugar a una reclamación',
    p1: 'Si alguien presenta una reclamación contra {company} por cómo usó {site}, por lo que creó o envió con él, o porque incumplió estos términos o la ley, usted acepta cubrir los costes y pérdidas resultantes, incluidos los honorarios legales razonables.',
  },
  privacy: {
    title: 'Privacidad',
    p1: 'Nuestra {privacyLink} explica qué guardamos y por qué.',
    linkText: 'política de privacidad',
  },
  changes: {
    title: 'Cambios y ley aplicable',
    p1: 'Podemos actualizar estos términos; la fecha de arriba indica la versión más reciente. Estos términos se rigen por las leyes aplicables en {country}.',
  },
  contact: {
    title: 'Contacto',
    p1: 'Preguntas sobre estos términos: {email}.',
    subject: 'Términos de uso',
  },
}

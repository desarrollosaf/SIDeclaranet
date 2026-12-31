// Contenido de la guía paso a paso: temas, pasos y el recuadro que se señala en cada captura.

/** Capturas de assets/acceso/guia y su proporción alto/ancho. */
export const CAPTURAS = {
  acceso: 0.5692,
  registro: 0.5692,
  olvide: 0.5692,
  'olvide-ok': 0.5692,
  restablecer: 0.5692,
  solicitud: 0.5692,
  'solicitud-ok': 0.5692,
  inicio: 0.3657,
  datos: 0.6293,
  lista: 0.5121,
  enviar: 0.395,
  ok: 0.6293,
  enviada: 0.3657,
  acl: 0.6293,
} as const;

export type Captura = keyof typeof CAPTURAS;

export interface Paso {
  titulo: string;
  /** Contenido constante con <b>; se pinta con innerHTML (Angular lo sanea). */
  texto: string;
  captura: Captura;
  /** Recuadro señalado, en fracciones de la captura: x, y, ancho, alto. */
  zona: readonly [number, number, number, number];
}

export interface Tema {
  nombre: string;
  pasos: readonly Paso[];
}

export interface Duda {
  pregunta: string;
  respuesta: string;
}

export const TEMAS: readonly Tema[] = [
  {
    nombre: 'Registrarte',
    pasos: [
      {
        titulo: 'Abre el registro',
        texto:
          'En la pantalla de acceso elige <b>Registro de usuarios</b>. Solo pueden registrarse quienes ya están en el padrón de servidores públicos.',
        captura: 'acceso',
        zona: [0.2691, 0.8685, 0.129, 0.0481],
      },
      {
        titulo: 'Escribe tus datos personales',
        texto:
          'CURP, RFC, homoclave, nombre, apellidos y clave ISSEMyM, tal como aparecen en tu recibo de nómina.',
        captura: 'registro',
        zona: [0.0477, 0.1853, 0.4431, 0.5037],
      },
      {
        titulo: 'Elige tu adscripción',
        texto: 'Selecciona tu dependencia, dirección y departamento.',
        captura: 'registro',
        zona: [0.5269, 0.2437, 0.4077, 0.1995],
      },
      {
        titulo: 'Pon tu correo y contraseña',
        texto: 'Usa un correo personal y una contraseña de al menos 8 caracteres. Confirma ambos.',
        captura: 'registro',
        zona: [0.5269, 0.4622, 0.4077, 0.1995],
      },
      {
        titulo: 'Acepta el aviso y termina',
        texto: 'Lee el aviso de privacidad, marca la casilla y pulsa <b>Registrarme</b>.',
        captura: 'registro',
        zona: [0.0477, 0.713, 0.9046, 0.0622],
      },
    ],
  },
  {
    nombre: 'Entrar',
    pasos: [
      {
        titulo: 'Escribe tu correo y contraseña',
        texto: 'El ícono del ojo muestra la contraseña mientras la escribes.',
        captura: 'acceso',
        zona: [0.5952, 0.2887, 0.2646, 0.1836],
      },
      {
        titulo: 'Pulsa Entrar',
        texto: 'Después de 5 intentos fallidos, el acceso se detiene 15 minutos.',
        captura: 'acceso',
        zona: [0.5952, 0.4993, 0.2646, 0.0676],
      },
      {
        titulo: 'Abre tu declaración',
        texto: 'En la pantalla de inicio pulsa el botón <b>Ir</b> de la declaración pendiente.',
        captura: 'inicio',
        zona: [0.878, 0.655, 0.066, 0.11],
      },
    ],
  },
  {
    nombre: 'Recuperar contraseña',
    pasos: [
      {
        titulo: 'Elige «Olvidé mi contraseña»',
        texto: 'Está debajo del botón Entrar.',
        captura: 'acceso',
        zona: [0.6725, 0.5872, 0.11, 0.0274],
      },
      {
        titulo: 'Escribe tu correo',
        texto: 'Usa el correo con el que inicias sesión y pulsa <b>Solicitar cambio</b>.',
        captura: 'olvide',
        zona: [0.5952, 0.4059, 0.2646, 0.2407],
      },
      {
        titulo: 'Abre el enlace del correo',
        texto:
          'Vence en 60 minutos y solo se puede usar una vez. Si no llega, revisa el correo no deseado.',
        captura: 'olvide-ok',
        zona: [0.5952, 0.4557, 0.2646, 0.0919],
      },
      {
        titulo: 'Escribe la contraseña nueva',
        texto: 'Escríbela dos veces y pulsa <b>Restablecer contraseña</b>.',
        captura: 'restablecer',
        zona: [0.5952, 0.3054, 0.2646, 0.3594],
      },
    ],
  },
  {
    nombre: 'Llenar la declaración',
    pasos: [
      {
        titulo: 'Elige una sección',
        texto:
          'Puedes llenarlas en el orden que quieras. Las que ya capturaste llevan una marca verde.',
        captura: 'datos',
        zona: [0.045, 0.17, 0.2, 0.75],
      },
      {
        titulo: 'Llena los campos',
        texto: 'Los que tienen asterisco son obligatorios. Los de color rosa no se hacen públicos.',
        captura: 'datos',
        zona: [0.27, 0.56, 0.68, 0.27],
      },
      {
        titulo: 'Consulta la ayuda',
        texto: 'El botón <b>Ayuda</b> explica qué escribir en cada campo.',
        captura: 'datos',
        zona: [0.852, 0.127, 0.092, 0.068],
      },
      {
        titulo: 'Agrega tus registros',
        texto:
          'En bienes, vehículos o dependientes pulsa <b>Agregar</b>. Si no tienes nada que declarar, elige <b>Ninguno</b>.',
        captura: 'lista',
        zona: [0.27, 0.385, 0.675, 0.14],
      },
      {
        titulo: 'Pasa a la siguiente sección',
        texto: 'Guarda antes de salir: lo que no se guarda se pierde.',
        captura: 'lista',
        zona: [0.6, 0.735, 0.158, 0.08],
      },
    ],
  },
  {
    nombre: 'Enviarla',
    pasos: [
      {
        titulo: 'Revísala antes',
        texto: 'Pulsa <b>Ver declaración</b> para abrir una vista previa con lo que capturaste.',
        captura: 'enviar',
        zona: [0.055, 0.675, 0.183, 0.085],
      },
      {
        titulo: 'Elige «Enviar declaración»',
        texto: 'Si falta alguna sección, el sistema te dice cuál. Pulsa su nombre para abrirla.',
        captura: 'enviar',
        zona: [0.055, 0.768, 0.183, 0.09],
      },
      {
        titulo: 'Pulsa el botón Enviar',
        texto: 'Aparece cuando todo está completo.',
        captura: 'enviar',
        zona: [0.27, 0.375, 0.122, 0.09],
      },
      {
        titulo: 'Confirma el envío',
        texto: 'Pulsa <b>Aceptar</b>. Después de enviar ya no puedes cambiar la declaración.',
        captura: 'ok',
        zona: [0.495, 0.572, 0.1, 0.068],
      },
      {
        titulo: 'Guarda tu PDF',
        texto: 'En el inicio pulsa <b>Ver PDF</b> y guarda una copia.',
        captura: 'enviada',
        zona: [0.78, 0.665, 0.082, 0.1],
      },
    ],
  },
  {
    nombre: 'Aclaraciones',
    pasos: [
      {
        titulo: 'Abre las aclaraciones',
        texto: 'El botón aparece solo durante el periodo que abre la Contraloría.',
        captura: 'enviada',
        zona: [0.862, 0.665, 0.092, 0.1],
      },
      {
        titulo: 'Escribe la aclaración',
        texto: 'Hazlo en el apartado que corresponda. La declaración original no cambia.',
        captura: 'acl',
        zona: [0.283, 0.425, 0.65, 0.155],
      },
      {
        titulo: 'Guarda y envía',
        texto:
          'Guarda cada apartado y, al final de la página, pulsa <b>Enviar aclaración</b>. Se envía una sola vez.',
        captura: 'acl',
        zona: [0.803, 0.563, 0.13, 0.07],
      },
    ],
  },
  {
    nombre: 'Pedir una copia',
    pasos: [
      {
        titulo: 'Elige «Solicita aquí tu declaración»',
        texto: 'No necesitas iniciar sesión.',
        captura: 'acceso',
        zona: [0.4011, 0.8685, 0.1613, 0.0481],
      },
      {
        titulo: 'Escribe tu correo personal',
        texto: 'Usa el que registraste y pulsa <b>Solicitar enlace</b>.',
        captura: 'solicitud',
        zona: [0.5435, 0.2578, 0.3788, 0.3515],
      },
      {
        titulo: 'Abre el enlace del correo',
        texto: 'Descarga tu PDF. El enlace vence en 7 minutos.',
        captura: 'solicitud-ok',
        zona: [0.5743, 0.363, 0.3172, 0.0919],
      },
    ],
  },
];

export const DUDAS: readonly Duda[] = [
  {
    pregunta: 'No me deja registrarme porque mis datos no coinciden',
    respuesta:
      'Escribe los datos como aparecen en tu recibo de nómina. Si siguen sin coincidir, llama a la Contraloría.',
  },
  {
    pregunta: 'Dice que ya tengo cuenta',
    respuesta: 'Usa «Olvidé mi contraseña» con tu correo personal.',
  },
  {
    pregunta: 'El enlace del correo no es válido',
    respuesta: 'Ya venció o ya se usó. Solicita uno nuevo.',
  },
  {
    pregunta: 'No puedo enviar mi declaración',
    respuesta:
      'Faltan secciones por capturar o todavía no llega la fecha de envío. La pantalla indica cuál es el caso.',
  },
  { pregunta: 'El sistema no acepta mi archivo', respuesta: 'Debe ser PDF y pesar 5 MB o menos.' },
  {
    pregunta: 'Mi sesión se cerró',
    respuesta:
      'Pasaron 2 horas sin actividad o se cerró el navegador. Entra de nuevo; lo guardado sigue ahí.',
  },
  {
    pregunta: 'Mi nombre o RFC está mal',
    respuesta: 'Vienen del padrón. Solicita la corrección a la Contraloría.',
  },
  {
    pregunta: 'No aparece el botón «Aclaraciones»',
    respuesta: 'El periodo no está abierto o ya enviaste tu aclaración.',
  },
];

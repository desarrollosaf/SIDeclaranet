/** Escapa texto para insertarlo en el HTML del correo. */
export function escaparCorreo(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface DatosCorreo {
  /** Nombre del destinatario (va después de «Apreciable:»). */
  nombre: string;
  /** Correo al que se envía (va en el pie, como en el Declaranet anterior). */
  email: string;
  /** Párrafos del cuerpo, en texto plano (se escapan). */
  parrafos: string[];
  boton: { texto: string; url: string };
}

const VINO = '#960048';

/**
 * HTML del correo institucional: mismo contenido que los correos del Declaranet anterior
 * (saludo, aviso de confidencialidad, botón, enlace copiable y pie legal), con estilos en
 * línea para que se vea igual en cualquier cliente de correo.
 */
export function plantillaCorreo(datos: DatosCorreo): string {
  const nombre = escaparCorreo(datos.nombre);
  const email = escaparCorreo(datos.email);
  const url = escaparCorreo(datos.boton.url);
  const texto = escaparCorreo(datos.boton.texto);
  const parrafos = datos.parrafos
    .map(
      (p) =>
        `<p style="margin:0 0 14px;text-align:justify;">${escaparCorreo(p)}</p>`,
    )
    .join('');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f4f4f6;font-family:Arial,Helvetica,sans-serif;color:#333;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f6;padding:24px 0;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fff;border-radius:8px;overflow:hidden;">
<tr><td style="background:${VINO};color:#fff;padding:18px 28px;font-size:18px;font-weight:bold;">DeclaraLegis net</td></tr>
<tr><td style="padding:28px;font-size:14px;line-height:1.55;">
<p style="margin:0 0 14px;">Apreciable: <strong>${nombre}</strong></p>
${parrafos}
<p style="margin:24px 0;text-align:center;"><a href="${url}" style="display:inline-block;background:${VINO};color:#fff;text-decoration:none;padding:12px 26px;border-radius:6px;font-weight:bold;">${texto}</a></p>
<p style="margin:0 0 14px;font-size:12px;color:#666;">Si tiene problemas para hacer clic en el botón «${texto}», copie y pegue la siguiente dirección en su navegador web:<br><a href="${url}" style="color:${VINO};word-break:break-all;">${url}</a></p>
<p style="margin:18px 0 0;font-size:11px;color:#777;text-align:justify;">Has recibido esta notificación porque estás suscrito con la cuenta de correo electrónico <strong>${email}</strong>. La presente comunicación y sus ficheros adjuntos tienen como destinatario/os las persona/as a la/s que va dirigida, por lo que si usted lo recibe por error debe notificarlo al remitente y eliminarlo de su bandeja, no pudiendo utilizarlo, total o parcialmente, para ningún fin. Su contenido puede tener información confidencial o protegida legalmente.</p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}

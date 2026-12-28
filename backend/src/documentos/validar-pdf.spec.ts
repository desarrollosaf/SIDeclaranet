import { BadRequestException } from '@nestjs/common';
import { deflateSync } from 'node:zlib';
import type { ArchivoSubido } from '../common/archivo-subido';
import {
  MENSAJE_PDF_ACTIVO,
  MENSAJE_PDF_INCOMPLETO,
  validarPdf,
} from './validar-pdf';

const archivo = (
  contenido: string,
  size = contenido.length,
): ArchivoSubido => ({
  buffer: Buffer.from(contenido, 'latin1'),
  originalname: 'acuse.pdf',
  mimetype: 'application/pdf',
  size,
});

const flate = (texto: string): string => deflateSync(texto).toString('latin1');
const pdf = (cuerpo: string): ArchivoSubido =>
  archivo(`%PDF-1.7\n${cuerpo}\ntrailer << /Root 1 0 R >>\n%%EOF`);
const stream = (dict: string, datos: string): string =>
  `2 0 obj\n<< ${dict} >>\nstream\n${datos}\nendstream\nendobj`;
const objStm = (datos: string, dict = '/Filter /FlateDecode'): string =>
  stream(`/Type /ObjStm /N 1 /First 4 ${dict}`, datos);
const revisar = (cuerpo: string) => () => validarPdf(pdf(cuerpo), 20);

describe('validarPdf', () => {
  it('acepta bytes que parecen /JS dentro de un stream comprimido', () => {
    const datos = 'x\u009c\u0001 /JS \u0002(\u00ff /Launch ';
    expect(revisar(stream('/Filter /FlateDecode', datos))).not.toThrow();
  });

  it('rechaza nombres escritos con #xx', () => {
    expect(revisar('<< /S /J#53 >>')).toThrow(MENSAJE_PDF_ACTIVO);
    expect(revisar('<< /#4Aava#53cript (x) >>')).toThrow(MENSAJE_PDF_ACTIVO);
  });

  it('revisa los objetos comprimidos (ObjStm)', () => {
    const activo = flate('5 0 << /S /JavaScript /JS (x) >>');
    for (const dict of [
      '/Filter /FlateDecode',
      '/Filter [ /Fl ]',
      '/Filter /Flate#44ecode',
    ]) {
      expect(revisar(objStm(activo, dict))).toThrow(MENSAJE_PDF_ACTIVO);
    }
    expect(revisar(objStm('5 0 << /JS (x) >>', ''))).toThrow(
      MENSAJE_PDF_ACTIVO,
    );
    expect(revisar(objStm(flate('5 0 << /Type /Page >>')))).not.toThrow();
  });

  it.each([
    ['está corrupto', objStm('no es zlib')],
    ['usa otro filtro', objStm('x', '/Filter /LZWDecode')],
    [
      'usa predictor',
      objStm(flate('a'), '/Filter /Fl /DecodeParms << /Predictor 12 >>'),
    ],
    ['se infla demasiado', objStm(flate('a'.repeat(51 * 1024 * 1024)))],
  ])('rechaza un ObjStm que %s', (_caso, cuerpo) => {
    expect(revisar(cuerpo)).toThrow(MENSAJE_PDF_INCOMPLETO);
  });

  it('revisa los objetos en claro escondidos dentro de un stream', () => {
    const oculto = '9 0 obj << /S /JavaScript >> endobj';
    expect(revisar(stream('/Length 40', oculto))).toThrow(MENSAJE_PDF_ACTIVO);
    const anidado = objStm(flate('5 0 << /JS (x) >>'));
    expect(revisar(stream('/Length 90', anidado))).toThrow(MENSAJE_PDF_ACTIVO);
  });

  it.each([
    '(>>stream\n) /S /JavaScript',
    '%>>stream\n/S /JavaScript',
    '>> stream /JS',
  ])('un «stream» falso no esconde nada: %j', (truco) => {
    expect(revisar(`1 0 obj << /A ${truco} >> endobj`)).toThrow(
      MENSAJE_PDF_ACTIVO,
    );
  });

  it('revisa el ObjStm aunque haya una cadena sin cerrar antes', () => {
    const activo = objStm(flate('5 0 << /JS (x) >>'));
    expect(revisar(`(\n${activo}`)).toThrow(MENSAJE_PDF_ACTIVO);
    expect(revisar(activo.replace('>>\nstream\n', '>> %x\nstream\r'))).toThrow(
      MENSAJE_PDF_ACTIVO,
    );
  });

  it('acepta un PDF cifrado, cuyos objetos no se pueden leer', () => {
    expect(revisar(`${objStm('cifrado')}\n<< /Encrypt 3 0 R >>`)).not.toThrow();
  });

  it('revisa los objetos legibles aunque el archivo diga estar cifrado', () => {
    const activo = objStm(flate('5 0 << /JS (x) >>'));
    expect(revisar(`${activo}\n<< /Encrypt 3 0 R >>`)).toThrow(
      MENSAJE_PDF_ACTIVO,
    );
  });

  it('tarda poco con archivos grandes y mañosos', () => {
    const inicio = Date.now();
    for (const pieza of [
      '>>stream\n',
      '(>>stream\n',
      'stream\n',
      '1 ',
      'obj ',
      '/Type/ObjStm>>stream\n',
      // ObjStm válidos y vacíos dentro de una cadena, todos con el mismo final.
      `(/Type/ObjStm/Filter/Fl>>stream\n${flate('')}`,
    ]) {
      const cuerpo = pieza.repeat(Math.ceil((10 * 1024 * 1024) / pieza.length));
      try {
        validarPdf(pdf(cuerpo), 20);
      } catch {
        // Aquí solo importa el tiempo.
      }
    }
    expect(Date.now() - inicio).toBeLessThan(15_000);
  });

  it('acepta un PDF real', () => {
    expect(() =>
      validarPdf(
        archivo('%PDF-1.7\n1 0 obj << /Type /Catalog >>\n%%EOF\n'),
        10,
      ),
    ).not.toThrow();
  });

  it('rechaza un PDF cortado (sin %%EOF) o vacío', () => {
    expect(() => validarPdf(archivo('%PDF-1.7\n1 0 obj'), 10)).toThrow(
      MENSAJE_PDF_INCOMPLETO,
    );
    expect(() => validarPdf(archivo(''), 10)).toThrow(BadRequestException);
  });

  it('rechaza PDFs con JavaScript, acciones de arranque o archivos incrustados', () => {
    for (const activo of [
      '/JavaScript (app.alert(1))',
      '/S /JS (x)',
      '/Launch << /F (cmd.exe) >>',
      '/EmbeddedFile',
    ]) {
      expect(() =>
        validarPdf(archivo(`%PDF-1.7\n<< ${activo} >>\n%%EOF`), 10),
      ).toThrow(MENSAJE_PDF_ACTIVO);
    }
    // «/JSON» o «/JSFoo» no son JavaScript.
    expect(() =>
      validarPdf(archivo('%PDF-1.7\n<< /JSON 1 >>\n%%EOF'), 10),
    ).not.toThrow();
  });

  it('rechaza lo que no empieza como PDF aunque diga .pdf', () => {
    expect(() => validarPdf(archivo('PK\u0003\u0004docx'), 10)).toThrow(
      BadRequestException,
    );
    expect(() => validarPdf(archivo('ÿØÿjpeg'), 10)).toThrow(
      'El archivo debe ser un PDF',
    );
  });

  it('rechaza archivos más grandes que el máximo', () => {
    expect(() => validarPdf(archivo('%PDF-1.7', 11 * 1024 * 1024), 10)).toThrow(
      'El archivo no debe pesar más de 10 MB',
    );
  });
});

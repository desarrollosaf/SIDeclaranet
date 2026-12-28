import { Injectable, Logger } from '@nestjs/common';
import { ocultarCorreos } from '../../common/correos';
import { armarResultados } from './declaraciones-pdn.generado';
import { BdPdnService } from './bd-pdn.service';
import { Contexto, Fila } from './modelo';
import { MODELOS } from './modelos.generado';
import { paginaError } from './pagina-error';
import {
  Coleccion,
  ErrorPhp,
  PhpArray,
  Valor,
  Variables,
  cadena,
  comparar,
  explode,
  igual,
  intval,
  jsonPhp,
} from './php';

/** Respuesta HTTP tal cual la daba Laravel. */
export interface RespuestaPdn {
  estado: number;
  cuerpo: string;
  /** true = text/html (páginas de error de Laravel); si no, application/json. */
  html?: boolean;
}

/** Error que MySQL devolvió a una consulta (QueryException de Laravel). */
function esErrorSql(e: unknown): boolean {
  return typeof e === 'object' && e !== null && 'sqlState' in e;
}

/** Lo que devolvía el controlador cuando un dato de entrada no pasaba la validación. */
const ERROR_INESPERADO: RespuestaPdn = {
  estado: 500,
  cuerpo: '{"code":"500","message":"Error inesperado"}',
};

// Cargos excluidos de la exportación (asesores y secretarios técnicos con alta desde 2024-09-01).
const CARGOS_EXCLUIDOS = [
  'ASESOR',
  'ASESOR A',
  'ASESOR B',
  'ASESOR C',
  'ASESOR D',
  'ASESOR E',
  'SECRETARIO TECNICO',
  'SECRETARIO TECNICO D',
  'ASESOR SECTEC',
];

/** preg_match('/^([0-9]{0,999})$/', $x) (el $ de PCRE acepta un salto de línea final). */
function soloDigitos(x: Valor): boolean {
  return /^[0-9]{0,999}\n?$/.test(entradaComoCadena(x));
}

/** preg_match espera cadena: los arreglos dan advertencia (500 de Laravel). */
function entradaComoCadena(x: Valor): string {
  if (x instanceof PhpArray)
    throw new ErrorPhp('preg_match() expects parameter 2 to be string');
  return cadena(x);
}

/** checkdate($mes, $dia, $anio) con las cadenas que dejó pasar la expresión regular. */
function checkdate(mes: Valor, dia: Valor, anio: Valor): boolean {
  for (const x of [mes, dia, anio]) {
    if (/\s$/.test(cadena(x)))
      throw new ErrorPhp('A non well formed numeric value encountered');
  }
  const m = intval(mes);
  const d = intval(dia);
  const y = intval(anio);
  if (m < 1 || m > 12 || d < 1 || y < 1 || y > 32767) return false;
  const bisiesto = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const dias = [31, bisiesto ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][
    m - 1
  ];
  return d <= dias;
}

/** Fecha de hoy en America/Mexico_City (Carbon::now('America/Mexico_City')->format('Y-m-d')). */
function hoyMexico(ahora: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(ahora);
}

/**
 * Exportación de declaraciones para la Plataforma Digital Nacional (SESNA), idéntica a
 * declaracionesController@index del Declaranet anterior (POST api/declaraciones).
 */
@Injectable()
export class PdnService {
  private readonly logger = new Logger(PdnService.name);

  constructor(private readonly bd: BdPdnService) {}

  /**
   * Respuesta completa como la daba Laravel con el Handler del sistema anterior: avisos de PHP
   * → 500 "Error inesperado 1" (JSON si el cliente lo pide, si no la página HTML de error);
   * errores de SQL → 500 "Error inesperado 2".
   */
  async exportar(
    entrada: (nombre: string) => Valor,
    quiereJson: boolean,
    ahora = new Date(),
  ): Promise<RespuestaPdn> {
    try {
      return await this.declaraciones(entrada, ahora);
    } catch (e) {
      if (esErrorSql(e)) {
        this.logger.error(
          `PDN: error de SQL: ${ocultarCorreos((e as Error).message)}`,
        );
        return {
          estado: 500,
          cuerpo: '{"code":"500","message":"Error inesperado 2"}',
        };
      }
      this.logger.warn(`PDN: ${ocultarCorreos((e as Error).message)}`);
      return quiereJson
        ? {
            estado: 500,
            cuerpo: '{"code":"500","message":"Error inesperado 1"}',
          }
        : { estado: 500, cuerpo: paginaError(500, 'Server Error'), html: true };
    }
  }

  /** entrada(nombre) = $request->input(nombre). Errores de PHP → ErrorPhp (500 de Laravel). */
  async declaraciones(
    entrada: (nombre: string) => Valor,
    ahora = new Date(),
  ): Promise<RespuestaPdn> {
    let limitereg = entrada('limite_registros');
    if (!soloDigitos(limitereg)) return ERROR_INESPERADO;
    limitereg =
      igual(limitereg, null) || igual(limitereg, 0) ? 10 : intval(limitereg);

    const datereg = entrada('fechaCaptura');
    const valores = explode('-', datereg instanceof PhpArray ? '' : datereg);
    if (
      !/^(\d{4})(-)([0-9]{2})(-)([0-9]{2})\n?$/.test(entradaComoCadena(datereg))
    ) {
      return ERROR_INESPERADO;
    }
    if (!(
      valores.tamano === 3 &&
      checkdate(valores.obtener(1), valores.obtener(2), valores.obtener(0))
    )) {
      return ERROR_INESPERADO;
    }

    let page = entrada('pagina');
    if (!soloDigitos(page)) return ERROR_INESPERADO;
    page = igual(page, null) || igual(page, 0) ? 1 : intval(page);

    const now = hoyMexico(ahora);

    const asesores = await this.bd.consulta(
      'mysql2',
      `select \`id\` from \`servidores_publicos\` where \`cargo\` in (${CARGOS_EXCLUIDOS.map(() => '?').join(', ')}) and \`fecha_inicio\` >= ?`,
      [...CARGOS_EXCLUIDOS, '2024-09-01'],
    );
    const ids = asesores.map((f) => f.id);
    const filtroAsesores = ids.length
      ? `\`servidor_publico_id\` not in (${ids.map(() => '?').join(', ')})`
      : '1 = 1';
    const where =
      'where `fecha_envio` >= ? and `estatus_declaracion_id` = ? and `obligado` = ? and `tipo_movimiento_id` != ? and ' +
      filtroAsesores +
      ' and `declaraciones`.`deleted_at` is null';
    const params: Valor[] = [cadena(datereg), 3, 1, 5, ...ids];

    const [conteo] = await this.bd.consulta(
      'mysql',
      `select count(*) as aggregate from \`declaraciones\` ${where}`,
      params,
    );
    const total = Number(conteo.aggregate);
    const ctx = new Contexto(MODELOS, this.bd.consulta);
    let filas: Fila[] = [];
    if (total > 0) {
      filas = await this.bd.consulta(
        'mysql',
        `select * from \`declaraciones\` ${where} order by \`fecha_envio\` asc limit ${limitereg} offset ${Math.max(0, (page - 1) * limitereg)}`,
        params,
      );
    }
    const totalPaginas = Math.max(Math.ceil(total / limitereg), 1);

    const respuesta = (
      hasNextPage: boolean,
      results: PhpArray,
    ): RespuestaPdn => ({
      estado: 200,
      cuerpo: jsonPhp(
        PhpArray.de([
          [
            'pagination',
            PhpArray.de([
              ['pageSize', limitereg],
              ['page', intval(page)],
              ['totalRows', total],
              ['hasNextPage', hasNextPage],
            ]),
          ],
          ['results', results],
        ]),
      ),
    });

    if (comparar(datereg, now) > 0) return respuesta(false, new PhpArray());

    const nextPage = !(page >= totalPaginas);
    if (page > totalPaginas) return respuesta(nextPage, new PhpArray());

    const titles = new Coleccion(filas.map((f) => ctx.nuevo('Declaracion', f)));
    // Se repite desde cero cada vez que falta cargar una relación (ver Contexto.ejecutar).
    const resultados = await ctx.ejecutar(() => {
      const v = new Variables();
      v.escribir('titles', titles);
      v.escribir('temparray', new PhpArray());
      armarResultados(v);
      // array_merge($temparray, $temparrayMod): renumera las llaves.
      const merge = new PhpArray();
      for (const nombre of ['temparray', 'temparrayMod']) {
        const a = v.silencioso(nombre);
        if (a === null) continue;
        if (!(a instanceof PhpArray))
          throw new ErrorPhp(
            'array_merge(): Expected parameter to be an array',
          );
        for (const [k, x] of a.entradas()) {
          if (typeof k === 'number') merge.agregar(x);
          else merge.poner(k, x);
        }
      }
      return merge;
    });
    this.logger.debug(
      `PDN: ${resultados.tamano} declaraciones (página ${page})`,
    );
    return respuesta(nextPage, resultados);
  }
}

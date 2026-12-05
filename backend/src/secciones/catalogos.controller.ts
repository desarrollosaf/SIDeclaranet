import {
  BadRequestException,
  Controller,
  Get,
  Inject,
  Param,
  Query,
} from '@nestjs/common';
import { Autenticado } from '../common/autenticado';
import {
  CatalogoDependiente,
  ItemCatalogo,
  resolverCatalogoDependiente,
} from './catalogos';
import { CATALOGOS_DEPENDIENTES } from './secciones.tokens';

// Catálogos dependientes que la pantalla pide por separado (selects en cascada).
// Solo responde los de la lista blanca CATALOGOS_DEPENDIENTES; cualquier otro nombre es 404.
@Controller('catalogos')
@Autenticado()
export class CatalogosController {
  constructor(
    @Inject(CATALOGOS_DEPENDIENTES)
    private readonly catalogos: CatalogoDependiente[],
  ) {}

  @Get(':nombre')
  listar(
    @Param('nombre') nombre: string,
    @Query('padre') padre?: string,
    // Compatibilidad con el front anterior: /catalogos/municipios?entidad=
    @Query('entidad') entidad?: string,
  ): Promise<ItemCatalogo[]> {
    const catalogo = resolverCatalogoDependiente(this.catalogos, nombre);
    const crudo = padre ?? entidad;
    const padreId =
      crudo !== undefined && /^\d+$/.test(crudo) ? Number(crudo) : NaN;
    if (!Number.isSafeInteger(padreId)) {
      throw new BadRequestException(
        'El parámetro padre es obligatorio y numérico',
      );
    }
    return catalogo.listar(padreId);
  }
}

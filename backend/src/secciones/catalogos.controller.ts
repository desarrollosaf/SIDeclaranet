import { Controller, Get, ParseIntPipe, Query } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Autenticado } from '../common/autenticado';
import { ItemCatalogo, listarCatalogo } from './catalogos';
import { Municipio } from './modelos/catalogos.model';

// Catálogos que la pantalla pide por separado (selects dependientes).
@Controller('catalogos')
@Autenticado()
export class CatalogosController {
  constructor(
    @InjectModel(Municipio, 'declaranet')
    private readonly municipioModel: typeof Municipio,
  ) {}

  @Get('municipios')
  municipios(
    @Query('entidad', ParseIntPipe) entidad: number,
  ): Promise<ItemCatalogo[]> {
    return listarCatalogo(this.municipioModel, 'municipio', 'nombre', {
      entidadId: entidad,
    });
  }
}

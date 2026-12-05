import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiExternaService } from './api-externa.service';
import { TokenServicioGuard } from './token-servicio.guard';

// Mismas rutas que el Declaranet anterior (/api/get_file/..., /api/faltantes/fiscal) para
// que servidores-publicos y SIMCG solo cambien la URL y el token. Sin sesión de usuario:
// solo con el token de servicio (API_SERVICIO_TOKEN).
@Controller()
@UseGuards(TokenServicioGuard)
export class ApiExternaController {
  constructor(private readonly servicio: ApiExternaService) {}

  @Get('get_file/aclaracion/:id')
  archivoAclaracion(@Param('id', ParseIntPipe) id: number) {
    return this.servicio.archivoAclaracion(id);
  }

  @Get('get_file/:id')
  acuseFiscal(@Param('id', ParseIntPipe) id: number) {
    return this.servicio.acuseFiscal(id);
  }

  @Get('faltantes/fiscal')
  faltantesFiscal() {
    return this.servicio.faltantesFiscal();
  }
}

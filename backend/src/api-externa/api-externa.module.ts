import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Aclaracion } from '../database/models/aclaracion.model';
import { DocumentoSatAclaracion } from '../database/models/documento-sat-aclaracion.model';
import { DocumentoSat } from '../database/models/documento-sat.model';
import { ApiExternaController } from './api-externa.controller';
import { ApiExternaService } from './api-externa.service';
import { TokenServicioGuard } from './token-servicio.guard';
import { BdPdnService } from './pdn/bd-pdn.service';
import { OauthService } from './pdn/oauth.service';
import { PdnController } from './pdn/pdn.controller';
import { PdnService } from './pdn/pdn.service';

@Module({
  imports: [
    SequelizeModule.forFeature(
      [DocumentoSat, Aclaracion, DocumentoSatAclaracion],
      'declaranet',
    ),
  ],
  controllers: [ApiExternaController, PdnController],
  providers: [
    ApiExternaService,
    TokenServicioGuard,
    BdPdnService,
    PdnService,
    OauthService,
  ],
})
export class ApiExternaModule {}

import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule, SequelizeModuleOptions } from '@nestjs/sequelize';
import { BcryptModule } from './common/bcrypt/bcrypt.module';
import databaseConfig from './config/database.config';
import authConfig from './config/auth.config';
import archivosConfig from './config/archivos.config';
import modificacionConfig from './config/modificacion.config';
import apiServicioConfig from './config/api-servicio.config';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { RegistroModule } from './registro/registro.module';
import { SolicitudModule } from './solicitud/solicitud.module';
import { DeclaracionModule } from './declaracion/declaracion.module';
import { DocumentosModule } from './documentos/documentos.module';
import { DeclaracionesPdfModule } from './declaraciones-pdf/declaraciones-pdf.module';
import { FiscalModule } from './fiscal/fiscal.module';
import { AclaracionesModule } from './aclaraciones/aclaraciones.module';
import { InteresesModule } from './intereses/intereses.module';
import { ContrasenaModule } from './contrasena/contrasena.module';
import { ApiExternaModule } from './api-externa/api-externa.module';
import { EnvioModule } from './envio/envio.module';
import { SeccionesModule } from './secciones/secciones.module';
import { VistaDeclaracionModule } from './declaracion-vista/vista-declaracion.module';

interface MysqlConnectionConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
}

// Solo para desarrollo local: algunos servidores (MySQL 8 / MariaDB) exigen pedir la llave pública
// del servidor cuando no hay TLS. En producción dejar DB_ALLOW_PUBLIC_KEY_RETRIEVAL vacío.
function dialectOptions(config: ConfigService) {
  return config.get<string>('DB_ALLOW_PUBLIC_KEY_RETRIEVAL') === 'true'
    ? { allowPublicKeyRetrieval: true }
    : {};
}

@Module({
  imports: [
    BcryptModule,
    ConfigModule.forRoot({
      isGlobal: true,
      load: [
        databaseConfig,
        authConfig,
        archivosConfig,
        modificacionConfig,
        apiServicioConfig,
      ],
    }),
    // Conexión principal (default): base cddiputados, solo lectura. Los cambios de
    // esquema van siempre por migraciones; synchronize nunca se activa.
    SequelizeModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService): SequelizeModuleOptions => {
        const db = config.get<MysqlConnectionConfig>('database.main')!;
        return {
          dialect: 'mysql',
          ...db,
          dialectOptions: dialectOptions(config),
          pool: config.get('database.pool'),
          logging: config.get<boolean>('database.logQueries')
            ? console.log
            : false,
          models: [],
          autoLoadModels: true,
          synchronize: false,
        };
      },
    }),
    // Conexión declaranet: base propia de Declaranet.
    SequelizeModule.forRootAsync({
      name: 'declaranet',
      inject: [ConfigService],
      useFactory: (config: ConfigService): SequelizeModuleOptions => {
        const db = config.get<MysqlConnectionConfig>('database.declaranet')!;
        return {
          dialect: 'mysql',
          ...db,
          dialectOptions: dialectOptions(config),
          pool: config.get('database.pool'),
          logging: config.get<boolean>('database.logQueries')
            ? console.log
            : false,
          models: [],
          autoLoadModels: true,
          synchronize: false,
        };
      },
    }),
    HealthModule,
    AuthModule,
    RegistroModule,
    SolicitudModule,
    DeclaracionModule,
    DocumentosModule,
    DeclaracionesPdfModule,
    FiscalModule,
    AclaracionesModule,
    InteresesModule,
    ContrasenaModule,
    ApiExternaModule,
    EnvioModule,
    SeccionesModule,
    VistaDeclaracionModule,
  ],
})
export class AppModule {}

import { Global, Module } from '@nestjs/common';
import { BcryptService } from './bcrypt.service';

// Global: cualquier módulo puede inyectar BcryptService sin importar este módulo.
@Global()
@Module({
  providers: [BcryptService],
  exports: [BcryptService],
})
export class BcryptModule {}

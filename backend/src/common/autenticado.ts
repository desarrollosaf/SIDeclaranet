import { applyDecorators, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrigenPropioGuard } from '../auth/guards/origen-propio.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

// Exige la cabecera propia (CSRF), sesión válida y el rol que indique @Roles(...) en cada ruta.
export const Autenticado = () =>
  applyDecorators(UseGuards(OrigenPropioGuard, JwtAuthGuard, RolesGuard));

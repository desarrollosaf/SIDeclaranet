import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';

const recortar = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** Aclaración u observación de una sección (en la fiscal puede ir vacía si se adjunta PDF). */
export class GuardarAclaracionDto {
  @IsOptional()
  @Transform(recortar)
  @IsString({ message: 'La aclaración debe ser texto' })
  @MaxLength(10000, { message: 'La aclaración es demasiado larga' })
  observaciones?: string;
}

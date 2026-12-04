import { Transform } from 'class-transformer';
import { IsBoolean } from 'class-validator';

// Llega como multipart: "true"/"false" (o "1"/"0") se convierten a booleano.
const aBooleano = ({ value }: { value: unknown }) => {
  if (value === 'true' || value === '1' || value === true) return true;
  if (value === 'false' || value === '0' || value === false) return false;
  return value;
};

/** ¿Está obligado a presentar la declaración fiscal? Si sí, se adjunta el acuse en PDF. */
export class GuardarFiscalDto {
  @Transform(aBooleano)
  @IsBoolean({
    message: 'Indique si está obligado a presentar la declaración fiscal',
  })
  requiereCargarEvidencia!: boolean;
}

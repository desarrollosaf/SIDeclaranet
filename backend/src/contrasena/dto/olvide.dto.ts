import { Transform } from 'class-transformer';
import { IsEmail, MaxLength } from 'class-validator';

export class OlvideDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: 'El correo no es válido' })
  @MaxLength(191)
  email!: string;
}

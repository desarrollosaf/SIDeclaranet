import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CambiarDto } from './cambiar.dto';
import { OlvideDto } from './olvide.dto';
import { RestablecerDto } from './restablecer.dto';

const errores = async (clase: new () => object, datos: object) =>
  (await validate(plainToInstance(clase, datos))).map((e) => e.property);

describe('DTOs de contraseña', () => {
  it('olvide normaliza y valida el correo', async () => {
    const dto = plainToInstance(OlvideDto, { email: ' Ana@Correo.COM ' });
    expect(dto.email).toBe('ana@correo.com');
    expect(await errores(OlvideDto, { email: 'no' })).toEqual(['email']);
  });

  it('restablecer exige 8 caracteres y confirmación igual', async () => {
    expect(
      await errores(RestablecerDto, {
        token: 't',
        password: 'corta',
        confirmarPassword: 'corta',
      }),
    ).toEqual(['password']);
    expect(
      await errores(RestablecerDto, {
        token: 't',
        password: 'nueva1234',
        confirmarPassword: 'otra12345',
      }),
    ).toEqual(['confirmarPassword']);
  });

  it('cambiar exige la contraseña actual', async () => {
    expect(
      await errores(CambiarDto, {
        actual: '',
        password: 'nueva1234',
        confirmarPassword: 'nueva1234',
      }),
    ).toEqual(['actual']);
  });
});

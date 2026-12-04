import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SolicitudDto } from './solicitud.dto';

async function revisar(email: unknown) {
  const dto = plainToInstance(SolicitudDto, { email });
  const lista = await validate(dto);
  return { dto, campos: lista.map((e) => e.property) };
}

describe('SolicitudDto', () => {
  it('acepta el correo y lo normaliza a minúsculas sin espacios', async () => {
    const { dto, campos } = await revisar('  Ana@Correo.COM ');
    expect(campos).toEqual([]);
    expect(dto.email).toBe('ana@correo.com');
  });

  it.each(['no-es-correo', '', 'a@', 123, undefined])(
    'rechaza el correo inválido %p',
    async (valor) => {
      expect((await revisar(valor)).campos).toContain('email');
    },
  );

  it('rechaza un correo de más de 191 caracteres', async () => {
    const largo = `${'a'.repeat(190)}@correo.com`;
    expect((await revisar(largo)).campos).toContain('email');
  });
});

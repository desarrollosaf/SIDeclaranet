import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RegistroDto } from './registro.dto';

const valido = () => ({
  rfc: ' abcd800101 ',
  homoclave: 'xy1',
  curp: 'abcd800101hmcrrs09',
  nombre: ' Ana ',
  primerApellido: 'Lopez',
  segundoApellido: '',
  cveIssemym: '1234567',
  tipoDependencia: 1,
  tipoDireccion: 2,
  tipoDepartamento: 3,
  email: ' Ana@Correo.com ',
  confirmarEmail: 'ana@correo.com',
  password: 'secreto123',
  confirmarPassword: 'secreto123',
  aceptaAviso: true,
});

async function errores(cambios: Record<string, unknown> = {}) {
  const dto = plainToInstance(RegistroDto, { ...valido(), ...cambios });
  const lista = await validate(dto);
  return { dto, campos: lista.map((e) => e.property) };
}

describe('RegistroDto', () => {
  it('acepta datos válidos y normaliza mayúsculas, minúsculas y espacios', async () => {
    const { dto, campos } = await errores();
    expect(campos).toEqual([]);
    expect(dto.rfc).toBe('ABCD800101');
    expect(dto.homoclave).toBe('XY1');
    expect(dto.curp).toBe('ABCD800101HMCRRS09');
    expect(dto.nombre).toBe('Ana');
    expect(dto.email).toBe('ana@correo.com');
  });

  it.each([
    ['rfc', 'ABC800101'],
    ['homoclave', 'AB'],
    ['curp', 'ABCD801301HMCRRS09'],
    ['nombre', '   '],
    ['primerApellido', ''],
    ['cveIssemym', ''],
    ['tipoDependencia', 0],
    ['tipoDireccion', 'x'],
    ['tipoDepartamento', null],
    ['email', 'no-es-correo'],
    ['password', 'corta'],
    ['aceptaAviso', false],
  ])('rechaza %s inválido', async (campo, valor) => {
    const { campos } = await errores({ [campo]: valor });
    expect(campos).toContain(campo);
  });

  it('rechaza confirmaciones que no coinciden', async () => {
    expect(
      (await errores({ confirmarEmail: 'otro@correo.com' })).campos,
    ).toContain('confirmarEmail');
    expect(
      (await errores({ confirmarPassword: 'distinta123' })).campos,
    ).toContain('confirmarPassword');
  });

  it('el segundo apellido es opcional pero limita su largo', async () => {
    expect((await errores({ segundoApellido: undefined })).campos).toEqual([]);
    expect(
      (await errores({ segundoApellido: 'x'.repeat(192) })).campos,
    ).toContain('segundoApellido');
  });
});

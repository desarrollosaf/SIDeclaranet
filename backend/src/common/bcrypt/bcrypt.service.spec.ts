import { BcryptService } from './bcrypt.service';

describe('BcryptService', () => {
  let servicio: BcryptService;

  beforeAll(() => {
    process.env.BCRYPT_WORKERS = '1';
    servicio = new BcryptService();
  });

  afterAll(async () => {
    await servicio.onModuleDestroy();
  });

  it('hashea en un worker y compara correctamente (costo bajo para la prueba)', async () => {
    const hash = await servicio.hash('secreto', 4);
    await expect(servicio.compare('secreto', hash)).resolves.toBe(true);
    await expect(servicio.compare('malo', hash)).resolves.toBe(false);
  });
});

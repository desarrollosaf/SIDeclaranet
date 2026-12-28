import { GeneradorPdfService } from './generador-pdf.service';
import type { PdfService } from './pdf.service';
import type { MotorPdfService } from './motor-pdf.service';

describe('GeneradorPdfService', () => {
  const MOTOR_PREVIO = process.env.PDF_MOTOR;
  const CUPO_PREVIO = process.env.PDF_PDFKIT_SIMULTANEOS;

  afterEach(() => {
    if (MOTOR_PREVIO === undefined) delete process.env.PDF_MOTOR;
    else process.env.PDF_MOTOR = MOTOR_PREVIO;
    if (CUPO_PREVIO === undefined) delete process.env.PDF_PDFKIT_SIMULTANEOS;
    else process.env.PDF_PDFKIT_SIMULTANEOS = CUPO_PREVIO;
  });

  it('por defecto usa Chromium, no pdfkit', async () => {
    delete process.env.PDF_MOTOR;
    const chromium = {
      generar: jest.fn().mockResolvedValue(Buffer.from('chromium')),
    };
    const motor = { generar: jest.fn() };
    const gen = new GeneradorPdfService(
      chromium as unknown as PdfService,
      motor as unknown as MotorPdfService,
    );
    const buf = await gen.generar('<html></html>', {} as never);
    expect(buf.toString()).toBe('chromium');
    expect(motor.generar).not.toHaveBeenCalled();
    expect(gen.motorActivo()).toBe('chromium');
  });

  it('con PDF_MOTOR=pdfkit encola y nunca supera el cupo (no rechaza)', async () => {
    process.env.PDF_MOTOR = 'pdfkit';
    process.env.PDF_PDFKIT_SIMULTANEOS = '2';

    let activos = 0;
    let pico = 0;
    const motor = {
      generar: jest.fn().mockImplementation(async () => {
        activos++;
        pico = Math.max(pico, activos);
        await new Promise((r) => setTimeout(r, 10));
        activos--;
        return Buffer.from('pdfkit');
      }),
    };
    const chromium = { generar: jest.fn() };
    const gen = new GeneradorPdfService(
      chromium as unknown as PdfService,
      motor as unknown as MotorPdfService,
    );

    const resultados = await Promise.all(
      Array.from({ length: 20 }, () =>
        gen.generar('<html></html>', {} as never),
      ),
    );

    expect(resultados).toHaveLength(20);
    expect(resultados.every((b) => b.toString() === 'pdfkit')).toBe(true);
    expect(pico).toBeLessThanOrEqual(2);
    expect(motor.generar).toHaveBeenCalledTimes(20);
    expect(chromium.generar).not.toHaveBeenCalled();
    expect(gen.enEsperaPdfkit()).toBe(0);
  });

  it('pasa a pdfkit la imagen del encabezado que toca a la declaración', async () => {
    process.env.PDF_MOTOR = 'pdfkit';
    const motor = { generar: jest.fn().mockResolvedValue(Buffer.from('ok')) };
    const gen = new GeneradorPdfService(
      { generar: jest.fn() } as unknown as PdfService,
      motor as unknown as MotorPdfService,
    );
    await gen.generar('<html></html>', {
      formato: 'A4',
      imagenEncabezado: 'data:intereses',
    });
    expect(motor.generar).toHaveBeenCalledWith(
      '<html></html>',
      'data:intereses',
    );
  });

  it('si pdfkit falla, recae en Chromium', async () => {
    process.env.PDF_MOTOR = 'pdfkit';
    const motor = {
      generar: jest.fn().mockRejectedValue(new Error('falla pdfkit')),
    };
    const chromium = {
      generar: jest.fn().mockResolvedValue(Buffer.from('respaldo')),
    };
    const gen = new GeneradorPdfService(
      chromium as unknown as PdfService,
      motor as unknown as MotorPdfService,
    );
    const buf = await gen.generar('<html></html>', {} as never);
    expect(buf.toString()).toBe('respaldo');
    expect(motor.generar).toHaveBeenCalledTimes(1);
    expect(chromium.generar).toHaveBeenCalledTimes(1);
  });
});

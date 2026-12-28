import { BIENES_MUEBLES } from './bienes-muebles';
import { CLIENTES_PRINCIPALES } from './clientes-principales';
import { UMA } from './uma';

const monto = (texto: string) => Number(/\$([\d,.]+)/.exec(texto)![1].replace(/,/g, ''));

describe('montos de la UMA', () => {
  it('los límites son 250 y 1200 veces el valor diario', () => {
    expect(monto(UMA.por250)).toBeCloseTo(monto(UMA.diario) * 250, 2);
    expect(monto(UMA.por1200)).toBeCloseTo(monto(UMA.diario) * 1200, 2);
  });

  it('las secciones muestran los montos vigentes y ninguno anterior', () => {
    const clientes = JSON.stringify(CLIENTES_PRINCIPALES);
    expect(clientes.split(`Para ${UMA.anio}, el valor diario es de ${UMA.diario}`)).toHaveLength(3);
    expect(clientes.split(UMA.por250)).toHaveLength(3);
    expect(clientes).not.toMatch(/2023|2024/);
    expect(JSON.stringify(BIENES_MUEBLES)).toContain(UMA.por1200);
  });
});

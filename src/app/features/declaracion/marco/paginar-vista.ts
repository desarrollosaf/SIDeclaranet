/**
 * Reparte la vista web de la declaración (`.hoja`) en hojas A4 numeradas, en el navegador (sin
 * Chromium en el servidor). Va aquí y no dentro del HTML porque la pestaña hereda la CSP, que
 * bloquea los scripts en línea. El contenido se acomoda en columnas CSS del tamaño del área
 * útil de la hoja, así los cortes los hace el navegador con las mismas reglas break-inside de
 * la plantilla y no se pierde nada; cada hoja enseña una columna. Lo que no toca a la hoja
 * queda con visibility:hidden para que buscar o copiar no lo repita. Si algo falla, se queda
 * la hoja continua.
 */
export function paginarVista(doc: Document): void {
  const hoja = doc.querySelector('.hoja');
  const hojas = doc.createElement('div');
  try {
    const enc = hoja!.querySelector('.hoja-enc')!;
    const base = hoja!.querySelector('.contenido')!.cloneNode(true) as HTMLElement;
    base.className = 'flujo';
    base.querySelectorAll('style').forEach((s) => doc.head.appendChild(s));
    const nueva = (flujo: HTMLElement): HTMLElement => {
      const p = doc.createElement('div');
      p.className = 'pagina';
      const c = doc.createElement('div');
      c.className = 'cuerpo';
      const f = doc.createElement('div');
      f.className = 'pie';
      c.appendChild(flujo);
      p.appendChild(enc.cloneNode(true));
      p.appendChild(c);
      p.appendChild(f);
      hojas.appendChild(p);
      return p;
    };
    const primera = nueva(base);
    doc.body.appendChild(hojas);
    const ancho = base.getBoundingClientRect().width;
    const paso = ancho + parseFloat(doc.defaultView!.getComputedStyle(base).columnGap);
    const total = Math.max(1, Math.round((base.scrollWidth + paso - ancho) / paso));
    const x0 = base.getBoundingClientRect().left;
    const rangos = Array.from(base.querySelectorAll('*')).map((el) => {
      const r = Array.from(el.getClientRects());
      if (!r.length) return null;
      return [
        Math.floor((Math.min(...r.map((q) => q.left)) - x0 + 1) / paso),
        Math.floor((Math.max(...r.map((q) => q.right)) - x0 - 1) / paso),
      ];
    });
    const copias = [base];
    for (let i = 1; i < total; i++) copias.push(base.cloneNode(true) as HTMLElement);
    copias.forEach((flujo, n) => {
      const p = n ? nueva(flujo) : primera;
      flujo.style.left = `${-n * paso}px`;
      p.querySelector('.pie')!.textContent = `Página ${n + 1}/${total}`;
      flujo.querySelectorAll<HTMLElement>('*').forEach((el, k) => {
        const r = rangos[k];
        if (r && (n < r[0] || n > r[1])) el.style.visibility = 'hidden';
      });
    });
    hoja!.remove();
  } catch {
    hojas.remove();
  }
}

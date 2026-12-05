import { plantillaCorreo } from './correo-plantilla';

describe('plantillaCorreo', () => {
  it('arma el correo con saludo, botón, enlace y pie', () => {
    const html = plantillaCorreo({
      nombre: 'ANA LÓPEZ',
      email: 'ana@correo.com',
      parrafos: ['Primer párrafo.'],
      boton: { texto: 'Cambio de contraseña', url: 'http://localhost/x?a=1' },
    });
    expect(html).toContain('Apreciable: <strong>ANA LÓPEZ</strong>');
    expect(html).toContain('Primer párrafo.');
    expect(html).toContain('href="http://localhost/x?a=1"');
    expect(html).toContain('<strong>ana@correo.com</strong>');
  });

  it('escapa el texto para que no se inyecte HTML', () => {
    const html = plantillaCorreo({
      nombre: '<script>x</script>',
      email: 'a@b.mx',
      parrafos: ['"uno" & <b>dos</b>'],
      boton: { texto: 'Ver', url: 'http://h/"><img>' },
    });
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('&quot;uno&quot; &amp; &lt;b&gt;dos&lt;/b&gt;');
    expect(html).not.toContain('"><img>');
  });
});

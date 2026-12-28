import { contentTypeDe, respuestaPdf } from './respuestas';

describe('respuestas', () => {
  it('respuestaPdf es inline por omisión y adjunto si se pide', () => {
    const r = respuestaPdf(Buffer.from('%PDF'), 'Oficio.pdf');
    expect(r.getHeaders().type).toBe('application/pdf');
    expect(r.getHeaders().disposition).toMatch(/^inline;/);
    const adjunto = respuestaPdf(Buffer.from('x'), 'a.pdf', false);
    expect(adjunto.getHeaders().disposition).toMatch(/^attachment;/);
  });

  it('contentTypeDe reconoce imágenes y Word, nunca HTML ni SVG', () => {
    expect(contentTypeDe('a.JPG')).toBe('image/jpeg');
    expect(contentTypeDe('a.jpeg')).toBe('image/jpeg');
    expect(contentTypeDe('a.png')).toBe('image/png');
    expect(contentTypeDe('a.gif')).toBe('image/gif');
    expect(contentTypeDe('a.webp')).toBe('image/webp');
    expect(contentTypeDe('a.doc')).toBe('application/msword');
    expect(contentTypeDe('a.docx')).toContain('wordprocessingml');
    for (const nombre of ['a.html', 'a.htm', 'a.svg', 'sin-extension']) {
      expect(contentTypeDe(nombre)).toBe('application/octet-stream');
    }
  });
});

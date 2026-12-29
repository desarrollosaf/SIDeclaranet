import { Injectable, NotFoundException, StreamableFile } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createReadStream } from 'fs';
import { mkdir, open, stat, unlink, writeFile } from 'fs/promises';
import * as path from 'path';
import { contentTypeDe, dispositionDe } from './respuestas';

@Injectable()
export class ArchivosService {
  constructor(private readonly config: ConfigService) {}

  get directorio(): string {
    return this.config.get<string>('archivos.dir') ?? '/app/uploads';
  }

  /** Ruta absoluta de un archivo guardado; null si se sale de ARCHIVOS_DIR. */
  resolverRuta(ruta: string): string | null {
    const base = path.resolve(this.directorio);
    const completa = path.resolve(base, ruta);
    const relativa = path.relative(base, completa);
    if (
      relativa === '' ||
      relativa.startsWith('..') ||
      path.isAbsolute(relativa)
    ) {
      return null;
    }
    return completa;
  }

  async existe(ruta: string | null | undefined): Promise<boolean> {
    if (!ruta) return false;
    const completa = this.resolverRuta(ruta);
    if (!completa) return false;
    try {
      return (await stat(completa)).isFile();
    } catch {
      return false;
    }
  }

  /** Primeros `bytes` del archivo; null si no existe o la ruta no es válida. */
  async cabecera(
    ruta: string | null | undefined,
    bytes = 8,
  ): Promise<Buffer | null> {
    const completa = ruta ? this.resolverRuta(ruta) : null;
    if (!completa || !(await this.existe(ruta))) return null;
    const archivo = await open(completa, 'r');
    try {
      const buffer = Buffer.alloc(bytes);
      const { bytesRead } = await archivo.read(buffer, 0, bytes, 0);
      return buffer.subarray(0, bytesRead);
    } finally {
      await archivo.close();
    }
  }

  /** Guarda un buffer en `<ARCHIVOS_DIR>/<subcarpeta>/<nombre>`; devuelve la ruta relativa. */
  async guardar(
    subcarpeta: string,
    nombre: string,
    buffer: Buffer,
  ): Promise<string> {
    const relativa = `${subcarpeta}/${nombre}`;
    const completa = this.resolverRuta(relativa);
    if (!completa) throw new Error('Ruta de archivo no válida');
    await mkdir(path.dirname(completa), { recursive: true });
    await writeFile(completa, buffer);
    return relativa;
  }

  /** Borra un archivo guardado; ignora si no existe o la ruta no es válida. */
  async eliminar(ruta: string): Promise<void> {
    const completa = this.resolverRuta(ruta);
    if (completa) await unlink(completa).catch(() => undefined);
  }

  async descargar(
    ruta: string | null | undefined,
    disposicion: 'attachment' | 'inline' = 'attachment',
    como?: { tipo: string; nombre: string },
  ): Promise<StreamableFile> {
    const completa = ruta ? this.resolverRuta(ruta) : null;
    if (!completa || !(await this.existe(ruta))) {
      throw new NotFoundException('Archivo no encontrado');
    }
    const nombre = como?.nombre ?? path.basename(completa);
    return new StreamableFile(createReadStream(completa), {
      type: como?.tipo ?? contentTypeDe(nombre),
      disposition: dispositionDe(nombre, disposicion),
    });
  }
}

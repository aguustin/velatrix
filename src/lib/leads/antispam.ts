import { LIMITES } from './schema';

export const CAMPO_HONEYPOT = 'website';
export const CAMPO_TIEMPO = 'ts';
export const TIEMPO_MINIMO_MS = 3000;
export const TAMANO_MAXIMO_BYTES = 10 * 1024;

/** El honeypot es un campo invisible: si tiene contenido, lo completó un bot. */
export const esHoneypotActivado = (datos: Record<string, unknown>) =>
  typeof datos[CAMPO_HONEYPOT] === 'string' && (datos[CAMPO_HONEYPOT] as string).trim() !== '';

/**
 * Tiempo mínimo entre la carga del formulario y el envío.
 * Señal complementaria (el valor lo envía el cliente), no una barrera fuerte.
 */
export function esEnvioDemasiadoRapido(datos: Record<string, unknown>, ahora = Date.now()) {
  const ts = Number(datos[CAMPO_TIEMPO]);
  if (!Number.isFinite(ts) || ts <= 0) return true;
  if (ts > ahora + 60_000) return true; // marca de tiempo en el futuro
  return ahora - ts < TIEMPO_MINIMO_MS;
}

const URL_REGEX = /\b(?:https?:\/\/|www\.)\S+/gi;
// Caracteres de control salvo tabulación y saltos de línea.
const CONTROL_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

export function revisarContenido(mensaje: string | undefined): string | null {
  if (!mensaje) return null;
  if (CONTROL_REGEX.test(mensaje)) return 'El mensaje contiene caracteres no permitidos.';
  if ((mensaje.match(URL_REGEX) ?? []).length > LIMITES.urlsEnMensaje) {
    return `El mensaje admite hasta ${LIMITES.urlsEnMensaje} enlaces.`;
  }
  return null;
}

/**
 * El origen de la solicitud debe ser el propio sitio. En previews de Vercel se
 * acepta el host de la solicitud (cada deploy tiene su propio dominio).
 */
export function esOrigenValido(
  cabeceras: { origin: string | null; referer: string | null; host: string | null },
  hostsPermitidos: string[],
): boolean {
  const fuente = cabeceras.origin ?? cabeceras.referer;
  if (!fuente) return false;
  try {
    const host = new URL(fuente).host;
    return hostsPermitidos.includes(host) || (!!cabeceras.host && host === cabeceras.host);
  } catch {
    return false;
  }
}

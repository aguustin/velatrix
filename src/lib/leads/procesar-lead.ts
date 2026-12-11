import {
  esEnvioDemasiadoRapido,
  esHoneypotActivado,
  esOrigenValido,
  revisarContenido,
  TAMANO_MAXIMO_BYTES,
} from './antispam';
import { verificarCoherencia, type Catalogo } from './coherencia';
import type { Notificador } from './notificador';
import { erroresPorCampo, schemaLead } from './schema';
import { CAMPO_TURNSTILE, type VerificadorTurnstile } from './turnstile';

export interface Dependencias {
  catalogo: () => Promise<Catalogo>;
  notificador: Notificador;
  verificarTurnstile: VerificadorTurnstile;
  hostsPermitidos: string[];
  ahora?: () => number;
  registrar?: (evento: string, detalle?: Record<string, unknown>) => void;
}

export interface Respuesta {
  status: number;
  cuerpo: { ok: true } | { ok: false; error: string; errores?: Record<string, string> };
}

const ok = (): Respuesta => ({ status: 200, cuerpo: { ok: true } });
const fallo = (status: number, error: string, errores?: Record<string, string>): Respuesta => ({
  status,
  cuerpo: { ok: false, error, ...(errores ? { errores } : {}) },
});

const TIPOS_ACEPTADOS = ['application/x-www-form-urlencoded', 'multipart/form-data', 'application/json'];

async function leerDatos(request: Request): Promise<Record<string, unknown> | null> {
  const tipo = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  if (!TIPOS_ACEPTADOS.includes(tipo)) return null;
  const texto = await request.text();
  if (new TextEncoder().encode(texto).length > TAMANO_MAXIMO_BYTES) return null;
  if (tipo === 'application/json') {
    const json = JSON.parse(texto);
    return json && typeof json === 'object' && !Array.isArray(json) ? json : null;
  }
  if (tipo === 'multipart/form-data') {
    const form = await new Request(request.url, {
      method: 'POST',
      headers: { 'content-type': request.headers.get('content-type')! },
      body: texto,
    }).formData();
    return Object.fromEntries([...form.entries()].map(([k, v]) => [k, typeof v === 'string' ? v : '']));
  }
  return Object.fromEntries(new URLSearchParams(texto));
}

/** Orquesta la validación y el envío de un lead. Independiente de Astro para poder testearlo. */
export async function procesarLead(request: Request, ip: string | null, deps: Dependencias): Promise<Respuesta> {
  const registrar = deps.registrar ?? (() => {});
  const ahora = deps.ahora?.() ?? Date.now();

  // 1. Método
  if (request.method !== 'POST') return fallo(405, 'metodo-no-permitido');

  // 2. Origen
  const cabeceras = {
    origin: request.headers.get('origin'),
    referer: request.headers.get('referer'),
    host: request.headers.get('host'),
  };
  if (!esOrigenValido(cabeceras, deps.hostsPermitidos)) {
    registrar('origen-invalido', cabeceras);
    return fallo(403, 'origen-invalido');
  }

  // 3. Formato y tamaño
  let datos: Record<string, unknown> | null;
  try {
    datos = await leerDatos(request);
  } catch {
    datos = null;
  }
  if (!datos) return fallo(400, 'solicitud-invalida');

  // 4. Honeypot: respuesta de éxito silenciosa, sin procesar.
  if (esHoneypotActivado(datos)) {
    registrar('honeypot');
    return ok();
  }

  // 5. Tiempo mínimo
  if (esEnvioDemasiadoRapido(datos, ahora)) {
    registrar('envio-rapido');
    return fallo(400, 'verificacion', { general: 'Esperá unos segundos antes de enviar el formulario.' });
  }

  // 6. Validación de campos
  const resultado = schemaLead.safeParse(datos);
  if (!resultado.success) return fallo(400, 'validacion', erroresPorCampo(resultado.error));
  const lead = resultado.data;

  // 7. Contenido del mensaje
  const errorContenido = revisarContenido(lead.mensaje);
  if (errorContenido) return fallo(400, 'validacion', { mensaje: errorContenido });

  // 8. Turnstile (server-side)
  const token = typeof datos[CAMPO_TURNSTILE] === 'string' ? (datos[CAMPO_TURNSTILE] as string) : '';
  const turnstile = await deps.verificarTurnstile(token, ip);
  if (!turnstile.ok) {
    registrar('turnstile-rechazado', { motivo: turnstile.motivo });
    return fallo(403, 'verificacion');
  }

  // 9. Coherencia con el contenido publicado
  const catalogo = await deps.catalogo();
  const incoherencias = verificarCoherencia(lead, catalogo);
  if (Object.keys(incoherencias).length) return fallo(400, 'validacion', incoherencias);

  // 10. Notificación
  const producto = catalogo.productos.find((p) => p.slug === lead.producto);
  try {
    await deps.notificador.enviar({
      ...lead,
      servicioTitulo: catalogo.servicios.find((s) => s.slug === lead.servicio)?.titulo,
      productoNombre: producto?.nombre,
      planNombre: producto?.planes.find((p) => p.id === lead.plan)?.nombre,
      recibido: new Date(ahora),
    });
  } catch (e) {
    registrar('error-notificacion', { error: e instanceof Error ? e.message : String(e) });
    return fallo(500, 'error-servidor');
  }

  registrar('lead-enviado', { tipo: lead.tipo });
  return ok();
}

import type { APIRoute } from 'astro';
import {
  LEAD_FROM_EMAIL,
  LEAD_TO_EMAIL,
  RESEND_API_KEY,
  TURNSTILE_SECRET_KEY,
} from 'astro:env/server';
import { getServicios } from '@/lib/contenido/consultas';
import { getProductosPublicos } from '@/lib/productos/consultas';
import { notificadorConsola } from '@/lib/leads/notificador';
import { crearNotificadorResend } from '@/lib/leads/notificador-resend';
import { procesarLead, type Dependencias } from '@/lib/leads/procesar-lead';
import { crearVerificadorTurnstile } from '@/lib/leads/turnstile';

// Única ruta serverless del sitio.
export const prerender = false;

const json = (status: number, cuerpo: unknown) =>
  new Response(JSON.stringify(cuerpo), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

function dependencias(site: URL | undefined): Dependencias | null {
  const configurado = TURNSTILE_SECRET_KEY && RESEND_API_KEY && LEAD_TO_EMAIL && LEAD_FROM_EMAIL;

  // En producción todas las variables son obligatorias.
  if (!configurado && !import.meta.env.DEV) return null;

  const hosts = site ? [site.host, `www.${site.host}`] : [];
  return {
    hostsPermitidos: hosts,
    catalogo: async () => ({
      servicios: (await getServicios('es')).map((s) => ({ slug: s.slug, titulo: s.titulo })),
      productos: (await getProductosPublicos('es')).map((p) => ({
        slug: p.slug,
        nombre: p.nombre,
        estado: p.estado,
        planes: p.planes.map((pl) => ({ id: pl.id, nombre: pl.nombre })),
      })),
    }),
    // En desarrollo sin claves: Turnstile se omite y el lead se imprime en consola.
    verificarTurnstile: TURNSTILE_SECRET_KEY
      ? crearVerificadorTurnstile({ secreto: TURNSTILE_SECRET_KEY })
      : async () => ({ ok: true }),
    notificador:
      RESEND_API_KEY && LEAD_TO_EMAIL && LEAD_FROM_EMAIL
        ? crearNotificadorResend({ apiKey: RESEND_API_KEY, desde: LEAD_FROM_EMAIL, para: LEAD_TO_EMAIL })
        : notificadorConsola,
    registrar: (evento, detalle) => {
      if (evento !== 'lead-enviado') console.warn(`[lead] ${evento}`, detalle ?? '');
    },
  };
}

export const POST: APIRoute = async ({ request, clientAddress, site }) => {
  const deps = dependencias(site);
  if (!deps) {
    console.error('[lead] Faltan variables de entorno: TURNSTILE_SECRET_KEY, RESEND_API_KEY, LEAD_TO_EMAIL, LEAD_FROM_EMAIL');
    return json(500, { ok: false, error: 'error-servidor' });
  }
  let ip: string | null = null;
  try {
    ip = clientAddress;
  } catch {
    ip = null;
  }
  const { status, cuerpo } = await procesarLead(request, ip, deps);
  return json(status, cuerpo);
};

export const ALL: APIRoute = () => json(405, { ok: false, error: 'metodo-no-permitido' });

import type { LeadValidado } from './schema';

export interface LeadEnriquecido extends LeadValidado {
  servicioTitulo?: string;
  productoNombre?: string;
  planNombre?: string;
  recibido: Date;
}

/**
 * Punto de extensión para el destino de los leads.
 * Hoy: email (Resend). Futuro: CRM u otros destinos, sin cambiar el formulario.
 */
export interface Notificador {
  enviar(lead: LeadEnriquecido): Promise<void>;
}

const ETIQUETAS_TIPO: Record<LeadValidado['tipo'], string> = {
  general: 'Consulta general',
  servicio: 'Solicitud de servicio',
  demo: 'Solicitud de demostración',
  'lista-espera': 'Lista de espera',
  comercial: 'Consulta comercial',
};

export function asuntoLead(lead: LeadEnriquecido): string {
  const contexto = lead.productoNombre ?? lead.servicioTitulo;
  return `[VELATRIX] ${ETIQUETAS_TIPO[lead.tipo]}${contexto ? ` · ${contexto}` : ''} — ${lead.nombre}`;
}

function filas(lead: LeadEnriquecido): [string, string][] {
  const f: [string, string | undefined][] = [
    ['Tipo', ETIQUETAS_TIPO[lead.tipo]],
    ['Servicio', lead.servicioTitulo],
    ['Producto', lead.productoNombre],
    ['Plan', lead.planNombre],
    ['Nombre', lead.nombre],
    ['Email', lead.email],
    ['Empresa', lead.empresa],
    ['Teléfono', lead.telefono],
    ['Recibido', lead.recibido.toISOString()],
  ];
  return f.filter((x): x is [string, string] => !!x[1]);
}

export const escaparHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function textoLead(lead: LeadEnriquecido): string {
  const cuerpo = filas(lead).map(([k, v]) => `${k}: ${v}`).join('\n');
  return lead.mensaje ? `${cuerpo}\n\nMensaje:\n${lead.mensaje}` : cuerpo;
}

export function htmlLead(lead: LeadEnriquecido): string {
  const tabla = filas(lead)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 16px 6px 0;color:#6b7280;vertical-align:top">${escaparHtml(k)}</td><td style="padding:6px 0;color:#111827">${escaparHtml(v)}</td></tr>`,
    )
    .join('');
  const mensaje = lead.mensaje
    ? `<p style="margin:24px 0 8px;color:#6b7280">Mensaje</p><p style="margin:0;white-space:pre-wrap;color:#111827">${escaparHtml(lead.mensaje)}</p>`
    : '';
  return `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5"><h2 style="margin:0 0 16px;font-size:18px">${escaparHtml(asuntoLead(lead))}</h2><table>${tabla}</table>${mensaje}</div>`;
}

/** Notificador de desarrollo: escribe el lead en la consola del servidor. */
export const notificadorConsola: Notificador = {
  async enviar(lead) {
    console.info(`\n[lead] ${asuntoLead(lead)}\n${textoLead(lead)}\n`);
  },
};

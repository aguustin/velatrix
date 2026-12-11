import { describe, expect, it, vi } from 'vitest';
import { procesarLead, type Dependencias } from '@/lib/leads/procesar-lead';
import { crearVerificadorTurnstile } from '@/lib/leads/turnstile';
import { escaparHtml, htmlLead } from '@/lib/leads/notificador';
import type { Catalogo } from '@/lib/leads/coherencia';

const AHORA = 1_800_000_000_000;

const catalogo: Catalogo = {
  servicios: [{ slug: 'automatizacion', titulo: 'Automatización' }],
  productos: [
    { slug: 'disponible', nombre: 'Disponible', estado: 'disponible', planes: [{ id: 'pro', nombre: 'Pro' }] },
    { slug: 'futuro', nombre: 'Futuro', estado: 'en-desarrollo', planes: [] },
  ],
};

function deps(extra: Partial<Dependencias> = {}) {
  const enviar = vi.fn(async () => {});
  const d: Dependencias = {
    catalogo: async () => catalogo,
    notificador: { enviar },
    verificarTurnstile: async () => ({ ok: true }),
    hostsPermitidos: ['velatrix.com'],
    ahora: () => AHORA,
    ...extra,
  };
  return { d, enviar };
}

const valido = {
  tipo: 'general',
  nombre: 'Ana Pérez',
  email: 'ana@empresa.com',
  mensaje: 'Quisiera hacer una consulta sobre automatización.',
  consentimiento: 'on',
  ts: String(AHORA - 10_000),
  'cf-turnstile-response': 'token',
};

const solicitud = (datos: Record<string, string>, cabeceras: Record<string, string> = {}) =>
  new Request('https://velatrix.com/api/lead', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', origin: 'https://velatrix.com', ...cabeceras },
    body: new URLSearchParams(datos),
  });

describe('procesarLead', () => {
  it('acepta y notifica un lead válido', async () => {
    const { d, enviar } = deps();
    const r = await procesarLead(solicitud(valido), '1.1.1.1', d);
    expect(r.status).toBe(200);
    expect(enviar).toHaveBeenCalledOnce();
  });

  it('rechaza orígenes externos', async () => {
    const { d, enviar } = deps();
    const r = await procesarLead(solicitud(valido, { origin: 'https://malicioso.com' }), null, d);
    expect(r.status).toBe(403);
    expect(enviar).not.toHaveBeenCalled();
  });

  it('honeypot: responde éxito sin notificar', async () => {
    const { d, enviar } = deps();
    const r = await procesarLead(solicitud({ ...valido, website: 'http://spam' }), null, d);
    expect(r.status).toBe(200);
    expect(enviar).not.toHaveBeenCalled();
  });

  it('rechaza envíos demasiado rápidos', async () => {
    const { d } = deps();
    const r = await procesarLead(solicitud({ ...valido, ts: String(AHORA - 500) }), null, d);
    expect(r.status).toBe(400);
  });

  it('rechaza si Turnstile no verifica', async () => {
    const { d, enviar } = deps({ verificarTurnstile: async () => ({ ok: false }) });
    const r = await procesarLead(solicitud(valido), null, d);
    expect(r.status).toBe(403);
    expect(enviar).not.toHaveBeenCalled();
  });

  it('devuelve errores por campo', async () => {
    const { d } = deps();
    const r = await procesarLead(solicitud({ ...valido, email: 'no-es-email', nombre: '' }), null, d);
    expect(r.status).toBe(400);
    expect(r.cuerpo).toMatchObject({ errores: { email: expect.any(String), nombre: expect.any(String) } });
  });

  it('exige consentimiento', async () => {
    const { d } = deps();
    const { consentimiento, ...sin } = valido;
    const r = await procesarLead(solicitud(sin), null, d);
    expect(r.cuerpo).toMatchObject({ errores: { consentimiento: expect.any(String) } });
  });

  it('rechaza mensajes con demasiados enlaces', async () => {
    const { d } = deps();
    const mensaje = 'Ver https://a.com https://b.com https://c.com por favor';
    const r = await procesarLead(solicitud({ ...valido, mensaje }), null, d);
    expect(r.cuerpo).toMatchObject({ errores: { mensaje: expect.stringMatching(/enlaces/) } });
  });

  it('rechaza consultas comerciales sobre un producto en desarrollo', async () => {
    const { d, enviar } = deps();
    const r = await procesarLead(solicitud({ ...valido, tipo: 'comercial', producto: 'futuro' }), null, d);
    expect(r.status).toBe(400);
    expect(enviar).not.toHaveBeenCalled();
  });

  it('acepta lista de espera de un producto en desarrollo', async () => {
    const { d } = deps();
    const { mensaje, ...sinMensaje } = valido;
    const r = await procesarLead(solicitud({ ...sinMensaje, tipo: 'lista-espera', producto: 'futuro' }), null, d);
    expect(r.status).toBe(200);
  });

  it('rechaza productos inexistentes y planes inválidos', async () => {
    const { d } = deps();
    const r1 = await procesarLead(solicitud({ ...valido, tipo: 'demo', producto: 'no-existe' }), null, d);
    expect(r1.cuerpo).toMatchObject({ errores: { producto: expect.any(String) } });
    const r2 = await procesarLead(solicitud({ ...valido, tipo: 'comercial', producto: 'disponible', plan: 'gold' }), null, d);
    expect(r2.cuerpo).toMatchObject({ errores: { plan: expect.any(String) } });
  });

  it('exige servicio en solicitudes de servicio', async () => {
    const { d } = deps();
    const r = await procesarLead(solicitud({ ...valido, tipo: 'servicio' }), null, d);
    expect(r.cuerpo).toMatchObject({ errores: { servicio: expect.any(String) } });
  });

  it('rechaza cuerpos demasiado grandes', async () => {
    const { d } = deps();
    const r = await procesarLead(solicitud({ ...valido, mensaje: 'x'.repeat(20_000) }), null, d);
    expect(r.status).toBe(400);
  });

  it('devuelve 500 si falla la notificación', async () => {
    const { d } = deps({ notificador: { enviar: async () => Promise.reject(new Error('caída')) } });
    const r = await procesarLead(solicitud(valido), null, d);
    expect(r.status).toBe(500);
  });
});

describe('Turnstile', () => {
  it('envía secreto, token e IP y valida la respuesta', async () => {
    const fetchFalso = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const cuerpo = new URLSearchParams(init?.body as URLSearchParams);
      expect(cuerpo.get('secret')).toBe('s');
      expect(cuerpo.get('remoteip')).toBe('1.2.3.4');
      return new Response(JSON.stringify({ success: true, action: 'lead' }));
    });
    const verificar = crearVerificadorTurnstile({ secreto: 's', fetch: fetchFalso as typeof fetch });
    expect(await verificar('tok', '1.2.3.4')).toEqual({ ok: true });
  });

  it('rechaza tokens ausentes y acciones distintas', async () => {
    const fetchFalso = (async () => new Response(JSON.stringify({ success: true, action: 'otra' }))) as typeof fetch;
    const verificar = crearVerificadorTurnstile({ secreto: 's', fetch: fetchFalso });
    expect((await verificar('', null)).ok).toBe(false);
    expect((await verificar('tok', null)).ok).toBe(false);
  });
});

describe('email de notificación', () => {
  it('escapa el contenido del lead', () => {
    expect(escaparHtml('<script>"x"</script>')).toBe('&lt;script&gt;&quot;x&quot;&lt;/script&gt;');
    const html = htmlLead({ tipo: 'general', nombre: '<b>Ana</b>', email: 'a@b.com', consentimiento: 'on', recibido: new Date(0) } as any);
    expect(html).not.toContain('<b>Ana</b>');
  });
});

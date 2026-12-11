export const CAMPO_TURNSTILE = 'cf-turnstile-response';
export const ACCION_TURNSTILE = 'lead';
const URL_VERIFICACION = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export type VerificadorTurnstile = (token: string, ip: string | null) => Promise<{ ok: boolean; motivo?: string }>;

/** Verificación server-side del token de Cloudflare Turnstile. */
export function crearVerificadorTurnstile(opciones: {
  secreto: string;
  hostnamesPermitidos?: string[];
  fetch?: typeof fetch;
  timeoutMs?: number;
}): VerificadorTurnstile {
  const { secreto, hostnamesPermitidos, timeoutMs = 5000 } = opciones;
  const hacerFetch = opciones.fetch ?? fetch;

  return async (token, ip) => {
    if (!token || token.length > 2048) return { ok: false, motivo: 'token-ausente' };
    const cuerpo = new URLSearchParams({ secret: secreto, response: token });
    if (ip) cuerpo.set('remoteip', ip);
    try {
      const res = await hacerFetch(URL_VERIFICACION, {
        method: 'POST',
        body: cuerpo,
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) return { ok: false, motivo: `http-${res.status}` };
      const datos = (await res.json()) as { success: boolean; hostname?: string; action?: string; 'error-codes'?: string[] };
      if (!datos.success) return { ok: false, motivo: (datos['error-codes'] ?? []).join(',') || 'rechazado' };
      if (datos.action && datos.action !== ACCION_TURNSTILE) return { ok: false, motivo: 'accion-invalida' };
      if (hostnamesPermitidos?.length && datos.hostname && !hostnamesPermitidos.includes(datos.hostname)) {
        return { ok: false, motivo: 'hostname-invalido' };
      }
      return { ok: true };
    } catch {
      return { ok: false, motivo: 'error-verificacion' };
    }
  };
}

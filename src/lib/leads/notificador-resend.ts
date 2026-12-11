import { Resend } from 'resend';
import { asuntoLead, htmlLead, textoLead, type Notificador } from './notificador';

export function crearNotificadorResend(opciones: { apiKey: string; desde: string; para: string }): Notificador {
  const resend = new Resend(opciones.apiKey);
  const destinatarios = opciones.para
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    async enviar(lead) {
      const { error } = await resend.emails.send({
        from: opciones.desde,
        to: destinatarios,
        replyTo: lead.email,
        subject: asuntoLead(lead),
        text: textoLead(lead),
        html: htmlLead(lead),
      });
      if (error) throw new Error(`Resend: ${error.name} — ${error.message}`);
    },
  };
}

/**
 * Formulario de leads: aplica el contexto de la URL (?tipo=&producto=&plan=&servicio=),
 * muestra los campos según el tipo y envía por fetch. El servidor revalida todo.
 */

type Tipo = 'general' | 'servicio' | 'demo' | 'lista-espera' | 'comercial';
const TIPOS: Tipo[] = ['general', 'servicio', 'demo', 'lista-espera', 'comercial'];
const MENSAJE_OBLIGATORIO = new Set<Tipo>(['general', 'servicio', 'comercial']);

declare global {
  interface Window {
    turnstile?: { reset: (el?: Element | string) => void };
  }
}

export function iniciarFormulario() {
  const form = document.querySelector<HTMLFormElement>('[data-lead-form]');
  if (!form) return;

  const $ = <T extends Element>(sel: string) => form.querySelector<T>(sel)!;
  const tipoSel = $<HTMLSelectElement>('select[name="tipo"]');
  const servicioSel = $<HTMLSelectElement>('select[name="servicio"]');
  const productoSel = $<HTMLSelectElement>('select[name="producto"]');
  const planSel = $<HTMLSelectElement>('select[name="plan"]');
  const titulo = $<HTMLElement>('[data-form-titulo]');
  const estado = $<HTMLElement>('[data-form-estado]');
  const enviar = $<HTMLButtonElement>('[data-form-enviar]');
  const contenidoEnviar = enviar.innerHTML;
  const campo = (nombre: string) => $<HTMLElement>(`[data-campo="${nombre}"]`);

  $<HTMLInputElement>('[data-ts]').value = String(Date.now());

  // ── Contexto desde la URL ───────────────────────────────────────────────
  const params = new URLSearchParams(location.search);
  const tipoUrl = params.get('tipo') as Tipo | null;
  if (tipoUrl && TIPOS.includes(tipoUrl)) tipoSel.value = tipoUrl;
  const servicioUrl = params.get('servicio');
  if (servicioUrl && [...servicioSel.options].some((o) => o.value === servicioUrl)) servicioSel.value = servicioUrl;
  const productoUrl = params.get('producto');
  const planUrl = params.get('plan');

  const opcionesProducto = [...productoSel.options].filter((o) => o.value);

  const actualizarPlanes = () => {
    const opcion = productoSel.selectedOptions[0];
    const planes: { id: string; nombre: string }[] = opcion?.dataset.planes ? JSON.parse(opcion.dataset.planes) : [];
    const anterior = planSel.value || planUrl || '';
    planSel.length = 1;
    planes.forEach((p) => planSel.add(new Option(p.nombre, p.id)));
    planSel.value = planes.some((p) => p.id === anterior) ? anterior : '';
    const tipo = tipoSel.value as Tipo;
    campo('plan').hidden = !(planes.length > 0 && (tipo === 'comercial' || tipo === 'demo'));
    if (campo('plan').hidden) planSel.value = '';
  };

  const actualizar = () => {
    const tipo = tipoSel.value as Tipo;
    titulo.textContent = tipoSel.selectedOptions[0]?.textContent ?? '';

    campo('servicio').hidden = tipo !== 'servicio';
    if (tipo !== 'servicio') servicioSel.value = '';

    // Solo productos cuyo estado acepta este tipo de lead.
    const usaProducto = tipo === 'demo' || tipo === 'comercial' || tipo === 'lista-espera';
    const validas = opcionesProducto.filter((o) => (o.dataset.leads ?? '').split(' ').includes(tipo));
    opcionesProducto.forEach((o) => {
      o.hidden = !validas.includes(o);
      o.disabled = !validas.includes(o);
    });
    campo('producto').hidden = !usaProducto || validas.length === 0;
    if (!validas.some((o) => o.value === productoSel.value)) productoSel.value = '';
    $<HTMLOptionElement>('[data-opcion-general]').textContent =
      tipo === 'lista-espera' ? 'Novedades generales de productos' : 'Elegí una opción';

    $<HTMLElement>('[data-mensaje-opcional]').hidden = MENSAJE_OBLIGATORIO.has(tipo);
    actualizarPlanes();
  };

  if (productoUrl && opcionesProducto.some((o) => o.value === productoUrl)) productoSel.value = productoUrl;
  actualizar();
  if (productoUrl) productoSel.value = opcionesProducto.some((o) => o.value === productoUrl && !o.disabled) ? productoUrl : '';
  actualizarPlanes();

  tipoSel.addEventListener('change', actualizar);
  productoSel.addEventListener('change', actualizarPlanes);

  // ── Errores ─────────────────────────────────────────────────────────────
  const limpiarErrores = () => {
    form.querySelectorAll<HTMLElement>('[data-error]').forEach((e) => (e.textContent = ''));
    form.querySelectorAll('[aria-invalid]').forEach((e) => e.removeAttribute('aria-invalid'));
    estado.classList.add('hidden');
    estado.textContent = '';
  };
  const mostrarEstado = (texto: string) => {
    estado.textContent = texto;
    estado.classList.remove('hidden');
  };
  const mostrarErrores = (errores: Record<string, string>) => {
    let primero: HTMLElement | null = null;
    for (const [nombre, mensaje] of Object.entries(errores)) {
      const destino = form.querySelector<HTMLElement>(`[data-error="${nombre}"]`);
      const control = form.querySelector<HTMLElement>(`[name="${nombre}"]`);
      if (destino && control && !control.closest('[hidden]')) {
        destino.textContent = mensaje;
        control.setAttribute('aria-invalid', 'true');
        primero ??= control;
      } else {
        mostrarEstado(mensaje);
      }
    }
    primero?.focus();
  };

  // ── Envío ───────────────────────────────────────────────────────────────
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    limpiarErrores();
    enviar.disabled = true;
    enviar.textContent = form.dataset.enviando ?? '…';

    try {
      const datos = new URLSearchParams();
      new FormData(form).forEach((v, k) => {
        const control = form.querySelector(`[name="${k}"]`);
        if (typeof v === 'string' && !control?.closest('[hidden]')) datos.append(k, v);
      });
      const res = await fetch(form.action, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
        body: datos,
      });
      const cuerpo = await res.json().catch(() => ({ ok: false, error: 'error-servidor' }));

      if (res.ok && cuerpo.ok) {
        location.assign(form.dataset.gracias ?? '/');
        return;
      }
      if (cuerpo.errores) mostrarErrores(cuerpo.errores);
      else if (cuerpo.error === 'verificacion') mostrarEstado(form.dataset.errorVerificacion ?? '');
      else if (res.status >= 500) mostrarEstado(form.dataset.errorServidor ?? '');
      else mostrarEstado(form.dataset.errorGeneral ?? '');
    } catch {
      mostrarEstado(form.dataset.errorServidor ?? '');
    }
    window.turnstile?.reset();
    enviar.disabled = false;
    enviar.innerHTML = contenidoEnviar;
  });
}

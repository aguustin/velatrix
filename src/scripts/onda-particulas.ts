/** Onda de partículas: una "cinta" de puntos que ondula, en verde → teal. */

const VERDE = [0, 230, 118];
const TEAL = [29, 233, 182];

function animar(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const densidad = canvas.dataset.densidad === 'baja' ? 0.6 : 1;
  let ancho = 0;
  let alto = 0;
  let visible = true;
  let rafId = 0;
  const inicio = performance.now();

  const redimensionar = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    ancho = r.width;
    alto = r.height;
    canvas.width = Math.round(ancho * dpr);
    canvas.height = Math.round(alto * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const dibujar = (ms: number) => {
    const t = (ms - inicio) / 1000;
    ctx.clearRect(0, 0, ancho, alto);
    const filas = Math.round(26 * densidad);
    const columnas = Math.round(Math.min(110, Math.max(50, ancho / 12)) * densidad);

    for (let f = 0; f < filas; f++) {
      const rf = f / (filas - 1);
      for (let c = 0; c < columnas; c++) {
        const rc = c / (columnas - 1);
        // La cinta se abre hacia la derecha (efecto de perspectiva).
        const apertura = 0.12 + rc * 0.45;
        const x = -0.05 * ancho + rc * ancho * 1.1;
        const onda =
          Math.sin(rc * Math.PI * 2.2 - t * 0.45 + rf * 0.9) * 0.11 +
          Math.sin(rc * Math.PI * 4.1 + t * 0.3 + rf * 1.7) * 0.03;
        const y = alto * (0.78 - rc * 0.32 + onda + (rf - 0.5) * apertura);

        const borde = Math.sin(Math.PI * rf);
        const entrada = Math.min(1, rc * 2.2);
        const alfa = borde * borde * entrada * (0.18 + 0.62 * rc);
        if (alfa < 0.02) continue;

        const r = Math.round(VERDE[0] + (TEAL[0] - VERDE[0]) * rc);
        const g = Math.round(VERDE[1] + (TEAL[1] - VERDE[1]) * rc);
        const b = Math.round(VERDE[2] + (TEAL[2] - VERDE[2]) * rc);
        ctx.fillStyle = `rgba(${r},${g},${b},${alfa.toFixed(3)})`;
        const tam = 0.5 + rc * 1.1 * borde;
        ctx.fillRect(x, y, tam, tam);
      }
    }
  };

  const bucle = (ms: number) => {
    dibujar(ms);
    if (visible && !reducido) rafId = requestAnimationFrame(bucle);
  };

  redimensionar();
  dibujar(performance.now() + 4000);

  new ResizeObserver(() => {
    redimensionar();
    dibujar(performance.now());
  }).observe(canvas);

  if (reducido) return;

  new IntersectionObserver(([entrada]) => {
    visible = entrada.isIntersecting;
    cancelAnimationFrame(rafId);
    if (visible) rafId = requestAnimationFrame(bucle);
  }).observe(canvas);
}

export function iniciarOndas() {
  document.querySelectorAll<HTMLCanvasElement>('canvas[data-onda-particulas]').forEach((c) => {
    if (c.dataset.iniciado) return;
    c.dataset.iniciado = '1';
    animar(c);
  });
}

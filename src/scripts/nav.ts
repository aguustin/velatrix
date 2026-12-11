/** Header: estado al hacer scroll, menú móvil y mega-menú de productos. */
export function iniciarNavegacion() {
  const header = document.querySelector<HTMLElement>('[data-header]');
  if (!header) return;

  // Fondo del header al hacer scroll
  const actualizarScroll = () => header.toggleAttribute('data-scrolled', window.scrollY > 12);
  actualizarScroll();
  window.addEventListener('scroll', actualizarScroll, { passive: true });

  // Menú móvil
  const botonNav = header.querySelector<HTMLButtonElement>('[data-nav-boton]');
  const panelNav = header.querySelector<HTMLElement>('[data-nav-panel]');
  const setNav = (abierto: boolean) => {
    if (!botonNav || !panelNav) return;
    botonNav.setAttribute('aria-expanded', String(abierto));
    botonNav.setAttribute('aria-label', (abierto ? botonNav.dataset.etiquetaCerrar : botonNav.dataset.etiquetaAbrir) ?? '');
    panelNav.toggleAttribute('data-abierto', abierto);
    header.toggleAttribute('data-scrolled', abierto || window.scrollY > 12);
  };
  botonNav?.addEventListener('click', () => setNav(botonNav.getAttribute('aria-expanded') !== 'true'));

  // Mega-menú: abre con hover (puntero fino) y con clic/teclado
  const mega = header.querySelector<HTMLElement>('[data-mega]');
  const botonMega = mega?.querySelector<HTMLButtonElement>('[data-mega-boton]');
  const panelMega = mega?.querySelector<HTMLElement>('[data-mega-panel]');
  let cierre: number | undefined;
  const setMega = (abierto: boolean) => {
    if (!botonMega || !panelMega) return;
    botonMega.setAttribute('aria-expanded', String(abierto));
    panelMega.toggleAttribute('data-abierto', abierto);
  };
  if (mega && botonMega && panelMega) {
    botonMega.addEventListener('click', () => setMega(botonMega.getAttribute('aria-expanded') !== 'true'));
    if (window.matchMedia('(hover: hover)').matches) {
      mega.addEventListener('mouseenter', () => {
        window.clearTimeout(cierre);
        setMega(true);
      });
      mega.addEventListener('mouseleave', () => {
        cierre = window.setTimeout(() => setMega(false), 160);
      });
    }
    mega.addEventListener('focusout', (e) => {
      if (!mega.contains(e.relatedTarget as Node)) setMega(false);
    });
    document.addEventListener('click', (e) => {
      if (!mega.contains(e.target as Node)) setMega(false);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (botonMega?.getAttribute('aria-expanded') === 'true') {
      setMega(false);
      botonMega.focus();
    }
    if (botonNav?.getAttribute('aria-expanded') === 'true') {
      setNav(false);
      botonNav.focus();
    }
  });
}

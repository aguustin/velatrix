/**
 * Textos institucionales compartidos entre páginas.
 * Son propuestas de redacción para revisar con VELATRIX: sin métricas,
 * clientes ni testimonios.
 */

export const PROCESO = [
  {
    numero: '01',
    titulo: 'Diagnóstico',
    icono: 'scan-search',
    resumen: 'Entendemos tu operación, tus objetivos y tus sistemas antes de proponer una solución.',
    detalle: [
      'Entrevistas con las personas que viven el proceso todos los días.',
      'Relevamiento de sistemas, datos e integraciones existentes.',
      'Identificación de oportunidades priorizadas por impacto y esfuerzo.',
    ],
  },
  {
    numero: '02',
    titulo: 'Diseño',
    icono: 'pen-tool',
    resumen: 'Definimos la solución, el alcance y la arquitectura adecuada al tamaño del desafío.',
    detalle: [
      'Propuesta funcional y técnica clara, con alcance y etapas.',
      'Prototipos para validar la experiencia antes de construir.',
      'Plan de trabajo con entregas parciales y criterios de éxito.',
    ],
  },
  {
    numero: '03',
    titulo: 'Desarrollo',
    icono: 'code-xml',
    resumen: 'Construimos en ciclos cortos, con entregas funcionales y validación continua.',
    detalle: [
      'Avances visibles y demostrables en cada ciclo.',
      'Pruebas automatizadas y revisiones de calidad.',
      'Puesta en producción acompañada y capacitación del equipo.',
    ],
  },
  {
    numero: '04',
    titulo: 'Evolución',
    icono: 'trending-up',
    resumen: 'Acompañamos la operación y mejoramos la solución a medida que tu negocio crece.',
    detalle: [
      'Monitoreo, soporte y mantenimiento.',
      'Mejoras continuas basadas en el uso real.',
      'Nuevas oportunidades a partir de lo construido.',
    ],
  },
] as const;

export const DIFERENCIALES = [
  {
    icono: 'target',
    titulo: 'Foco en el negocio',
    texto: 'Partimos del problema y del resultado esperado, no de la tecnología de moda.',
  },
  {
    icono: 'boxes',
    titulo: 'Tecnología propia',
    texto: 'Además de trabajar a medida, desarrollamos nuestros propios productos SaaS.',
  },
  {
    icono: 'shield-check',
    titulo: 'Calidad y seguridad',
    texto: 'Buenas prácticas de ingeniería, cuidado de los datos y soluciones mantenibles.',
  },
  {
    icono: 'handshake',
    titulo: 'Acompañamiento continuo',
    texto: 'Trabajamos cerca de tu equipo durante todo el proceso y después del lanzamiento.',
  },
] as const;

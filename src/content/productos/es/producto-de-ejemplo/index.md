---
# ─────────────────────────────────────────────────────────────────────────────
# PRODUCTO DE EJEMPLO — BORRADOR
# Solo se ve con `npm run dev` para revisar la plantilla. Nunca se publica
# (borrador: true) y el build de producción verifica que no aparezca.
# Todos los textos y precios son ficticios a propósito.
# ─────────────────────────────────────────────────────────────────────────────
nombre: Producto de ejemplo
tagline: Plantilla de demostración de una página de producto SaaS.
descripcion: Contenido ficticio para revisar el diseño de la página de producto. No es un producto real.
estado: beta
categoria: ejemplo
orden: 10
destacado: true
borrador: true
logo: ./logo.svg
acento: "#1DE9B6"

problema:
  titulo: "[Ejemplo] El problema que resuelve el producto"
  texto: Texto de ejemplo que describe el dolor concreto del público objetivo. Reemplazar por el problema real.
  puntos:
    - Primer síntoma del problema (ejemplo).
    - Segundo síntoma del problema (ejemplo).
    - Tercer síntoma del problema (ejemplo).

funcionalidades:
  - icono: workflow
    titulo: Funcionalidad de ejemplo 1
    texto: Descripción breve de la funcionalidad y del beneficio que genera.
  - icono: bell-ring
    titulo: Funcionalidad de ejemplo 2
    texto: Descripción breve de la funcionalidad y del beneficio que genera.
  - icono: chart-no-axes-combined
    titulo: Funcionalidad de ejemplo 3
    texto: Descripción breve de la funcionalidad y del beneficio que genera.
  - icono: shield-check
    titulo: Funcionalidad de ejemplo 4
    texto: Descripción breve de la funcionalidad y del beneficio que genera.

capturas:
  - src: ./capturas/01.svg
    alt: Captura de ejemplo del panel principal

publico:
  - titulo: Público de ejemplo A
    texto: Quiénes son y por qué el producto les sirve.
  - titulo: Público de ejemplo B
    texto: Quiénes son y por qué el producto les sirve.

moneda: USD
planes:
  - id: inicial
    nombre: Inicial
    descripcion: Plan de ejemplo.
    precio:
      mensual: 10
      anual: 100
    incluye:
      - Característica de ejemplo
      - Característica de ejemplo
  - id: profesional
    nombre: Profesional
    descripcion: Plan de ejemplo.
    destacado: true
    precio:
      mensual: 20
      anual: 200
    incluye:
      - Todo lo del plan Inicial
      - Característica de ejemplo
      - Característica de ejemplo
  - id: empresa
    nombre: Empresa
    descripcion: Plan de ejemplo con precio a consultar.
    precio: consultar
    incluye:
      - Todo lo del plan Profesional
      - Característica de ejemplo

acciones:
  - tipo: acceso-anticipado
  - tipo: consulta-comercial

faq:
  - pregunta: ¿Esta es una pregunta de ejemplo?
    respuesta: Sí. Las preguntas frecuentes se cargan desde el archivo del producto.
---

Este bloque corresponde a la sección **La solución**. Se escribe en Markdown, en el cuerpo del archivo del producto, y explica cómo el producto resuelve el problema planteado.

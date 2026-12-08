# Flores de Bach — Espacio de Calma y Acompañamiento

Aplicación web estática (SPA) inclusiva, 100% local y sin dependencias externas para el estudio, la autoexploración emocional y la práctica clínica con las **38 Flores de Bach** y el **Rescue Remedy**.

## Características principales

- **Catálogo completo y riguroso (38 esencias + Rescue Remedy):** Organizado en los **7 grupos oficiales del Dr. Edward Bach**, con nombre en español y latín, cualidad positiva, pregunta de reflexión y afirmación.
- **Guía emocional y motor de recomendación transparente:** Vocabulario controlado agrupado por los 7 estados emocionales, actualización en tiempo real con explicación de por qué se sugiere cada flor, tope clásico de 7 esencias con ajuste manual y banner diferenciado para *Rescue Remedy* en crisis agudas.
- **Interfaz sanadora e inclusiva (WCAG AA/AAA):**
  - **Panel de Confort Sensorial:** Temas *Cálido*, *Noche Serena* y *Alto Contraste*, tamaño de texto ajustable (100% / 115% / 130%), modo *Lectura Fácil* y *Reducir movimiento*.
  - **Fuentes auto-alojadas** (*Lora* + *Atkinson Hyperlegible* en `assets/fonts/*.woff2`), cero peticiones a CDNs externos.
  - Navegación completa por teclado, modales con trampa de foco, lectura en voz alta opcional (Web Speech en español) y pausa de respiración guiada 4-4-6.
- **Hoja de acompañamiento imprimible / PDF:** Vista `@media print` en tema claro de alto contraste lista para entregar o guardar como PDF.
- **Historial y respaldo privado:** Almacenamiento 100% en `localStorage` con exportación JSON versionada (`schema_version: 1`) e importación con vista previa (combinar sin duplicar o reemplazar).
- **Offline-first:** Incluye `manifest.json` y `sw.js` con rutas relativas (`./`), compatible con Cloudflare Pages y subcarpetas de GitHub Pages.

## Estructura del proyecto

```text
flores-bach/
├── index.html          # Estructura semántica y vistas accesibles
├── style.css           # Design tokens, temas, accesibilidad y @media print
├── flores.json         # Catálogo oficial de 38 esencias, 7 grupos y síntomas
├── manifest.json       # Manifiesto PWA (rutas relativas)
├── sw.js               # Service Worker offline-first
├── alex.md             # Bitácora principal del proyecto
├── assets/fonts/       # Fuentes Lora y Atkinson Hyperlegible (.woff2)
└── js/
    ├── app.js          # Orquestador de interfaz y vistas
    ├── data.js         # Carga del catálogo y símbolos de grupo
    ├── recommender.js  # Motor de recomendación (máx. 7 + Rescue Remedy)
    ├── storage.js      # Persistencia local, migración v0→v1 y respaldos
    └── accessibility.js # Confort sensorial, focus trap, voz y respiración
```

## Cómo probarlo en local

Al usar módulos ES (`type="module"`) y `fetch('./flores.json')`, los navegadores bloquean la carga directa por `file://`. Ábrelo con cualquier servidor estático local:

```bash
python3 -m http.server 8080
```

Luego abre `http://localhost:8080` en tu navegador.

## Despliegue

No requiere paso de build: sube el directorio directamente a **Cloudflare Pages** o **GitHub Pages**.

## Aviso ético

Las Flores de Bach son un sistema de acompañamiento emocional complementario y no reemplazan el diagnóstico ni el tratamiento médico o psicológico profesional.

# Bitácora del Proyecto — Flores de Bach

## Último Realizado
- **Herbario Wabi-Sabi 100% completo — 40 acuarelas botánicas únicas (09/12/2026):**
  - Se generó y optimizó a WebP la última lámina pendiente (`scl` — Escleranto), completando el **100% del herbario**: portada `hero.webp` + las **38 Flores de Bach individuales** + **Remedio de Rescate** (40 archivos `.webp` locales, ~1.3 MB en total).
  - Se simplificó `getFlowerImageUrl` en [js/app.js](file:///home/alexdechile/proyectos/flores-bach/js/app.js) para cargar directamente cada lámina única sin respaldos, se actualizó `sw.js` (`flores-bach-v10`), se sincronizó GitHub y se desplegó en **`https://flores-bach-44f.pages.dev`**.
- **Lote matutino de acuarelas botánicas Wabi-Sabi (09/12/2026):**
  - Se generaron y optimizaron a WebP 13 nuevas láminas individuales (`che`, `hea`, `hol`, `lar`, `mim`, `mus`, `oak`, `olv`, `row`, `swe`, `ver`, `wil`, `wio`), alcanzando **38 de 39 láminas individuales** (+ portada `hero.webp`).
  - Solo resta 1 lámina (`scl` — Escleranto), programada automáticamente para ~11:16 AM.
- **Lote nocturno 1 de acuarelas botánicas Wabi-Sabi (09/12/2026):**
  - Se generaron y optimizaron a WebP 13 nuevas láminas individuales (`asp`, `bee`, `cen`, `cer`, `chb`, `cle`, `cra`, `gen`, `gor`, `rescue`, `roc`, `sta`, `wir`), alcanzando **25 de las 39 láminas individuales** (+ portada `hero.webp`).
  - Quedan 14 láminas pendientes (`che`, `hea`, `hol`, `lar`, `mim`, `mus`, `oak`, `olv`, `row`, `scl`, `swe`, `ver`, `wio`, `wil`), programadas para la siguiente ventana de cuota (~06:16 AM).
- **Puente con neurociencia, Flor del día e intención personal (09/12/2026):**
  - Se enriquecieron los 7 estados emocionales en [flores.json](file:///home/alexdechile/proyectos/flores-bach/flores.json) (y el estado de emergencia) con explicaciones claras desde la neurociencia del sistema nervioso y **micro-prácticas somáticas de 60 segundos** (suspiro fisiológico, etiquetado emocional, orientación sensorial 3-2-1, murmullo vagal, frontera corporal, calor de autocompasión y liberación de mandíbula/hombros), visibles en el Pliego Editorial y en la Guía Emocional.
  - Se agregó el ritual **"Flor para contemplar hoy"** en la portada editorial, el campo **"Intención para estos días"** en la fórmula (persistido en sesiones e impreso en PDF) y se actualizó la **Carta Editorial de Bienvenida** integrando todos estos enfoques.
- **Rediseño editorial "Santuario Wabi-Sabi" con acuarelas botánicas (08/12/2026):**
  - Se reemplazó el diseño de tarjetas genéricas y modales popup por una estética de revista botánica en papel washi (`#F6F2EA`), portada asimétrica a sangre, láminas numeradas (`01`–`38`), **pliego editorial lateral (drawer)** y scrollbars sutiles adaptados a los 3 temas (*Washi*, *Noche Sumi*, *Alto Contraste AAA*).
  - Nombres en español como título principal en toda la app y catálogo ordenado alfabéticamente en español.
  - Se generaron y optimizaron a WebP (`assets/flowers/*.webp`, 412 KB en total) **13 acuarelas botánicas Wabi-Sabi** (`hero` + 12 flores cubriendo los 7 grupos emocionales), con asignación automática por grupo para las 27 láminas individuales restantes mientras se libera la cuota del generador de imágenes.
  - Se añadió una **carta editorial de bienvenida** en primera visita (y botón "¿Cómo usar este espacio?" en portada) explicando con lenguaje cálido el objetivo y uso del herbario, la guía emocional y el panel de confort.
  - Desplegado en Cloudflare Pages: **`https://flores-bach-44f.pages.dev`**.
- **Despliegue inicial en Cloudflare Pages y repositorio GitHub (08/12/2026):**
  - Repositorio público creado y sincronizado en `https://github.com/alexdechile/flores-bach`.
  - Proyecto creado y desplegado en Cloudflare Pages: **`https://flores-bach-44f.pages.dev`** (verificados HTTP 200 en HTML, JSON, CSS, módulos JS y fuentes `.woff2`).
- **Rediseño integral "Jardín de Calma" e inclusividad activa (Fase 1, 2 y 3 completadas):**
  - Se reconstruyó la app en **Vanilla JS modular (ES Modules)** sin dependencias de CDN ni build step, resolviendo todos los bugs bloqueantes de la versión anterior (mezcla rota con Vue CDN, desajuste de IDs, motor de recomendación sin renderizado).
  - Se corrigió y completó [flores.json](file:///home/alexdechile/proyectos/flores-bach/flores.json) con las **38 esencias oficiales del Dr. Bach** (se añadieron *Wild Oat* y *Wild Rose*, se corrigieron *Hornbeam*, *Agrimonia*, *Escleranto*, *Larch* y su clasificación en los **7 grupos oficiales**) + **Rescue Remedy** como fórmula de emergencia diferenciada.
  - Se auto-alojaron fuentes locales `.woff2` (**Lora** + **Atkinson Hyperlegible**) en `assets/fonts/` para garantizar 100% privacidad y funcionamiento offline.
  - Se implementó el **Panel de Confort Sensorial** (temas *Cálido*, *Noche Serena* y *Alto Contraste AAA*, escalas de texto 100%/115%/130%, modo *Lectura Fácil* y *Reducir movimiento*), navegación 100% por teclado, modales con focus trap, lectura en voz alta opcional (Web Speech `es-*`) y pausa de respiración guiada 4-4-6.
  - Se implementó flujo unificado con revelación progresiva: guía emocional por los 7 grupos, fórmula transparente con edición manual (máx. 7), hoja imprimible/PDF en tema claro forzado (`@media print`), historial con búsqueda/reutilización, respaldo JSON con migración v0→v1 y opción de combinar o reemplazar, y soporte PWA offline (`manifest.json` + `sw.js` con rutas relativas `./`).

## ¿Qué hace esta App?
Aplicación web estática, privada y 100% local para apoyar tanto el acompañamiento emocional personal como la práctica clínica con las **38 Flores de Bach** y el **Rescue Remedy**. Permite explorar el catálogo, identificar emociones sin sobrecarga cognitiva, construir fórmulas de hasta 7 esencias, imprimir hojas de acompañamiento y mantener un historial respaldable en JSON sin enviar datos a ningún servidor.

## Stack Técnico
- **Frontend:** HTML5 semántico, CSS3 con Design Tokens y temas accesibles, JavaScript ES6 Modules (`js/`).
- **Tipografía offline:** Lora + Atkinson Hyperlegible auto-alojadas en `assets/fonts/*.woff2`.
- **Datos y Persistencia:** `flores.json` (`schema_version: 1`) + `localStorage` con migración automática de versiones previas.
- **PWA / Despliegue:** `manifest.json` + `sw.js` con rutas relativas (`./`), lista para Cloudflare Pages o GitHub Pages sin paso de compilación.

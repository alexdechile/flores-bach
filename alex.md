# Bitácora del Proyecto — Flores de Bach

## Último Realizado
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

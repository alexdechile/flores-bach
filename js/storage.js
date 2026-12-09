/**
 * Persistencia local segura (localStorage), migración de casos v0 -> v1
 * y utilidades de respaldo/importación JSON.
 */

import { normalizeEssenceId } from './data.js';

const STORAGE_KEY_CASOS = 'flores_bach_casos_v1';
const LEGACY_STORAGE_KEY = 'casos';
const STORAGE_KEY_CONFORT = 'flores_bach_confort_v1';

export const SCHEMA_VERSION = 1;

function safeGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Normaliza cualquier caso (v0 legacy o v1) al esquema v1 limpio basado en IDs.
 */
export function normalizeCaso(raw, catalog) {
  if (!raw || typeof raw !== 'object') return null;

  const id = String(raw.id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const nombre = String(raw.nombre || 'Sesión sin nombre').trim();
  const fecha = String(raw.fecha || raw.fecha_creacion || new Date().toISOString().slice(0, 10));
  const intencion = String(raw.intencion || '').trim();
  const notas = String(raw.notas || '').trim();
  const creado_en = String(raw.creado_en || raw.fecha_sesion || new Date().toISOString());

  // Resolver flores_ids desde v1 o desde objetos/strings v0
  let floresIds = [];
  if (Array.isArray(raw.flores_ids)) {
    floresIds = raw.flores_ids.map(normalizeEssenceId).filter(Boolean);
  } else if (Array.isArray(raw.flores_recomendadas)) {
    floresIds = raw.flores_recomendadas
      .map(item => {
        if (typeof item === 'string') return normalizeEssenceId(item);
        if (item && typeof item === 'object') return normalizeEssenceId(item.id);
        return null;
      })
      .filter(Boolean);
  }

  let incluyeRescue = Boolean(raw.incluye_rescue);
  if (floresIds.includes('rescue')) {
    incluyeRescue = true;
    floresIds = floresIds.filter(f => f !== 'rescue');
  }

  if (catalog) {
    floresIds = floresIds.filter(f => catalog.esenciaById.has(f));
  }
  floresIds = Array.from(new Set(floresIds)).slice(0, 7);

  // Emociones / síntomas
  const sintomasIds = Array.isArray(raw.sintomas_ids)
    ? raw.sintomas_ids.filter(s => typeof s === 'string')
    : [];
  const emocionesTexto = Array.isArray(raw.emociones_texto)
    ? raw.emociones_texto.map(String)
    : Array.isArray(raw.emociones_seleccionadas)
      ? raw.emociones_seleccionadas.map(String)
      : [];

  return {
    id,
    nombre,
    fecha,
    flores_ids: floresIds,
    incluye_rescue: incluyeRescue,
    sintomas_ids: sintomasIds,
    emociones_texto: emocionesTexto,
    intencion,
    notas,
    creado_en
  };
}

export function loadCasos(catalog) {
  let rawList = null;
  let migrated = false;

  const v1Raw = safeGet(STORAGE_KEY_CASOS);
  if (v1Raw) {
    try {
      const parsed = JSON.parse(v1Raw);
      rawList = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.casos) ? parsed.casos : []);
    } catch {
      rawList = [];
    }
  } else {
    // Intentar migración automática desde clave legacy 'casos'
    const legacyRaw = safeGet(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      try {
        const parsed = JSON.parse(legacyRaw);
        if (Array.isArray(parsed)) {
          rawList = parsed;
          migrated = true;
        }
      } catch {
        rawList = [];
      }
    }
  }

  const normalized = (rawList || [])
    .map(item => normalizeCaso(item, catalog))
    .filter(Boolean);

  if (migrated && normalized.length > 0) {
    saveCasos(normalized);
  }

  return normalized;
}

export function saveCasos(casos) {
  return safeSet(STORAGE_KEY_CASOS, JSON.stringify({
    schema_version: SCHEMA_VERSION,
    casos
  }));
}

export function clearCasos() {
  return saveCasos([]);
}

export function parseBackupFile(text, catalog) {
  const parsed = JSON.parse(text);
  const rawCasos = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.casos)
      ? parsed.casos
      : null;

  if (!rawCasos) {
    throw new Error('El archivo no tiene un formato de respaldo válido de Flores de Bach.');
  }

  const sourceVersion = parsed?.schema_version || 0;
  const casos = rawCasos.map(c => normalizeCaso(c, catalog)).filter(Boolean);

  return {
    sourceVersion,
    casos
  };
}

export function mergeCasos(existing, incoming) {
  const byId = new Map(existing.map(c => [c.id, c]));
  let added = 0;
  for (const caso of incoming) {
    if (!byId.has(caso.id)) {
      byId.set(caso.id, caso);
      added += 1;
    }
  }
  return {
    merged: Array.from(byId.values()),
    added
  };
}

export function buildBackupPayload(casos) {
  return {
    app: 'flores-bach',
    schema_version: SCHEMA_VERSION,
    exportado_en: new Date().toISOString(),
    casos
  };
}

export function loadConfortPrefs() {
  const defaults = {
    theme: 'calido',
    fontScale: '100',
    easyRead: false,
    reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false
  };
  const raw = safeGet(STORAGE_KEY_CONFORT);
  if (!raw) return defaults;
  try {
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return defaults;
  }
}

export function saveConfortPrefs(prefs) {
  return safeSet(STORAGE_KEY_CONFORT, JSON.stringify(prefs));
}

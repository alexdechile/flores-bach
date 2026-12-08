/**
 * Carga y consulta del catálogo de las 38 Flores de Bach + Rescue Remedy.
 */

export const LEGACY_ID_MAP = {
  ler: 'lar'
};

// Símbolos geométricos/botánicos distintos por grupo (accesible para daltonismo)
export const GRUPO_SYMBOLS = {
  temor: '◆',
  incertidumbre: '◇',
  desinteres: '◐',
  soledad: '○',
  hipersensibilidad: '✦',
  desaliento: '▽',
  preocupacion: '◈',
  emergencia: '✚'
};

export function normalizeEssenceId(id) {
  if (!id || typeof id !== 'string') return null;
  const clean = id.trim().toLowerCase();
  return LEGACY_ID_MAP[clean] || clean;
}

export async function loadCatalog() {
  const response = await fetch('./flores.json');
  if (!response.ok) {
    throw new Error(`No se pudo cargar flores.json (${response.status})`);
  }
  const data = await response.json();

  const esenciaById = new Map();
  for (const es of data.esencias) {
    esenciaById.set(es.id, es);
  }

  const grupoById = new Map();
  for (const g of data.grupos) {
    grupoById.set(g.id, g);
  }

  const sintomaById = new Map();
  for (const s of data.sintomas) {
    sintomaById.set(s.id, s);
  }

  return {
    schemaVersion: data.schema_version || 1,
    grupos: data.grupos,
    sintomas: data.sintomas,
    esencias: data.esencias,
    esencias38: data.esencias.filter(e => !e.es_combinada),
    rescue: esenciaById.get('rescue') || null,
    esenciaById,
    grupoById,
    sintomaById
  };
}

export function getGroupSymbol(grupoId) {
  return GRUPO_SYMBOLS[grupoId] || '•';
}

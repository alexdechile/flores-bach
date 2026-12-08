/**
 * Motor de recomendación determinista y transparente para Flores de Bach.
 * - Tope clásico de 7 esencias individuales.
 * - Rescue Remedy se sugiere de forma diferenciada ante crisis/emergencia.
 * - Preserva ajustes manuales (agregadas y quitadas).
 */

export const MAX_FORMULA = 7;

export function buildFormula({
  catalog,
  selectedSintomas,
  manualAdded,
  manualRemoved
}) {
  const scoreMap = new Map(); // esenciaId -> { score, razones: string[] }
  let suggestRescue = false;

  for (const sintomaId of selectedSintomas) {
    const sintoma = catalog.sintomaById.get(sintomaId);
    if (!sintoma) continue;

    for (const esId of sintoma.esencias) {
      if (esId === 'rescue') {
        suggestRescue = true;
        continue;
      }
      if (!catalog.esenciaById.has(esId)) continue;
      if (manualRemoved.has(esId)) continue;

      if (!scoreMap.has(esId)) {
        scoreMap.set(esId, { score: 0, razones: [] });
      }
      const entry = scoreMap.get(esId);
      entry.score += 1;
      entry.razones.push(sintoma.texto);
    }
  }

  // Ordenar sugerencias automáticas: mayor puntaje primero, desempate por número de esencia
  const autoSorted = Array.from(scoreMap.entries())
    .sort((a, b) => {
      if (b[1].score !== a[1].score) return b[1].score - a[1].score;
      const esA = catalog.esenciaById.get(a[0]);
      const esB = catalog.esenciaById.get(b[0]);
      return (esA?.numero || 99) - (esB?.numero || 99);
    })
    .map(([id, meta]) => ({
      id,
      esencia: catalog.esenciaById.get(id),
      origen: manualAdded.has(id) ? 'manual' : 'sugerida',
      razones: meta.razones
    }));

  // Combinar: primero las agregadas manualmente (siempre respetadas), luego sugeridas hasta tope 7
  const items = [];
  const seen = new Set();

  for (const id of manualAdded) {
    if (items.length >= MAX_FORMULA) break;
    const esencia = catalog.esenciaById.get(id);
    if (!esencia || esencia.es_combinada || seen.has(id)) continue;
    const autoMeta = scoreMap.get(id);
    items.push({
      id,
      esencia,
      origen: 'manual',
      razones: autoMeta ? autoMeta.razones : []
    });
    seen.add(id);
  }

  for (const candidate of autoSorted) {
    if (items.length >= MAX_FORMULA) break;
    if (seen.has(candidate.id)) continue;
    items.push(candidate);
    seen.add(candidate.id);
  }

  const overflowCount = Math.max(0, autoSorted.length + manualAdded.size - items.length -
    Array.from(manualAdded).filter(id => scoreMap.has(id)).length);

  return {
    items,
    suggestRescue,
    overflowCount
  };
}

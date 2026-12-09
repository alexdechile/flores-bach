/**
 * Orquestador principal — Flores de Bach (Santuario Wabi-Sabi)
 */

import { loadCatalog, getGroupSymbol } from './data.js';
import { buildFormula, MAX_FORMULA } from './recommender.js';
import {
  loadCasos,
  saveCasos,
  clearCasos,
  parseBackupFile,
  mergeCasos,
  buildBackupPayload
} from './storage.js';
import {
  initConfortPanel,
  createModalController,
  createSpeechController,
  initBreathingPause
} from './accessibility.js';

const state = {
  catalog: null,
  activeSection: 'catalogo',
  catalogoQuery: '',
  catalogoGrupo: 'todos',
  emocionesQuery: '',
  selectedSintomas: new Set(),
  manualAdded: new Set(),
  manualRemoved: new Set(),
  includeRescue: false,
  casos: [],
  historialQuery: '',
  pendingImport: null,
  modalEssenceId: null
};

let modalFlorCtrl = null;
let modalConfirmCtrl = null;
let modalWelcomeCtrl = null;
let confirmCallback = null;
let speech = null;

const WELCOME_SEEN_KEY = 'flores_bach_welcome_seen_v1';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

const AVAILABLE_PLATES = new Set([
  'agr', 'asp', 'bee', 'cen', 'cer', 'chb', 'che', 'chi', 'cle', 'cra',
  'elm', 'gen', 'gor', 'hea', 'hol', 'hon', 'hor', 'imp', 'lar', 'mim',
  'mus', 'oak', 'olv', 'pin', 'red', 'rescue', 'roc', 'row', 'sta', 'swe',
  'ver', 'vin', 'wal', 'wat', 'whi', 'wil', 'wio', 'wir'
]);

const GROUP_FALLBACK_PLATES = {
  temor: ['red', 'roc', 'asp'],
  incertidumbre: ['hor', 'cer', 'gen', 'gor'],
  desinteres: ['hon', 'whi', 'cle', 'wir'],
  soledad: ['wat', 'imp'],
  hipersensibilidad: ['agr', 'wal', 'cen'],
  desaliento: ['elm', 'pin', 'sta', 'cra'],
  preocupacion: ['chi', 'vin', 'bee'],
  emergencia: ['rescue']
};

function getFlowerImageUrl(esencia) {
  const id = typeof esencia === 'string' ? esencia : esencia.id;
  if (AVAILABLE_PLATES.has(id)) {
    return `./assets/flowers/${id}.webp`;
  }
  const obj = typeof esencia === 'string' ? state.catalog?.esenciaById.get(id) : esencia;
  const pool = GROUP_FALLBACK_PLATES[obj?.grupo_id] || ['hero'];
  const idx = (obj?.numero || 0) % pool.length;
  return `./assets/flowers/${pool[idx]}.webp`;
}

const EMERGENCY_NEURO = {
  neurociencia: 'Ante un impacto agudo o sobresalto, el sistema nervioso entra en máxima alerta; el contacto físico firme y la exhalación más larga que la inhalación frenan la respuesta de pánico.',
  practica_titulo: 'Anclaje inmediato 4–6 (60 s)',
  practica_pasos: 'Apoya ambas palmas firmemente sobre tus muslos o una mesa, mira un objeto estable frente a ti, inhala en 4 tiempos y exhala suave en 6 tiempos.'
};

function getNeuroInfo(grupoId) {
  const grupo = state.catalog?.grupoById.get(grupoId);
  if (grupo && grupo.neurociencia) return grupo;
  return EMERGENCY_NEURO;
}

function getFlowerOfTheDayId() {
  const list = state.catalog?.esencias38 || [];
  if (list.length === 0) return null;
  const now = new Date();
  const daySeed = now.getFullYear() * 1000 + (now.getMonth() + 1) * 40 + now.getDate();
  return list[daySeed % list.length].id;
}
function formatPlateNumber(es) {
  if (es.es_combinada) return '✦ Rescate';
  return String(es.numero).padStart(2, '0');
}

function showToast(message) {
  const region = document.getElementById('toast-region');
  const toast = el('div', 'toast', message);
  region.appendChild(toast);
  setTimeout(() => toast.remove(), 3400);
}

function formatDate(isoDate) {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length === 3) {
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  return isoDate;
}

function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getCurrentFormula() {
  return buildFormula({
    catalog: state.catalog,
    selectedSintomas: state.selectedSintomas,
    manualAdded: state.manualAdded,
    manualRemoved: state.manualRemoved
  });
}

function isInCurrentFormula(esenciaId) {
  if (esenciaId === 'rescue') return state.includeRescue;
  const formula = getCurrentFormula();
  return formula.items.some(i => i.id === esenciaId);
}

function toggleEssenceInFormula(esenciaId) {
  if (esenciaId === 'rescue') {
    state.includeRescue = !state.includeRescue;
    showToast(state.includeRescue
      ? 'Remedio de Rescate incluido en tu hoja de acompañamiento.'
      : 'Remedio de Rescate quitado de la hoja.');
    renderAllFormulaViews();
    return;
  }

  const formula = getCurrentFormula();
  const exists = formula.items.some(i => i.id === esenciaId);
  const esencia = state.catalog.esenciaById.get(esenciaId);
  if (!esencia) return;

  if (exists) {
    state.manualAdded.delete(esenciaId);
    state.manualRemoved.add(esenciaId);
    showToast(`${esencia.nombre_es} quitada de tu fórmula.`);
  } else {
    if (formula.items.length >= MAX_FORMULA) {
      showToast(`Tu fórmula ya tiene ${MAX_FORMULA} esencias (máximo recomendado por Bach). Quita una para agregar otra.`);
      return;
    }
    state.manualRemoved.delete(esenciaId);
    state.manualAdded.add(esenciaId);
    showToast(`${esencia.nombre_es} agregada a tu fórmula.`);
  }

  renderAllFormulaViews();
}

function updateNavBadges() {
  const formula = getCurrentFormula();
  const total = formula.items.length + (state.includeRescue ? 1 : 0);
  ['nav-formula-badge', 'nav-formula-badge-m'].forEach(id => {
    const badge = document.getElementById(id);
    if (!badge) return;
    badge.textContent = String(total);
    badge.classList.toggle('hidden', total === 0);
  });
}

function renderAllFormulaViews() {
  renderFormula();
  renderCatalogo();
  updateNavBadges();
  if (state.modalEssenceId) {
    updateModalFormulaButton(state.modalEssenceId);
  }
}

/* ==========================================================================
   Navegación entre secciones
   ========================================================================== */
function switchSection(section) {
  speech?.stop();
  state.activeSection = section;

  document.querySelectorAll('.app-section').forEach(sec => {
    sec.classList.toggle('hidden', sec.id !== `section-${section}`);
  });

  document.querySelectorAll('[data-section]').forEach(btn => {
    if (btn.dataset.section === section) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });

  const mobileMenu = document.getElementById('mobile-menu');
  const mobileBtn = document.getElementById('mobile-menu-btn');
  mobileMenu.classList.add('hidden');
  mobileBtn.setAttribute('aria-expanded', 'false');

  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (section === 'historial') renderHistorial();
  if (section === 'respaldo') renderBackupSummary();
}

/* ==========================================================================
   Sección 1: Herbario (Galería Editorial de Láminas)
   ========================================================================== */
function renderGroupChips() {
  const container = document.getElementById('grupo-chips');
  container.textContent = '';

  const options = [
    { id: 'todos', nombre: 'Todas', symbol: '✿' },
    ...state.catalog.grupos.map(g => ({
      id: g.id,
      nombre: g.nombre,
      symbol: getGroupSymbol(g.id)
    })),
    { id: 'emergencia', nombre: 'Emergencia', symbol: getGroupSymbol('emergencia') }
  ];

  for (const opt of options) {
    const btn = el('button', 'filter-chip');
    btn.type = 'button';
    btn.setAttribute('aria-pressed', String(state.catalogoGrupo === opt.id));
    btn.appendChild(el('span', 'chip-symbol', opt.symbol));
    btn.appendChild(document.createTextNode(opt.nombre));
    btn.addEventListener('click', () => {
      state.catalogoGrupo = opt.id;
      renderGroupChips();
      renderCatalogo();
    });
    container.appendChild(btn);
  }
}

function renderCatalogo() {
  const grid = document.getElementById('catalogo-grid');
  const countEl = document.getElementById('catalogo-count');
  grid.textContent = '';

  const q = state.catalogoQuery.trim().toLowerCase();
  const filtered = state.catalog.esencias
    .filter(es => {
      if (state.catalogoGrupo !== 'todos' && es.grupo_id !== state.catalogoGrupo) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        es.nombre_es,
        es.nombre,
        es.nombre_latin,
        es.grupo,
        es.emocion,
        es.potencial_positivo,
        es.indicacion
      ].join(' ').toLowerCase();
      return haystack.includes(q);
    })
    .sort((a, b) => {
      if (Boolean(a.es_combinada) !== Boolean(b.es_combinada)) {
        return a.es_combinada ? 1 : -1;
      }
      return a.nombre_es.localeCompare(b.nombre_es, 'es');
    });

  countEl.textContent = filtered.length === 1
    ? '1 lámina botánica'
    : `${filtered.length} de ${state.catalog.esencias.length} láminas botánicas`;

  if (filtered.length === 0) {
    grid.appendChild(el('p', 'formula-empty', 'No encontramos esencias con esa búsqueda. Prueba con otra palabra o cambia el filtro de grupo.'));
    return;
  }

  for (const es of filtered) {
    const inFormula = isInCurrentFormula(es.id);
    const plate = el('article', `flower-plate${inFormula ? ' in-formula' : ''}`);

    // Lámina en acuarela clickeable para abrir el pliego editorial
    const artBtn = el('button', 'plate-art-btn');
    artBtn.type = 'button';
    artBtn.setAttribute('aria-label', `Abrir lámina de ${es.nombre_es}`);
    artBtn.addEventListener('click', () => openEssenceModal(es.id));

    const img = document.createElement('img');
    img.className = 'plate-img';
    img.src = getFlowerImageUrl(es.id);
    img.alt = `Acuarela botánica de ${es.nombre_es} (${es.nombre_latin})`;
    img.loading = 'lazy';
    img.decoding = 'async';
    artBtn.appendChild(img);

    artBtn.appendChild(el('span', 'plate-num', formatPlateNumber(es)));
    if (inFormula) {
      artBtn.appendChild(el('span', 'plate-formula-mark', 'En fórmula'));
    }
    plate.appendChild(artBtn);

    plate.appendChild(el('span', `group-tag group-${es.grupo_id}`, `${getGroupSymbol(es.grupo_id)} ${es.grupo}`));
    plate.appendChild(el('h3', 'plate-title', es.nombre_es));
    plate.appendChild(el('p', 'plate-latin', `${es.nombre} · ${es.nombre_latin}`));
    plate.appendChild(el('p', 'plate-positive', es.potencial_positivo));

    const actions = el('div', 'plate-actions');
    const btnOpen = el('button', 'text-action', 'Leer lámina →');
    btnOpen.type = 'button';
    btnOpen.addEventListener('click', () => openEssenceModal(es.id));

    const btnAdd = el(
      'button',
      `text-action${inFormula ? ' text-action-accent' : ''}`,
      inFormula ? 'Quitar ✓' : '+ Fórmula'
    );
    btnAdd.type = 'button';
    btnAdd.addEventListener('click', () => toggleEssenceInFormula(es.id));

    actions.appendChild(btnOpen);
    actions.appendChild(btnAdd);
    plate.appendChild(actions);

    grid.appendChild(plate);
  }
}

/* ==========================================================================
   Pliego Editorial Lateral (Drawer)
   ========================================================================== */
function updateModalFormulaButton(esenciaId) {
  const btn = document.getElementById('btn-modal-formula');
  const inFormula = isInCurrentFormula(esenciaId);
  btn.textContent = inFormula ? 'Quitar de mi fórmula' : 'Agregar a mi fórmula';
  btn.className = inFormula ? 'btn btn-line' : 'btn btn-primary';
}

function openEssenceModal(esenciaId) {
  const es = state.catalog.esenciaById.get(esenciaId);
  if (!es) return;
  state.modalEssenceId = esenciaId;

  const img = document.getElementById('modal-imagen');
  img.src = getFlowerImageUrl(es.id);
  img.alt = `Acuarela botánica de ${es.nombre_es}`;
  document.getElementById('modal-numero').textContent = es.es_combinada
    ? 'FÓRMULA DE EMERGENCIA'
    : `LÁMINA ${String(es.numero).padStart(2, '0')} / 38`;

  const badge = document.getElementById('modal-grupo-badge');
  badge.className = `group-tag group-${es.grupo_id}`;
  badge.textContent = `${getGroupSymbol(es.grupo_id)} ${es.grupo}`;

  document.getElementById('modal-nombre').textContent = es.nombre_es;
  document.getElementById('modal-subtitulo').textContent = `${es.nombre} · ${es.nombre_latin}`;
  document.getElementById('modal-afirmacion').textContent = `“${es.afirmacion}”`;
  document.getElementById('modal-potencial').textContent = es.potencial_positivo;
  document.getElementById('modal-emocion').textContent = es.emocion;
  document.getElementById('modal-indicacion').textContent = es.indicacion;
  document.getElementById('modal-pregunta').textContent = es.pregunta_reflexion;

  const compWrap = document.getElementById('modal-componentes-wrap');
  const compEl = document.getElementById('modal-componentes');
  if (es.es_combinada && Array.isArray(es.componentes)) {
    const names = es.componentes
      .map(id => {
        const comp = state.catalog.esenciaById.get(id);
        return comp ? `${comp.nombre_es} (${comp.nombre})` : null;
      })
      .filter(Boolean)
      .join(', ');
    compEl.textContent = names;
    compWrap.classList.remove('hidden');
  } else {
    compWrap.classList.add('hidden');
  }

  const neuro = getNeuroInfo(es.grupo_id);
  document.getElementById('modal-neurociencia').textContent = neuro.neurociencia;
  document.getElementById('modal-practica-titulo').textContent = neuro.practica_titulo;
  document.getElementById('modal-practica-pasos').textContent = neuro.practica_pasos;

  updateModalFormulaButton(esenciaId);
  modalFlorCtrl.open();
}

/* ==========================================================================
   Sección 2: Guía Emocional y Fórmula
   ========================================================================== */
function renderEmocionesAcordeon() {
  const container = document.getElementById('emociones-acordeon');
  const counterEl = document.getElementById('emociones-counter');
  container.textContent = '';

  const q = state.emocionesQuery.trim().toLowerCase();
  const totalSelected = state.selectedSintomas.size;
  counterEl.textContent = totalSelected === 1 ? '1 seleccionada' : `${totalSelected} seleccionadas`;

  let anyRendered = false;

  for (const grupo of state.catalog.grupos) {
    const sintomasGrupo = state.catalog.sintomas.filter(s => {
      if (s.grupo_id !== grupo.id) return false;
      if (!q) return true;
      return s.texto.toLowerCase().includes(q) || grupo.nombre.toLowerCase().includes(q);
    });

    if (sintomasGrupo.length === 0) continue;
    anyRendered = true;

    const selectedInGroup = sintomasGrupo.filter(s => state.selectedSintomas.has(s.id)).length;
    const details = el('details', 'grupo-details');
    if (q || selectedInGroup > 0 || grupo.id === 'temor') {
      details.open = true;
    }

    const summary = el('summary', 'grupo-summary');
    summary.appendChild(el('span', `group-tag group-${grupo.id}`, `${getGroupSymbol(grupo.id)} ${grupo.nombre}`));
    summary.appendChild(el('span', 'grupo-summary-meta', selectedInGroup > 0 ? `${selectedInGroup} marcadas` : `${sintomasGrupo.length} opciones`));
    details.appendChild(summary);

    const list = el('div', 'grupo-sintomas');
    if (grupo.neurociencia) {
      const neuroNote = el('div', 'grupo-neuro-note');
      neuroNote.appendChild(el('strong', '', `${grupo.practica_titulo}: `));
      neuroNote.appendChild(document.createTextNode(grupo.practica_pasos));
      list.appendChild(neuroNote);
    }
    for (const sintoma of sintomasGrupo) {
      const label = el('label', 'sintoma-option');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = state.selectedSintomas.has(sintoma.id);
      cb.addEventListener('change', () => {
        if (cb.checked) {
          state.selectedSintomas.add(sintoma.id);
          sintoma.esencias.forEach(esId => state.manualRemoved.delete(esId));
        } else {
          state.selectedSintomas.delete(sintoma.id);
        }
        renderEmocionesAcordeon();
        renderAllFormulaViews();
      });
      label.appendChild(cb);
      label.appendChild(el('span', '', sintoma.texto));
      list.appendChild(label);
    }

    details.appendChild(list);
    container.appendChild(details);
  }

  if (!anyRendered) {
    container.appendChild(el('p', 'formula-empty', 'No hay sentimientos que coincidan con ese filtro.'));
  }
}

function populateManualSelect() {
  const select = document.getElementById('select-flor-manual');
  select.textContent = '';
  select.appendChild(el('option', '', 'Elegir de las 38 esencias...'));
  const sorted = [...state.catalog.esencias38].sort((a, b) => a.nombre_es.localeCompare(b.nombre_es, 'es'));
  for (const es of sorted) {
    const opt = el('option', '', `${es.nombre_es} (${es.nombre})`);
    opt.value = es.id;
    select.appendChild(opt);
  }
}

function renderFormula() {
  const formula = getCurrentFormula();
  const listEl = document.getElementById('formula-lista');
  const counterEl = document.getElementById('formula-counter');
  const rescueBanner = document.getElementById('rescue-banner');
  const btnToggleRescue = document.getElementById('btn-toggle-rescue');

  counterEl.textContent = `${formula.items.length} / ${MAX_FORMULA} esencias`;
  listEl.textContent = '';

  const showRescueBanner = formula.suggestRescue || state.includeRescue;
  rescueBanner.classList.toggle('hidden', !showRescueBanner);
  btnToggleRescue.textContent = state.includeRescue ? 'Incluido en hoja ✓' : 'Incluir en hoja';

  if (formula.items.length === 0 && !state.includeRescue) {
    listEl.appendChild(el('p', 'formula-empty', 'Marca las emociones que sientes hoy o elige una esencia manualmente para comenzar tu fórmula.'));
    return;
  }

  for (const item of formula.items) {
    const box = el('div', 'formula-item');

    const top = el('div', 'formula-item-top');
    const titleWrap = el('div', 'formula-item-title-wrap');

    const thumb = document.createElement('img');
    thumb.className = 'formula-thumb';
    thumb.src = getFlowerImageUrl(item.id);
    thumb.alt = '';
    thumb.loading = 'lazy';
    titleWrap.appendChild(thumb);

    const namesBox = el('div');
    namesBox.appendChild(el('div', 'formula-item-name', item.esencia.nombre_es));
    namesBox.appendChild(el('div', 'formula-item-latin', item.esencia.nombre));
    titleWrap.appendChild(namesBox);
    top.appendChild(titleWrap);

    const btns = el('div', 'formula-item-btns');
    const btnVer = el('button', 'btn btn-ghost btn-sm', 'Lámina');
    btnVer.type = 'button';
    btnVer.addEventListener('click', () => openEssenceModal(item.id));

    const btnQuitar = el('button', 'btn btn-ghost btn-sm', 'Quitar');
    btnQuitar.type = 'button';
    btnQuitar.setAttribute('aria-label', `Quitar ${item.esencia.nombre_es} de la fórmula`);
    btnQuitar.addEventListener('click', () => toggleEssenceInFormula(item.id));

    btns.appendChild(btnVer);
    btns.appendChild(btnQuitar);
    top.appendChild(btns);
    box.appendChild(top);

    const reasonText = item.razones.length > 0
      ? `Sugerida por: ${item.razones.join(' · ')}`
      : 'Agregada manualmente a tu fórmula';
    box.appendChild(el('p', 'formula-item-reason', reasonText));
    box.appendChild(el('p', 'formula-item-affirm', `“${item.esencia.afirmacion}”`));

    listEl.appendChild(box);
  }

  if (formula.overflowCount > 0) {
    listEl.appendChild(el(
      'p',
      'results-meta',
      `Se priorizaron las ${MAX_FORMULA} esencias más representativas (estándar clásico de Bach). Puedes ajustarlas manualmente.`
    ));
  }
}

function limpiarGuia() {
  state.selectedSintomas.clear();
  state.manualAdded.clear();
  state.manualRemoved.clear();
  state.includeRescue = false;
  state.emocionesQuery = '';
  document.getElementById('search-emociones').value = '';
  document.getElementById('intencion-hoy').value = '';
  document.getElementById('cliente-nombre').value = '';
  document.getElementById('fecha-sesion').value = todayIso();
  document.getElementById('notas-terapeuta').value = '';
  renderEmocionesAcordeon();
  renderAllFormulaViews();
}

/* ==========================================================================
   Impresión / PDF
   ========================================================================== */
function printFormulaSheet({ titulo, fecha, floresIds, incluyeRescue, intencion, notas }) {
  const sheet = document.getElementById('print-sheet');
  sheet.textContent = '';

  const header = el('div', 'print-header');
  header.appendChild(el('h1', '', 'Hoja de Acompañamiento — Flores de Bach'));
  const metaParts = [];
  if (titulo) metaParts.push(`Consultante: ${titulo}`);
  if (fecha) metaParts.push(`Fecha: ${formatDate(fecha)}`);
  header.appendChild(el('p', 'print-meta', metaParts.join('  ·  ') || `Fecha: ${formatDate(todayIso())}`));
  sheet.appendChild(header);

  if (intencion) {
    sheet.appendChild(el('p', 'print-intention', `Intención para estos días: “${intencion}”`));
  }

  const list = el('ul', 'print-list');
  const ids = [...floresIds];
  if (incluyeRescue) ids.push('rescue');

  for (const id of ids) {
    const es = state.catalog.esenciaById.get(id);
    if (!es) continue;
    const li = el('li', 'print-item');
    li.appendChild(el('strong', '', `${es.nombre_es} (${es.nombre}) — ${es.grupo}`));
    li.appendChild(el('p', '', `Cualidad a cultivar: ${es.potencial_positivo}`));
    li.appendChild(el('p', 'print-affirm', `Afirmación: “${es.afirmacion}”`));
    list.appendChild(li);
  }
  sheet.appendChild(list);

  if (notas) {
    const notasBox = el('div', 'print-box');
    notasBox.appendChild(el('strong', '', 'Notas y acompañamiento: '));
    notasBox.appendChild(document.createTextNode(notas));
    sheet.appendChild(notasBox);
  }

  const posologia = el('div', 'print-box');
  posologia.appendChild(el('strong', '', 'Referencia tradicional de toma: '));
  posologia.appendChild(document.createTextNode(
    '4 gotas, 4 veces al día (mañana, mediodía, tarde y noche) o según indicación de tu terapeuta floral. Las Flores de Bach son un acompañamiento emocional complementario y no reemplazan tratamientos médicos ni psicológicos.'
  ));
  sheet.appendChild(posologia);

  window.print();
}

/* ==========================================================================
   Sección 3: Historial
   ========================================================================== */
function renderHistorial() {
  const container = document.getElementById('historial-lista');
  container.textContent = '';

  const q = state.historialQuery.trim().toLowerCase();
  const sorted = [...state.casos].sort((a, b) => (b.creado_en || '').localeCompare(a.creado_en || ''));

  const filtered = sorted.filter(c => {
    if (!q) return true;
    const floresNombres = c.flores_ids
      .map(id => {
        const es = state.catalog.esenciaById.get(id);
        return es ? `${es.nombre_es} ${es.nombre}` : '';
      })
      .join(' ');
    const hay = `${c.nombre} ${c.notas} ${floresNombres} ${c.emociones_texto.join(' ')}`.toLowerCase();
    return hay.includes(q);
  });

  if (filtered.length === 0) {
    container.appendChild(el(
      'p',
      'formula-empty',
      state.casos.length === 0
        ? 'Aún no hay sesiones guardadas. Cuando guardes una fórmula en "Guía y Fórmula", aparecerá aquí.'
        : 'No encontramos sesiones con esa búsqueda.'
    ));
    return;
  }

  for (const caso of filtered) {
    const card = el('article', 'caso-card');

    const top = el('div', 'caso-top');
    top.appendChild(el('h2', 'card-heading', caso.nombre));
    top.appendChild(el('span', 'caso-date', formatDate(caso.fecha)));
    card.appendChild(top);

    const pills = el('div', 'caso-flores');
    for (const id of caso.flores_ids) {
      const es = state.catalog.esenciaById.get(id);
      if (es) pills.appendChild(el('span', 'flor-pill', es.nombre_es));
    }
    if (caso.incluye_rescue) {
      pills.appendChild(el('span', 'flor-pill', 'Remedio de Rescate'));
    }
    card.appendChild(pills);

    if (caso.intencion) {
      card.appendChild(el('p', 'formula-item-affirm', `Intención: “${caso.intencion}”`));
    }
    if (caso.notas) {
      card.appendChild(el('p', 'caso-notes', caso.notas));
    }

    const actions = el('div', 'caso-actions');

    const btnPrint = el('button', 'btn btn-line btn-sm', 'Imprimir / PDF');
    btnPrint.type = 'button';
    btnPrint.addEventListener('click', () => {
      printFormulaSheet({
        titulo: caso.nombre,
        fecha: caso.fecha,
        floresIds: caso.flores_ids,
        incluyeRescue: caso.incluye_rescue,
        intencion: caso.intencion,
        notas: caso.notas
      });
    });

    const btnReuse = el('button', 'btn btn-primary btn-sm', 'Cargar como nueva sesión');
    btnReuse.type = 'button';
    btnReuse.addEventListener('click', () => {
      state.selectedSintomas = new Set(caso.sintomas_ids || []);
      state.manualAdded = new Set(caso.flores_ids || []);
      state.manualRemoved = new Set();
      state.includeRescue = Boolean(caso.incluye_rescue);
      document.getElementById('intencion-hoy').value = caso.intencion || '';
      document.getElementById('cliente-nombre').value = caso.nombre;
      document.getElementById('fecha-sesion').value = todayIso();
      document.getElementById('notas-terapeuta').value = caso.notas || '';
      document.getElementById('ficha-clinica-details').open = true;
      renderEmocionesAcordeon();
      renderAllFormulaViews();
      switchSection('guia');
      showToast(`Fórmula de ${caso.nombre} cargada para una nueva sesión.`);
    });

    const btnDel = el('button', 'btn btn-ghost btn-sm', 'Eliminar');
    btnDel.type = 'button';
    btnDel.addEventListener('click', () => {
      openConfirm(
        'Eliminar sesión',
        `¿Seguro que deseas eliminar la sesión de "${caso.nombre}" (${formatDate(caso.fecha)})? Esta acción no se puede deshacer.`,
        () => {
          state.casos = state.casos.filter(c => c.id !== caso.id);
          saveCasos(state.casos);
          renderHistorial();
          renderBackupSummary();
          showToast('Sesión eliminada.');
        }
      );
    });

    actions.appendChild(btnPrint);
    actions.appendChild(btnReuse);
    actions.appendChild(btnDel);
    card.appendChild(actions);

    container.appendChild(card);
  }
}

/* ==========================================================================
   Sección 4: Respaldo y Confirmación
   ========================================================================== */
function renderBackupSummary() {
  const elSummary = document.getElementById('backup-summary');
  const n = state.casos.length;
  elSummary.textContent = n === 0
    ? 'Actualmente no tienes sesiones guardadas.'
    : n === 1
      ? 'Tienes 1 sesión guardada en este dispositivo.'
      : `Tienes ${n} sesiones guardadas en este dispositivo.`;
}

function openConfirm(title, description, onConfirm) {
  document.getElementById('confirm-title').textContent = title;
  document.getElementById('confirm-desc').textContent = description;
  confirmCallback = onConfirm;
  modalConfirmCtrl.open();
}

/* ==========================================================================
   Inicialización
   ========================================================================== */
async function init() {
  initConfortPanel();
  initBreathingPause();

  document.getElementById('fecha-sesion').value = todayIso();

  modalFlorCtrl = createModalController(document.getElementById('modal-flor'), () => {
    speech?.stop();
    state.modalEssenceId = null;
  });
  modalConfirmCtrl = createModalController(document.getElementById('modal-confirm'), () => {
    confirmCallback = null;
  });
  modalWelcomeCtrl = createModalController(document.getElementById('modal-bienvenida'), () => {
    try { window.localStorage.setItem(WELCOME_SEEN_KEY, '1'); } catch {}
  });

  document.getElementById('modal-close').addEventListener('click', () => modalFlorCtrl.close());
  document.getElementById('btn-welcome-close').addEventListener('click', () => modalWelcomeCtrl.close());
  document.getElementById('btn-welcome-start').addEventListener('click', () => modalWelcomeCtrl.close());
  document.getElementById('btn-welcome-guia').addEventListener('click', () => {
    modalWelcomeCtrl.close();
    switchSection('guia');
  });
  document.getElementById('btn-abrir-bienvenida').addEventListener('click', () => modalWelcomeCtrl.open());
  document.getElementById('btn-confirm-cancel').addEventListener('click', () => modalConfirmCtrl.close());
  document.getElementById('btn-confirm-ok').addEventListener('click', () => {
    const fn = confirmCallback;
    modalConfirmCtrl.close();
    if (typeof fn === 'function') fn();
  });

  speech = createSpeechController((available) => {
    document.getElementById('btn-hablar-formula').classList.toggle('hidden', !available);
    document.getElementById('btn-modal-hablar').classList.toggle('hidden', !available);
  });

  document.getElementById('btn-modal-hablar').addEventListener('click', () => {
    const es = state.catalog?.esenciaById.get(state.modalEssenceId);
    if (!es) return;
    speech.speak(`${es.nombre_es}. Grupo: ${es.grupo}. Cualidad que cultiva: ${es.potencial_positivo}. Estado emocional: ${es.emocion}. Afirmación: ${es.afirmacion}`);
  });

  document.getElementById('btn-modal-formula').addEventListener('click', () => {
    if (state.modalEssenceId) toggleEssenceInFormula(state.modalEssenceId);
  });

  document.querySelectorAll('[data-section]').forEach(btn => {
    btn.addEventListener('click', () => switchSection(btn.dataset.section));
  });

  document.getElementById('btn-hero-guia').addEventListener('click', () => switchSection('guia'));

  document.getElementById('btn-flor-del-dia').addEventListener('click', () => {
    const id = getFlowerOfTheDayId();
    if (!id) return;
    openEssenceModal(id);
    showToast('Lámina sugerida para tu pausa de contemplación hoy.');
  });

  document.getElementById('brand-home').addEventListener('click', (e) => {
    e.preventDefault();
    switchSection('catalogo');
  });

  const mobileBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  mobileBtn.addEventListener('click', () => {
    const isHidden = mobileMenu.classList.toggle('hidden');
    mobileBtn.setAttribute('aria-expanded', String(!isHidden));
  });

  document.getElementById('search-catalogo').addEventListener('input', (e) => {
    state.catalogoQuery = e.target.value;
    renderCatalogo();
  });

  document.getElementById('search-emociones').addEventListener('input', (e) => {
    state.emocionesQuery = e.target.value;
    renderEmocionesAcordeon();
  });

  document.getElementById('search-historial').addEventListener('input', (e) => {
    state.historialQuery = e.target.value;
    renderHistorial();
  });

  document.getElementById('btn-toggle-rescue').addEventListener('click', () => {
    toggleEssenceInFormula('rescue');
  });

  document.getElementById('btn-agregar-manual').addEventListener('click', () => {
    const select = document.getElementById('select-flor-manual');
    if (!select.value) return;
    toggleEssenceInFormula(select.value);
    select.value = '';
  });

  document.getElementById('btn-hablar-formula').addEventListener('click', () => {
    const formula = getCurrentFormula();
    if (formula.items.length === 0 && !state.includeRescue) {
      showToast('Aún no hay esencias en tu fórmula para leer.');
      return;
    }
    const partes = formula.items.map(i => `${i.esencia.nombre_es}: ${i.esencia.afirmacion}`);
    if (state.includeRescue) {
      partes.push('Y apoyo de emergencia: Remedio de Rescate.');
    }
    speech.speak(`Tu fórmula floral incluye: ${partes.join('. ')}`);
  });

  document.getElementById('btn-imprimir-formula').addEventListener('click', () => {
    const formula = getCurrentFormula();
    if (formula.items.length === 0 && !state.includeRescue) {
      showToast('Agrega al menos una esencia antes de imprimir.');
      return;
    }
    printFormulaSheet({
      titulo: document.getElementById('cliente-nombre').value.trim(),
      fecha: document.getElementById('fecha-sesion').value || todayIso(),
      floresIds: formula.items.map(i => i.id),
      incluyeRescue: state.includeRescue,
      intencion: document.getElementById('intencion-hoy').value.trim(),
      notas: document.getElementById('notas-terapeuta').value.trim()
    });
  });

  document.getElementById('btn-limpiar-guia').addEventListener('click', () => {
    limpiarGuia();
    showToast('Guía y fórmula limpiadas.');
  });

  document.getElementById('caso-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const formula = getCurrentFormula();
    const nombre = document.getElementById('cliente-nombre').value.trim();
    const fecha = document.getElementById('fecha-sesion').value || todayIso();
    const intencion = document.getElementById('intencion-hoy').value.trim();
    const notas = document.getElementById('notas-terapeuta').value.trim();

    if (formula.items.length === 0 && !state.includeRescue) {
      showToast('Agrega al menos una esencia a la fórmula antes de guardar.');
      return;
    }
    if (!nombre) {
      showToast('Ingresa un nombre o alias para identificar esta sesión.');
      document.getElementById('cliente-nombre').focus();
      return;
    }

    const emocionesTexto = Array.from(state.selectedSintomas)
      .map(id => state.catalog.sintomaById.get(id)?.texto)
      .filter(Boolean);

    const nuevoCaso = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nombre,
      fecha,
      flores_ids: formula.items.map(i => i.id),
      incluye_rescue: state.includeRescue,
      sintomas_ids: Array.from(state.selectedSintomas),
      emociones_texto: emocionesTexto,
      intencion,
      notas,
      creado_en: new Date().toISOString()
    };

    state.casos.push(nuevoCaso);
    const saved = saveCasos(state.casos);
    if (!saved) {
      showToast('No se pudo guardar en este navegador.');
      return;
    }

    renderBackupSummary();
    limpiarGuia();
    showToast(`Sesión de ${nombre} guardada en este dispositivo.`);
  });

  document.getElementById('btn-exportar').addEventListener('click', () => {
    if (state.casos.length === 0) {
      showToast('No hay sesiones guardadas para exportar.');
      return;
    }
    const payload = buildBackupPayload(state.casos);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `flores-bach-respaldo-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Respaldo JSON descargado.');
  });

  const fileInput = document.getElementById('import-file');
  const previewBox = document.getElementById('import-preview');
  const previewText = document.getElementById('import-preview-text');

  document.getElementById('btn-importar').addEventListener('click', () => fileInput.click());

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const result = parseBackupFile(ev.target.result, state.catalog);
        state.pendingImport = result;
        const migrationNote = result.sourceVersion === 0
          ? ' (formato anterior detectado: se migrará automáticamente).'
          : '.';
        previewText.textContent = `Se encontraron ${result.casos.length} sesiones válidas en "${file.name}"${migrationNote} ¿Cómo deseas importarlas?`;
        previewBox.classList.remove('hidden');
      } catch (err) {
        state.pendingImport = null;
        previewBox.classList.add('hidden');
        showToast(err.message || 'No se pudo leer el archivo JSON.');
      } finally {
        fileInput.value = '';
      }
    };
    reader.readAsText(file);
  });

  document.getElementById('btn-import-merge').addEventListener('click', () => {
    if (!state.pendingImport) return;
    const { merged, added } = mergeCasos(state.casos, state.pendingImport.casos);
    state.casos = merged;
    saveCasos(state.casos);
    state.pendingImport = null;
    previewBox.classList.add('hidden');
    renderBackupSummary();
    showToast(`Importación combinada: se agregaron ${added} sesiones nuevas.`);
  });

  document.getElementById('btn-import-replace').addEventListener('click', () => {
    if (!state.pendingImport) return;
    state.casos = state.pendingImport.casos;
    saveCasos(state.casos);
    state.pendingImport = null;
    previewBox.classList.add('hidden');
    renderBackupSummary();
    showToast(`Historial reemplazado con ${state.casos.length} sesiones.`);
  });

  document.getElementById('btn-import-cancel').addEventListener('click', () => {
    state.pendingImport = null;
    previewBox.classList.add('hidden');
  });

  document.getElementById('btn-borrar-todo').addEventListener('click', () => {
    if (state.casos.length === 0) {
      showToast('El historial ya está vacío.');
      return;
    }
    openConfirm(
      'Borrar historial local',
      `Se eliminarán las ${state.casos.length} sesiones almacenadas en este navegador. Si quieres conservarlas, exporta un respaldo primero.`,
      () => {
        state.casos = [];
        clearCasos();
        renderHistorial();
        renderBackupSummary();
        showToast('Historial local borrado.');
      }
    );
  });

  try {
    state.catalog = await loadCatalog();
    state.casos = loadCasos(state.catalog);
    renderGroupChips();
    renderCatalogo();
    renderEmocionesAcordeon();
    populateManualSelect();
    renderFormula();
    renderBackupSummary();
    updateNavBadges();
  } catch (err) {
    console.error(err);
    const grid = document.getElementById('catalogo-grid');
    grid.appendChild(el('p', 'formula-empty', 'No se pudo cargar el catálogo de esencias.'));
  }

  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  // Mostrar carta de bienvenida solo en la primera visita
  let welcomeSeen = false;
  try { welcomeSeen = window.localStorage.getItem(WELCOME_SEEN_KEY) === '1'; } catch {}
  if (!welcomeSeen) {
    modalWelcomeCtrl.open();
  }
}

init();

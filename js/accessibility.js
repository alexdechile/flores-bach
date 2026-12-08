/**
 * Accesibilidad e inclusividad activa:
 * - Panel de Confort Sensorial (tema, escala de texto, lectura fácil, reducir movimiento)
 * - Focus trap para modales accesibles
 * - Lectura en voz alta (Web Speech API en español) con degradación segura
 * - Pausa de respiración guiada 4-4-6
 */

import { loadConfortPrefs, saveConfortPrefs } from './storage.js';

export function initConfortPanel() {
  const prefs = loadConfortPrefs();
  const root = document.documentElement;
  const btnToggle = document.getElementById('btn-confort');
  const btnClose = document.getElementById('btn-confort-close');
  const popover = document.getElementById('confort-popover');
  const optEasyRead = document.getElementById('opt-lectura-facil');
  const optReducedMotion = document.getElementById('opt-reducir-movimiento');

  function apply() {
    root.setAttribute('data-theme', prefs.theme);
    root.setAttribute('data-font-scale', prefs.fontScale);
    root.setAttribute('data-easy-read', String(prefs.easyRead));
    root.setAttribute('data-reduced-motion', String(prefs.reducedMotion));

    document.querySelectorAll('[data-theme-opt]').forEach(btn => {
      btn.setAttribute('aria-checked', String(btn.dataset.themeOpt === prefs.theme));
    });
    document.querySelectorAll('[data-scale-opt]').forEach(btn => {
      btn.setAttribute('aria-checked', String(btn.dataset.scaleOpt === prefs.fontScale));
    });
    optEasyRead.checked = prefs.easyRead;
    optReducedMotion.checked = prefs.reducedMotion;
    saveConfortPrefs(prefs);
  }

  function closePopover(returnFocus = false) {
    popover.classList.add('hidden');
    btnToggle.setAttribute('aria-expanded', 'false');
    if (returnFocus) btnToggle.focus();
  }

  function openPopover() {
    popover.classList.remove('hidden');
    btnToggle.setAttribute('aria-expanded', 'true');
  }

  btnToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = popover.classList.contains('hidden');
    if (isHidden) openPopover();
    else closePopover();
  });

  btnClose.addEventListener('click', () => closePopover(true));

  document.addEventListener('click', (e) => {
    if (!popover.classList.contains('hidden') && !popover.contains(e.target) && !btnToggle.contains(e.target)) {
      closePopover(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !popover.classList.contains('hidden')) {
      closePopover(true);
    }
  });

  document.querySelectorAll('[data-theme-opt]').forEach(btn => {
    btn.addEventListener('click', () => {
      prefs.theme = btn.dataset.themeOpt;
      apply();
    });
  });

  document.querySelectorAll('[data-scale-opt]').forEach(btn => {
    btn.addEventListener('click', () => {
      prefs.fontScale = btn.dataset.scaleOpt;
      apply();
    });
  });

  optEasyRead.addEventListener('change', () => {
    prefs.easyRead = optEasyRead.checked;
    apply();
  });

  optReducedMotion.addEventListener('change', () => {
    prefs.reducedMotion = optReducedMotion.checked;
    apply();
  });

  apply();
}

/**
 * Controlador de modal con focus trap y retorno de foco.
 */
export function createModalController(backdropEl, onClose) {
  let previousFocus = null;

  function getFocusable() {
    return Array.from(
      backdropEl.querySelectorAll('button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter(el => !el.classList.contains('hidden') && el.offsetParent !== null);
  }

  function handleKeydown(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }
    if (e.key !== 'Tab') return;
    const focusable = getFocusable();
    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function open() {
    previousFocus = document.activeElement;
    backdropEl.classList.remove('hidden');
    document.addEventListener('keydown', handleKeydown);
    const focusable = getFocusable();
    if (focusable.length > 0) focusable[0].focus();
  }

  function close() {
    if (backdropEl.classList.contains('hidden')) return;
    backdropEl.classList.add('hidden');
    document.removeEventListener('keydown', handleKeydown);
    if (typeof onClose === 'function') onClose();
    if (previousFocus && typeof previousFocus.focus === 'function') {
      previousFocus.focus();
    }
  }

  backdropEl.addEventListener('click', (e) => {
    if (e.target === backdropEl) close();
  });

  return { open, close };
}

/**
 * Lectura en voz alta en español (Web Speech API) con degradación silenciosa.
 */
export function createSpeechController(onAvailabilityChange) {
  const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
  let spanishVoice = null;
  let available = false;

  function detectVoice() {
    if (!synth) return;
    const voices = synth.getVoices();
    if (!voices || voices.length === 0) return;
    spanishVoice = voices.find(v => v.lang.toLowerCase().startsWith('es')) || null;
    available = Boolean(spanishVoice);
    if (typeof onAvailabilityChange === 'function') {
      onAvailabilityChange(available);
    }
  }

  if (synth) {
    detectVoice();
    synth.addEventListener?.('voiceschanged', detectVoice);
  }

  function stop() {
    if (synth) synth.cancel();
  }

  function speak(text) {
    if (!synth || !available) return false;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = spanishVoice;
    utterance.lang = spanishVoice?.lang || 'es-ES';
    utterance.rate = 0.94;
    synth.speak(utterance);
    return true;
  }

  return {
    isAvailable: () => available,
    speak,
    stop
  };
}

/**
 * Pausa de respiración guiada 4-4-6 (3 ciclos), accesible con o sin animaciones.
 */
export function initBreathingPause() {
  const btnToggle = document.getElementById('btn-toggle-respiracion');
  const panel = document.getElementById('panel-respiracion');
  const circle = document.getElementById('breathing-circle');
  const cue = document.getElementById('breathing-cue');
  const btnStart = document.getElementById('btn-breathing-start');
  const btnClose = document.getElementById('btn-breathing-close');

  let timers = [];
  let running = false;

  function clearTimers() {
    timers.forEach(t => clearTimeout(t));
    timers = [];
  }

  function stop() {
    clearTimers();
    running = false;
    circle.classList.remove('inhale', 'hold', 'exhale');
    btnStart.textContent = 'Iniciar pausa';
    cue.textContent = 'Pulsa iniciar cuando quieras hacer tres respiraciones pausadas.';
  }

  function runCycle(cycle) {
    if (!running) return;
    if (cycle > 3) {
      stop();
      cue.textContent = 'Pausa completada. Tómate el tiempo que necesites para continuar.';
      return;
    }
    const label = `Ciclo ${cycle} de 3: `;
    circle.className = 'breathing-circle inhale';
    cue.textContent = `${label}Inhala suavemente por la nariz (4 segundos)...`;

    timers.push(setTimeout(() => {
      if (!running) return;
      circle.className = 'breathing-circle hold';
      cue.textContent = `${label}Sostén el aire con calma (4 segundos)...`;
    }, 4000));

    timers.push(setTimeout(() => {
      if (!running) return;
      circle.className = 'breathing-circle exhale';
      cue.textContent = `${label}Exhala despacio soltando tensión (6 segundos)...`;
    }, 8000));

    timers.push(setTimeout(() => runCycle(cycle + 1), 14000));
  }

  btnToggle.addEventListener('click', () => {
    const opening = panel.classList.contains('hidden');
    panel.classList.toggle('hidden', !opening);
    btnToggle.setAttribute('aria-expanded', String(opening));
    if (!opening) stop();
  });

  btnStart.addEventListener('click', () => {
    if (running) {
      stop();
    } else {
      running = true;
      btnStart.textContent = 'Detener';
      runCycle(1);
    }
  });

  btnClose.addEventListener('click', () => {
    stop();
    panel.classList.add('hidden');
    btnToggle.setAttribute('aria-expanded', 'false');
    btnToggle.focus();
  });
}

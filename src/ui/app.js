import { PRESETS, FINAL_PRESETS_BY_HERO, expandDeckMap } from '../data/presets.js';
import {
  createCombatState,
  activateInsignia,
  activateEquipment,
  offerCard,
  playCard,
  resolveDiscard,
  resolvePerforarTarget,
  resolveRecover,
  resolveReplace,
  cancelPendingReplace,
  endTurn
} from '../engine/combat.js';
import {
  runMonteCarloAsync,
  runBotGame,
  formatSimulationMarkdown
} from '../engine/bot.js';
import { renderDeckBuilder } from './renderDeck.js';
import { renderCombatHud, renderCombatBody, renderModal } from './renderCombat.js';
import { renderSimulator } from './renderSim.js';
import { renderRun } from './renderRun.js';
import * as Run from '../engine/run.js';

const DEFAULT_PRESET_BY_HERO = {
  espadachin: 'esp_hoja',
  tejedora: 'tej_arquitecta',
  rastreanombres: 'ras_vinculo'
};

const app = {
  tab: 'run', // 'run' | 'deck' | 'combat' | 'sim'
  heroId: 'tejedora',
  activePresetId: 'tej_arquitecta',
  deckMap: { ...PRESETS.tej_arquitecta.cards },
  selectedEnemyId: 'jefe',
  veilEnabled: true,
  compactHand: true,
  sandboxCombat: null,
  runCombat: null,
  run: null,
  runUi: {}, // selección a medias en la pantalla de expedición
  showLogModal: false,
  toastTimer: null,
  sim: {
    enemyId: 'jefe',
    runs: 50,
    veil: true,
    fogata: false,
    searchBot: true,
    running: false,
    lastReport: null,
    lastMarkdown: '',
    inspectTitle: '',
    inspectLog: ''
  }
};

// El combate de la expedición y el del banco de pruebas no se mezclan
Object.defineProperty(app, 'combat', {
  get: () => (app.tab === 'run' ? app.runCombat : app.sandboxCombat),
  set: (value) => {
    if (app.tab === 'run') app.runCombat = value;
    else app.sandboxCombat = value;
  }
});

const RUN_STORAGE_KEY = 'bosque-expedicion';

function saveRun() {
  try {
    if (app.run) localStorage.setItem(RUN_STORAGE_KEY, JSON.stringify(app.run));
    else localStorage.removeItem(RUN_STORAGE_KEY);
  } catch {
    // Sin almacenamiento: la expedición dura lo que la pestaña
  }
}

function loadRun() {
  try {
    app.run = Run.restoreRun(JSON.parse(localStorage.getItem(RUN_STORAGE_KEY)));
  } catch {
    app.run = null;
  }
}

/** Aplica un paso de la expedición, lo guarda y repinta. */
function stepRun(ok) {
  if (!ok) return;
  app.runUi = {};
  saveRun();
  elMain.scrollTop = 0;
  render();
}

function handleRunAction(action, data) {
  const { run, runUi: ui } = app;
  const index = Number(data.index);
  switch (action) {
    case 'run-new':
      app.run = Run.createRun(data.hero);
      app.runCombat = null;
      return stepRun(true);
    case 'run-copy-log':
      return copyText(Run.getRunLog(run), 'Registro de la expedición copiado');
    case 'run-abandon':
      if (!ui.confirmAbandon) {
        ui.confirmAbandon = true;
        return render();
      }
      app.run = null;
      app.runCombat = null;
      return stepRun(true);
    case 'run-fight':
      app.runCombat = Run.startRunCombat(run);
      return stepRun(true);
    case 'run-finish-combat':
      Run.finishRunCombat(run, app.runCombat);
      app.runCombat = null;
      return stepRun(true);
    case 'run-take-card':
      return stepRun(Run.takeCard(run, data.card));
    case 'run-take-name':
      return stepRun(Run.takeName(run));
    case 'run-last-syl':
      return stepRun(Run.chooseLastSyllable(run, data.syl));
    case 'run-open-carve':
      ui.carving = true;
      return render();
    case 'run-carve':
      if (ui.voice) {
        return stepRun(Run.tradeOwnSyllable(run, 'otra_voz', ui.lost, { ...ui.voice, targetIndex: index }));
      }
      return stepRun(Run.takeName(run, index));
    case 'run-skip':
      return stepRun(Run.skipReward(run));
    case 'run-gift':
      app.runUi = { gift: data.gift, lost: ui.lost, picked: [] };
      return render();
    case 'run-lose':
      ui.lost = data.syl;
      return render();
    case 'run-toggle-card':
      ui.picked = ui.picked.includes(index) ? ui.picked.filter((i) => i !== index) : [...ui.picked, index].slice(-2);
      return render();
    case 'run-pick-rare':
      ui.rare = data.card;
      return render();
    case 'run-pick-voice': {
      ui.voice = { enemyId: data.enemy, sylKey: data.syl };
      return render();
    }
    case 'run-trade': {
      const detail = { olvidar: ui.picked, eco_raro: ui.rare, otra_voz: ui.voice }[ui.gift] ?? null;
      return stepRun(Run.tradeOwnSyllable(run, ui.gift, ui.lost, detail));
    }
    case 'run-back':
      app.runUi = {};
      return render();
    case 'run-keep-name':
      return stepRun(Run.keepOwnName(run));
    case 'run-rest':
      return stepRun(Run.restAtFogata(run));
    case 'run-upgrade':
      return stepRun(Run.upgradeAtFogata(run, index));
    default:
      return undefined;
  }
}

const elTabs = document.getElementById('app-tabs');
const elHud = document.getElementById('app-hud');
const elMain = document.getElementById('app-main');
const elModal = document.getElementById('app-modal');
const elToast = document.getElementById('app-toast');

function showToast(msg) {
  elToast.textContent = msg;
  elToast.classList.add('visible');
  clearTimeout(app.toastTimer);
  app.toastTimer = setTimeout(() => elToast.classList.remove('visible'), 1900);
}

async function copyText(text, okMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(okMsg);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast(okMsg);
  }
}

function startNewCombat() {
  const cardIds = expandDeckMap(app.deckMap, false);
  if (cardIds.length < 6) {
    showToast('Añade al menos 6 cartas al mazo.');
    return;
  }
  app.combat = createCombatState({
    heroId: app.heroId,
    enemyId: app.selectedEnemyId,
    deckCardIds: cardIds,
    veilEnabled: app.veilEnabled,
    recordLog: true
  });
  app.showLogModal = false;
  render();
}

async function runSimulation(decks) {
  if (app.sim.running) return;
  app.sim.running = true;
  const { fogata } = app.sim;
  try {
    const report = await runMonteCarloAsync(
      {
        enemyId: app.sim.enemyId,
        decks,
        runsPerDeck: app.sim.runs,
        veilEnabled: app.sim.veil,
        botMode: app.sim.searchBot ? 'busqueda' : 'clasico'
      },
      (progress) => showToast(`Simulando… ${Math.round(progress * 100)}%`)
    );
    app.sim.lastReport = report;
    app.sim.lastMarkdown = formatSimulationMarkdown(report, fogata);
    showToast('Simulación terminada');
  } finally {
    app.sim.running = false;
  }
  render();
}

function render() {
  for (const btn of elTabs.querySelectorAll('[data-tab]')) {
    btn.classList.toggle('active', btn.dataset.tab === app.tab);
  }

  const showsCombat = (app.tab === 'combat' || app.tab === 'run') && app.combat;
  elHud.innerHTML = showsCombat ? renderCombatHud(app) : '';

  if (app.tab === 'run') {
    elMain.innerHTML = app.runCombat ? renderCombatBody(app) : renderRun(app);
  } else if (app.tab === 'deck') {
    elMain.innerHTML = renderDeckBuilder(app);
  } else if (app.tab === 'combat') {
    elMain.innerHTML = renderCombatBody(app);
  } else {
    elMain.innerHTML = renderSimulator(app);
  }

  elModal.innerHTML = showsCombat ? renderModal(app) : '';
}

document.addEventListener('click', (ev) => {
  const tabBtn = ev.target.closest('[data-tab]');
  if (tabBtn) {
    app.tab = tabBtn.dataset.tab;
    render();
    return;
  }

  if (ev.target.closest('[data-stop="true"]') && !ev.target.closest('[data-action]')) {
    return;
  }

  const target = ev.target.closest('[data-action]');
  if (!target) return;

  const action = target.dataset.action;

  if (action.startsWith('run-')) {
    handleRunAction(action, target.dataset);
    return;
  }

  switch (action) {
    case 'select-hero': {
      const hid = target.dataset.hero;
      if (hid && hid !== app.heroId) {
        app.heroId = hid;
        const defPreset = DEFAULT_PRESET_BY_HERO[hid];
        app.activePresetId = defPreset;
        app.deckMap = { ...PRESETS[defPreset].cards };
        app.combat = null;
        showToast(`Héroe cambiado: ${PRESETS[defPreset].name}`);
        render();
      }
      break;
    }
    case 'load-preset': {
      const pid = target.dataset.preset;
      if (PRESETS[pid]) {
        app.heroId = PRESETS[pid].hero;
        app.activePresetId = pid;
        app.deckMap = { ...PRESETS[pid].cards };
        showToast(`Mazo cargado: ${PRESETS[pid].name}`);
        render();
      }
      break;
    }
    case 'deck-inc': {
      const cid = target.dataset.card;
      app.deckMap[cid] = (app.deckMap[cid] || 0) + 1;
      app.activePresetId = null;
      render();
      break;
    }
    case 'deck-dec': {
      const cid = target.dataset.card;
      if ((app.deckMap[cid] || 0) > 0) {
        app.deckMap[cid] -= 1;
        if (app.deckMap[cid] === 0) delete app.deckMap[cid];
        app.activePresetId = null;
        render();
      }
      break;
    }
    case 'start-combat-tab': {
      app.tab = 'combat';
      app.combat = null;
      render();
      break;
    }

    // === COMBATE ===
    case 'choose-enemy': {
      app.selectedEnemyId = target.dataset.enemy;
      render();
      break;
    }
    case 'begin-combat':
    case 'restart-combat': {
      startNewCombat();
      break;
    }
    case 'pick-enemy': {
      app.combat = null;
      app.showLogModal = false;
      render();
      break;
    }
    case 'select-target': {
      if (!app.combat) break;
      const idx = Number(target.dataset.index);
      const syl = app.combat.syllables[idx];
      if (syl && !syl.sealed && !syl.locked) {
        app.combat.selectedTarget = idx;
        render();
      }
      break;
    }
    case 'activate-insignia': {
      if (app.combat && activateInsignia(app.combat)) {
        render();
      }
      break;
    }
    case 'activate-equip': {
      if (app.combat && activateEquipment(app.combat, Number(target.dataset.uid))) {
        render();
      }
      break;
    }
    case 'play-card': {
      if (app.combat && playCard(app.combat, Number(target.dataset.uid))) {
        render();
      }
      break;
    }
    case 'offer-card': {
      if (app.combat && offerCard(app.combat, Number(target.dataset.uid))) {
        render();
      }
      break;
    }
    case 'end-turn': {
      if (app.combat && endTurn(app.combat)) {
        elMain.scrollTop = 0;
        render();
      }
      break;
    }
    case 'toggle-compact': {
      app.compactHand = !app.compactHand;
      render();
      break;
    }
    case 'resolve-discard': {
      if (app.combat && resolveDiscard(app.combat, Number(target.dataset.uid))) {
        render();
      }
      break;
    }
    case 'resolve-perforar': {
      if (app.combat && resolvePerforarTarget(app.combat, Number(target.dataset.index))) {
        render();
      }
      break;
    }
    case 'resolve-recover': {
      if (app.combat && resolveRecover(app.combat, Number(target.dataset.uid))) {
        render();
      }
      break;
    }
    case 'resolve-replace': {
      if (app.combat && resolveReplace(app.combat, Number(target.dataset.uid))) {
        render();
      }
      break;
    }
    case 'cancel-replace': {
      if (app.combat && cancelPendingReplace(app.combat)) {
        render();
      }
      break;
    }
    case 'open-log': {
      app.showLogModal = true;
      render();
      break;
    }
    case 'close-modal': {
      app.showLogModal = false;
      render();
      break;
    }
    case 'copy-combat-log': {
      if (app.combat) copyText(app.combat.logs.join('\n'), 'Log de combate copiado');
      break;
    }

    // === SIMULADOR ===
    case 'sim-enemy': {
      app.sim.enemyId = target.dataset.enemy;
      render();
      break;
    }
    case 'sim-runs': {
      app.sim.runs = Number(target.dataset.runs);
      render();
      break;
    }
    case 'sim-run-all': {
      const ids = Object.values(FINAL_PRESETS_BY_HERO).flat();
      const decks = ids.map((id) => ({
        heroId: PRESETS[id].hero,
        name: PRESETS[id].name,
        cardIds: expandDeckMap(PRESETS[id].cards, app.sim.fogata)
      }));
      runSimulation(decks);
      break;
    }
    case 'sim-run-hero': {
      const hid = target.dataset.hero;
      const ids = FINAL_PRESETS_BY_HERO[hid] || [];
      const decks = ids.map((id) => ({
        heroId: PRESETS[id].hero,
        name: PRESETS[id].name,
        cardIds: expandDeckMap(PRESETS[id].cards, app.sim.fogata)
      }));
      runSimulation(decks);
      break;
    }
    case 'sim-run-current': {
      const cardIds = expandDeckMap(app.deckMap, app.sim.fogata);
      runSimulation([{ heroId: app.heroId, name: `Mazo Actual (${cardIds.length})`, cardIds }]);
      break;
    }
    case 'sim-inspect': {
      const pid = target.dataset.preset;
      const p = PRESETS[pid];
      const st = runBotGame({
        botMode: app.sim.searchBot ? 'busqueda' : 'clasico',
        heroId: p.hero,
        enemyId: app.sim.enemyId,
        deckCardIds: expandDeckMap(p.cards, app.sim.fogata),
        veilEnabled: app.sim.veil,
        recordLog: true
      });
      app.sim.inspectTitle = `${p.name} · ${st.status.toUpperCase()} T${st.turn}`;
      app.sim.inspectLog = st.logs.join('\n');
      render();
      break;
    }
    case 'copy-sim-md': {
      if (app.sim.lastMarkdown) copyText(app.sim.lastMarkdown, 'Tabla Markdown copiada');
      break;
    }
    case 'copy-inspect-log': {
      if (app.sim.inspectLog) copyText(app.sim.inspectLog, 'Log del bot copiado');
      break;
    }
    default:
      break;
  }
});

document.addEventListener('change', (ev) => {
  const action = ev.target.dataset.action;
  if (action === 'toggle-veil') {
    app.veilEnabled = ev.target.checked;
  } else if (action === 'sim-toggle-veil') {
    app.sim.veil = ev.target.checked;
  } else if (action === 'sim-toggle-fogata') {
    app.sim.fogata = ev.target.checked;
  } else if (action === 'sim-toggle-search') {
    app.sim.searchBot = ev.target.checked;
  }
});

loadRun();
render();

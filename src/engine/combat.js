/**
 * Motor de Combate Puro v2.8 — El Bosque de los Umbrales
 * - Insignia de Clase preequipada en ranura fija (Buril de Hierro Frío / Cáliz de Rocío)
 * - Olvido: una sílaba abierta y empezada que no tocas en todo el turno pierde 4 de Voluntad (Anudar lo evita)
 * - Reloj de Estación (Jefe Final: +2 daño permanente cada ciclo de 3 turnos)
 * - Escudo de Glamour reactivo a la sílaba abierta con más Voluntad acumulada (ignora Anudadas)
 * - Dones al Sellar (se reciben también con Ley de Silencio / Cláusula de Silencio)
 * - Vigilia (X) de umbral compartido y Anudar para La Tejedora de Pactos
 * 100% desacoplado del DOM: funciona igual en navegador y Node.js.
 */

import { VERSION } from '../version.js';
import { HEROES } from '../data/heroes.js';
import { CARDS } from '../data/cards.js';
import { ENEMIES } from '../data/enemies.js';
import { shuffle, formatDeckSummary } from './utils.js';

export const MAX_COMPOSTURA = 40;
export const MAX_EQUIP_SLOTS = 2;
export const MAX_PACT_SLOTS = 2;
export const OLVIDO_AMOUNT = 4;
export const ESPADA_STAGGER = 3;

export function createCombatState({
  heroId = 'espadachin',
  enemyId,
  deckCardIds,
  veilEnabled = true,
  recordLog = true,
  rng = Math.random,
  // Expedición: lo que el héroe arrastra de combates anteriores
  hp = MAX_COMPOSTURA,
  maxHp = MAX_COMPOSTURA,
  signedPacts = [],
  lostSyllables = [],
  enemyScale = 1
}) {
  const heroDef = HEROES[heroId];
  if (!heroDef) throw new Error(`Héroe desconocido: ${heroId}`);
  const enemyDef = ENEMIES[enemyId];
  if (!enemyDef) throw new Error(`Enemigo desconocido: ${enemyId}`);

  let nextUid = 1;
  const makeInstance = (cardId) => ({ uid: nextUid++, id: cardId });

  const syllables = enemyDef.syllables.map((s, idx) => ({
    index: idx,
    key: s.key,
    name: s.name,
    max: Math.round(s.max * enemyScale),
    current: 0,
    shield: signedPacts.includes('raiz') && s.lockedUntil === 0 ? 3 : 0,
    sealed: false,
    locked: s.lockedUntil > 0,
    lockedUntil: s.lockedUntil,
    veiled: false,
    knotted: false,
    touched: false,
    effectId: s.effectId,
    desc: s.desc,
    donId: s.donId,
    donDesc: s.donDesc
  }));

  const startingDespistes =
    (signedPacts.includes('bruma') ? 1 : 0) + (lostSyllables.includes('memoria') ? 1 : 0);

  const state = {
    heroId,
    heroName: heroDef.name,
    insignia: {
      ...heroDef.insignia,
      usedThisTurn: false
    },
    enemyId,
    enemyName: enemyDef.name,
    veilEnabled: Boolean(veilEnabled && enemyDef.supportsVeil),
    recordLog,
    rng,
    makeInstance,

    // Recursos jugador
    hp: Math.min(hp, maxHp),
    maxHp,
    calma: 0,
    essence: 0,
    storedEssence: 0,
    extraDrawNextTurn: 0,

    // Turno
    turn: 0,
    status: 'active', // 'active' | 'victory' | 'defeat'
    defeatCause: null,

    // Pilas
    drawPile: shuffle([...deckCardIds, ...Array(startingDespistes).fill('despiste_persistente')].map(makeInstance), rng),
    hand: [],
    discardPile: [],
    exhaustPile: [],

    // Mesa (sin Insignia)
    equipment: [], // { uid, id, usedThisTurn }
    pacts: [],     // { uid, id }

    // Enemigo
    syllables,
    selectedTarget: 0,
    sealedOrder: [],

    // Contadores de turno
    cardsPlayedThisTurn: 0,
    attacksPlayedThisTurn: 0,
    offersThisTurn: 0,
    sealedThisTurn: 0,
    sealedLastTurn: false,
    damageDealtThisTurn: 0,
    peakTurnDamage: 0,
    guanteleteTriggeredThisTurn: false,
    clausulaTriggeredThisTurn: false,

    // Buffs de turno / combate
    insigniaEspadaActive: false,
    nextAttackBonus: 0,          // Trazo Fluido (+2), Don I. Espina (+2)
    firstAttackBonus: (signedPacts.includes('canto') ? 2 : 0) + (signedPacts.includes('canto_menor') ? 1 : 0), // Don II. Cenit (+2), Don III. Astas (+2) al 1.er trazo/turno
    doubleNextAttack: false,
    enemyDamageReductionThisTurn: 0,

    // Cola de Vigilias preparadas por acciones este turno
    queuedVigilias: [],

    // Leyes / estados persistentes del combate
    laws: {
      maxCardsPerTurn: null,
      offerPain: 0,
      ocasoZeroEssence: false,
      escarchaHand5: false
    },
    nextTurnZeroEssence: false,

    // Expedición
    signedPacts,
    lostSyllables,
    lastSealedKey: null,
    sealGroup: [], // sílabas selladas por la misma acción (para elegir cuál fue la última)
    cardsPlayedLastTurn: 0,
    saviaUsedThisTurn: false,
    astasUsedThisTurn: false,

    // Rastreanombres
    familiar: null,
    exhaustedThisTurn: 0,
    familiarUsedThisTurn: false,

    // Decisiones pendientes
    pending: null,

    // Log textual
    logs: []
  };

  log(
    state,
    `=== PLAYTEST ${VERSION}: ${heroDef.name} (${heroDef.insignia.name}) vs ${enemyDef.name}${state.veilEnabled ? ' [Bajo el Velo]' : ''} ===`
  );
  log(state, `Mazo (${deckCardIds.length} cartas): ${formatDeckSummary(deckCardIds, CARDS)}`);

  if (state.veilEnabled) {
    const openIndices = syllables.filter((s) => !s.locked).map((s) => s.index);
    const chosen = shuffle(openIndices, rng).slice(0, enemyDef.veilCount || 2);
    for (const idx of chosen) syllables[idx].veiled = true;
    const names = chosen
      .sort((a, b) => a - b)
      .map((i) => syllables[i].name)
      .join(', ');
    log(state, `[Bajo el Velo] ${chosen.length} estaciones comienzan ocultas: ${names}.`);
  }

  startTurn(state);
  return state;
}

export function log(state, line) {
  if (state.recordLog) state.logs.push(line);
}

export function getSealedCount(state) {
  return state.syllables.filter((s) => s.sealed).length;
}

export function getOpenSyllables(state) {
  return state.syllables.filter((s) => !s.sealed && !s.locked);
}

/** Sílaba que perderá Voluntad por Olvido si nada la toca antes del próximo turno. */
export function isFading(syl) {
  return !syl.sealed && !syl.locked && !syl.knotted && !syl.touched && syl.current > 0;
}

/** Olvido: se aplica tras el turno enemigo, antes de empezar el siguiente. */
function applyOlvido(state) {
  for (const s of state.syllables) {
    if (!isFading(s)) continue;
    const lost = Math.min(OLVIDO_AMOUNT, s.current);
    s.current -= lost;
    log(state, `  🍂 [Olvido] ${s.name} no fue tocada: pierde ${lost} de Voluntad (${s.current}/${s.max}).`);
  }
}

export function getSeasonClockBonus(state) {
  const enemyDef = ENEMIES[state.enemyId];
  if (!enemyDef || !enemyDef.hasSeasonClock) return 0;
  return Math.floor((Math.max(1, state.turn) - 1) / 3) * 2;
}

// === Rastreanombres: pila de Agotadas, Voluntad Etérea y Familiar ===

/** Cartas propias en la pila de Agotadas (los Despistes no cuentan). */
export function getOwnExhaustedCount(state) {
  return state.exhaustPile.filter((c) => CARDS[c.id].type !== 'estado').length;
}

function getPackBonus(state) {
  return state.pacts.reduce((acc, p) => acc + (CARDS[p.id].packBonus || 0), 0);
}

/**
 * Graba Voluntad de un efecto automático (Búho, Familiar, Talismán...).
 * La Etérea ignora el Escudo de Glamour, pero no cuenta como toque contra el Olvido.
 */
function etchEffect(state, amount, sourceName, { etherea = true, index = null } = {}) {
  if (state.status !== 'active' || amount <= 0) return;
  if (index === null) ensureValidTarget(state);
  const idx = index ?? state.selectedTarget;
  const syl = state.syllables[idx];
  if (!syl || syl.sealed || syl.locked) return;
  log(state, `  ↳ [${sourceName}] Graba ${amount} de Voluntad${etherea ? ' Etérea' : ''} en ${syl.name}.`);
  applyDamageToSyllable(state, idx, amount, { isOverflow: true, etherea, countsAsTouch: !etherea });
}

/** Mueve una carta a la pila de Agotadas y dispara lo que dependa de ello. */
function exhaustCard(state, inst) {
  state.exhaustPile.push({ uid: inst.uid, id: inst.id });
  if (CARDS[inst.id].type === 'estado') return;
  state.exhaustedThisTurn += 1;
  for (const pact of [...state.pacts]) {
    const def = CARDS[pact.id];
    if (!def.exhaustEtch || state.status !== 'active') continue;
    state.calma += 2;
    log(state, `  ↳ [${def.name}] +2 Calma (Total: ${state.calma}).`);
    etchEffect(state, def.exhaustEtch, def.name);
  }
}

/** Truco de una criatura reclutada (una vez por turno). */
function triggerRecruit(state, trigger) {
  if (state.status !== 'active' || !state.familiar || state.familiarUsedThisTurn) return;
  const fam = CARDS[state.familiar.id];
  if (fam.trick?.trigger !== trigger) return;
  state.familiarUsedThisTurn = true;
  const { kind, amount } = fam.trick;
  if (kind === 'etch') {
    etchEffect(state, amount + getPackBonus(state), fam.name);
  } else if (kind === 'essence') {
    state.essence += amount;
    log(state, `  ↳ [${fam.name}] +${amount} Esencia (Total: ${state.essence}).`);
  } else if (kind === 'calma') {
    state.calma += amount;
    log(state, `  ↳ [${fam.name}] +${amount} Calma (Total: ${state.calma}).`);
  } else if (kind === 'draw') {
    log(state, `  ↳ [${fam.name}] Robas ${amount}.`);
    drawCards(state, amount, true);
  }
}

// === Pactos firmados con una criatura (Expedición, Tejedora) ===
export function hasSigned(state, key) {
  return state.signedPacts.includes(key);
}

function applySignedPactsAtTurnStart(state) {
  if (state.turn === 1 && state.lostSyllables.includes('aliento')) {
    state.essence = 0;
    log(state, '  [Nombre perdido: Aliento] Empiezas con 0 de Esencia.');
  }
  const gain = (key, amount, resource, label) => {
    state[key] += amount;
    log(state, `  [${label}] +${amount} ${resource} (Total: ${state[key]}).`);
  };
  if (state.turn === 1) {
    if (hasSigned(state, 'hurto')) gain('essence', 2, 'Esencia', 'Pacto de Hurto');
    if (hasSigned(state, 'hurto_menor')) gain('essence', 1, 'Esencia', 'Pacto menor de Hurto');
  } else {
    if (hasSigned(state, 'eco') && state.cardsPlayedLastTurn <= 3) gain('essence', 1, 'Esencia', 'Pacto de Eco');
    if (hasSigned(state, 'eco_menor') && state.cardsPlayedLastTurn <= 2) gain('essence', 1, 'Esencia', 'Pacto menor de Eco');
  }
  if (state.turn <= 2) {
    if (hasSigned(state, 'brillo')) gain('calma', 5, 'Calma', 'Pacto de Brillo');
    if (hasSigned(state, 'brillo_menor')) gain('calma', 3, 'Calma', 'Pacto menor de Brillo');
  }
  if (hasSigned(state, 'raiz')) {
    state.calma += 2;
    log(state, `  [Pacto de Raíz] +2 Calma (Total: ${state.calma}).`);
  }
}

/** Reacciones del Familiar a jugar una carta. */
function triggerFamiliarOnPlay(state, def) {
  if (state.status !== 'active' || !state.familiar) return;
  if (def.subtype === 'ataque') triggerRecruit(state, 'trazo');
  if (state.status !== 'active' || !state.familiar) return;
  const fam = CARDS[state.familiar.id];
  const amount = (fam.familiarEtch || 0) + getPackBonus(state);
  if (fam.id === 'liebre' && !state.familiarUsedThisTurn && state.cardsPlayedThisTurn === 3) {
    state.familiarUsedThisTurn = true;
    const mainIdx = state.selectedTarget;
    etchEffect(state, amount, fam.name);
    const other = getOpenSyllables(state).find((x) => x.index !== mainIdx);
    if (other) etchEffect(state, 1, fam.name, { index: other.index });
  } else if ((fam.baseId || fam.id) === 'zorro_zarza' && def.subtype === 'ataque') {
    etchEffect(state, amount, fam.name);
  }
}

function triggerFamiliarOnOffer(state) {
  triggerRecruit(state, 'ofrenda');
  if (state.status !== 'active' || state.familiar?.id !== 'polilla' || state.familiarUsedThisTurn) return;
  const fam = CARDS[state.familiar.id];
  state.familiarUsedThisTurn = true;
  state.calma += 2;
  log(state, `  ↳ [${fam.name}] +2 Calma (Total: ${state.calma}).`);
  etchEffect(state, fam.familiarEtch + getPackBonus(state), fam.name);
}

export function hasEquip(state, cardId) {
  return state.equipment.some((e) => e.id === cardId);
}

export function hasPact(state, cardId) {
  return state.pacts.some((p) => p.id === cardId);
}

export function getTablePermanentCount(state) {
  return state.equipment.length + state.pacts.length;
}

export function getCurrentIntent(state) {
  const enemyDef = ENEMIES[state.enemyId];
  const base = enemyDef.getIntent(Math.max(1, state.turn), getSealedCount(state));
  const seasonClockBonus = getSeasonClockBonus(state);
  const cantoPenalty = base.damage > 0 && hasSigned(state, 'canto') ? 1 : 0;
  const rawDamage = base.damage + seasonClockBonus + cantoPenalty;
  const finalDamage = Math.max(0, rawDamage - state.enemyDamageReductionThisTurn);
  return {
    ...base,
    baseDamage: base.damage,
    seasonClockBonus,
    reduction: state.enemyDamageReductionThisTurn,
    damage: finalDamage
  };
}

/**
 * Devuelve resumen del umbral compartido de Vigilia activo en este turno.
 * { maxThreshold, readyCount, totalCount }
 */
export function getVigiliaStatus(state) {
  const all = [];
  for (const v of state.queuedVigilias) all.push(v);
  for (const p of state.pacts) {
    const def = CARDS[p.id];
    if (def.vigilia) all.push(def.vigilia);
  }
  if (all.length === 0) return { maxThreshold: 0, readyCount: 0, totalCount: 0 };
  const maxThreshold = Math.max(...all.map((v) => v.cost));
  const readyCount = all.filter((v) => v.cost <= state.essence).length;
  return { maxThreshold, readyCount, totalCount: all.length };
}

export function ensureValidTarget(state) {
  const cur = state.syllables[state.selectedTarget];
  if (cur && !cur.sealed && !cur.locked) return;
  const open = getOpenSyllables(state);
  if (open.length > 0) state.selectedTarget = open[0].index;
}

export function startTurn(state) {
  if (state.status !== 'active') return;

  if (state.turn > 0) {
    applyOlvido(state);
    state.sealedLastTurn = state.sealedThisTurn > 0;
    state.cardsPlayedLastTurn = state.cardsPlayedThisTurn;
  }

  state.turn += 1;
  state.calma = 0;
  state.cardsPlayedThisTurn = 0;
  state.attacksPlayedThisTurn = 0;
  state.offersThisTurn = 0;
  state.sealedThisTurn = 0;
  state.damageDealtThisTurn = 0;
  state.guanteleteTriggeredThisTurn = false;
  state.clausulaTriggeredThisTurn = false;
  state.insignia.usedThisTurn = false;
  state.insigniaEspadaActive = false;
  state.nextAttackBonus = 0;
  state.doubleNextAttack = false;
  state.enemyDamageReductionThisTurn = 0;
  state.queuedVigilias = [];
  state.exhaustedThisTurn = 0;
  state.familiarUsedThisTurn = false;
  state.saviaUsedThisTurn = false;
  state.astasUsedThisTurn = false;

  for (const eq of state.equipment) eq.usedThisTurn = false;
  for (const s of state.syllables) {
    s.knotted = false;
    s.touched = false;
  }

  const clockBonus = getSeasonClockBonus(state);
  log(state, `
--- TURNO ${state.turn}${clockBonus > 0 ? ` [Reloj Estación +${clockBonus}]` : ''} ---`);

  if (state.laws.ocasoZeroEssence) {
    state.essence = 0;
    log(state, '  [Ley del Ocaso] Empiezas con 0 de Esencia base.');
  } else if (state.nextTurnZeroEssence) {
    state.essence = 0;
    state.nextTurnZeroEssence = false;
    log(state, '  [Peso del Claro] Empiezas con 0 de Esencia base este turno.');
  } else {
    state.essence = 1;
  }

  applySignedPactsAtTurnStart(state);

  if (getPackBonus(state) > 0 && state.familiar) {
    state.essence += 1;
    log(state, `  [Pacto de la Manada] +1 Esencia (Total: ${state.essence}).`);
  }

  if (state.storedEssence > 0) {
    state.essence += state.storedEssence;
    log(state, `  [Reloj de Rocío] Recuperas +${state.storedEssence} Esencia guardada (Total: ${state.essence}).`);
    state.storedEssence = 0;
  }

  for (const p of state.pacts) {
    if (p.id === 'pacto_abundancia') {
      const others = Math.max(0, getTablePermanentCount(state) - 1);
      state.essence += 1;
      const calmaGain = others * 2;
      state.calma += calmaGain;
      log(
        state,
        `  [Pacto de Abundancia] +1 Esencia (Total: ${state.essence}) y +${calmaGain} Calma (${others} otros permanentes).`
      );
    }
  }

  let drawCount = state.laws.escarchaHand5 ? 5 : 6;
  if (state.laws.escarchaHand5) {
    log(state, '  [Ley de la Escarcha] Robas 5 cartas en lugar de 6.');
  }
  if (state.extraDrawNextTurn > 0) {
    drawCount += state.extraDrawNextTurn;
    log(state, `  [Reverencia Helada] +${state.extraDrawNextTurn} carta extra al robar.`);
    state.extraDrawNextTurn = 0;
  }

  if (hasSigned(state, 'bruma')) {
    drawCount += 1;
    log(state, '  [Pacto de Bruma] Robas 1 carta más.');
  }
  if (state.turn <= 2 && hasSigned(state, 'bruma_menor')) {
    drawCount += 1;
    log(state, '  [Pacto menor de Bruma] Robas 1 carta más.');
  }
  if (state.turn === 1 && state.lostSyllables.includes('paso')) {
    drawCount -= 2;
    log(state, '  [Nombre perdido: Paso] Robas 2 cartas menos.');
  }

  const drawn = drawCards(state, drawCount, false);
  const handNames = drawn.map((c) => CARDS[c.id].name).join(', ');
  log(state, `Mano inicial (${state.hand.length}): ${handNames}`);

  ensureValidTarget(state);
}

export function drawCards(state, count, logDraw = true) {
  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (state.drawPile.length === 0) {
      if (state.discardPile.length === 0) break;
      state.drawPile = shuffle(state.discardPile, state.rng);
      state.discardPile = [];
      log(state, '  [Mazo] Descarte barajado en el mazo de robo.');
    }
    const card = state.drawPile.pop();
    if (card) {
      state.hand.push(card);
      drawn.push(card);
    }
  }
  if (logDraw && drawn.length > 0) {
    log(state, `  [Robo] +${drawn.length}: ${drawn.map((c) => CARDS[c.id].name).join(', ')}`);
  }
  return drawn;
}

export function computeAttackPreview(state, cardId) {
  const def = CARDS[cardId];
  if (!def || def.subtype !== 'ataque') return { damage: 0, perforar: false };

  let base = def.damage || 0;
  if (def.damagePerAttack) {
    base = def.damagePerAttack * (state.attacksPlayedThisTurn + 1);
  }
  if (def.damagePerTablePermanent) {
    base += def.damagePerTablePermanent * getTablePermanentCount(state);
  }
  if (def.familiarDamage && state.familiar) base += def.familiarDamage;
  if (def.damagePerExhausted) base += def.damagePerExhausted * getOwnExhaustedCount(state);
  if (def.soloBonus && getOpenSyllables(state).length === 1) {
    base += def.soloBonus;
  }

  let total = base + (def.carve?.bonus || 0);
  if (state.firstAttackBonus > 0 && state.attacksPlayedThisTurn === 0) {
    total += state.firstAttackBonus;
  }
  if (state.insigniaEspadaActive) total += 1;
  if (state.nextAttackBonus > 0) total += state.nextAttackBonus;
  if (hasEquip(state, 'vaina_espino') && state.attacksPlayedThisTurn === 0) total += 3;
  if (hasPact(state, 'pacto_filo')) total += 5;
  if (state.doubleNextAttack) total *= 2;

  const perforar = Boolean(
    !def.aoe &&
    !def.cannotSeal &&
    (def.perforar ||
      (hasEquip(state, 'vaina_espino') && state.attacksPlayedThisTurn === 0) ||
      hasPact(state, 'pacto_filo'))
  );

  return { damage: total, perforar };
}

export function canActivateInsignia(state) {
  return Boolean(
    state.status === 'active' &&
    !state.pending &&
    state.insignia.activatable &&
    !state.insignia.usedThisTurn
  );
}

export function activateInsignia(state) {
  if (!canActivateInsignia(state)) return false;
  state.sealGroup = [];
  state.insignia.usedThisTurn = true;

  if (state.insignia.id === 'espada_hierro_frio') {
    state.insigniaEspadaActive = true;
    log(state, `[Insignia] Buril de Hierro Frío -> +1 Voluntad al próximo trazo (si sella: roba 1 y -${ESPADA_STAGGER} al daño enemigo).`);
  } else if (state.insignia.id === 'buho_musgo') {
    log(state, '[Insignia] Búho de Musgo.');
    etchEffect(state, 1 + (state.familiar ? 1 : 0) + getPackBonus(state), 'Búho de Musgo');
  } else if (state.insignia.id === 'caliz_rocio') {
    state.calma += 2;
    if (state.turn >= 2 && !state.sealedLastTurn) {
      state.essence += 1;
      log(
        state,
        `[Insignia] Cáliz de Rocío -> +2 Calma (Total: ${state.calma}) y +1 Esencia por contención (Total: ${state.essence}).`
      );
    } else {
      log(state, `[Insignia] Cáliz de Rocío -> +2 Calma (Total: ${state.calma}).`);
    }
  }
  return true;
}

export function canPlayCard(state, uid) {
  if (state.status !== 'active' || state.pending) return { ok: false, reason: 'Acción bloqueada' };
  const inst = state.hand.find((c) => c.uid === uid);
  if (!inst) return { ok: false, reason: 'Carta no encontrada' };
  const def = CARDS[inst.id];
  if (def.unplayable) return { ok: false, reason: 'No jugable' };
  if (state.essence < def.cost) return { ok: false, reason: 'Esencia insuficiente' };
  if (
    state.laws.maxCardsPerTurn !== null &&
    state.cardsPlayedThisTurn >= state.laws.maxCardsPerTurn
  ) {
    return { ok: false, reason: `Ley: máx ${state.laws.maxCardsPerTurn} cartas/turno` };
  }
  if (def.subtype === 'ataque' && hasPact(state, 'pacto_filo') && state.attacksPlayedThisTurn >= 1) {
    return { ok: false, reason: 'Pacto del Trazo Único: máx 1 trazo/turno' };
  }
  return { ok: true };
}

export function canOfferCard(state, uid) {
  if (state.status !== 'active' || state.pending) return { ok: false, reason: 'Acción bloqueada' };
  const inst = state.hand.find((c) => c.uid === uid);
  if (!inst) return { ok: false, reason: 'Carta no encontrada' };
  const def = CARDS[inst.id];
  if (!def.offer || def.offer <= 0) return { ok: false, reason: 'Ofrenda 0' };
  return { ok: true };
}

export function canActivateEquipment(state, uid) {
  if (state.status !== 'active' || state.pending) return false;
  const eq = state.equipment.find((e) => e.uid === uid);
  if (!eq || eq.usedThisTurn) return false;
  const def = CARDS[eq.id];
  return Boolean(def && def.activatable);
}

export function activateEquipment(state, uid) {
  if (!canActivateEquipment(state, uid)) return false;
  state.sealGroup = [];
  const eq = state.equipment.find((e) => e.uid === uid);
  eq.usedThisTurn = true;
  const eqDef = CARDS[eq.id];
  if (eqDef.activateEtch) {
    log(state, `[Activar] ${eqDef.name}.`);
    etchEffect(state, eqDef.activateEtch, eqDef.name, { etherea: false });
  }
  if (eqDef.activateExhausts) {
    state.essence += 1;
    state.equipment = state.equipment.filter((e) => e.uid !== uid);
    log(state, `[Activar] ${eqDef.name} -> +1 Esencia (Total: ${state.essence}) y se Agota.`);
    exhaustCard(state, eq);
  }
  if (eq.id === 'piedra_alba' || eq.id === 'reloj_rocio') {
    state.essence += 1;
    log(state, `[Activar] ${CARDS[eq.id].name} -> +1 Esencia (Total: ${state.essence}).`);
  }
  return true;
}

export function offerCard(state, uid) {
  const check = canOfferCard(state, uid);
  if (!check.ok) return false;
  state.sealGroup = [];

  const idx = state.hand.findIndex((c) => c.uid === uid);
  if (idx === -1) return false;
  const [inst] = state.hand.splice(idx, 1);
  const def = CARDS[inst.id];

  state.essence += def.offer;
  state.offersThisTurn += 1;

  if (def.offerExhausts) {
    log(state, `[Ofrenda] ${def.name} (Agotada) -> +${def.offer} Esencia (Total: ${state.essence})`);
    if (state.insignia.id === 'buho_musgo') {
      state.calma += 2;
      log(state, `  ↳ [Búho de Musgo] +2 Calma (Total: ${state.calma}).`);
    }
    exhaustCard(state, inst);
    if (state.status !== 'active') return true;
  } else {
    state.discardPile.push(inst);
    log(state, `[Ofrenda] ${def.name} -> +${def.offer} Esencia (Total: ${state.essence})`);
  }

  if (hasSigned(state, 'savia') && !state.saviaUsedThisTurn) {
    state.saviaUsedThisTurn = true;
    state.essence += 1;
    log(state, `  ↳ [Pacto de Savia] +1 Esencia (Total: ${state.essence}).`);
    applyPlayerDamage(state, 1, 'Pacto de Savia', true);
    if (state.status !== 'active') return true;
  }

  if (state.laws.offerPain > 0) {
    applyPlayerDamage(state, state.laws.offerPain, 'Ley de II. Savia', true);
    if (state.status !== 'active') return true;
  }

  if (def.offerEffect === 'next_attack_plus_2') {
    state.nextAttackBonus += 2;
    log(state, `  ↳ Efecto ${def.name}: próximo trazo gana +2 de Voluntad.`);
  } else if (def.offerEffect === 'draw_1') {
    log(state, `  ↳ Efecto ${def.name}: robas 1 carta.`);
    drawCards(state, 1, true);
  } else if (def.offerEffect === 'etch') {
    etchEffect(state, def.offerEtch, def.name);
  }
  if (def.offerCalma) {
    state.calma += def.offerCalma;
    log(state, `  ↳ Efecto ${def.name}: +${def.offerCalma} Calma (Total: ${state.calma}).`);
  }
  triggerFamiliarOnOffer(state);

  return true;
}

export function playCard(state, uid, { targetIndex = null, replaceSlotUid = null } = {}) {
  const check = canPlayCard(state, uid);
  if (!check.ok) return false;
  state.sealGroup = [];

  const idx = state.hand.findIndex((c) => c.uid === uid);
  if (idx === -1) return false;
  const inst = state.hand[idx];
  const def = CARDS[inst.id];

  if (def.type === 'equipo' && state.equipment.length >= MAX_EQUIP_SLOTS) {
    if (replaceSlotUid === null) {
      state.pending = { type: 'replace', slotType: 'equipo', cardUid: uid };
      return true;
    }
    const rIdx = state.equipment.findIndex((e) => e.uid === replaceSlotUid);
    if (rIdx === -1) return false;
    const [removed] = state.equipment.splice(rIdx, 1);
    state.discardPile.push({ uid: removed.uid, id: removed.id });
    log(state, `[Mesa] ${CARDS[removed.id].name} reemplazado y enviado al descarte.`);
  }

  if (def.type === 'pacto' && state.pacts.length >= MAX_PACT_SLOTS) {
    if (replaceSlotUid === null) {
      state.pending = { type: 'replace', slotType: 'pacto', cardUid: uid };
      return true;
    }
    const rIdx = state.pacts.findIndex((p) => p.uid === replaceSlotUid);
    if (rIdx === -1) return false;
    const [removed] = state.pacts.splice(rIdx, 1);
    state.discardPile.push({ uid: removed.uid, id: removed.id });
    log(state, `[Mesa] ${CARDS[removed.id].name} reemplazado y enviado al descarte.`);
  }

  const freshIdx = state.hand.findIndex((c) => c.uid === uid);
  if (freshIdx === -1) return false;
  state.hand.splice(freshIdx, 1);
  state.essence -= def.cost;
  state.cardsPlayedThisTurn += 1;

  if (def.type === 'familiar') {
    if (state.familiar) {
      state.discardPile.push(state.familiar);
      log(state, `[Mesa] ${CARDS[state.familiar.id].name} deja su sitio y va al descarte.`);
    }
    state.familiar = { uid: inst.uid, id: inst.id };
    log(state, `[Jugar] ${def.name} (Coste ${def.cost}) -> Familiar en mesa.`);
    triggerFamiliarOnPlay(state, def);
    return true;
  }

  if (def.type === 'equipo') {
    state.equipment.push({ uid: inst.uid, id: inst.id, usedThisTurn: false });
    log(state, `[Jugar] ${def.name} (Coste ${def.cost}) -> Equipado en mesa.`);
    if (def.calmaOnPlay) {
      state.calma += def.calmaOnPlay;
      log(state, `  ↳ [${def.name}] +${def.calmaOnPlay} Calma al bajarla (Total: ${state.calma}).`);
    }
    checkGuantelete(state);
    triggerFamiliarOnPlay(state, def);
    return true;
  }

  if (def.type === 'pacto') {
    state.pacts.push({ uid: inst.uid, id: inst.id });
    log(state, `[Jugar] ${def.name} (Coste ${def.cost}) -> Pacto activo en mesa.`);
    checkGuantelete(state);
    triggerFamiliarOnPlay(state, def);
    return true;
  }

  const destinationPile = def.exhaustOnPlay ? state.exhaustPile : state.discardPile;

  // Acciones NO ataque
  if (def.subtype !== 'ataque') {
    if (def.hero === 'rastreanombres') {
      playTrackerAction(state, inst, def);
      triggerFamiliarOnPlay(state, def);
      return true;
    }
    destinationPile.push(inst);

    if (def.id === 'afilar') {
      state.doubleNextAttack = true;
      log(
        state,
        `[Jugar] ${def.name} (Coste ${def.cost}) -> Próximo trazo graba el DOBLE de Voluntad${def.exhaustOnPlay ? ' (Agotada)' : ''}.`
      );
      checkGuantelete(state);
      return true;
    }

    if (def.calmaPerOffer) {
      const gain = state.offersThisTurn * def.calmaPerOffer;
      state.calma += gain;
      log(
        state,
        `[Jugar] ${def.name} (Coste ${def.cost}) -> +${gain} Calma (${state.offersThisTurn} ofrendas; Total: ${state.calma}).`
      );
      checkGuantelete(state);
      return true;
    }

    if (def.drawThenDiscard) {
      if (def.calma) state.calma += def.calma;
      const calmaPart = def.calma ? `+${def.calma} Calma (Total: ${state.calma}). ` : '';
      log(
        state,
        `[Jugar] ${def.name} (Coste ${def.cost}) -> ${calmaPart}Robas ${def.drawThenDiscard.draw} y descartas ${def.drawThenDiscard.discard}.`
      );
      drawCards(state, def.drawThenDiscard.draw, true);
      checkGuantelete(state);
      if (state.hand.length > 0) {
        state.pending = {
          type: 'discard',
          count: def.drawThenDiscard.discard,
          exhaustDespiste: Boolean(def.drawThenDiscard.exhaustDespiste)
        };
      }
      return true;
    }

    if (def.reduceEnemyDamage) {
      ensureValidTarget(state);
      const tIdx =
        targetIndex !== null &&
        state.syllables[targetIndex] &&
        !state.syllables[targetIndex].sealed &&
        !state.syllables[targetIndex].locked
          ? targetIndex
          : state.selectedTarget;
      const syl = state.syllables[tIdx];
      state.enemyDamageReductionThisTurn += def.reduceEnemyDamage;
      const removedShield = syl ? syl.shield : 0;
      if (syl) syl.shield = 0;
      log(
        state,
        `[Jugar] ${def.name} (Coste ${def.cost}) -> -${def.reduceEnemyDamage} daño enemigo este turno${removedShield > 0 ? ` y elimina ${removedShield} Escudo de ${syl.name}` : ''}.`
      );
      if (def.vigilia) {
        state.queuedVigilias.push({
          sourceId: def.id,
          name: def.name,
          targetIndex: tIdx,
          ...def.vigilia
        });
        log(state, `  ↳ Vigilia (${def.vigilia.cost}) preparada: robarás 1 carta extra el próximo turno.`);
      }
      checkGuantelete(state);
      return true;
    }

    let calmaGain = def.calma || 0;
    if (def.calmaIfNoSealThisTurn && state.sealedThisTurn === 0) {
      calmaGain = def.calmaIfNoSealThisTurn;
    }
    if (calmaGain > 0) {
      state.calma += calmaGain;
      log(state, `[Jugar] ${def.name} (Coste ${def.cost}) -> +${calmaGain} Calma (Total: ${state.calma}).`);
    }
    if (def.vigilia) {
      ensureValidTarget(state);
      const tIdx = targetIndex !== null ? targetIndex : state.selectedTarget;
      state.queuedVigilias.push({
        sourceId: def.id,
        name: def.name,
        targetIndex: tIdx,
        ...def.vigilia
      });
      log(state, `  ↳ Vigilia (${def.vigilia.cost}) preparada (${def.name}).`);
    }
    checkGuantelete(state);
    return true;
  }

  // === ATAQUES ===
  ensureValidTarget(state);
  const tIdx =
    targetIndex !== null &&
    state.syllables[targetIndex] &&
    !state.syllables[targetIndex].sealed &&
    !state.syllables[targetIndex].locked
      ? targetIndex
      : state.selectedTarget;

  const { damage, perforar } = computeAttackPreview(state, def.id);
  const espadaWasActive = state.insigniaEspadaActive;

  state.insigniaEspadaActive = false;
  state.nextAttackBonus = 0;
  state.doubleNextAttack = false;
  state.attacksPlayedThisTurn += 1;

  destinationPile.push(inst);

  if (def.calma) {
    state.calma += def.calma;
  }

  // Si un ataque también prepara Vigilia (Tejido de Nombre v2.8)
  if (def.vigilia) {
    state.queuedVigilias.push({
      sourceId: def.id,
      name: def.name,
      targetIndex: tIdx,
      ...def.vigilia
    });
  }

  // 1) Ataque AoE
  if (def.aoe) {
    const targets = getOpenSyllables(state).map((s) => s.index);
    log(
      state,
      `[Jugar] ${def.name} (Coste ${def.cost}) -> ${damage} Voluntad a TODAS las sílabas abiertas (${targets.length}).`
    );
    checkGuantelete(state);
    let sealedByThisCard = 0;
    for (const idxOpen of targets) {
      if (state.status !== 'active') break;
      const res = applyDamageToSyllable(state, idxOpen, damage, {
        perforar: false,
        sourceCardId: def.id,
        espadaDraw: false,
        calmaOnSeal: def.calmaPerSealedHit || 0,
        isOverflow: false
      });
      if (res.sealed) sealedByThisCard += 1;
    }
    if (espadaWasActive && sealedByThisCard > 0 && state.status === 'active') {
      log(state, '  ↳ [Buril de Hierro Frío] Sílaba sellada: robas 1 carta.');
      drawCards(state, 1, true);
    }
    return true;
  }

  // 2) Ataque dirigido
  const targetSyl = state.syllables[tIdx];
  log(
    state,
    `[Jugar] ${def.name} (Coste ${def.cost}) -> ${damage} Voluntad${perforar ? ' (Calar)' : ''}${def.cannotSeal ? ' (no sella)' : ''} a ${targetSyl.name}${def.calma ? ` (+${def.calma} Calma)` : ''}${def.vigilia ? ` · Vig(${def.vigilia.cost})` : ''}.`
  );

  if (def.stripsShield && targetSyl.shield > 0) {
    log(state, `  ↳ [${def.name}] Quita ${targetSyl.shield} de Escudo a ${targetSyl.name}.`);
    targetSyl.shield = 0;
  }
  if (def.drawOnPlay) {
    drawCards(state, def.drawOnPlay, true);
  }
  checkGuantelete(state);

  // Los efectos del Rastreanombres siguen al objetivo del trazo
  if (state.heroId === 'rastreanombres') state.selectedTarget = tIdx;
  const mainRes = applyDamageToSyllable(state, tIdx, damage, {
    perforar,
    sourceCardId: def.id,
    espadaDraw: espadaWasActive,
    calmaOnSeal: def.calmaOnSeal || 0,
    cannotSeal: Boolean(def.cannotSeal),
    isOverflow: false,
    etherea: Boolean(def.etherea)
  });
  if (def.carve && mainRes.sealed && state.status === 'active') {
    log(state, `  ✎ [Talla de ${def.carve.name}]`);
    triggerSyllableDon(state, { name: `tallado: ${def.carve.name}`, donId: def.carve.donId });
  }
  if (def.essenceOnSeal && mainRes.sealed && state.status === 'active') {
    state.essence += def.essenceOnSeal;
    log(state, `  ↳ [${def.name}] +${def.essenceOnSeal} Esencia al sellar (Total: ${state.essence}).`);
  }
  triggerFamiliarOnPlay(state, def);

  if (state.status === 'active' && !targetSyl.sealed) {
    if (def.revealsVeil && targetSyl.veiled) {
      targetSyl.veiled = false;
      log(state, `  ↳ [${def.name}] Velo rasgado en ${targetSyl.name}: ${targetSyl.desc}`);
    }
    if (def.knotsTarget) {
      targetSyl.knotted = true;
      log(state, `  ↳ [Anudar] ${targetSyl.name} queda Anudada (no sufre Olvido ni recibe Escudo este turno).`);
    }
    if (def.essenceOnEdge && targetSyl.current === targetSyl.max - 1) {
      state.essence += def.essenceOnEdge;
      log(state, `  ↳ [${def.name}] Sílaba dejada a 1 punto: +${def.essenceOnEdge} Esencia (Total: ${state.essence}).`);
    }
  }

  if (def.splashDamage && state.status === 'active') {
    const others = getOpenSyllables(state).filter((s) => s.index !== tIdx);
    if (others.length > 0) {
      const splashTarget = others.find((s) => s.veiled) || others[0];
      log(state, `  ↳ [${def.name}] Hilo secundario: ${def.splashDamage} Voluntad a ${splashTarget.name}.`);
      applyDamageToSyllable(state, splashTarget.index, def.splashDamage, {
        perforar: false,
        sourceCardId: def.id,
        espadaDraw: false,
        calmaOnSeal: 0,
        isOverflow: true
      });
    }
  }

  if (def.cascadeDamage && mainRes.sealed && state.status === 'active') {
    let guard = 0;
    while (state.status === 'active' && guard++ < 6) {
      const open = getOpenSyllables(state);
      if (open.length === 0) break;
      const nextTarget = open.reduce((best, s) => {
        const effS = s.max - s.current + s.shield;
        const effB = best.max - best.current + best.shield;
        return effS < effB ? s : best;
      }, open[0]);
      log(state, `  ↳ [Cierre en Cascada] Rebota ${def.cascadeDamage} Voluntad a ${nextTarget.name}.`);
      const cRes = applyDamageToSyllable(state, nextTarget.index, def.cascadeDamage, {
        perforar: false,
        sourceCardId: def.id,
        espadaDraw: false,
        calmaOnSeal: 0,
        isOverflow: true
      });
      if (!cRes.sealed) break;
    }
  }

  return true;
}

function checkGuantelete(state) {
  if (
    state.cardsPlayedThisTurn === 3 &&
    !state.guanteleteTriggeredThisTurn &&
    hasEquip(state, 'guantelete')
  ) {
    state.guanteleteTriggeredThisTurn = true;
    log(state, '  ↳ [Guante de Viento] 3.ª carta jugada: robas 1 carta.');
    drawCards(state, 1, true);
  }
}

/** Acciones del Rastreanombres que no graban Voluntad directamente. */
function playTrackerAction(state, inst, def) {
  log(state, `[Jugar] ${def.name} (Coste ${def.cost}).`);
  if (def.exhaustOnPlay) exhaustCard(state, inst);
  else state.discardPile.push(inst);
  if (state.status !== 'active') return;

  let calma = def.calma || 0;
  if (def.calmaIfExhausted && state.exhaustedThisTurn > 0) calma += def.calmaIfExhausted;
  if (def.calmaPerExhausted) {
    calma += Math.min(def.calmaPerExhaustedMax, def.calmaPerExhausted * getOwnExhaustedCount(state));
  }
  if (calma > 0) {
    state.calma += calma;
    log(state, `  ↳ +${calma} Calma (Total: ${state.calma}).`);
  }
  if (def.drawThenExhaust) {
    drawCards(state, 2, true);
    if (state.hand.length > 0) state.pending = { type: 'discard', count: 1, exhaustAny: true };
  }
  if (def.recoversPermanent) {
    state.essence += 1;
    log(state, `  ↳ +1 Esencia (Total: ${state.essence}).`);
    if (getRecoverableCards(state).length > 0) state.pending = { type: 'recover' };
    else drawCards(state, 2, true);
  }
}

export function getRecoverableCards(state) {
  return state.exhaustPile.filter((c) => CARDS[c.id].offerExhausts);
}

export function resolveRecover(state, uid) {
  if (!state.pending || state.pending.type !== 'recover') return false;
  if (!getRecoverableCards(state).some((c) => c.uid === uid)) return false;
  const idx = state.exhaustPile.findIndex((c) => c.uid === uid);
  const [inst] = state.exhaustPile.splice(idx, 1);
  state.hand.push(inst);
  state.pending = null;
  log(state, `  ↳ [Llamada de Retorno] ${CARDS[inst.id].name} vuelve a tu mano.`);
  return true;
}

export function resolveDiscard(state, uid) {
  if (!state.pending || state.pending.type !== 'discard') return false;
  const idx = state.hand.findIndex((c) => c.uid === uid);
  if (idx === -1) return false;
  const [inst] = state.hand.splice(idx, 1);
  const def = CARDS[inst.id];
  if (state.pending.exhaustAny) {
    state.pending.count -= 1;
    if (state.pending.count <= 0) state.pending = null;
    log(state, `  ↳ [Sendero Limpio] ${def.name} se Agota.`);
    exhaustCard(state, inst);
    return true;
  }
  if (state.pending.exhaustDespiste && def.type === 'estado') {
    state.exhaustPile.push(inst);
    log(state, `  ↳ [Archivo de Nombres] ${def.name} descartado y AGOTADO permanentemente.`);
  } else {
    state.discardPile.push(inst);
    log(state, `  ↳ [Descarte] ${def.name} descartada sin activar Ofrenda.`);
  }
  state.pending.count -= 1;
  if (state.pending.count <= 0) state.pending = null;
  return true;
}

export function resolveReplace(state, replaceSlotUid) {
  if (!state.pending || state.pending.type !== 'replace') return false;
  const { cardUid } = state.pending;
  state.pending = null;
  return playCard(state, cardUid, { replaceSlotUid });
}

export function cancelPendingReplace(state) {
  if (state.pending && state.pending.type === 'replace') {
    state.pending = null;
    return true;
  }
  return false;
}

export function resolvePerforarTarget(state, targetIndex) {
  if (!state.pending || state.pending.type !== 'perforar') return false;
  const syl = state.syllables[targetIndex];
  if (!syl || syl.sealed || syl.locked) return false;
  const { amount, sourceCardId } = state.pending;
  state.pending = null;
  applyDamageToSyllable(state, targetIndex, amount, {
    perforar: true,
    sourceCardId,
    espadaDraw: false,
    calmaOnSeal: 0,
    isOverflow: true
  });
  return true;
}

export function applyDamageToSyllable(
  state,
  targetIdx,
  amount,
  {
    perforar = false,
    sourceCardId = null,
    espadaDraw = false,
    calmaOnSeal = 0,
    cannotSeal = false,
    etherea = false,
    countsAsTouch = true,
    isOverflow = false
  } = {}
) {
  if (state.status !== 'active' || amount <= 0) return { sealed: false };

  const syl = state.syllables[targetIdx];
  if (!syl || syl.sealed || syl.locked) return { sealed: false };

  if (!isOverflow) {
    state.damageDealtThisTurn += amount;
    if (state.damageDealtThisTurn > state.peakTurnDamage) {
      state.peakTurnDamage = state.damageDealtThisTurn;
    }
  }

  if (syl.veiled) {
    syl.veiled = false;
    log(state, `  ↳ [Velo Rasgado] ${syl.name} revelada: ${syl.desc} (${syl.donDesc})`);
  }

  if (countsAsTouch) syl.touched = true;

  let rem = amount;
  if (syl.shield > 0 && !etherea) {
    const absorbed = Math.min(syl.shield, rem);
    syl.shield -= absorbed;
    rem -= absorbed;
    log(state, `  ↳ Escudo de Glamour en ${syl.name} absorbe ${absorbed} (Restante: ${syl.shield}).`);
  }

  if (cannotSeal) {
    const maxCap = syl.max - 1;
    const room = Math.max(0, maxCap - syl.current);
    const applied = Math.min(rem, room);
    syl.current += applied;
    log(state, `  ↳ ${applied} Voluntad a ${syl.name} (tope sin sellar: ${syl.current}/${syl.max}).`);
    return { sealed: false };
  }

  const needed = syl.max - syl.current;
  if (rem < needed) {
    syl.current += rem;
    const prefix = isOverflow ? '[Calar/Rebote] ' : '';
    log(state, `  ↳ ${prefix}${rem} Voluntad a ${syl.name} (${syl.current}/${syl.max}).`);
    return { sealed: false };
  }

  // Sílaba SELLADA
  syl.current = syl.max;
  syl.sealed = true;
  syl.shield = 0;
  syl.knotted = false;
  const overflow = rem - needed;
  state.sealedOrder.push(syl.name);
  state.lastSealedKey = syl.key;
  state.sealGroup = [...state.sealGroup, syl.key];
  state.sealedThisTurn += 1;

  const sealedCount = getSealedCount(state);
  const totalSyllables = state.syllables.length;
  log(state, `  ★ ¡SÍLABA SELLADA: ${syl.name}! (${sealedCount}/${totalSyllables})`);

  if (espadaDraw) {
    state.enemyDamageReductionThisTurn += ESPADA_STAGGER;
    log(state, `  ↳ [Buril de Hierro Frío] Sílaba sellada: robas 1 carta y el enemigo hace ${ESPADA_STAGGER} menos de daño este turno.`);
    drawCards(state, 1, true);
  }
  if (calmaOnSeal > 0 && sourceCardId) {
    state.calma += calmaOnSeal;
    log(state, `  ↳ [${CARDS[sourceCardId].name}] Sílaba sellada: +${calmaOnSeal} Calma (Total: ${state.calma}).`);
  }

  if (sealedCount >= totalSyllables) {
    log(state, `  ★ ¡Nombre Verdadero completado! Fin del combate inmediato.`);
    state.status = 'victory';
    state.pending = null;
    appendResultLog(state);
    return { sealed: true };
  }

  for (const s of state.syllables) {
    if (s.locked && sealedCount >= s.lockedUntil) {
      s.locked = false;
      log(state, `  🔓 ¡${s.name} se ha DESBLOQUEADO!`);
    }
  }

  const hasClausula = hasPact(state, 'clausula_silencio');
  const silenceIdx = state.pacts.findIndex((p) => p.id === 'ley_silencio' || CARDS[p.id].silencesRupture);

  if (hasClausula) {
    state.clausulaTriggeredThisTurn = true;
    log(state, `  ↳ [Cláusula de Silencio] Anula la ruptura de ${syl.name} (se agotará al fin de turno).`);
  } else if (silenceIdx !== -1) {
    const [sil] = state.pacts.splice(silenceIdx, 1);
    log(state, `  ↳ [${CARDS[sil.id].name}] Anula la ruptura de ${syl.name} y se Agota.`);
    exhaustCard(state, sil);
    if (state.status !== 'active') return { sealed: true };
  } else {
    triggerSyllableRupture(state, syl);
    if (state.status !== 'active') return { sealed: true };
  }

  triggerSyllableDon(state, syl);
  ensureValidTarget(state);
  triggerRecruit(state, 'sello');
  if (hasSigned(state, 'astas') && !state.astasUsedThisTurn && state.status === 'active') {
    state.astasUsedThisTurn = true;
    applyPlayerDamage(state, 2, 'Pacto de Astas', true);
    etchEffect(state, 4, 'Pacto de Astas', { etherea: false });
  }
  if (state.status !== 'active') return { sealed: true };
  ensureValidTarget(state);

  if (overflow > 0) {
    if (!perforar) {
      log(state, `  ↳ (${overflow} de Voluntad sobrante se pierde al no tener Calar).`);
      return { sealed: true };
    }
    const open = getOpenSyllables(state);
    if (open.length === 1) {
      log(state, `  ↳ [Calar] ${overflow} Voluntad sobrante pasa automáticamente a ${open[0].name}.`);
      applyDamageToSyllable(state, open[0].index, overflow, {
        perforar: true,
        sourceCardId,
        espadaDraw: false,
        calmaOnSeal: 0,
        isOverflow: true
      });
    } else if (open.length > 1) {
      log(state, `  ↳ [Calar] Sobran ${overflow} de Voluntad. Elige sílaba destino.`);
      state.pending = { type: 'perforar', amount: overflow, sourceCardId };
    }
  }

  return { sealed: true };
}

function triggerSyllableDon(state, syl) {
  switch (syl.donId) {
    case 'don_next_atk_2':
      state.nextAttackBonus += 2;
      log(state, `  🎁 [Don ${syl.name}] +2 Voluntad a tu próximo trazo este turno.`);
      break;
    case 'don_essence_1':
      state.essence += 1;
      log(state, `  🎁 [Don ${syl.name}] +1 Esencia inmediata (Total: ${state.essence}).`);
      break;
    case 'don_draw_1':
      log(state, `  🎁 [Don ${syl.name}] Robas 1 carta.`);
      drawCards(state, 1, true);
      break;
    case 'don_calma_4':
      state.calma += 4;
      log(state, `  🎁 [Don ${syl.name}] +4 Calma inmediata (Total: ${state.calma}).`);
      break;
    case 'don_first_atk_2':
      state.firstAttackBonus += 2;
      log(state, `  🎁 [Don ${syl.name}] +2 Voluntad permanente a tu 1.er trazo cada turno (Total: +${state.firstAttackBonus}).`);
      break;
    default:
      break;
  }
}

function triggerSyllableRupture(state, syl) {
  switch (syl.effectId) {
    case 'damage_6':
      applyPlayerDamage(state, 6, 'Ruptura I. Espina', false);
      break;
    case 'damage_8':
      applyPlayerDamage(state, 8, `Ruptura ${syl.name}`, false);
      break;
    case 'damage_10':
      applyPlayerDamage(state, 10, 'Ruptura Cenit (Llamarada Solar)', false);
      break;
    case 'law_max3_cards':
      state.laws.maxCardsPerTurn = Math.min(state.laws.maxCardsPerTurn ?? 99, 3);
      log(state, '  ↳ [Ruptura Eco] Ley: máximo 3 cartas jugadas por turno.');
      break;
    case 'law_max2_cards':
      state.laws.maxCardsPerTurn = Math.min(state.laws.maxCardsPerTurn ?? 99, 2);
      log(state, '  ↳ [Ruptura Corona] Ley: máximo 2 cartas jugadas por turno.');
      break;
    case 'law_offer_pain_1':
      state.laws.offerPain += 1;
      log(state, '  ↳ [Ruptura Savia] Ley: pierdes 1 de Compostura al ofrendar.');
      break;
    case 'add_2_persistent_despistes':
      shuffleIntoDrawPile(state, 'despiste_persistente', 2);
      log(state, '  ↳ [Ruptura Bruma] 2 Despistes Persistentes barajados en tu mazo.');
      break;
    case 'steal_card': {
      const pool = [...state.drawPile, ...state.discardPile].filter((c) => CARDS[c.id].type !== 'estado');
      if (pool.length === 0) break;
      const stolen = pool[Math.floor(state.rng() * pool.length)];
      state.drawPile = state.drawPile.filter((c) => c.uid !== stolen.uid);
      state.discardPile = state.discardPile.filter((c) => c.uid !== stolen.uid);
      log(state, `  ↳ [Ruptura Hurto] La Urraca se lleva ${CARDS[stolen.id].name}: se Agota.`);
      exhaustCard(state, stolen);
      break;
    }
    case 'shield_all_open_4':
      for (const s of getOpenSyllables(state)) {
        if (!s.knotted) s.shield += 4;
      }
      log(state, `  ↳ [Ruptura ${syl.name}] +4 Escudo de Glamour en las demás sílabas abiertas.`);
      break;
    case 'brote_rupture':
      for (const s of getOpenSyllables(state)) {
        if (!s.knotted) s.shield += 4;
      }
      shuffleIntoDrawPile(state, 'despiste_persistente', 2);
      log(state, '  ↳ [Ruptura Brote] +4 Escudo en abiertas y 2 Despistes Persistentes barajados.');
      break;
    case 'law_ocaso':
      state.laws.ocasoZeroEssence = true;
      log(state, '  ↳ [Ruptura Ocaso] Ley del Ocaso: 0 Esencia base el resto del combate.');
      break;
    case 'law_escarcha':
      state.laws.escarchaHand5 = true;
      log(state, '  ↳ [Ruptura Escarcha] Ley de la Escarcha: robas 5 cartas por turno.');
      break;
    case 'solsticio_rupture': {
      const returned = [];
      if (state.familiar) {
        returned.push(CARDS[state.familiar.id].name);
        state.discardPile.push(state.familiar);
        state.familiar = null;
      }
      while (state.equipment.length > 0) {
        const eq = state.equipment.pop();
        state.discardPile.push({ uid: eq.uid, id: eq.id });
        returned.push(CARDS[eq.id].name);
      }
      while (state.pacts.length > 0) {
        const p = state.pacts.pop();
        state.discardPile.push({ uid: p.uid, id: p.id });
        returned.push(CARDS[p.id].name);
      }
      log(
        state,
        `  ↳ [Ruptura Solsticio] Desgarro del Trono: devueltos (${returned.length ? returned.join(', ') : 'ninguno'}; Insignia inmune) y 6 daño.`
      );
      applyPlayerDamage(state, 6, 'Ruptura V. Solsticio', false);
      break;
    }
    default:
      break;
  }
}

function shuffleIntoDrawPile(state, cardId, count) {
  for (let i = 0; i < count; i++) {
    state.drawPile.push(state.makeInstance(cardId));
  }
  state.drawPile = shuffle(state.drawPile, state.rng);
}

function applyPlayerDamage(state, amount, sourceLabel, bypassCalma = false) {
  if (state.status !== 'active' || amount <= 0) return { blocked: 0, dealt: 0 };
  let blocked = 0;
  let dealt = amount;
  if (!bypassCalma && state.calma > 0) {
    blocked = Math.min(state.calma, amount);
    state.calma -= blocked;
    dealt = amount - blocked;
  }
  state.hp = Math.max(0, state.hp - dealt);
  log(
    state,
    `[${sourceLabel}] ${amount} daño (bloqueado ${blocked}, recibido ${dealt} -> Compostura ${state.hp}/${state.maxHp}).`
  );
  if (state.hp <= 0) {
    state.status = 'defeat';
    state.defeatCause = sourceLabel;
    state.pending = null;
    appendResultLog(state);
  }
  return { blocked, dealt };
}

function getValidCounterTarget(state, preferredIdx = null) {
  if (preferredIdx !== null) {
    const s = state.syllables[preferredIdx];
    if (s && !s.sealed && !s.locked) return preferredIdx;
  }
  ensureValidTarget(state);
  const cur = state.syllables[state.selectedTarget];
  if (cur && !cur.sealed && !cur.locked) return cur.index;
  const open = getOpenSyllables(state);
  return open.length > 0 ? open[0].index : null;
}

export function endTurn(state) {
  if (state.status !== 'active' || state.pending) return false;
  state.sealGroup = [];

  // 1) Agotar Cláusula de Silencio si se disparó este turno
  if (state.clausulaTriggeredThisTurn) {
    const cIdx = state.pacts.findIndex((p) => p.id === 'clausula_silencio');
    if (cIdx !== -1) {
      const [cl] = state.pacts.splice(cIdx, 1);
      state.exhaustPile.push({ uid: cl.uid, id: cl.id });
      log(state, '  [Fin de turno] Cláusula de Silencio se Agota tras proteger este turno.');
    }
    state.clausulaTriggeredThisTurn = false;
  }

  // 2) Vigilia (X) por UMBRAL COMPARTIDO:
  // Si conservas al menos X de Esencia, se disparan TODAS las Vigilias con coste <= Esencia,
  // consumiendo únicamente el umbral más alto activado.
  const allVigilias = [
    ...state.queuedVigilias,
    ...state.pacts
      .filter((p) => CARDS[p.id].vigilia)
      .map((p) => ({
        sourceId: p.id,
        name: CARDS[p.id].name,
        targetIndex: state.selectedTarget,
        ...CARDS[p.id].vigilia
      }))
  ];

  const triggeredVigilias = allVigilias.filter((v) => v.cost <= state.essence);
  const activeCounters = [];
  let reciprocidadDoubled = false;

  if (triggeredVigilias.length > 0) {
    const spentThreshold = Math.max(...triggeredVigilias.map((v) => v.cost));
    state.essence -= spentThreshold;
    log(
      state,
      `  [Vigilia umbral ${spentThreshold}✨] Se activan ${triggeredVigilias.length} efecto(s) (Esencia restante: ${state.essence}).`
    );

    for (const v of triggeredVigilias) {
      if (v.type === 'reverencia_helada') {
        state.extraDrawNextTurn += v.drawNextTurn;
        log(state, `    ↳ ${v.name}: robarás +${v.drawNextTurn} carta el próximo turno.`);
      } else if (v.type === 'tejido_nombre') {
        state.calma += v.calma;
        log(state, `    ↳ ${v.name}: +${v.calma} Calma (Total: ${state.calma}).`);
      } else if (v.type === 'pacto_espejo') {
        if (v.calma > 0) state.calma += v.calma;
        activeCounters.push(v);
        log(state, `    ↳ ${v.name}: +${v.calma} Calma (Total: ${state.calma}) y respuesta preparada.`);
      } else if (v.type === 'ley_reciprocidad') {
        reciprocidadDoubled = true;
        log(state, `    ↳ ${v.name}: Voluntad de Reciprocidad DUPLICADA este turno (6 Vol/evento).`);
      } else {
        activeCounters.push(v);
        log(state, `    ↳ ${v.name}: respuesta preparada.`);
      }
    }
  }

  // 3) Pasiva de Reloj de Rocío: conservar hasta 1 Esencia sobrante tras el umbral de Vigilia
  if (state.essence > 0 && hasEquip(state, 'reloj_rocio')) {
    const saved = Math.min(1, state.essence);
    state.storedEssence = saved;
    state.essence -= saved;
    log(state, `  [Reloj de Rocío] Conservas ${saved} de Esencia para el próximo turno.`);
  }

  // 4) Descartar mano (Despistes Efímeros se Agotan)
  const exhaustedEphemerals = [];
  while (state.hand.length > 0) {
    const inst = state.hand.pop();
    if (CARDS[inst.id].ephemeral) {
      state.exhaustPile.push(inst);
      exhaustedEphemerals.push(CARDS[inst.id].name);
    } else {
      state.discardPile.push(inst);
    }
  }
  if (exhaustedEphemerals.length > 0) {
    log(state, `  [Fin de turno] Agotados en mano: ${exhaustedEphemerals.join(', ')}.`);
  }

  // Pacto de Corona (Expedición)
  if (hasSigned(state, 'corona') && state.cardsPlayedThisTurn <= 2) {
    etchEffect(state, 4, 'Pacto de Corona', { etherea: false });
    if (state.status !== 'active') return true;
  }

  // 5) Turno del Enemigo
  const intent = getCurrentIntent(state);
  const reciprocidadCount = state.pacts.filter((p) => p.id === 'ley_reciprocidad').length;
  const baseRecip = CARDS.ley_reciprocidad.passiveDamage || 3;
  const reciprocidadDmg = reciprocidadDoubled ? baseRecip * 2 : baseRecip;

  const triggerReciprocidad = (reason) => {
    for (let i = 0; i < reciprocidadCount; i++) {
      if (state.status !== 'active') return;
      const tIdx = getValidCounterTarget(state);
      if (tIdx === null) return;
      log(state, `  ↳ [Ley de Reciprocidad] (${reason}) -> ${reciprocidadDmg} Voluntad a ${state.syllables[tIdx].name}.`);
      applyDamageToSyllable(state, tIdx, reciprocidadDmg, { isOverflow: true });
    }
  };

  // 5a) Escudo de Glamour reactivo
  if (intent.shield && state.status === 'active') {
    const eligible = getOpenSyllables(state).filter((s) => !s.knotted);
    if (eligible.length > 0) {
      const target = eligible.reduce((best, s) => {
        if (s.current !== best.current) return s.current > best.current ? s : best;
        return s.max > best.max ? s : best;
      }, eligible[0]);
      target.shield += intent.shield.amount;
      log(
        state,
        `[${intent.name}] +${intent.shield.amount} Escudo de Glamour en ${target.name} (Escudo: ${target.shield}).`
      );
      triggerReciprocidad('Escudo enemigo');
    } else {
      log(state, `[${intent.name}] Escudo bloqueado: todas las sílabas abiertas están Anudadas.`);
    }
  }

  // 5b) Barajar Despiste Efímero
  if (intent.addEphemeralDespiste && state.status === 'active') {
    shuffleIntoDrawPile(state, 'despiste_efimero', intent.addEphemeralDespiste);
    log(state, `[${intent.name}] Baraja ${intent.addEphemeralDespiste} Despiste Efímero en tu mazo de robo.`);
    triggerReciprocidad('Despiste barajado');
  }

  if (intent.zeroEssenceNextTurn) {
    state.nextTurnZeroEssence = true;
  }

  // 5c) Ataque enemigo
  let damageResult = { blocked: 0, dealt: 0 };
  if (intent.damage > 0 && state.status === 'active') {
    const notes = [
      intent.seasonClockBonus > 0 ? `+${intent.seasonClockBonus} Reloj` : '',
      intent.reduction > 0 ? `-${intent.reduction} reducción` : ''
    ].filter(Boolean);
    const label = notes.length ? `${intent.name} (${notes.join(', ')})` : intent.name;
    damageResult = applyPlayerDamage(state, intent.damage, label, false);
    if (state.status === 'active') {
      triggerReciprocidad('Ataque enemigo');
      if (hasSigned(state, 'espina')) etchEffect(state, 2, 'Pacto de Espina', { etherea: false });
      if (hasSigned(state, 'espina_menor')) etchEffect(state, 1, 'Pacto menor de Espina', { etherea: false });
    }
  }

  // 5d) Contraataques de Vigilia
  for (const v of activeCounters) {
    if (state.status !== 'active') break;
    const tIdx = getValidCounterTarget(state, v.targetIndex);
    if (tIdx === null) break;

    if (v.type === 'espejo_etiqueta' && intent.damage > 0) {
      log(state, `  ↳ [Vigilia: ${v.name}] Devuelve ${v.amount} Voluntad a ${state.syllables[tIdx].name}.`);
      applyDamageToSyllable(state, tIdx, v.amount, { isOverflow: true });
    } else if (v.type === 'postura_espejo' && intent.damage > 0) {
      const dmg = Math.min(v.max, damageResult.blocked);
      if (dmg > 0) {
        log(state, `  ↳ [Vigilia: ${v.name}] Bloqueaste ${damageResult.blocked} -> ${dmg} Voluntad a ${state.syllables[tIdx].name}.`);
        applyDamageToSyllable(state, tIdx, dmg, { isOverflow: true });
      }
    } else if (v.type === 'pacto_espejo') {
      const syl = state.syllables[tIdx];
      if (v.stripShield > 0 && syl.shield > 0) {
        const cleaned = Math.min(syl.shield, v.stripShield);
        syl.shield -= cleaned;
        log(state, `  ↳ [Vigilia: ${v.name}] Limpia ${cleaned} Escudo en ${syl.name}.`);
      }
      log(state, `  ↳ [Vigilia: ${v.name}] Graba ${v.damage} de Voluntad a ${syl.name}.`);
      applyDamageToSyllable(state, tIdx, v.damage, { isOverflow: true });
    }
  }

  if (state.status === 'active') {
    startTurn(state);
  }
  return true;
}

function appendResultLog(state) {
  log(state, '\n=== RESULTADO ===');
  log(state, `Estado: ${state.status === 'victory' ? 'VICTORIA' : 'DERROTA'}`);
  log(state, `Turnos totales: ${state.turn}`);
  log(state, `Compostura final: ${state.hp}/${state.maxHp}`);
  log(state, `Orden de sílabas selladas: ${state.sealedOrder.join(' -> ') || 'Ninguna'}`);
  const exhNames = state.exhaustPile.map((c) => CARDS[c.id].name);
  log(state, `Cartas agotadas (${exhNames.length}): ${exhNames.length ? exhNames.join(', ') : 'Ninguna'}`);
}

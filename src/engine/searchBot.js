/**
 * Bot buscador: juega con cualquier héroe sin reglas escritas a mano.
 *
 * En cada decisión prueba muchos turnos al azar sobre copias de la partida, los
 * puntúa después del turno enemigo y juega la primera acción del mejor. Baraja el
 * mazo de robo de cada copia, así que no sabe qué carta va a robar.
 */
import { CARDS } from '../data/cards.js';
import { shuffle } from './utils.js';
import {
  activateEquipment,
  activateInsignia,
  canActivateEquipment,
  canActivateInsignia,
  canOfferCard,
  canPlayCard,
  createCombatState,
  endTurn,
  getOpenSyllables,
  getOwnExhaustedCount,
  getRecoverableCards,
  offerCard,
  playCard,
  resolveDiscard,
  resolvePerforarTarget,
  resolveRecover,
  MAX_EQUIP_SLOTS,
  MAX_PACT_SLOTS
} from './combat.js';

export const DEFAULT_SEARCH_TRIES = 70;
const MAX_TURNS = 25;

const rand = (n) => Math.floor(Math.random() * n);
const pickOne = (list) => list[rand(list.length)];

function cloneState(s) {
  const c = { ...s, recordLog: false, logs: [], rng: Math.random };
  for (const k of ['drawPile', 'hand', 'discardPile', 'exhaustPile', 'sealedOrder', 'queuedVigilias']) {
    c[k] = s[k].slice();
  }
  for (const k of ['equipment', 'pacts', 'syllables']) c[k] = s[k].map((x) => ({ ...x }));
  c.insignia = { ...s.insignia };
  c.laws = { ...s.laws };
  c.pending = s.pending ? { ...s.pending } : null;
  c.familiar = s.familiar ? { ...s.familiar } : null;
  c.drawPile = shuffle(c.drawPile, Math.random);
  return c;
}

function listPendingActions(s) {
  switch (s.pending.type) {
    case 'discard':
      return s.hand.map((c) => ({ type: 'discard', uid: c.uid }));
    case 'recover':
      return getRecoverableCards(s).map((c) => ({ type: 'recover', uid: c.uid }));
    case 'perforar':
      return getOpenSyllables(s).map((x) => ({ type: 'calar', target: x.index }));
    default:
      return [];
  }
}

function pickRandomAction(s) {
  if (s.pending) {
    const options = listPendingActions(s);
    return options.length ? pickOne(options) : null;
  }
  const plays = [];
  const offers = [];
  if (canActivateInsignia(s)) plays.push({ type: 'insignia' });
  for (const e of s.equipment) if (canActivateEquipment(s, e.uid)) plays.push({ type: 'equip', uid: e.uid });
  for (const c of s.hand) {
    if (canPlayCard(s, c.uid).ok) plays.push({ type: 'play', uid: c.uid });
    if (canOfferCard(s, c.uid).ok) offers.push({ type: 'offer', uid: c.uid });
  }
  if (!plays.length) {
    const canPayFor = s.hand.some(
      (c) => CARDS[c.id].cost > 0 && offers.some((o) => o.uid !== c.uid)
    );
    if (!offers.length || !canPayFor) return null;
  }
  if (Math.random() < 0.05) return null;
  const usePlay = plays.length && (!offers.length || Math.random() < 0.62);
  const action = { ...pickOne(usePlay ? plays : offers) };
  const open = getOpenSyllables(s);
  action.target = open.length ? pickOne(open).index : null;
  return action;
}

function applyAction(s, a) {
  const syl = s.syllables[a.target];
  if (syl && !syl.sealed && !syl.locked) s.selectedTarget = a.target;
  switch (a.type) {
    case 'insignia':
      return activateInsignia(s);
    case 'equip':
      return activateEquipment(s, a.uid);
    case 'offer':
      return offerCard(s, a.uid);
    case 'discard':
      return resolveDiscard(s, a.uid);
    case 'recover':
      return resolveRecover(s, a.uid);
    case 'calar':
      return resolvePerforarTarget(s, a.target);
    case 'play': {
      const def = CARDS[s.hand.find((c) => c.uid === a.uid).id];
      let replaceSlotUid = a.replaceSlotUid ?? null;
      if (replaceSlotUid === null && def.type === 'equipo' && s.equipment.length >= MAX_EQUIP_SLOTS) {
        replaceSlotUid = pickOne(s.equipment).uid;
      }
      if (replaceSlotUid === null && def.type === 'pacto' && s.pacts.length >= MAX_PACT_SLOTS) {
        replaceSlotUid = pickOne(s.pacts).uid;
      }
      a.replaceSlotUid = replaceSlotUid;
      return playCard(s, a.uid, { targetIndex: a.target, replaceSlotUid });
    }
    default:
      return false;
  }
}

/** Cuánto le gusta al bot cómo queda la partida tras el turno enemigo. */
function evaluate(s) {
  if (s.status === 'victory') return 1000 + s.hp;
  if (s.status === 'defeat') return -1000;
  let v = s.syllables.reduce((acc, x) => acc + x.current - x.shield * 0.5, 0);
  v += s.hp * 1.1 - Math.max(0, 16 - s.hp) * 1.5;
  v += 4 * (s.equipment.length + s.pacts.length) + (s.familiar ? 5 : 0);
  if (s.laws.ocasoZeroEssence) v -= 3;
  if (s.laws.escarchaHand5) v -= 4;
  if (s.laws.maxCardsPerTurn) v -= 8;
  v -= (s.laws.offerPain || 0) * 5;
  const deck = [...s.drawPile, ...s.discardPile, ...s.hand];
  v -= 2 * deck.filter((c) => c.id === 'despiste_persistente').length;
  v += 0.8 * getOwnExhaustedCount(s) * deck.filter((c) => CARDS[c.id].damagePerExhausted).length;
  return v;
}

/** Juega un turno entero, incluido el turno enemigo. */
export function playSearchTurn(state, tries = DEFAULT_SEARCH_TRIES) {
  for (let guard = 0; guard < 60 && state.status === 'active'; guard++) {
    let best = -Infinity;
    let bestFirst = null;
    for (let k = 0; k < tries; k++) {
      const sim = cloneState(state);
      let first = null;
      for (let n = 0; n < 30 && sim.status === 'active'; n++) {
        const a = pickRandomAction(sim);
        if (!a) break;
        if (!applyAction(sim, a)) break;
        if (!first) first = a;
      }
      if (sim.status === 'active') {
        if (sim.pending) continue;
        endTurn(sim);
      }
      const value = evaluate(sim);
      if (value > best) {
        best = value;
        bestFirst = first;
      }
    }
    if (!bestFirst && state.pending) bestFirst = listPendingActions(state)[0] || null;
    if (!bestFirst || !applyAction(state, bestFirst)) break;
  }
  if (state.status === 'active') {
    state.pending = null;
    endTurn(state);
  }
}

/** Termina un combate ya creado. */
export function playSearchCombat(state, tries) {
  while (state.status === 'active' && state.turn <= MAX_TURNS) playSearchTurn(state, tries);
  return state;
}

export function runSearchBotGame({ heroId, enemyId, deckCardIds, veilEnabled = true, recordLog = false, hp = null, tries }) {
  const state = createCombatState({ heroId, enemyId, deckCardIds, veilEnabled, recordLog });
  if (hp !== null) state.hp = Math.min(hp, state.maxHp);
  while (state.status === 'active' && state.turn <= MAX_TURNS) playSearchTurn(state, tries);
  return state;
}

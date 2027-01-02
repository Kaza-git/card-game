/**
 * Expedición corta de prueba: Zorro → Urraca → Tu propio Nombre → Ciervo → Fogata → Jefe.
 * Todo el estado es JSON, para poder guardarlo entre nodos.
 */
import { CARDS, getHeroCardIds } from '../data/cards.js';
import { PRESETS, FOGATA_UPGRADE_PRIORITY, expandDeckMap } from '../data/presets.js';
import { OWN_SYLLABLES, SIGNED_PACTS, canCarve, carveCard, cleanName, ensureCard, getNameReward } from '../data/names.js';
import { createCombatState, MAX_COMPOSTURA } from './combat.js';
import { HEROES } from '../data/heroes.js';
import { ENEMIES } from '../data/enemies.js';
import { VERSION } from '../version.js';
import { shuffle } from './utils.js';

/**
 * Voluntad del jefe en la expedición. Se calibró con mazos de 15 cartas y aquí se llega
 * con 12-14, así que es provisional y cambia por héroe hasta equilibrar los iniciales.
 */
export const RUN_BOSS_SCALE = { espadachin: 0.65, tejedora: 1, rastreanombres: 0.85 };
export const FOGATA_HEAL = 12;
export const KEEP_NAME_HEAL = 6;
const SOMBRA_LOSS = 6;

export const RUN_NODES = [
  { type: 'combat', enemyId: 'zorro', label: 'Claro inicial', icon: '🦊', reward: 'either' },
  { type: 'combat', enemyId: 'urraca', label: 'Sendero', icon: '🐦‍⬛', reward: 'either' },
  { type: 'own-name', label: 'Tu propio Nombre', icon: '🪞' },
  { type: 'combat', enemyId: 'ciervo', label: 'Élite', icon: '🦌', reward: 'both' },
  { type: 'fogata', label: 'Fogata', icon: '🔥' },
  { type: 'combat', enemyId: 'jefe', label: 'Jefe', icon: '👑', reward: 'none' }
];

const STARTER = { espadachin: 'esp_starter', tejedora: 'tej_starter', rastreanombres: 'ras_starter' };

// El Zorro de Zarza solo se consigue reclutándolo
const NOT_A_REWARD = new Set(['zorro_zarza']);

// ---------- Registro ----------

const cardName = (id) => CARDS[id].name;
const note = (run, line) => run.journal.push(line);

function deckLine(run) {
  const counts = new Map();
  for (const id of run.deck) counts.set(id, (counts.get(id) || 0) + 1);
  return `Mazo (${run.deck.length}): ${[...counts].map(([id, n]) => `${n}x ${cardName(id)}`).join(', ')}`;
}

function noteNode(run) {
  const node = getNode(run);
  note(run, `\n##### NODO ${run.node + 1}/${RUN_NODES.length}: ${node.label}${node.enemyId ? ` · ${ENEMIES[node.enemyId].name}` : ''} · Compostura ${run.hp}/${run.maxHp}`);
}

function sylName(enemyId, sylKey) {
  return cleanName(ENEMIES[enemyId].syllables.find((s) => s.key === sylKey).name);
}

/** Registro completo de la expedición, para copiarlo y compartirlo. */
export function getRunLog(run) {
  const result = { won: 'VICTORIA', lost: 'DERROTA' }[run.phase] || 'EN CURSO';
  const lost = run.lostSyllables.map((k) => OWN_SYLLABLES[k].name).join(', ') || 'ninguna';
  const summary = run.history.map(
    (h) => `- ${ENEMIES[h.enemyId].name}: ${h.won ? 'ganado' : 'perdido'} en ${h.turns} turnos, Compostura final ${h.hp}`
  );
  return [
    `===== EXPEDICIÓN ${VERSION}: ${HEROES[run.heroId].name} · ${result} =====`,
    `Nodo ${run.node + 1}/${RUN_NODES.length} · Compostura ${run.hp}/${run.maxHp} · Voluntad del jefe al ${Math.round(RUN_BOSS_SCALE[run.heroId] * 100)} %`,
    ...summary,
    `Últimas sílabas: ${run.names.map((n) => sylName(n.enemyId, n.sylKey)).join(', ') || 'ninguna'}`,
    `Sílabas entregadas: ${lost}`,
    ...(run.signedPacts.length ? [`Pactos firmados: ${run.signedPacts.map((k) => SIGNED_PACTS[k].name).join(', ')}`] : []),
    deckLine(run),
    ...run.journal
  ].join('\n');
}

export function createRun(heroId) {
  const run = {
    version: 1,
    heroId,
    node: 0,
    phase: 'node', // 'node' | 'combat' | 'reward' | 'won' | 'lost'
    hp: MAX_COMPOSTURA,
    maxHp: MAX_COMPOSTURA,
    deck: expandDeckMap(PRESETS[STARTER[heroId]].cards),
    signedPacts: [],
    lostSyllables: [],
    names: [], // { enemyId, sylKey }
    reward: null,
    history: [],
    journal: []
  };
  noteNode(run);
  return run;
}

/** Reconstruye las cartas talladas de una expedición guardada. */
export function restoreRun(saved) {
  if (!saved || saved.version !== 1 || !STARTER[saved.heroId] || !RUN_NODES[saved.node]) return null;
  saved.deck.forEach(ensureCard);
  if (!saved.deck.every((id) => CARDS[id])) return null;
  saved.journal ??= ['(Expedición empezada antes de la v2.8.2: falta el registro de lo anterior)'];
  // Un combate a medias se vuelve a empezar
  if (saved.phase === 'combat') {
    saved.phase = 'node';
    note(saved, '[!] Página recargada en mitad del combate: se empieza de nuevo.');
  }
  return saved;
}

/** Todos los combates dan carta y Nombre; en los normales, el Nombre es menor. */
export function getRewardMode(run, node = getNode(run)) {
  return node.reward === 'either' ? 'both' : node.reward;
}

/** Solo el jefe se recorta. */
export function getEnemyScale(run) {
  return getNode(run).enemyId === 'jefe' ? RUN_BOSS_SCALE[run.heroId] : 1;
}

export function getNode(run) {
  return RUN_NODES[run.node];
}

export function startRunCombat(run, { recordLog = true } = {}) {
  const node = getNode(run);
  run.phase = 'combat';
  return createCombatState({
    heroId: run.heroId,
    enemyId: node.enemyId,
    deckCardIds: run.deck,
    recordLog,
    hp: run.hp,
    maxHp: run.maxHp,
    signedPacts: [...run.signedPacts],
    lostSyllables: [...run.lostSyllables],
    enemyScale: getEnemyScale(run)
  });
}

export function finishRunCombat(run, combat) {
  const node = getNode(run);
  run.hp = Math.max(0, combat.hp);
  run.history.push({ enemyId: node.enemyId, turns: combat.turn, hp: run.hp, won: combat.status === 'victory' });
  run.journal.push(...combat.logs);
  if (combat.status !== 'victory') {
    run.phase = 'lost';
    return;
  }
  if (node.reward === 'none') {
    run.phase = 'won';
    return;
  }
  const sylKey = combat.lastSealedKey;
  run.names.push({ enemyId: node.enemyId, sylKey });
  run.phase = 'reward';
  run.reward = {
    enemyId: node.enemyId,
    sylKey,
    sylOptions: combat.sealGroup?.length > 1 ? [...combat.sealGroup] : [], // selladas a la vez: se elige cuál fue la última
    mode: getRewardMode(run, node), // 'either' | 'both'
    cards: rollCards(run, node.reward === 'both'),
    cardDone: false,
    nameDone: false
  };
  const name = getNameReward(run.heroId, node.enemyId, sylKey);
  note(run, `[Recompensa] Última sílaba: ${sylName(node.enemyId, sylKey)} -> ${name.title}.${run.reward.sylOptions.length ? ` Selladas a la vez, a elegir: ${run.reward.sylOptions.map((k) => sylName(node.enemyId, k)).join(', ')}.` : ''} Cartas ofrecidas: ${run.reward.cards.map(cardName).join(', ')}`);
}

// ---------- Recompensas ----------

const BASIC_OR_SUPPORT = /^(Básica|Soporte)/;

/** Arquetipo que más tienes en el mazo, si hay alguno. */
export function getMainArchetype(run) {
  const counts = new Map();
  for (const id of run.deck) {
    const { archetype } = CARDS[id];
    if (BASIC_OR_SUPPORT.test(archetype) || archetype === 'Reclutados') continue;
    counts.set(archetype, (counts.get(archetype) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}

function rollCards(run, elite) {
  const pool = getHeroCardIds(run.heroId).filter(
    (id) => ['comun', 'poco_comun', 'rara'].includes(CARDS[id].rarity) && !NOT_A_REWARD.has(id)
  );
  const weight = (id) => {
    const { rarity } = CARDS[id];
    if (rarity === 'rara') return elite ? 3 : 0;
    return rarity === 'comun' ? 2 : 3;
  };
  const picked = [];
  const pick = (ids) => {
    const options = ids.filter((id) => !picked.includes(id) && weight(id) > 0);
    const total = options.reduce((acc, id) => acc + weight(id), 0);
    let roll = Math.random() * total;
    const chosen = options.find((id) => (roll -= weight(id)) < 0);
    if (chosen) picked.push(chosen);
  };
  // La primera carta sigue al arquetipo que llevas; las otras dos son al azar
  const main = getMainArchetype(run);
  if (main) pick(pool.filter((id) => CARDS[id].archetype === main));
  while (picked.length < 3) pick(pool);
  return shuffle(picked);
}

export function takeCard(run, cardId) {
  const { reward } = run;
  if (!reward || reward.cardDone || !reward.cards.includes(cardId)) return false;
  run.deck.push(cardId);
  note(run, `[Elige] Carta: ${cardName(cardId)}`);
  reward.cardDone = true;
  closeRewardIfDone(run);
  return true;
}

/** Si la última acción selló varias sílabas, eliges cuál cuenta como la última. */
export function chooseLastSyllable(run, sylKey) {
  const { reward } = run;
  if (!reward || reward.nameDone || !reward.sylOptions?.includes(sylKey)) return false;
  reward.sylKey = sylKey;
  run.names[run.names.length - 1].sylKey = sylKey;
  return true;
}

/** targetIndex: posición del trazo en el mazo (solo para tallar). */
export function takeName(run, targetIndex = null) {
  const { reward } = run;
  if (!reward || reward.nameDone) return false;
  if (!learnName(run, reward.enemyId, reward.sylKey, targetIndex)) return false;
  reward.nameDone = true;
  closeRewardIfDone(run);
  return true;
}

function learnName(run, enemyId, sylKey, targetIndex, paid = false) {
  const option = getNameReward(run.heroId, enemyId, sylKey, paid);
  if (!option) return false;
  if (option.type === 'carve') {
    if (targetIndex === null || !run.deck[targetIndex] || !canCarve(run.deck[targetIndex], option.major)) return false;
    const before = cardName(run.deck[targetIndex]);
    run.deck[targetIndex] = carveCard(run.deck[targetIndex], enemyId, sylKey, paid);
    note(run, `[Elige] Nombre: talla ${sylName(enemyId, sylKey)} (+${CARDS[run.deck[targetIndex]].carve.bonus}) en ${before}`);
  } else if (option.type === 'pact') {
    if (run.signedPacts.includes(option.pactId)) return false;
    run.signedPacts.push(option.pactId);
    note(run, `[Elige] Nombre: firma ${option.title}`);
  } else {
    run.deck.push(option.cardId);
    note(run, `[Elige] Nombre: recluta ${cardName(option.cardId)}`);
  }
  return true;
}

function closeRewardIfDone(run) {
  const { mode, cardDone, nameDone } = run.reward;
  if (mode === 'either' ? cardDone || nameDone : cardDone && nameDone) advance(run);
}

export function skipReward(run) {
  if (!run.reward) return false;
  note(run, `[Elige] No se lleva ${run.reward.cardDone || run.reward.nameDone ? 'nada más' : 'nada'}`);
  advance(run);
  return true;
}

function advance(run) {
  run.reward = null;
  run.node += 1;
  run.phase = 'node';
  noteNode(run);
}

// ---------- Tu propio Nombre ----------

export const OWN_NAME_GIFTS = {
  olvidar: { title: 'Olvidar lo que sobra', desc: 'Quita 2 cartas de tu mazo.' },
  eco_raro: { title: 'Un eco raro', desc: 'Llévate una carta rara de tu clase.' },
  otra_voz: { title: 'Otra voz', desc: 'Aprende otra sílaba de una criatura que ya venciste.' },
  aliento: { title: 'Descanso del bosque', desc: 'Recupera toda tu Compostura.' }
};

export function getRareCards(run) {
  return getHeroCardIds(run.heroId).filter((id) => CARDS[id].rarity === 'rara');
}

/** Sílabas que aún no has aprendido de criaturas ya vencidas. */
export function getOtherVoices(run) {
  const beaten = [...new Set(run.names.map((n) => n.enemyId))];
  return beaten.flatMap((enemyId) =>
    ['espina', 'eco', 'bruma', 'brillo', 'hurto', 'canto', 'raiz', 'savia', 'astas', 'corona']
      .filter((sylKey) => getNameReward(run.heroId, enemyId, sylKey))
      .filter((sylKey) => !run.names.some((n) => n.enemyId === enemyId && n.sylKey === sylKey))
      .map((sylKey) => ({ enemyId, sylKey }))
  );
}

/**
 * Entrega una sílaba de tu Nombre a cambio de un regalo.
 * detail: olvidar -> [índices], eco_raro -> cardId, otra_voz -> { enemyId, sylKey, targetIndex }
 */
export function tradeOwnSyllable(run, giftId, lostKey, detail = null) {
  if (getNode(run)?.type !== 'own-name' || !OWN_SYLLABLES[lostKey] || run.lostSyllables.includes(lostKey)) return false;
  if (giftId === 'olvidar') {
    const out = new Set(detail);
    if (out.size !== 2 || [...out].some((i) => !run.deck[i])) return false;
    note(run, `[Trato] Olvida: ${[...out].map((i) => cardName(run.deck[i])).join(', ')}`);
    run.deck = run.deck.filter((_, i) => !out.has(i));
  } else if (giftId === 'eco_raro') {
    if (!getRareCards(run).includes(detail)) return false;
    run.deck.push(detail);
    note(run, `[Trato] Carta rara: ${cardName(detail)}`);
  } else if (giftId === 'otra_voz') {
    if (!detail || !getOtherVoices(run).some((v) => v.enemyId === detail.enemyId && v.sylKey === detail.sylKey)) return false;
    if (!learnName(run, detail.enemyId, detail.sylKey, detail.targetIndex ?? null, true)) return false;
    run.names.push({ enemyId: detail.enemyId, sylKey: detail.sylKey });
  } else if (giftId !== 'aliento') {
    return false;
  }
  run.lostSyllables.push(lostKey);
  if (lostKey === 'sombra') run.maxHp -= SOMBRA_LOSS;
  run.hp = giftId === 'aliento' ? run.maxHp : Math.min(run.hp, run.maxHp);
  note(run, `[Trato] ${OWN_NAME_GIFTS[giftId].title}, a cambio de su ${OWN_SYLLABLES[lostKey].name}`);
  advance(run);
  return true;
}

export function keepOwnName(run) {
  if (getNode(run)?.type !== 'own-name') return false;
  run.hp = Math.min(run.maxHp, run.hp + KEEP_NAME_HEAL);
  note(run, `[Trato] Guarda su Nombre (+${KEEP_NAME_HEAL} de Compostura)`);
  advance(run);
  return true;
}

// ---------- Fogata ----------

/**
 * Qué mejora la Fogata: el Tallanombres repasa una talla menor y la deja en mayor;
 * los otros héroes mejoran una carta.
 */
function getUpgrade(cardId) {
  if (CARDS[cardId].carve?.minor) return ensureCard(`${cardId}.mayor`);
  const [baseId, mark] = cardId.split('~');
  const pair = FOGATA_UPGRADE_PRIORITY.find(([from]) => from === baseId);
  if (!pair) return null;
  return mark ? ensureCard(`${pair[1]}~${mark}`) : pair[1];
}

export function getUpgradeOptions(run) {
  return run.deck.map((id, index) => ({ index, id, upgradeId: getUpgrade(id) })).filter((o) => o.upgradeId);
}

export function restAtFogata(run) {
  if (getNode(run)?.type !== 'fogata') return false;
  const healed = Math.min(FOGATA_HEAL, run.maxHp - run.hp);
  run.hp += healed;
  note(run, `[Fogata] Descansa (+${healed} de Compostura)`);
  advance(run);
  return true;
}

export function upgradeAtFogata(run, index) {
  const option = getUpgradeOptions(run).find((o) => o.index === index);
  if (getNode(run)?.type !== 'fogata' || !option) return false;
  const carved = CARDS[option.upgradeId].carve;
  note(run, carved
    ? `[Fogata] Repasa la talla de ${cardName(option.upgradeId)} (ahora +${carved.bonus})`
    : `[Fogata] Mejora ${cardName(run.deck[index])} -> ${cardName(option.upgradeId)}`);
  run.deck[index] = option.upgradeId;
  advance(run);
  return true;
}

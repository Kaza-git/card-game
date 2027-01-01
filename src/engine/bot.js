/**
 * Bot Táctico v2.7 & Simulador Monte Carlo — El Bosque de los Umbrales
 * Pilota al Tallanombres y a La Tejedora de Pactos respetando
 * Bajo el Velo, Insignias, Olvido (-4), Reloj de Estación, Anudar, Dones y Vigilia compartida.
 */

import { CARDS } from '../data/cards.js';
import { ENEMIES } from '../data/enemies.js';
import {
  createCombatState,
  getOpenSyllables,
  getSealedCount,
  getCurrentIntent,
  getVigiliaStatus,
  hasEquip,
  hasPact,
  computeAttackPreview,
  canActivateInsignia,
  activateInsignia,
  canPlayCard,
  canOfferCard,
  canActivateEquipment,
  activateEquipment,
  offerCard,
  playCard,
  resolveDiscard,
  resolvePerforarTarget,
  endTurn
} from './combat.js';
import { runSearchBotGame } from './searchBot.js';

/** Sílaba a la mitad o más: al bot le interesa rematarla. */
function isHalfDone(syl) {
  return !syl.sealed && !syl.locked && !syl.knotted && syl.current >= Math.ceil(syl.max / 2);
}

function scoreSyllableTarget(state, syl, { isPoke = false, isEdgeCard = false } = {}) {
  const open = getOpenSyllables(state);
  const isLast = open.length === 1 && getSealedCount(state) === state.syllables.length - 1;
  if (isLast) return 1000;

  if (isEdgeCard) {
    let sc = 40;
    if (isHalfDone(syl)) sc += 60;
    const dist = syl.max - 1 - syl.current;
    if (dist > 0 && dist <= 5) sc += 45;
    if (syl.veiled) sc += 25;
    if (syl.knotted) sc -= 80;
    return sc;
  }

  if (isPoke && syl.veiled) return 500;
  if (syl.veiled) return 40 + syl.current * 2 - syl.shield * 1.5;

  const hasSilence = hasPact(state, 'ley_silencio') || hasPact(state, 'clausula_silencio');
  let score = 50;

  switch (syl.effectId) {
    case 'brote_rupture':
      score = hasSilence ? 125 : -75;
      break;
    case 'add_2_persistent_despistes':
      score = hasSilence ? 115 : -45;
      break;
    case 'law_ocaso':
      score =
        hasEquip(state, 'piedra_alba') ||
        hasEquip(state, 'reloj_rocio') ||
        hasPact(state, 'pacto_abundancia')
          ? 35
          : -40;
      break;
    case 'law_escarcha':
      score = 40;
      break;
    case 'damage_10':
      score = state.hp + state.calma > 16 ? 85 : -30;
      break;
    case 'damage_8':
      score = state.hp + state.calma > 14 ? 75 : -20;
      break;
    case 'damage_6':
      score = state.hp + state.calma > 12 ? 75 : -15;
      break;
    case 'solsticio_rupture':
      score = -95;
      break;
    case 'shield_all_open_4':
      score = hasSilence ? 110 : -35;
      break;
    case 'law_offer_pain_1':
      score = -35;
      break;
    case 'law_max3_cards':
      score = hasPact(state, 'pacto_filo') ? 60 : -55;
      break;
    case 'law_max2_cards':
      // Evitar sellar IV. Corona antes de tiempo en mazos de spam/Ráfaga
      score = hasPact(state, 'pacto_filo') ? 55 : -140;
      break;
    default:
      score = 40;
  }

  if (isHalfDone(syl)) score += 18;
  score += syl.current * 2.5 - syl.shield * 2;
  return score;
}

function chooseBestTarget(state, attackDamage, perforar, { isPoke = false, isEdgeCard = false } = {}) {
  const open = getOpenSyllables(state);
  if (open.length === 0) return 0;
  if (open.length === 1) return open[0].index;
  if (getSealedCount(state) === state.syllables.length - 1) return open[0].index;

  let best = open[0];
  let bestScore = -Infinity;

  for (const s of open) {
    let sc = scoreSyllableTarget(state, s, { isPoke, isEdgeCard });
    if (!isEdgeCard) {
      const effHp = s.max - s.current + s.shield;
      const sealsNow = attackDamage >= effHp;

      if (sealsNow) {
        if (!s.veiled && !hasPact(state, 'ley_silencio') && !hasPact(state, 'clausula_silencio')) {
          const ruptDmg =
            s.effectId === 'damage_10' ? 10 :
            s.effectId === 'damage_8' ? 8 :
            s.effectId === 'damage_6' ? 6 :
            s.effectId === 'solsticio_rupture' ? 6 : 0;
          if (ruptDmg > 0 && state.hp + state.calma <= ruptDmg) sc -= 500;
          // Evitar sellar IV. Corona (max 2 cartas) si quedan otras sílabas y no somos Trazo Único
          if (s.effectId === 'law_max2_cards' && !hasPact(state, 'pacto_filo')) sc -= 220;
        }
        const waste = Math.max(0, attackDamage - effHp);
        sc += 30 + (state.insigniaEspadaActive ? 15 : 0) - (perforar ? 0 : waste * 1.8);
      } else if (!isPoke && s.shield > 0 && attackDamage <= s.shield) {
        sc -= 15;
      }
    }

    if (sc > bestScore) {
      bestScore = sc;
      best = s;
    }
  }
  return best.index;
}

function resolveAnyPending(state) {
  let guard = 0;
  while (state.pending && state.status === 'active' && guard++ < 12) {
    if (state.pending.type === 'discard') {
      const sorted = state.hand
        .slice()
        .sort((a, b) => discardPriority(state, b) - discardPriority(state, a));
      resolveDiscard(state, sorted[0].uid);
    } else if (state.pending.type === 'perforar') {
      const tIdx = chooseBestTarget(state, state.pending.amount, true);
      resolvePerforarTarget(state, tIdx);
    } else {
      break;
    }
  }
}

function discardPriority(state, inst) {
  const id = inst.id;
  if (id === 'despiste_persistente') return 110;
  if (id === 'despiste_efimero') return 95;
  if (id === 'estocada' || id === 'hilo_voluntad') return 55;
  if (id === 'paso_firme' || id === 'velo_cortesia') return 45;
  if ((id === 'tajo_umbral' || id === 'edicto_cierre') && state.essence < 2) return 40;
  return 25;
}

function offerPriority(state, inst, desiredEssence) {
  const def = CARDS[inst.id];
  if (!def.offer || def.offer <= 0) return -999;

  if (inst.id === 'reflejo_plus') return 120;
  if (inst.id === 'reflejo') return 110;

  const hasOtherAttack = state.hand.some(
    (c) => c.uid !== inst.uid && CARDS[c.id].subtype === 'ataque'
  );
  if (inst.id === 'corte_fluido' && hasOtherAttack) return 95;

  if (def.type === 'equipo' && hasEquip(state, inst.id)) return 90;
  if (def.type === 'pacto' && hasPact(state, inst.id)) return 90;

  if (def.type === 'equipo' || def.type === 'pacto') {
    const fullTable =
      (def.type === 'equipo' && state.equipment.length >= 2) ||
      (def.type === 'pacto' && state.pacts.length >= 2);
    if (fullTable) return 85;
    if (state.turn >= 6 && desiredEssence >= 2) return 30;
    return -50;
  }

  if (hasPact(state, 'pacto_filo') && def.subtype === 'ataque') {
    if (inst.id === 'estocada') return 88;
    if (inst.id === 'corte_fluido') return 95;
  }

  if (inst.id === 'estocada') return 72;
  if (inst.id === 'hilo_voluntad') return 68;
  if (inst.id === 'paso_firme' || inst.id === 'velo_cortesia') return 64;
  if (inst.id === 'temple') return state.offersThisTurn >= 2 ? 25 : 68;
  if (inst.id === 'afilar' || inst.id === 'afilar_plus') {
    const hasBigHit = state.hand.some(
      (c) => c.id === 'sentencia' || c.id === 'tajo_umbral' || hasPact(state, 'pacto_filo')
    );
    return hasBigHit ? 10 : 60;
  }
  if (inst.id === 'nudo_espera' || inst.id === 'hilo_contencion') return 52;
  if (inst.id === 'espejo_etiqueta' || inst.id === 'postura_espejo') return 42;
  if (inst.id === 'paso_sombras' || inst.id === 'archivo_nombres') return 35;
  if (inst.id === 'danza_cuchillas' || inst.id === 'cierre_cascada' || inst.id === 'cierre_cascada_plus') return 28;
  if (inst.id === 'finta_veloz') return 15;
  return 48;
}

function chooseReplaceSlot(state, newCardId) {
  if (CARDS[newCardId].type === 'equipo') {
    const rank = { piedra_alba: 3, reloj_rocio: 3, guantelete: 2.5, vaina_espino: 2.4 };
    const sorted = state.equipment.slice().sort((a, b) => (rank[a.id] || 0) - (rank[b.id] || 0));
    return sorted[0]?.uid ?? null;
  }
  if (CARDS[newCardId].type === 'pacto') {
    return state.pacts[0]?.uid ?? null;
  }
  return null;
}

/**
 * Con Vigilia de umbral compartido, la reserva necesaria es el MÁXIMO umbral activo.
 */
function desiredVigiliaReserve(state) {
  if (state.heroId !== 'tejedora') return 0;
  return getVigiliaStatus(state).maxThreshold;
}

function ensureEssence(state, needed, protectUids = []) {
  const protect = new Set(protectUids);

  if (state.essence < needed) {
    for (const eq of state.equipment) {
      if (state.essence >= needed) break;
      if ((eq.id === 'piedra_alba' || eq.id === 'reloj_rocio') && canActivateEquipment(state, eq.uid)) {
        activateEquipment(state, eq.uid);
      }
    }
  }

  let guard = 0;
  while (state.essence < needed && state.status === 'active' && guard++ < 10) {
    const candidates = state.hand
      .filter((c) => !protect.has(c.uid) && canOfferCard(state, c.uid).ok)
      .map((c) => ({ c, score: offerPriority(state, c, needed - state.essence) }))
      .filter((x) => x.score > -20)
      .sort((a, b) => b.score - a.score);

    if (candidates.length === 0) break;
    offerCard(state, candidates[0].c.uid);
    if (state.status !== 'active') break;
  }

  return state.essence >= needed;
}

function canAffordWithOffers(state, cost, protectUids = []) {
  const protect = new Set(protectUids);
  let avail = state.essence;
  for (const eq of state.equipment) {
    if ((eq.id === 'piedra_alba' || eq.id === 'reloj_rocio') && canActivateEquipment(state, eq.uid)) {
      avail += 1;
    }
  }
  for (const c of state.hand) {
    if (protect.has(c.uid)) continue;
    const def = CARDS[c.id];
    if (def.offer > 0 && offerPriority(state, c, cost - avail) > -20) {
      avail += def.offer;
    }
  }
  return avail >= cost;
}

function playBotTurn(state) {
  let steps = 0;
  const maxSteps = 45;

  while (state.status === 'active' && steps++ < maxSteps) {
    resolveAnyPending(state);
    if (state.status !== 'active') break;

    const intent = getCurrentIntent(state);
    const incomingDmg = intent.damage || 0;
    const cardsLeftAllowed =
      state.laws.maxCardsPerTurn === null
        ? 99
        : state.laws.maxCardsPerTurn - state.cardsPlayedThisTurn;
    if (cardsLeftAllowed <= 0) break;

    // 0) Insignia Cáliz de Rocío (gratis cada turno) y Equipos de Esencia
    if (state.heroId === 'tejedora' && canActivateInsignia(state)) {
      activateInsignia(state);
      continue;
    }
    const manaEquip = state.equipment.find(
      (e) => (e.id === 'piedra_alba' || e.id === 'reloj_rocio') && canActivateEquipment(state, e.uid)
    );
    if (manaEquip) {
      activateEquipment(state, manaEquip.uid);
      continue;
    }

    // 1) Viruta de Plata(+)
    const reflejo = state.hand.find((c) => c.id === 'reflejo_plus' || c.id === 'reflejo');
    if (reflejo && canOfferCard(state, reflejo.uid).ok) {
      offerCard(state, reflejo.uid);
      continue;
    }

    // 2) Apunte Veloz gratis (sin Pacto del Trazo)
    if (!hasPact(state, 'pacto_filo')) {
      const finta = state.hand.find((c) => c.id === 'finta_veloz' && canPlayCard(state, c.uid).ok);
      if (finta) {
        const preview = computeAttackPreview(state, finta.id);
        const tIdx = chooseBestTarget(state, preview.damage, preview.perforar, { isPoke: true });
        playCard(state, finta.uid, { targetIndex: tIdx });
        resolveAnyPending(state);
        continue;
      }
    }

    // 3) Bajar Permanentes clave
    const permPriority = [
      'piedra_alba',
      'reloj_rocio',
      'pacto_abundancia',
      'pacto_espejo_plus',
      'pacto_espejo',
      'ley_reciprocidad',
      'guantelete',
      'pacto_filo',
      'vaina_espino',
      'clausula_silencio',
      'ley_silencio'
    ];
    let playedPerm = false;
    for (const pid of permPriority) {
      const card = state.hand.find((c) => c.id === pid);
      if (!card) continue;
      const def = CARDS[pid];
      if (def.type === 'equipo' && hasEquip(state, pid)) continue;
      if (def.type === 'pacto' && hasPact(state, pid)) continue;
      if (def.type === 'pacto' && state.pacts.length >= 2) continue;
      if ((pid === 'ley_silencio' || pid === 'clausula_silencio') && getSealedCount(state) >= state.syllables.length - 1) {
        continue;
      }
      if (state.turn >= 6 && def.cost >= 2 && pid !== 'clausula_silencio' && pid !== 'ley_silencio') continue;

      if (canAffordWithOffers(state, def.cost, [card.uid])) {
        ensureEssence(state, def.cost, [card.uid]);
        if (canPlayCard(state, card.uid).ok) {
          const rep =
            (def.type === 'equipo' && state.equipment.length >= 2) ||
            (def.type === 'pacto' && state.pacts.length >= 2)
              ? chooseReplaceSlot(state, pid)
              : null;
          playCard(state, card.uid, { replaceSlotUid: rep });
          playedPerm = true;
          break;
        }
      }
    }
    if (playedPerm) continue;

    // 4) Filtrado / robo
    const filterCard = state.hand.find((c) => c.id === 'paso_sombras' || c.id === 'archivo_nombres');
    if (filterCard && canAffordWithOffers(state, 1, [filterCard.uid])) {
      ensureEssence(state, 1, [filterCard.uid]);
      if (canPlayCard(state, filterCard.uid).ok) {
        playCard(state, filterCard.uid);
        resolveAnyPending(state);
        continue;
      }
    }

    // 5) Reverencia Helada
    const rev = state.hand.find((c) => c.id === 'reverencia_helada');
    if (rev && (incomingDmg >= 6 || getOpenSyllables(state).some((s) => s.shield >= 4))) {
      if (canAffordWithOffers(state, 1, [rev.uid])) {
        ensureEssence(state, 1, [rev.uid]);
        if (canPlayCard(state, rev.uid).ok) {
          const open = getOpenSyllables(state);
          const shieldTarget = open.reduce((best, s) => (s.shield > best.shield ? s : best), open[0]);
          playCard(state, rev.uid, { targetIndex: shieldTarget ? shieldTarget.index : 0 });
          continue;
        }
      }
    }

    // 6) Defensa urgente
    const unblocked = Math.max(0, incomingDmg - state.calma);
    const needDefense = unblocked >= state.hp || (unblocked >= 6 && state.hp <= 24);

    if (needDefense) {
      const defIds = ['postura_espejo', 'espejo_etiqueta', 'velo_cortesia', 'temple', 'paso_firme'];
      let defended = false;
      for (const did of defIds) {
        const dc = state.hand.find((c) => c.id === did);
        if (!dc) continue;
        if (did === 'temple' && state.offersThisTurn < 2) continue;
        if (canAffordWithOffers(state, 1, [dc.uid])) {
          ensureEssence(state, 1, [dc.uid]);
          if (canPlayCard(state, dc.uid).ok) {
            state.selectedTarget = chooseBestTarget(state, 6, false);
            playCard(state, dc.uid, { targetIndex: state.selectedTarget });
            defended = true;
            break;
          }
        }
      }
      if (defended) continue;
    }

    // 7) Velo de Cortesía antes de sellar
    if (state.heroId === 'tejedora' && state.sealedThisTurn === 0 && incomingDmg > state.calma + 1) {
      const velo = state.hand.find((c) => c.id === 'velo_cortesia');
      if (velo && canAffordWithOffers(state, 1, [velo.uid])) {
        ensureEssence(state, 1, [velo.uid]);
        if (canPlayCard(state, velo.uid).ok) {
          playCard(state, velo.uid);
          continue;
        }
      }
    }

    // 8) Combo Trazo Único y ataques
    const canAttack = !(hasPact(state, 'pacto_filo') && state.attacksPlayedThisTurn >= 1);
    if (canAttack) {
      const afilar = state.hand.find((c) => c.id === 'afilar_plus' || c.id === 'afilar');
      const bigAttack =
        state.hand.find((c) => c.id === 'sentencia') ||
        state.hand.find((c) => c.id === 'tajo_umbral') ||
        (hasPact(state, 'pacto_filo') ? state.hand.find((c) => c.id === 'estocada') : null);

      if (afilar && bigAttack && !state.doubleNextAttack && cardsLeftAllowed >= 2) {
        const comboCost = CARDS[afilar.id].cost + CARDS[bigAttack.id].cost;
        if (canAffordWithOffers(state, comboCost, [afilar.uid, bigAttack.uid])) {
          ensureEssence(state, comboCost, [afilar.uid, bigAttack.uid]);
          if (canPlayCard(state, afilar.uid).ok) {
            playCard(state, afilar.uid);
            continue;
          }
        }
      }

      const corte = state.hand.find((c) => c.id === 'corte_fluido');
      const betterAttack = state.hand.find(
        (c) =>
          c.uid !== corte?.uid &&
          (c.id === 'sentencia' ||
            c.id === 'tajo_umbral' ||
            c.id === 'danza_cuchillas' ||
            (hasPact(state, 'pacto_filo') && c.id === 'estocada'))
      );
      if (corte && betterAttack && canOfferCard(state, corte.uid).ok) {
        offerCard(state, corte.uid);
        continue;
      }

      const attackCandidates = state.hand.filter((c) => CARDS[c.id].subtype === 'ataque');
      if (attackCandidates.length > 0) {
        const isAluvionHand =
          attackCandidates.some((c) => c.id === 'danza_cuchillas') && !hasPact(state, 'pacto_filo');

        attackCandidates.sort((a, b) => {
          const defA = CARDS[a.id];
          const defB = CARDS[b.id];
          if (state.heroId === 'tejedora') {
            if (defA.aoe && !defB.aoe) return -1;
            if (defB.aoe && !defA.aoe) return 1;
            if (defA.cascadeDamage && !defB.cascadeDamage) return -1;
            if (defB.cascadeDamage && !defA.cascadeDamage) return 1;
          }
          if (isAluvionHand) {
            if (a.id === 'danza_cuchillas' && b.id !== 'danza_cuchillas') return 1;
            if (b.id === 'danza_cuchillas' && a.id !== 'danza_cuchillas') return -1;
          }
          return computeAttackPreview(state, b.id).damage - computeAttackPreview(state, a.id).damage;
        });

        let attacked = false;
        const reserve = desiredVigiliaReserve(state);

        for (const atk of attackCandidates) {
          const def = CARDS[atk.id];
          const nextReserve = Math.max(reserve, def.vigilia ? def.vigilia.cost : 0);
          const needWithReserve = def.cost + (state.heroId === 'tejedora' && !def.aoe && !def.cascadeDamage ? nextReserve : 0);
          const canKeepReserve = canAffordWithOffers(state, needWithReserve, [atk.uid]);
          if (!canKeepReserve && !canAffordWithOffers(state, def.cost, [atk.uid])) continue;

          if (
            state.heroId === 'tejedora' &&
            !canKeepReserve &&
            reserve > 0 &&
            (atk.id === 'hilo_voluntad' || atk.id === 'nudo_espera') &&
            getSealedCount(state) < state.syllables.length - 1
          ) {
            continue;
          }

          if (state.heroId === 'espadachin' && canActivateInsignia(state)) {
            const isMainHit =
              hasPact(state, 'pacto_filo') ||
              state.doubleNextAttack ||
              atk.id === 'sentencia' ||
              atk.id === 'tajo_umbral' ||
              atk.id === 'danza_cuchillas' ||
              attackCandidates.length === 1;
            if (isMainHit) activateInsignia(state);
          }

          ensureEssence(state, def.cost, [atk.uid]);
          if (canPlayCard(state, atk.uid).ok) {
            const preview = computeAttackPreview(state, atk.id);
            const tIdx = chooseBestTarget(state, preview.damage, preview.perforar, {
              isEdgeCard: Boolean(def.cannotSeal)
            });
            playCard(state, atk.uid, { targetIndex: tIdx });
            resolveAnyPending(state);
            attacked = true;
            break;
          }
        }
        if (attacked) continue;
      }
    }

    // 9) Cartas defensivas / Vigilia restantes
    const postDefIds = ['postura_espejo', 'espejo_etiqueta', 'temple', 'velo_cortesia', 'paso_firme'];
    let playedPostDef = false;
    const curReserve = desiredVigiliaReserve(state);
    for (const did of postDefIds) {
      const dc = state.hand.find((c) => c.id === did);
      if (!dc) continue;
      const def = CARDS[did];
      if (!def.vigilia && incomingDmg <= state.calma) continue;
      if (did === 'temple' && state.offersThisTurn < 1) continue;
      const targetThreshold = Math.max(curReserve, def.vigilia ? def.vigilia.cost : 0);
      const totalNeed = def.cost + (def.vigilia ? targetThreshold : 0);
      if (canAffordWithOffers(state, totalNeed, [dc.uid])) {
        ensureEssence(state, def.cost, [dc.uid]);
        if (canPlayCard(state, dc.uid).ok) {
          state.selectedTarget = chooseBestTarget(state, 6, false);
          playCard(state, dc.uid, { targetIndex: state.selectedTarget });
          playedPostDef = true;
          break;
        }
      }
    }
    if (playedPostDef) continue;

    // 10) Asegurar umbral compartido de Vigilia antes de cerrar turno
    const finalReserve = desiredVigiliaReserve(state);
    if (finalReserve > state.essence) {
      ensureEssence(state, finalReserve, []);
    }

    if (state.heroId === 'tejedora') {
      state.selectedTarget = chooseBestTarget(state, 6, false);
    }
    break;
  }
}

export function runSingleBotGame({
  heroId = 'espadachin',
  enemyId,
  deckCardIds,
  veilEnabled = true,
  recordLog = false,
  hp = null
}) {
  const state = createCombatState({ heroId, enemyId, deckCardIds, veilEnabled, recordLog });
  if (hp !== null) state.hp = Math.min(hp, state.maxHp);
  let turnGuard = 0;
  while (state.status === 'active' && turnGuard++ < 30) {
    playBotTurn(state);
    if (state.status !== 'active') break;
    resolveAnyPending(state);
    if (state.status !== 'active') break;
    endTurn(state);
  }
  return state;
}

/** El bot clásico solo conoce al Tallanombres y a la Tejedora. */
function needsSearchBot(heroId) {
  return heroId === 'rastreanombres';
}

export function runBotGame({ botMode = 'clasico', ...options }) {
  return botMode === 'busqueda' || needsSearchBot(options.heroId)
    ? runSearchBotGame(options)
    : runSingleBotGame(options);
}

export function runMonteCarlo(options) {
  const steps = monteCarloSteps(options);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

/** Igual que runMonteCarlo, pero cede el control para no congelar la pantalla. */
export async function runMonteCarloAsync(options, onProgress = () => {}) {
  const steps = monteCarloSteps(options);
  let lastPause = performance.now();
  let step = steps.next();
  while (!step.done) {
    if (performance.now() - lastPause > 60) {
      onProgress(step.value);
      await new Promise((resolve) => setTimeout(resolve, 0));
      lastPause = performance.now();
    }
    step = steps.next();
  }
  return step.value;
}

function* monteCarloSteps({ enemyId, decks, runsPerDeck = 1000, veilEnabled = true, botMode = 'clasico', hp = null }) {
  const t0 = performance.now();
  const results = [];
  let gamesDone = 0;

  for (const deck of decks) {
    let wins = 0;
    let totalTurns = 0;
    let winTurns = 0;
    let winHp = 0;
    let totalPeak = 0;
    const firstSyllableStats = new Map();
    const defeatCauses = new Map();

    for (let i = 0; i < runsPerDeck; i++) {
      const st = runBotGame({
        botMode,
        hp,
        heroId: deck.heroId || 'espadachin',
        enemyId,
        deckCardIds: deck.cardIds,
        veilEnabled,
        recordLog: false
      });

      const won = st.status === 'victory';
      if (won) {
        wins += 1;
        winTurns += st.turn;
        winHp += st.hp;
      } else {
        const rawCause = (st.defeatCause || 'Desconocida').split(' (')[0];
        defeatCauses.set(rawCause, (defeatCauses.get(rawCause) || 0) + 1);
      }

      totalTurns += st.turn;
      totalPeak += st.peakTurnDamage;

      if (st.sealedOrder.length > 0) {
        const first = st.sealedOrder[0].split('.')[0];
        const entry = firstSyllableStats.get(first) || { total: 0, wins: 0 };
        entry.total += 1;
        if (won) entry.wins += 1;
        firstSyllableStats.set(first, entry);
      }

      gamesDone += 1;
      yield gamesDone / (runsPerDeck * decks.length);
    }

    const topCause = Array.from(defeatCauses.entries()).sort((a, b) => b[1] - a[1])[0];
    const firstSummary = Array.from(firstSyllableStats.entries())
      .sort((a, b) => b[1].total - a[1].total)
      .slice(0, 3)
      .map(([k, v]) => `${k}: ${Math.round((v.wins / v.total) * 100)}% (${v.total})`)
      .join(' · ');

    results.push({
      name: deck.name,
      heroId: deck.heroId || 'espadachin',
      bot: botMode === 'busqueda' || needsSearchBot(deck.heroId) ? 'busqueda' : 'clasico',
      runs: runsPerDeck,
      wins,
      winrate: Math.round((wins / runsPerDeck) * 100),
      avgTurns: (totalTurns / runsPerDeck).toFixed(1),
      avgWinTurns: wins > 0 ? (winTurns / wins).toFixed(1) : '—',
      avgWinHp: wins > 0 ? (winHp / wins).toFixed(1) : '—',
      avgPeak: (totalPeak / runsPerDeck).toFixed(1),
      firstSummary: firstSummary || '—',
      topCause: topCause ? `${topCause[0]} (${topCause[1]})` : 'Ninguna'
    });
  }

  const elapsedMs = Math.round(performance.now() - t0);
  return {
    enemyName: ENEMIES[enemyId].name,
    veilEnabled: Boolean(veilEnabled && ENEMIES[enemyId].supportsVeil),
    runsPerDeck,
    totalRuns: runsPerDeck * decks.length,
    elapsedMs,
    results
  };
}

export function formatSimulationMarkdown(report, fogataEnabled = false) {
  const flags = [
    report.veilEnabled ? '[Bajo el Velo]' : '',
    fogataEnabled ? '[🔥 Mejora Fogata+]' : ''
  ]
    .filter(Boolean)
    .join(' ');

  const lines = [
    `### 🤖 Simulación Monte Carlo v2.7 vs ${report.enemyName}${flags ? ' ' + flags : ''}`,
    `*${report.totalRuns} partidas simuladas (${report.runsPerDeck} por mazo) en ${report.elapsedMs} ms*`,
    '',
    '| Mazo | Winrate | Turnos (Tot/Vic) | Compostura (Vic) | Pico Daño/T | 1.ª Sílaba (WR%) | Causa derrota |',
    '| :--- | :---: | :---: | :---: | :---: | :--- | :--- |'
  ];

  for (const r of report.results) {
    lines.push(
      `| **${r.name}** | ${r.wins}/${r.runs} (${r.winrate}%) | ${r.avgTurns} / ${r.avgWinTurns} | ${r.avgWinHp}/40 | ${r.avgPeak} | ${r.firstSummary} | ${r.topCause} |`
    );
  }
  if (new Set(report.results.map((r) => r.bot)).size > 1) {
    lines.push('', '*Ojo: el Rastreanombres usa el bot buscador y los demás el clásico. Para comparar héroes, usa el buscador en todos.*');
  }
  return lines.join('\n');
}

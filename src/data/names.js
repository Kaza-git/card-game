/**
 * Nombres aprendidos: qué se lleva cada héroe según la ÚLTIMA sílaba que sella.
 * - Tallanombres: talla el Don de esa sílaba en uno de sus trazos.
 * - Tejedora: la firma como pacto permanente (fuera del mazo y de las ranuras).
 * - Rastreanombres: recluta a la criatura, y la sílaba decide qué truco sabe.
 */
import { CARDS } from './cards.js';
import { ENEMIES } from './enemies.js';

// ---------- Tallanombres ----------
export const CARVE_BONUS = 3; // talla mayor: élites y «Otra voz»
export const MINOR_CARVE_BONUS = 1; // talla menor: combates normales
const ELITES = new Set(['ciervo']);

/** Las criaturas normales dan tallas, pactos y reclutas menores, salvo la sílaba que pagas con tu Nombre. */
export function isMajorName(enemyId, paid = false) {
  return paid || ELITES.has(enemyId);
}

const CARVE_TEXT = {
  don_next_atk_2: '+2 a tu próximo trazo este turno',
  don_essence_1: '+1 de Esencia',
  don_draw_1: 'robas 1 carta',
  don_calma_4: '+4 de Calma',
  don_first_atk_2: '+2 a tu primer trazo de cada turno, este combate'
};

// ---------- Tejedora ----------
export const SIGNED_PACTS = {
  espina: { name: 'Pacto de Espina', desc: 'Cuando el enemigo te ataca, graba 2 de Voluntad al objetivo.' },
  eco: { name: 'Pacto de Eco', desc: 'Si juegas 3 cartas o menos en un turno, ganas +1 de Esencia al siguiente.' },
  bruma: { name: 'Pacto de Bruma', desc: 'Robas 1 carta más por turno. Empiezas cada combate con 1 Despiste Persistente en el mazo.' },
  brillo: { name: 'Pacto de Brillo', desc: 'Ganas 5 de Calma en los dos primeros turnos de cada combate.' },
  hurto: { name: 'Pacto de Hurto', desc: 'Ganas +2 de Esencia en el primer turno de cada combate.' },
  canto: { name: 'Pacto de Canto', desc: 'Tu primer trazo de cada turno graba +2. Los ataques enemigos hacen 1 más de daño.' },
  raiz: { name: 'Pacto de Raíz', desc: 'Ganas 2 de Calma al empezar cada turno. Las sílabas abiertas empiezan con 3 de Escudo.' },
  savia: { name: 'Pacto de Savia', desc: 'Tu primera ofrenda de cada turno da +1 de Esencia extra y te cuesta 1 de Compostura.' },
  astas: { name: 'Pacto de Astas', desc: 'La primera vez que sellas cada turno, graba 4 en otra sílaba abierta y pierdes 2 de Compostura.' },
  corona: { name: 'Pacto de Corona', desc: 'Si juegas 2 cartas o menos en un turno, al acabarlo graba 4 de Voluntad al objetivo.' },

  // Pactos menores: los que dan los combates normales
  espina_menor: { name: 'Pacto menor de Espina', desc: 'Cuando el enemigo te ataca, graba 1 de Voluntad al objetivo.' },
  eco_menor: { name: 'Pacto menor de Eco', desc: 'Si juegas 2 cartas o menos en un turno, ganas +1 de Esencia al siguiente.' },
  bruma_menor: { name: 'Pacto menor de Bruma', desc: 'Robas 1 carta más en los dos primeros turnos de cada combate.' },
  brillo_menor: { name: 'Pacto menor de Brillo', desc: 'Ganas 3 de Calma en los dos primeros turnos de cada combate.' },
  hurto_menor: { name: 'Pacto menor de Hurto', desc: 'Ganas +1 de Esencia en el primer turno de cada combate.' },
  canto_menor: { name: 'Pacto menor de Canto', desc: 'Tu primer trazo de cada turno graba +1.' }
};

// ---------- Rastreanombres ----------
const RECRUITS = {
  zorro: { name: 'Zorro de Zarza', trigger: 'trazo', when: 'Con tu primer trazo de cada turno', power: 1 },
  urraca: { name: 'Urraca Ladrona', trigger: 'ofrenda', when: 'Con tu primera ofrenda de cada turno', power: 1 },
  ciervo: { name: 'Ciervo de Ámbar', trigger: 'sello', when: 'La primera vez que sellas cada turno', power: 2 }
};
const TRICKS = {
  don_next_atk_2: { kind: 'etch', amount: 3, text: (n) => `graba ${n} de Voluntad Etérea` },
  don_first_atk_2: { kind: 'etch', amount: 4, text: (n) => `graba ${n} de Voluntad Etérea` },
  don_essence_1: { kind: 'essence', amount: 1, text: (n) => `ganas +${n} de Esencia` },
  don_draw_1: { kind: 'draw', amount: 1, text: (n) => `robas ${n} carta${n > 1 ? 's' : ''}` },
  don_calma_4: { kind: 'calma', amount: 3, text: (n) => `ganas ${n} de Calma` }
};

for (const [enemyId, r] of Object.entries(RECRUITS)) {
  const sizes = isMajorName(enemyId) ? [true] : [true, false];
  for (const syl of ENEMIES[enemyId].syllables) for (const major of sizes) {
    const trick = TRICKS[syl.donId];
    // Recluta menor: la mitad de efecto (mínimo 1) y una Ofrenda más floja
    const amount = major ? trick.amount * r.power : Math.ceil(trick.amount / 2);
    const id = recruitCardId(enemyId, syl.key, major);
    CARDS[id] = {
      id,
      name: `${r.name} (${cleanName(syl.name)}${major ? '' : ', menor'})`,
      hero: 'rastreanombres',
      archetype: 'Reclutados',
      rarity: 'reclutado',
      type: 'familiar',
      generated: true,
      cost: 1,
      offer: major ? 2 : 1,
      offerExhausts: true,
      trick: { trigger: r.trigger, kind: trick.kind, amount },
      desc: `${r.when}, ${trick.text(amount)}.`,
      short: `${r.when}: ${trick.text(amount)}`
    };
  }
}

export function recruitCardId(enemyId, sylKey, major = true) {
  return `fam_${enemyId}_${sylKey}${major ? '' : '_menor'}`;
}

/** "II. Eco" -> "Eco" */
export function cleanName(name) {
  return name.replace(/^[IVX]+\.\s*/, '');
}

// ---------- Cartas talladas ----------
// Su id es "<carta>~<enemigo>.<sílaba>" (más ".mayor" si se paga con «Otra voz» o se repasa en la Fogata),
// así que se puede guardar y reconstruir.
export function carveCard(cardId, enemyId, sylKey, paid = false) {
  return ensureCard(`${cardId.split('~')[0]}~${enemyId}.${sylKey}${paid ? '.mayor' : ''}`);
}

export function ensureCard(id) {
  if (CARDS[id] || !id.includes('~')) return id;
  const [baseId, mark] = id.split('~');
  const [enemyId, sylKey, paid] = mark.split('.');
  const base = CARDS[baseId];
  const syl = ENEMIES[enemyId].syllables.find((s) => s.key === sylKey);
  const major = isMajorName(enemyId, Boolean(paid));
  const bonus = major ? CARVE_BONUS : MINOR_CARVE_BONUS;
  const text = `Si sella una sílaba, ${CARVE_TEXT[syl.donId]}.`;
  CARDS[id] = {
    ...base,
    id, // sin esto el motor calcula el daño con la carta sin tallar
    generated: true,
    name: `${base.name} ✎${cleanName(syl.name)}`,
    carve: { name: cleanName(syl.name), donId: syl.donId, bonus, minor: !major },
    desc: `${base.desc} ✎ Graba +${bonus}. ${text}`,
    short: `${base.short} · ✎ ${cleanName(syl.name)}`
  };
  return id;
}

/** Solo en trazos que puedan sellar. Una talla por carta, pero la mayor puede sustituir a una menor. */
export function canCarve(cardId, major = false) {
  const def = CARDS[cardId];
  return def.subtype === 'ataque' && !def.cannotSeal && (!def.carve || (major && def.carve.minor));
}

/** Qué consigue un héroe si termina un Nombre con esta sílaba. */
export function getNameReward(heroId, enemyId, sylKey, paid = false) {
  const syl = ENEMIES[enemyId]?.syllables.find((s) => s.key === sylKey);
  if (!syl || !RECRUITS[enemyId]) return null;
  if (heroId === 'espadachin') {
    const major = isMajorName(enemyId, paid);
    const bonus = major ? CARVE_BONUS : MINOR_CARVE_BONUS;
    return {
      type: 'carve',
      major,
      title: `Tallar ${cleanName(syl.name)}`,
      desc: `Elige un trazo de tu mazo. Graba +${bonus} y, cuando selle una sílaba, ${CARVE_TEXT[syl.donId]}.${major ? ' Puede sustituir a una talla menor.' : ''}`,
      short: `podrás tallarla en un trazo de tu mazo. Ese trazo graba +${bonus} y, cuando selle, ${CARVE_TEXT[syl.donId]}`
    };
  }
  if (heroId === 'tejedora') {
    const pactId = isMajorName(enemyId, paid) ? sylKey : `${sylKey}_menor`;
    const pact = SIGNED_PACTS[pactId];
    return { type: 'pact', pactId, title: pact.name, desc: pact.desc, short: pact.desc };
  }
  const cardId = recruitCardId(enemyId, sylKey, isMajorName(enemyId, paid));
  const card = CARDS[cardId];
  return { type: 'recruit', cardId, title: `Reclutar: ${card.name}`, desc: `Familiar, coste 1. ${card.desc}`, short: `Reclutar: ${card.desc}` };
}

// ---------- Tu propio Nombre ----------
export const OWN_SYLLABLES = {
  aliento: { name: 'Aliento', loss: 'Empiezas cada combate con 0 de Esencia en el primer turno.' },
  sombra: { name: 'Sombra', loss: 'Tu Compostura máxima baja 6.' },
  paso: { name: 'Paso', loss: 'Robas 2 cartas menos en el primer turno de cada combate.' },
  memoria: { name: 'Memoria', loss: 'Empiezas cada combate con 1 Despiste Persistente en el mazo.' }
};

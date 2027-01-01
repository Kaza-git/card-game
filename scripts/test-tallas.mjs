// Comprueba que cada trazo tallado graba de verdad +3 respecto al original.
import { CARDS } from '../src/data/cards.js';
import { ENEMIES } from '../src/data/enemies.js';
import { CARVE_BONUS, canCarve, carveCard } from '../src/data/names.js';
import { createCombatState, playCard, startTurn } from '../src/engine/combat.js';

function firstHit(cardId) {
  const st = createCombatState({ enemyId: 'ciervo', deckCardIds: [cardId], rng: () => 0.5 });
  if (!st.hand.length) startTurn(st);
  st.essence = 9;
  const uid = st.hand.find((c) => c.id === cardId).uid;
  playCard(st, uid, { targetIndex: 0 });
  const line = st.logs.find((l) => l.startsWith('[Jugar]'));
  return Number(line.match(/-> (\d+) Voluntad/)[1]);
}

let bad = 0, n = 0;
for (const id of Object.keys(CARDS).filter((c) => !CARDS[c].generated && canCarve(c))) {
  for (const enemyId of ['zorro', 'urraca', 'ciervo']) {
    for (const syl of ENEMIES[enemyId].syllables) {
      const a = firstHit(id), b = firstHit(carveCard(id, enemyId, syl.key));
      n++;
      if (b - a !== CARVE_BONUS) { bad++; console.log(`MAL ${id} ~ ${enemyId}.${syl.key}: ${a} -> ${b}`); }
    }
  }
}
console.log(`${n} tallas comprobadas, ${bad} mal`);
process.exit(bad ? 1 : 0);

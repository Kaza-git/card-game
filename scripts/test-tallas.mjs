// Comprueba que cada trazo tallado graba lo que dice: +3 las mayores y +1 las menores.
import { CARDS } from '../src/data/cards.js';
import { ENEMIES } from '../src/data/enemies.js';
import { CARVE_BONUS, MINOR_CARVE_BONUS, canCarve, carveCard } from '../src/data/names.js';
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
      for (const paid of [false, true]) {
        const carved = carveCard(id, enemyId, syl.key, paid);
        const want = paid || enemyId === 'ciervo' ? CARVE_BONUS : MINOR_CARVE_BONUS;
        const a = firstHit(id), b = firstHit(carved);
        n++;
        // La mayor puede sustituir a la menor; nada sustituye a la mayor
        const ok = b - a === want && !canCarve(carved) && canCarve(carved, true) === (want === MINOR_CARVE_BONUS);
        if (!ok) { bad++; console.log(`MAL ${carved}: ${a} -> ${b}`); }
      }
    }
  }
}
console.log(`${n} tallas comprobadas, ${bad} mal`);
process.exit(bad ? 1 : 0);

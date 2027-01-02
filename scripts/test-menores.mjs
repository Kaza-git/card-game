// Comprueba que los pactos y reclutas menores hacen lo que dicen.
import { CARDS } from '../src/data/cards.js';
import { PRESETS, expandDeckMap } from '../src/data/presets.js';
import { getNameReward } from '../src/data/names.js';
import { computeAttackPreview, createCombatState, endTurn } from '../src/engine/combat.js';

const deckCardIds = expandDeckMap(PRESETS.tej_starter.cards);
const start = (...signedPacts) => createCombatState({ heroId: 'tejedora', enemyId: 'urraca', deckCardIds, signedPacts });
let bad = 0;
const check = (name, got, want) => {
  if (got !== want) { bad++; console.log(`MAL ${name}: ${got}, debería ser ${want}`); }
};
const nextTurn = (s) => { endTurn(s); return s; };

check('Hurto T1', start('hurto_menor').essence, 2);
check('Hurto T2', nextTurn(start('hurto_menor')).essence, 1);
check('Brillo T1', start('brillo_menor').calma, 3);
check('Brillo T3', nextTurn(nextTurn(start('brillo_menor'))).calma, 0);
check('Bruma T1', start('bruma_menor').hand.length, 7);
check('Bruma T3', nextTurn(nextTurn(start('bruma_menor'))).hand.length, 6);
check('Bruma sin Despiste', start('bruma_menor').drawPile.length, 3);
check('Eco con 0 cartas', nextTurn(start('eco_menor')).essence, 2);
const busy = start('eco_menor');
busy.cardsPlayedThisTurn = 3;
check('Eco con 3 cartas', nextTurn(busy).essence, 1);
check('Canto', computeAttackPreview(start('canto_menor'), 'hilo_voluntad').damage - computeAttackPreview(start(), 'hilo_voluntad').damage, 1);
check('Canto sin castigo', nextTurn(start('canto_menor')).hp, nextTurn(start()).hp);
check('Espina', nextTurn(start('espina_menor')).syllables.reduce((n, x) => n + x.current, 0), 1);
for (const [enemyId, keys] of [['zorro', ['espina', 'eco', 'bruma']], ['urraca', ['brillo', 'hurto', 'canto']]]) {
  for (const key of keys) {
    const minor = CARDS[getNameReward('rastreanombres', enemyId, key).cardId];
    const major = CARDS[getNameReward('rastreanombres', enemyId, key, true).cardId];
    check(`Recluta ${key}`, minor.trick.amount, Math.ceil(major.trick.amount / 2));
    check(`Ofrenda ${key}`, minor.offer, 1);
  }
}
console.log(bad ? `${bad} mal` : 'Pactos y reclutas menores: todo bien');
process.exit(bad ? 1 : 0);

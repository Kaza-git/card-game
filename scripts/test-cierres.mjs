// Comprueba la elección de última sílaba, la Viruta y el registro de la Fogata.
import { createCombatState, offerCard, playCard, resolvePerforarTarget } from '../src/engine/combat.js';
import * as Run from '../src/engine/run.js';

let bad = 0;
const check = (name, got, want) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log(`MAL ${name}: ${JSON.stringify(got)}, debería ser ${JSON.stringify(want)}`); }
};
const give = (s, id) => { const c = s.makeInstance(id); s.hand.push(c); s.essence = 9; return c.uid; };
const near = (s, n = 1) => s.syllables.forEach((x) => { x.current = x.max - n; x.locked = false; });
const start = (heroId, enemyId) => createCombatState({ heroId, enemyId, deckCardIds: Array(12).fill(heroId === 'tejedora' ? 'velo_cortesia' : 'paso_firme') });

// Edicto sella tres a la vez
let s = start('tejedora', 'zorro');
near(s);
playCard(s, give(s, 'edicto_cierre'));
check('Edicto', [s.status, s.sealGroup], ['victory', ['espina', 'eco', 'bruma']]);

// La elección cambia el premio, y solo vale entre las selladas a la vez
const run = Run.createRun('tejedora');
Run.finishRunCombat(run, s);
check('Opciones', run.reward.sylOptions, ['espina', 'eco', 'bruma']);
check('Sílaba ajena', Run.chooseLastSyllable(run, 'canto'), false);
check('Elegir Eco', Run.chooseLastSyllable(run, 'eco'), true);
Run.takeName(run);
check('Pacto', run.signedPacts, ['eco_menor']);
check('Nombre aprendido', run.names[0].sylKey, 'eco');
check('Ya no se cambia', Run.chooseLastSyllable(run, 'bruma'), false);

// El hilo secundario también cuenta
s = start('tejedora', 'zorro');
near(s);
playCard(s, give(s, 'hilo_voluntad'), { targetIndex: 0 });
check('El Hilo sella dos', s.sealGroup, ['espina', 'eco']);

// Una a una no hay elección
s = start('espadachin', 'zorro');
near(s);
for (const i of [0, 1, 2]) playCard(s, give(s, 'estocada'), { targetIndex: i });
check('Una a una', [s.status, s.sealGroup], ['victory', ['bruma']]);

// Calar cuenta como la misma jugada
s = start('espadachin', 'zorro');
near(s);
playCard(s, give(s, 'tajo_umbral'), { targetIndex: 0 });
if (s.pending) resolvePerforarTarget(s, 1);
check('Calar', [s.status, s.sealGroup], ['victory', ['espina', 'eco', 'bruma']]);

// Viruta: quita el Escudo al jugarla; al ofrendarla no
s = start('espadachin', 'zorro');
s.syllables[1].shield = 6;
offerCard(s, give(s, 'reflejo'));
check('Viruta ofrendada', s.syllables[1].shield, 6);
playCard(s, give(s, 'reflejo'), { targetIndex: 1 });
check('Viruta jugada', [s.syllables[1].shield, s.syllables[1].current], [0, 3]);

// Fogata: escribe lo que recuperas de verdad
const rest = Run.createRun('tejedora');
rest.node = Run.RUN_NODES.findIndex((n) => n.type === 'fogata');
rest.hp = rest.maxHp - 5;
Run.restAtFogata(rest);
check('Fogata', rest.journal.some((l) => l.includes('Descansa (+5 ')) && rest.hp === rest.maxHp, true);

console.log(bad ? `${bad} mal` : 'Cierres, Viruta y Fogata: todo bien');
process.exit(bad ? 1 : 0);

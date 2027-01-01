#!/usr/bin/env node
/**
 * Simula expediciones completas con el bot buscador.
 *   node scripts/simulate-run.mjs --runs=100
 *   node scripts/simulate-run.mjs --runs=100 --hero=tejedora --prefer=nombre --scale=0.7
 * --prefer: carta | nombre | mixto (qué elige tras un combate normal)
 */
import { CARDS } from '../src/data/cards.js';
import { OWN_SYLLABLES, canCarve, getNameReward } from '../src/data/names.js';
import * as Run from '../src/engine/run.js';
import { playSearchCombat } from '../src/engine/searchBot.js';

const getArg = (key, fallback) => process.argv.find((a) => a.startsWith(`--${key}=`))?.split('=')[1] ?? fallback;
const runs = Number(getArg('runs', 50));
const heroes = getArg('hero', 'all') === 'all' ? ['espadachin', 'tejedora', 'rastreanombres'] : [getArg('hero')];
const prefer = getArg('prefer', 'mixto');
const own = getArg('own', 'azar'); // azar | guardar
const scale = Number(getArg('scale', 0));
if (scale) for (const h of Object.keys(Run.RUN_BOSS_SCALE)) Run.RUN_BOSS_SCALE[h] = scale;
const tries = Number(getArg('tries', 70)); // más intentos = mejor bot, más lento

const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

function carveTarget(run, major) {
  // Las cartas que pegan más fuerte son las que más sellan
  const options = run.deck.map((id, i) => ({ id, i })).filter((o) => canCarve(o.id, major));
  options.sort((a, b) => (CARDS[b.id].damage || 0) - (CARDS[a.id].damage || 0));
  return options[0]?.i ?? null;
}

function chooseReward(run) {
  const { reward } = run;
  const name = getNameReward(run.heroId, reward.enemyId, reward.sylKey);
  const takeName = () => Run.takeName(run, name.type === 'carve' ? carveTarget(run, name.major) : null);
  const main = Run.getMainArchetype(run);
  const takeCard = () =>
    Run.takeCard(run, reward.cards.find((id) => CARDS[id].archetype === main) || pickOne(reward.cards));
  if (reward.mode === 'both') {
    takeCard();
    if (run.reward && !takeName()) Run.skipReward(run);
  } else if (prefer === 'nombre' || (prefer === 'mixto' && Math.random() < 0.5)) {
    if (!takeName()) takeCard();
  } else {
    takeCard();
  }
}

function playOwnName(run) {
  if (own === 'guardar') return Run.keepOwnName(run);
  const lost = pickOne(Object.keys(OWN_SYLLABLES));
  const gift = getArg('gift', null) || pickOne(['olvidar', 'eco_raro', 'otra_voz', 'aliento', 'guardar']);
  if (gift === 'guardar') return Run.keepOwnName(run);
  let detail = null;
  if (gift === 'olvidar') {
    detail = run.deck
      .map((id, i) => ({ i, basic: CARDS[id].rarity === 'basica', dmg: CARDS[id].damage || 0 }))
      .filter((o) => o.basic)
      .sort((a, b) => a.dmg - b.dmg)
      .slice(0, 2)
      .map((o) => o.i);
  }
  if (gift === 'eco_raro') detail = pickOne(Run.getRareCards(run));
  if (gift === 'otra_voz') detail = { ...pickOne(Run.getOtherVoices(run)), targetIndex: carveTarget(run, true) };
  return Run.tradeOwnSyllable(run, gift, lost, detail) || Run.keepOwnName(run);
}

for (const heroId of heroes) {
  const reached = {};
  const hpAt = {};
  const lastSyl = {};
  let wins = 0;
  let deckSize = 0;
  let bossRuns = 0;
  for (let i = 0; i < runs; i++) {
    const run = Run.createRun(heroId);
    while (run.phase !== 'won' && run.phase !== 'lost') {
      const node = Run.getNode(run);
      if (run.phase === 'reward') chooseReward(run);
      else if (node.type === 'own-name') playOwnName(run);
      else if (node.type === 'fogata') {
        const upgrades = Run.getUpgradeOptions(run);
        if (run.hp < run.maxHp - 8 || !upgrades.length) Run.restAtFogata(run);
        else Run.upgradeAtFogata(run, upgrades[0].index);
      } else {
        reached[node.enemyId] = (reached[node.enemyId] || 0) + 1;
        hpAt[node.enemyId] = (hpAt[node.enemyId] || 0) + run.hp;
        if (node.enemyId === 'jefe') {
          bossRuns += 1;
          deckSize += run.deck.length;
        }
        const combat = playSearchCombat(Run.startRunCombat(run, { recordLog: false }), tries);
        Run.finishRunCombat(run, combat);
        if (run.reward) lastSyl[run.reward.sylKey] = (lastSyl[run.reward.sylKey] || 0) + 1;
      }
    }
    if (run.phase === 'won') wins += 1;
  }
  const path = Object.entries(reached).map(([id, n]) => `${id} ${n} (${(hpAt[id] / n).toFixed(0)} hp)`).join(' → ');
  console.log(
    `${heroId.padEnd(15)} completas ${Math.round((100 * wins) / runs)}% | al jefe le gana ${bossRuns ? Math.round((100 * wins) / bossRuns) : 0}% | mazo ${(deckSize / (bossRuns || 1)).toFixed(1)} | ${path}`
  );
  console.log(`   última sílaba: ${Object.entries(lastSyl).map(([k, n]) => `${k} ${n}`).join(', ')}`);
}

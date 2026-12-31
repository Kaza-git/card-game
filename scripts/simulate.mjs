#!/usr/bin/env node
/**
 * Ejecutor Monte Carlo v2.4 desde terminal (Node.js 18+).
 * Ejemplos:
 *   node scripts/simulate.mjs --hero=all --runs=1000
 *   node scripts/simulate.mjs --hero=all --runs=1000 --fogata
 *   node scripts/simulate.mjs --hero=tejedora --enemy=ciervo --runs=500
 */

import { PRESETS, FINAL_PRESETS_BY_HERO, expandDeckMap } from '../src/data/presets.js';
import { runMonteCarlo, formatSimulationMarkdown } from '../src/engine/bot.js';

const args = process.argv.slice(2);
const getArg = (prefix, fallback) => {
  const found = args.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : fallback;
};

const runs = Math.max(1, parseInt(getArg('--runs=', '1000'), 10) || 1000);
const enemyId = getArg('--enemy=', 'jefe');
const heroArg = getArg('--hero=', 'all');
const fogata = args.includes('--fogata');
const veilEnabled = !args.includes('--no-veil');

const presetIds =
  heroArg === 'all'
    ? [...FINAL_PRESETS_BY_HERO.espadachin, ...FINAL_PRESETS_BY_HERO.tejedora]
    : FINAL_PRESETS_BY_HERO[heroArg] || FINAL_PRESETS_BY_HERO.espadachin;

const decks = presetIds.map((id) => ({
  heroId: PRESETS[id].hero,
  name: PRESETS[id].name,
  cardIds: expandDeckMap(PRESETS[id].cards, fogata)
}));

const report = runMonteCarlo({ enemyId, decks, runsPerDeck: runs, veilEnabled });
console.log(formatSimulationMarkdown(report, fogata));

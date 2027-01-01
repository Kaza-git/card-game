#!/usr/bin/env node
/**
 * Ejecutor Monte Carlo v2.7 desde terminal (Node.js 18+).
 * Ejemplos:
 *   node scripts/simulate.mjs --hero=all --runs=1000
 *   node scripts/simulate.mjs --hero=all --runs=1000 --fogata
 *   node scripts/simulate.mjs --hero=tejedora --enemy=ciervo --runs=500
 *   node scripts/simulate.mjs --hero=all --bot=busqueda --runs=100   (compara los 3 héroes con el mismo bot)
 *   node scripts/simulate.mjs --hero=all --hp=30 --runs=500          (llega al combate con 30 de Compostura)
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
const botMode = getArg('--bot=', 'clasico');
const hp = parseInt(getArg('--hp=', ''), 10) || null;
const fogata = args.includes('--fogata');
const veilEnabled = !args.includes('--no-veil');

const presetIds =
  heroArg === 'all'
    ? Object.values(FINAL_PRESETS_BY_HERO).flat()
    : FINAL_PRESETS_BY_HERO[heroArg] || FINAL_PRESETS_BY_HERO.espadachin;

const decks = presetIds.map((id) => ({
  heroId: PRESETS[id].hero,
  name: PRESETS[id].name,
  cardIds: expandDeckMap(PRESETS[id].cards, fogata)
}));

const report = runMonteCarlo({ enemyId, decks, runsPerDeck: runs, veilEnabled, botMode, hp });
console.log(formatSimulationMarkdown(report, fogata));

/**
 * Utilidades puras del motor (sin dependencias del DOM).
 */

export function shuffle(arr, rng = Math.random) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function formatDeckSummary(cardIds, cardsCatalog) {
  const counts = new Map();
  for (const id of cardIds) {
    counts.set(id, (counts.get(id) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([id, count]) => `${count}x ${cardsCatalog[id]?.name || id}`)
    .join(', ');
}

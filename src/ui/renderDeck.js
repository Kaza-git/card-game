import { HEROES, HERO_ORDER } from '../data/heroes.js';
import { CARDS, getHeroCardIds, HERO_ARCHETYPE_GROUPS, RARITY_LABELS } from '../data/cards.js';
import { getPresetsByHero, deckTotal } from '../data/presets.js';

export function renderDeckBuilder(app) {
  const hero = HEROES[app.heroId];
  const total = deckTotal(app.deckMap);

  const heroSwitch = HERO_ORDER.map((hid) => {
    const h = HEROES[hid];
    return `
      <button class="hero-pill ${app.heroId === hid ? 'active' : ''}" data-action="select-hero" data-hero="${hid}">
        ${h.icon} ${h.name}
      </button>`;
  }).join('');

  const presetBtns = getPresetsByHero(app.heroId)
    .map(
      (p) => `
      <button class="chip-btn ${app.activePresetId === p.id ? 'active' : ''}"
              data-action="load-preset" data-preset="${p.id}">
        <span class="badge-mini">${p.tag}</span> ${p.name}
      </button>`
    )
    .join('');

  const heroCardIds = getHeroCardIds(app.heroId);
  const groups = HERO_ARCHETYPE_GROUPS[app.heroId] || [];

  const sections = groups
    .map((grp) => {
      const ids = heroCardIds.filter((id) => CARDS[id].archetype === grp);
      const rows = ids
        .map((id) => {
          const c = CARDS[id];
          const qty = app.deckMap[id] || 0;
          return `
            <div class="deck-card-row ${qty > 0 ? 'in-deck' : ''}">
              <div class="deck-card-info">
                <div class="deck-card-top">
                  <strong>${c.name}</strong>
                  <span class="pill rarity-${c.rarity}">${RARITY_LABELS[c.rarity]}</span>
                  <span class="pill cost">C:${c.cost}</span>
                  <span class="pill offer">O:+${c.offer}${c.offerExhausts ? '🔥' : ''}</span>
                </div>
                <div class="deck-card-desc">${c.desc}</div>
              </div>
              <div class="deck-qty-ctrl">
                <button class="qty-btn" data-action="deck-dec" data-card="${id}" ${qty <= 0 ? 'disabled' : ''}>−</button>
                <span class="qty-num">${qty}</span>
                <button class="qty-btn" data-action="deck-inc" data-card="${id}">+</button>
              </div>
            </div>`;
        })
        .join('');
      return `
        <div class="card-group">
          <div class="group-title">${grp}</div>
          ${rows}
        </div>`;
    })
    .join('');

  return `
    <div class="panel">
      <div class="section-eyebrow">HÉROE E INSIGNIA PREEQUIPADA</div>
      <div class="hero-switch">${heroSwitch}</div>
      <div class="insignia-banner">
        <strong>${hero.insignia.icon} Insignia: ${hero.insignia.name}</strong>
        <span>${hero.insignia.desc}</span>
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="section-eyebrow">CONSTRUCTOR DE MAZOS</div>
          <h2>${hero.shortName}: <span class="gold">${total} cartas</span></h2>
        </div>
        <button class="btn-primary" data-action="start-combat-tab">⚔️ Ir a Combate</button>
      </div>
      <div class="preset-grid">${presetBtns}</div>
    </div>

    <div class="panel">
      ${sections}
    </div>
  `;
}

import { HEROES, HERO_ORDER } from '../data/heroes.js';
import { CARDS, RARITY_LABELS } from '../data/cards.js';
import { ENEMIES } from '../data/enemies.js';
import { OWN_SYLLABLES, SIGNED_PACTS, canCarve, cleanName, getNameReward } from '../data/names.js';
import {
  FOGATA_HEAL,
  KEEP_NAME_HEAL,
  OWN_NAME_GIFTS,
  RUN_NODES,
  getEnemyScale,
  getNode,
  getOtherVoices,
  getRareCards,
  getRewardMode,
  getUpgradeOptions
} from '../engine/run.js';

export function renderRun(app) {
  const { run } = app;
  if (!run) return renderStart();
  return `${renderStatus(run)}${renderPhase(app)}${renderDeck(run)}${renderAbandon(app)}`;
}

const choice = (action, data, title, text, extra = '') => `
  <button class="modal-choice ${extra}" data-action="${action}" ${Object.entries(data)
    .map(([k, v]) => `data-${k}="${v}"`)
    .join(' ')}>
    <strong>${title}</strong>
    <span>${text}</span>
  </button>`;

function cardChoice(action, data, cardId, extra = '') {
  const c = CARDS[cardId];
  const meta = `${RARITY_LABELS[c.rarity]} · Coste ${c.cost} · Ofrenda +${c.offer}${c.offerExhausts ? '🔥' : ''}`;
  return choice(action, data, c.name, `${c.desc}<br><em>${meta}</em>`, extra);
}

function renderStart() {
  const heroes = HERO_ORDER.map((id) => {
    const h = HEROES[id];
    const how = {
      espadachin: 'Talla la última sílaba en uno de sus trazos.',
      tejedora: 'Firma la última sílaba como un pacto permanente.',
      rastreanombres: 'Recluta a la criatura; la última sílaba decide su truco.'
    }[id];
    return choice('run-new', { hero: id }, `${h.icon} ${h.name}`, how);
  }).join('');
  return `
    <div class="panel">
      <div class="section-eyebrow">EXPEDICIÓN DE PRUEBA</div>
      <h2>La última sílaba que pronuncias es la que te quedas</h2>
      <p class="muted">Empiezas con el mazo inicial y la Compostura no se recupera entre combates. Cada sílaba te dice qué ganarías si la dejas para el final.</p>
      <div class="run-path">${RUN_NODES.map((n) => `<span class="run-node">${n.icon}</span>`).join('<i>›</i>')}</div>
      <div class="modal-choices">${heroes}</div>
    </div>`;
}

function renderStatus(run) {
  const path = RUN_NODES.map((n, i) => {
    const cls = i < run.node ? 'done' : i === run.node ? 'now' : '';
    return `<span class="run-node ${cls}" title="${n.label}">${n.icon}</span>`;
  }).join('<i>›</i>');
  const own = Object.entries(OWN_SYLLABLES)
    .map(([k, s]) => `<span class="${run.lostSyllables.includes(k) ? 'lost' : ''}">${s.name}</span>`)
    .join(' · ');
  const pacts = run.signedPacts
    .map((k) => `<div class="perm-chip pact"><div class="perm-name">📜 ${SIGNED_PACTS[k].name}</div><div class="perm-short">${SIGNED_PACTS[k].desc}</div></div>`)
    .join('');
  const hero = HEROES[run.heroId];
  return `
    <div class="panel">
      <div class="run-path">${path}</div>
      <div class="stat-pills">
        <span class="stat-pill">${hero.icon} ${hero.shortName}</span>
        <span class="stat-pill hp">❤️ ${run.hp}/${run.maxHp}</span>
        <span class="stat-pill">🃏 ${run.deck.length}</span>
      </div>
      <p class="muted own-name">Tu Nombre: ${own}</p>
      ${pacts ? `<div class="table-grid">${pacts}</div>` : ''}
    </div>`;
}

function renderPhase(app) {
  const { run } = app;
  if (run.phase === 'won') return renderEnd(run, '✨ ¡Has nombrado al Señor de la Estación!');
  if (run.phase === 'lost') return renderEnd(run, '🌑 El Umbral te engulle');
  if (run.phase === 'reward') return renderReward(app);
  const node = getNode(run);
  if (node.type === 'own-name') return renderOwnName(app);
  if (node.type === 'fogata') return renderFogata(run);
  return renderFight(run, node);
}

function renderFight(run, node) {
  const e = ENEMIES[node.enemyId];
  const scale = getEnemyScale(run);
  const note = { either: 'Recompensa: carta o Nombre.', both: `Recompensa${node.reward === 'both' ? ' de élite' : ''}: carta y Nombre.`, none: '' }[getRewardMode(run, node)];
  const rows = e.syllables
    .map((s) => {
      const reward = getNameReward(run.heroId, node.enemyId, s.key);
      return `<li><strong>${cleanName(s.name)}</strong> (${Math.round(s.max * scale)}): ${reward ? reward.short : s.desc}</li>`;
    })
    .join('');
  return `
    <div class="panel">
      <div class="section-eyebrow">${node.label.toUpperCase()}</div>
      <h2>${e.icon} ${e.name}</h2>
      <p class="muted">${note}${scale < 1 ? ` Jefe de prueba: tiene el ${Math.round(scale * 100)} % de su Voluntad.` : ''}</p>
      ${node.reward === 'none' ? '' : '<p>Lo que te llevas según la última sílaba que selles:</p>'}
      <ul class="run-list">${rows}</ul>
      <button class="btn-primary full-width" data-action="run-fight">⚔️ Empezar combate</button>
    </div>`;
}

function renderCarvePicker(run, major) {
  const options = run.deck
    .map((id, index) => ({ id, index }))
    .filter((o) => canCarve(o.id, major))
    .map((o) => cardChoice('run-carve', { index: o.index }, o.id))
    .join('');
  return options || '<p class="muted">No te quedan trazos sin tallar.</p>';
}

function renderReward(app) {
  const { run, runUi } = app;
  const { reward } = run;
  const syl = ENEMIES[reward.enemyId].syllables.find((s) => s.key === reward.sylKey);
  const name = getNameReward(run.heroId, reward.enemyId, reward.sylKey);

  if (runUi.carving) {
    return `
      <div class="panel">
        <div class="section-eyebrow">${name.title.toUpperCase()}</div>
        <p>${name.desc}</p>
        <div class="modal-choices">${renderCarvePicker(run, name.major)}</div>
        <button class="btn-secondary full-width" data-action="run-back">Volver</button>
      </div>`;
  }

  const both = reward.mode === 'both';
  const nameHtml = reward.nameDone
    ? '<p class="muted">✓ Nombre aprendido.</p>'
    : choice(name.type === 'carve' ? 'run-open-carve' : 'run-take-name', {}, `🏁 ${name.title}`, name.desc, 'name-choice');
  const cardsHtml = reward.cardDone
    ? '<p class="muted">✓ Carta elegida.</p>'
    : reward.cards.map((id) => cardChoice('run-take-card', { card: id }, id)).join('');
  const lastHtml = reward.sylOptions?.length && !reward.nameDone
    ? `<div class="group-title">Sellaste varias a la vez: ¿cuál fue la última?</div>${reward.sylOptions
        .map((key) => {
          const option = getNameReward(run.heroId, reward.enemyId, key);
          return choice('run-last-syl', { syl: key }, cleanName(ENEMIES[reward.enemyId].syllables.find((s) => s.key === key).name), option.desc, key === reward.sylKey ? 'selected' : '');
        })
        .join('')}<div class="group-title">Su Nombre</div>`
    : '';
  return `
    <div class="panel">
      <div class="section-eyebrow">ÚLTIMA SÍLABA: ${cleanName(syl.name).toUpperCase()}</div>
      <h2>${both ? 'Llévate su Nombre y una carta' : 'Elige: su Nombre o una carta'}</h2>
      <div class="modal-choices">
        ${lastHtml}${nameHtml}
        <div class="group-title">${both ? 'Y una carta' : 'O una carta'}</div>
        ${cardsHtml}
      </div>
      <button class="btn-secondary full-width" data-action="run-skip">No quiero ${reward.cardDone || reward.nameDone ? 'nada más' : 'nada'}</button>
    </div>`;
}

function renderOwnName(app) {
  const { run, runUi: ui } = app;
  if (!ui.gift) {
    const gifts = Object.entries(OWN_NAME_GIFTS)
      .map(([id, g]) => choice('run-gift', { gift: id }, g.title, g.desc))
      .join('');
    return `
      <div class="panel">
        <div class="section-eyebrow">TU PROPIO NOMBRE</div>
        <p>Un fae te observa desde el agua. «Dame una sílaba de tu Nombre y te daré algo que no tienes.»</p>
        <div class="modal-choices">${gifts}</div>
        <button class="btn-secondary full-width" data-action="run-keep-name">Guardar tu Nombre (+${KEEP_NAME_HEAL} de Compostura)</button>
      </div>`;
  }

  const losses = Object.entries(OWN_SYLLABLES)
    .filter(([k]) => !run.lostSyllables.includes(k))
    .map(([k, s]) => choice('run-lose', { syl: k }, `Perder ${s.name}`, s.loss, ui.lost === k ? 'selected' : ''))
    .join('');

  let detail = '';
  let ready = true;
  if (ui.gift === 'olvidar') {
    ready = ui.picked.length === 2;
    detail = `<div class="group-title">Elige 2 cartas para olvidar (${ui.picked.length}/2)</div>${run.deck
      .map((id, i) => cardChoice('run-toggle-card', { index: i }, id, ui.picked.includes(i) ? 'selected' : ''))
      .join('')}`;
  } else if (ui.gift === 'eco_raro') {
    ready = Boolean(ui.rare);
    detail = `<div class="group-title">Elige una carta rara</div>${getRareCards(run)
      .map((id) => cardChoice('run-pick-rare', { card: id }, id, ui.rare === id ? 'selected' : ''))
      .join('')}`;
  } else if (ui.gift === 'otra_voz') {
    ready = Boolean(ui.voice);
    detail = `<div class="group-title">Elige otra sílaba</div>${getOtherVoices(run)
      .map((v) => {
        const r = getNameReward(run.heroId, v.enemyId, v.sylKey, true);
        const sel = ui.voice?.enemyId === v.enemyId && ui.voice?.sylKey === v.sylKey;
        return choice('run-pick-voice', { enemy: v.enemyId, syl: v.sylKey }, r.title, r.desc, sel ? 'selected' : '');
      })
      .join('')}`;
  }
  ready = ready && Boolean(ui.lost);
  const carveStep = ready && ui.gift === 'otra_voz' && run.heroId === 'espadachin';
  const finish = carveStep
    ? `<div class="group-title">¿En qué trazo la tallas?</div><div class="modal-choices">${renderCarvePicker(run, true)}</div>`
    : `<button class="btn-primary full-width" data-action="run-trade" ${ready ? '' : 'disabled'}>Aceptar el trato</button>`;

  return `
    <div class="panel">
      <div class="section-eyebrow">${OWN_NAME_GIFTS[ui.gift].title.toUpperCase()}</div>
      <div class="modal-choices">
        ${detail}
        <div class="group-title">¿Qué sílaba entregas?</div>
        ${losses}
      </div>
      ${finish}
      <button class="btn-secondary full-width" data-action="run-back">Volver</button>
    </div>`;
}

function renderFogata(run) {
  const upgrades = getUpgradeOptions(run)
    .map((o) => cardChoice('run-upgrade', { index: o.index }, o.upgradeId))
    .join('');
  return `
    <div class="panel">
      <div class="section-eyebrow">FOGATA DEL VIAJERO</div>
      <p>Lo siguiente es el jefe.</p>
      <div class="modal-choices">
        ${choice('run-rest', {}, '❤️ Descansar', `Recupera ${FOGATA_HEAL} de Compostura.`)}
        ${upgrades ? `<div class="group-title">${run.heroId === 'espadachin' ? 'O repasa una talla menor: pasa a grabar +3' : 'O mejora una carta'}</div>${upgrades}` : `<p class="muted">${run.heroId === 'espadachin' ? 'No llevas tallas menores que repasar.' : 'No llevas cartas con mejora.'}</p>`}
      </div>
    </div>`;
}

function renderEnd(run, title) {
  const rows = run.history
    .map((h) => `<li>${ENEMIES[h.enemyId].icon} ${ENEMIES[h.enemyId].name}: ${h.turns} turnos, acabaste con ${h.hp} de Compostura</li>`)
    .join('');
  const names = run.names
    .map((n) => cleanName(ENEMIES[n.enemyId].syllables.find((s) => s.key === n.sylKey).name))
    .join(', ');
  return `
    <div class="panel">
      <h2>${title}</h2>
      <ul class="run-list">${rows}</ul>
      <p class="muted">Últimas sílabas: ${names || 'ninguna'}</p>
      <button class="btn-primary full-width" data-action="run-copy-log">📋 Copiar registro de la expedición</button>
      <button class="btn-secondary full-width" data-action="run-new" data-hero="${run.heroId}">↻ Otra expedición con ${HEROES[run.heroId].shortName}</button>
    </div>`;
}

function renderDeck(run) {
  const counts = new Map();
  for (const id of run.deck) counts.set(id, (counts.get(id) || 0) + 1);
  const rows = [...counts.entries()]
    .map(([id, n]) => `<li><strong>${n}x ${CARDS[id].name}</strong> (${CARDS[id].cost}): ${CARDS[id].desc}</li>`)
    .join('');
  return `<details class="panel"><summary>🃏 Tu mazo (${run.deck.length})</summary><ul class="run-list">${rows}</ul></details>`;
}

function renderAbandon(app) {
  const done = app.run.phase === 'won' || app.run.phase === 'lost';
  const label = done ? 'Elegir otro héroe' : app.runUi.confirmAbandon ? '¿Seguro? Pulsa otra vez para abandonar' : 'Abandonar expedición';
  const copy = done ? '' : '<button class="btn-secondary full-width" data-action="run-copy-log">📋 Copiar registro hasta aquí</button>';
  return `${copy}<button class="btn-secondary full-width" data-action="run-abandon">${label}</button>`;
}

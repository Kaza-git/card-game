import { ENEMIES, ENEMY_ORDER } from '../data/enemies.js';
import { HEROES } from '../data/heroes.js';
import { PRESETS, FINAL_PRESETS_BY_HERO } from '../data/presets.js';

export function renderSimulator(app) {
  const enemyCards = ENEMY_ORDER.map((id) => {
    const e = ENEMIES[id];
    const sel = app.sim.enemyId === id;
    return `
      <div class="enemy-pick-card ${sel ? 'selected' : ''}" data-action="sim-enemy" data-enemy="${id}">
        <div class="ep-icon">${e.icon}</div>
        <div class="ep-info">
          <div class="ep-top">
            <strong>${e.name}</strong>
            <span class="badge-mini">${e.nodeLabel}</span>
          </div>
          <div class="ep-sub">${e.summary}</div>
        </div>
      </div>`;
  }).join('');

  const runOptions = [50, 200, 1000]
    .map(
      (n) =>
        `<button class="chip-btn ${app.sim.runs === n ? 'active' : ''}" data-action="sim-runs" data-runs="${n}">${n}</button>`
    )
    .join('');

  let resultsHtml = '';
  if (app.sim.lastReport) {
    const rep = app.sim.lastReport;
    const rows = rep.results
      .map(
        (r) => `
        <tr>
          <td><strong>${r.name}</strong></td>
          <td class="num ${r.winrate >= 60 ? 'good' : r.winrate >= 30 ? 'mid' : 'low'}">${r.wins}/${r.runs} (${r.winrate}%)</td>
          <td class="num">${r.avgTurns} / ${r.avgWinTurns}</td>
          <td class="num">${r.avgWinHp}/40</td>
          <td class="num">${r.avgPeak}</td>
          <td>${r.firstSummary}</td>
          <td>${r.topCause}</td>
        </tr>`
      )
      .join('');

    resultsHtml = `
      <div class="panel">
        <div class="panel-header">
          <div>
            <div class="section-eyebrow">RESULTADOS (${rep.elapsedMs} ms)</div>
            <h3>${rep.enemyName} ${rep.veilEnabled ? '· Bajo el Velo' : ''} ${app.sim.fogata ? '· 🔥 Fogata+' : ''}</h3>
          </div>
          <button class="btn-primary" data-action="copy-sim-md">📋 Copiar Markdown</button>
        </div>
        <div class="table-wrap">
          <table class="sim-table">
            <thead>
              <tr>
                <th>Mazo</th>
                <th>Winrate</th>
                <th>Turnos (T/V)</th>
                <th>HP (Vic)</th>
                <th>Pico</th>
                <th>1.ª Sílaba (WR%)</th>
                <th>Causa derrota</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;
  }

  const allFinalIds = Object.values(FINAL_PRESETS_BY_HERO).flat();
  const inspectorOptions = allFinalIds
    .map(
      (id) =>
        `<button class="chip-btn" data-action="sim-inspect" data-preset="${id}">🔍 ${PRESETS[id].name.split(' ')[0]} (${HEROES[PRESETS[id].hero].icon})</button>`
    )
    .join('');

  const inspectorHtml = app.sim.inspectLog
    ? `
      <div class="panel">
        <div class="panel-header">
          <h3>🔍 Partida del Bot (${app.sim.inspectTitle})</h3>
          <button class="btn-mini" data-action="copy-inspect-log">📋 Copiar</button>
        </div>
        <pre class="log-pre">${escapeHtml(app.sim.inspectLog)}</pre>
      </div>`
    : '';

  return `
    <div class="panel">
      <div class="section-eyebrow">SIMULADOR MONTE CARLO v2.8</div>
      <p class="muted">Insignias preequipadas · Olvido (−4) · Reloj de Estación · Vigilia de umbral compartido · Dones al Sellar.</p>
      <div class="enemy-pick-list">${enemyCards}</div>

      <div class="sim-controls-row">
        <span>Partidas/mazo:</span>
        <div class="chip-row">${runOptions}</div>
      </div>

      <div class="toggles-col">
        <label class="toggle-row">
          <input type="checkbox" data-action="sim-toggle-veil" ${app.sim.veil ? 'checked' : ''} />
          <span>Bajo el Velo (Jefe Final)</span>
        </label>
        <label class="toggle-row">
          <input type="checkbox" data-action="sim-toggle-fogata" ${app.sim.fogata ? 'checked' : ''} />
          <span>🔥 Mejora Fogata (mejora 1 carta clave por mazo)</span>
        </label>
        <label class="toggle-row">
          <input type="checkbox" data-action="sim-toggle-search" ${app.sim.searchBot ? 'checked' : ''} />
          <span>🧠 Bot buscador (más lento; el mismo para los 3 héroes). Sin él, el Rastreanombres lo usa igualmente.</span>
        </label>
      </div>

      <div class="sim-btn-stack">
        <button class="btn-primary full-width" data-action="sim-run-all">▶ Simular TODOS (9 Mazos Finales)</button>
        <div class="sim-btn-pair">
          <button class="btn-secondary" data-action="sim-run-hero" data-hero="espadachin">🪶 3 Tallanombres</button>
          <button class="btn-secondary" data-action="sim-run-hero" data-hero="tejedora">🪡 3 Tejedora</button>
          <button class="btn-secondary" data-action="sim-run-hero" data-hero="rastreanombres">🦉 3 Rastrean.</button>
        </div>
        <button class="btn-secondary full-width" data-action="sim-run-current">▶ Simular Mazo del Constructor</button>
      </div>

      <div class="inspector-bar">
        <span class="muted">Inspeccionar 1 partida del bot:</span>
        <div class="chip-row">${inspectorOptions}</div>
      </div>
    </div>

    ${resultsHtml}
    ${inspectorHtml}
  `;
}

function escapeHtml(str) {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

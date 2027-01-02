import { HEROES, HERO_ORDER } from '../data/heroes.js';
import { CARDS } from '../data/cards.js';
import { OWN_SYLLABLES, SIGNED_PACTS, getNameReward } from '../data/names.js';
import { ENEMIES, ENEMY_ORDER } from '../data/enemies.js';
import {
  getCurrentIntent,
  isFading,
  OLVIDO_AMOUNT,
  getVigiliaStatus,
  computeAttackPreview,
  canActivateInsignia,
  canPlayCard,
  canOfferCard,
  canActivateEquipment,
  getOwnExhaustedCount,
  getRecoverableCards
} from '../engine/combat.js';

export function renderCombatHud(app) {
  const st = app.combat;
  if (!st) return '';
  const intent = getCurrentIntent(st);
  const vig = getVigiliaStatus(st);

  const insReady = canActivateInsignia(st);
  const calizBonusReady = st.insignia.id === 'caliz_rocio' && st.turn >= 2 && !st.sealedLastTurn;
  const insLabel =
    st.insignia.id === 'caliz_rocio'
      ? insReady
        ? calizBonusReady
          ? '🏆 Cáliz (+2🛡 +1✨)'
          : '🏆 Cáliz (+2🛡)'
        : '✓ Cáliz'
      : insReady
      ? st.insignia.activateLabel
      : `✓ ${st.insignia.name.split(' ')[0]}`;

  const insigniaBtn = `
    <button class="hud-act-btn insignia ${insReady ? 'ready pulse' : 'used'}"
            data-action="activate-insignia" ${insReady ? '' : 'disabled'}>
      ${insLabel}
    </button>`;

  const equipQuickBtns = st.equipment
    .map((eq) => {
      const def = CARDS[eq.id];
      if (!def.activatable) {
        return `<span class="hud-passive-tag">🛡️ ${def.name.split(' ')[0]}</span>`;
      }
      const ready = canActivateEquipment(st, eq.uid);
      return `
        <button class="hud-act-btn ${ready ? 'ready pulse' : 'used'}"
                data-action="activate-equip" data-uid="${eq.uid}" ${ready ? '' : 'disabled'}>
          ${ready ? def.activateLabel : `✓ ${def.name.split(' ')[0]}`}
        </button>`;
    })
    .join('');

  const buffTags = [
    st.insigniaEspadaActive ? '<span class="buff-pill">+1 Próx. Trazo · Sella→Roba 1 y −3 daño</span>' : '',
    st.nextAttackBonus > 0 ? `<span class="buff-pill">+${st.nextAttackBonus} Próx. Trazo</span>` : '',
    st.firstAttackBonus > 0 ? `<span class="buff-pill">+${st.firstAttackBonus} 1.er Trazo/T</span>` : '',
    st.doubleNextAttack ? '<span class="buff-pill gold-pill">x2 Próx. Trazo</span>' : '',
    st.familiar ? `<span class="buff-pill">🐾 ${CARDS[st.familiar.id].name}</span>` : '',
    st.heroId === 'rastreanombres' ? `<span class="buff-pill">🔥 Agotadas ${getOwnExhaustedCount(st)}</span>` : '',
    ...st.signedPacts.map((k) => `<span class="buff-pill" title="${SIGNED_PACTS[k].desc}">📜 ${SIGNED_PACTS[k].name.replace(/^Pacto (menor )?de /, '')}</span>`),
    ...st.lostSyllables.map((k) => `<span class="buff-pill vig-short" title="${OWN_SYLLABLES[k].loss}">🪞 Sin ${OWN_SYLLABLES[k].name}</span>`),
    intent.seasonClockBonus > 0 ? `<span class="buff-pill clock-pill">⏱️ Reloj +${intent.seasonClockBonus}</span>` : '',
    vig.totalCount > 0
      ? `<span class="buff-pill ${vig.readyCount === vig.totalCount ? 'vig-ready' : vig.readyCount > 0 ? 'gold-pill' : 'vig-short'}">🌙 Vigilia ${Math.min(st.essence, vig.maxThreshold)}/${vig.maxThreshold}✨ (${vig.readyCount}/${vig.totalCount})</span>`
      : ''
  ]
    .filter(Boolean)
    .join('');

  return `
    <div class="hud-shell">
      <div class="hud-row">
        <div class="stat-pills">
          <span class="stat-pill hp">❤️ ${st.hp}/${st.maxHp}</span>
          <span class="stat-pill calma">🛡️ ${st.calma}</span>
          <span class="stat-pill essence">✨ ${st.essence}</span>
          <span class="stat-pill piles" title="Robo / Descarte / Agotadas">📚 ${st.drawPile.length}/${st.discardPile.length}/${st.exhaustPile.length}</span>
          <span class="stat-pill intent-mini" title="${intent.name}: ${intent.desc}">⚔️ ${intent.damage}</span>
        </div>
        <div class="hud-actions">
          <button class="btn-log" data-action="open-log">📋 Log</button>
          <button class="btn-end-turn" data-action="end-turn" ${st.status !== 'active' || st.pending ? 'disabled' : ''}>
            Fin Turno ⏭
          </button>
        </div>
      </div>
      <div class="hud-subrow">${insigniaBtn}${equipQuickBtns}${buffTags}</div>
    </div>
  `;
}

export function renderCombatBody(app) {
  if (!app.combat) {
    return renderEnemyPicker(app);
  }

  const st = app.combat;
  const enemy = ENEMIES[st.enemyId];
  const intent = getCurrentIntent(st);

  const inRun = app.tab === 'run';

  const resultBanner =
    st.status !== 'active'
      ? `
      <div class="result-banner ${st.status}">
        <div class="result-title">
          ${st.status === 'victory' ? '✨ ¡NOMBRE VERDADERO COMPLETADO!' : '🌑 DERROTA — El Umbral te engulle'}
        </div>
        <div class="result-sub">
          ${st.heroName} · Turnos: ${st.turn} · Compostura: ${st.hp}/${st.maxHp} · Orden: ${st.sealedOrder.join(' → ') || '—'}
        </div>
        <div class="result-btns">
          ${
            inRun
              ? `<button class="btn-primary" data-action="run-finish-combat">Continuar ▶</button>
                 <button class="btn-secondary" data-action="open-log">📋 Copiar Log</button>`
              : `<button class="btn-primary" data-action="restart-combat">↻ Reintentar</button>
                 <button class="btn-secondary" data-action="open-log">📋 Copiar Log</button>
                 <button class="btn-secondary" data-action="pick-enemy">⇄ Cambiar Enemigo</button>`
          }
        </div>
      </div>`
      : '';

  const syllablesHtml = st.syllables
    .map((s) => {
      const pct = Math.min(100, Math.round((s.current / s.max) * 100));
      const isTarget = !s.sealed && !s.locked && st.selectedTarget === s.index;
      const fading = isFading(s);
      const cls = [
        'syllable-card',
        s.sealed ? 'sealed' : '',
        s.locked ? 'locked' : '',
        s.veiled && !s.sealed ? 'veiled' : '',
        fading ? 'fading' : '',
        s.knotted ? 'knotted' : '',
        isTarget ? 'targeted' : ''
      ]
        .filter(Boolean)
        .join(' ');

      const statusBadges = [
        s.knotted ? '<span class="knot-badge">🪢 Anudada</span>' : '',
        fading ? `<span class="fade-badge" title="Olvido: si no la tocas este turno, pierde Voluntad">🍂 −${Math.min(OLVIDO_AMOUNT, s.current)}</span>` : '',
        s.shield > 0 ? `<span class="glamour-badge">🛡+${s.shield}</span>` : ''
      ]
        .filter(Boolean)
        .join('');

      const descText = s.sealed
        ? '✓ Sílaba sellada.'
        : s.locked
        ? `🔒 Bloqueada hasta sellar ${s.lockedUntil} sílabas.`
        : s.veiled
        ? 'Bajo el Velo: tócala para revelar ruptura y Don.'
        : `${s.desc} <span class="don-inline">${s.donDesc}</span>`;

      const lastReward = inRun && !s.sealed ? getNameReward(st.heroId, st.enemyId, s.key) : null;
      const lastHtml = lastReward ? `<div class="syl-last">🏁 Si es la última: ${lastReward.short}</div>` : '';

      return `
        <div class="${cls}" data-action="select-target" data-index="${s.index}">
          <div class="syl-top">
            <span class="syl-name">${isTarget ? '🎯 ' : s.locked ? '🔒 ' : s.sealed ? '✓ ' : '◎ '}${s.name}</span>
            <span class="syl-nums">
              ${statusBadges}
              <span class="vol-badge">${s.current}/${s.max}</span>
            </span>
          </div>
          <div class="syl-bar"><div class="syl-bar-fill" style="width:${pct}%"></div></div>
          <div class="syl-desc">${descText}</div>
          ${lastHtml}
        </div>`;
    })
    .join('');

  const activeLaws = [
    st.laws.maxCardsPerTurn ? `Ley: máx ${st.laws.maxCardsPerTurn} cartas/T` : '',
    st.laws.offerPain ? `Ley: -${st.laws.offerPain} HP al ofrendar` : '',
    st.laws.ocasoZeroEssence ? 'Ley Ocaso: 0 Esencia base' : '',
    st.laws.escarchaHand5 ? 'Ley Escarcha: mano de 5' : ''
  ]
    .filter(Boolean)
    .map((t) => `<span class="law-chip">⚖️ ${t}</span>`)
    .join('');

  const equipHtml = st.equipment
    .map((eq) => {
      const def = CARDS[eq.id];
      const ready = canActivateEquipment(st, eq.uid);
      return `
        <div class="perm-chip">
          <div class="perm-name">${def.name}</div>
          <div class="perm-short">${def.short}</div>
          ${
            def.activatable
              ? `<button class="mini-act ${ready ? 'ready' : ''}" data-action="activate-equip" data-uid="${eq.uid}" ${ready ? '' : 'disabled'}>
                  ${ready ? '⚡ Activar' : '✓ Usado'}
                </button>`
              : ''
          }
        </div>`;
    })
    .join('');

  const pactsHtml = st.pacts
    .map((p) => {
      const def = CARDS[p.id];
      return `
        <div class="perm-chip pact">
          <div class="perm-name">${def.name}</div>
          <div class="perm-short">${def.short}</div>
        </div>`;
    })
    .join('');

  const familiarHtml = st.familiar
    ? `
        <div class="perm-chip familiar">
          <div class="perm-name">🐾 ${CARDS[st.familiar.id].name}</div>
          <div class="perm-short">${CARDS[st.familiar.id].short}</div>
        </div>`
    : '';

  const handHtml = st.hand
    .map((inst) => {
      const def = CARDS[inst.id];
      const playCheck = canPlayCard(st, inst.uid);
      const offerCheck = canOfferCard(st, inst.uid);
      const preview = def.subtype === 'ataque' ? computeAttackPreview(st, def.id) : null;

      let valueTag = def.short;
      if (preview) {
        if (def.aoe) {
          valueTag = `${preview.damage} Vol a TODAS`;
        } else if (def.splashDamage) {
          valueTag = `${preview.damage} Vol + ${def.splashDamage} otra`;
        } else if (def.cannotSeal) {
          valueTag = `${preview.damage} Vol (no sella) · Anuda`;
        } else if (def.vigilia) {
          valueTag = `${preview.damage} Vol · Vig(${def.vigilia.cost}): +${def.vigilia.calma}🛡`;
        } else {
          valueTag = `${preview.damage} Vol${def.etherea ? ' Et.' : ''}${preview.perforar ? ' · Cala' : ''}${def.drawOnPlay ? ' · Roba 1' : ''}`;
        }
      } else if (def.calmaPerOffer) {
        valueTag = `+${st.offersThisTurn * def.calmaPerOffer} Calma (${st.offersThisTurn} ofr)`;
      } else if (def.calmaIfNoSealThisTurn) {
        const gain = st.sealedThisTurn === 0 ? def.calmaIfNoSealThisTurn : def.calma;
        valueTag = `+${gain} Calma${st.sealedThisTurn === 0 ? ' (sin sellar)' : ''}`;
      }

      return `
        <div class="hand-card type-${def.type} ${def.unplayable ? 'unplayable' : ''}">
          <div class="hc-head">
            <span class="hc-name">${def.name}</span>
            <span class="hc-cost">${def.cost !== null ? def.cost : '—'}</span>
          </div>
          <div class="hc-body">
            <div class="hc-value">${valueTag}</div>
            ${app.compactHand ? '' : `<div class="hc-desc">${def.desc}</div>`}
          </div>
          <div class="hc-actions">
            ${
              def.unplayable
                ? `<span class="hc-dead">${def.ephemeral ? 'Agota al fin de turno' : 'Persistente'}</span>`
                : `
                <button class="hc-btn play" data-action="play-card" data-uid="${inst.uid}" ${playCheck.ok ? '' : 'disabled'} title="${playCheck.reason || ''}">
                  Jugar (${def.cost})
                </button>
                <button class="hc-btn offer" data-action="offer-card" data-uid="${inst.uid}" ${offerCheck.ok ? '' : 'disabled'}>
                  Ofrenda +${def.offer}${def.offerExhausts ? '🔥' : ''}
                </button>`
            }
          </div>
        </div>`;
    })
    .join('');

  const mods = [
    intent.seasonClockBonus > 0 ? `+${intent.seasonClockBonus} Reloj` : '',
    intent.reduction > 0 ? `-${intent.reduction} reducción` : ''
  ].filter(Boolean);
  const intentDetails = `${intent.damage} daño${mods.length ? ` (${mods.join(', ')})` : ''}`;

  return `
    ${resultBanner}
    <div class="panel enemy-panel">
      <div class="enemy-head">
        <div>
          <div class="enemy-title">${enemy.icon} ${enemy.name} <span class="turn-badge">Turno ${st.turn}</span></div>
          <div class="enemy-intent">Intención: <strong>${intent.name}</strong> — ${intentDetails} · ${intent.desc}</div>
        </div>
        <div class="enemy-controls" ${inRun ? 'hidden' : ''}>
          <button class="btn-mini" data-action="restart-combat">↻ Reiniciar</button>
          <button class="btn-mini" data-action="pick-enemy">⇄ Enemigo</button>
        </div>
      </div>
      ${activeLaws ? `<div class="laws-row">${activeLaws}</div>` : ''}
      <div class="syllables-grid">${syllablesHtml}</div>
    </div>

    ${
      equipHtml || pactsHtml || familiarHtml
        ? `<div class="panel table-panel">
            <div class="section-eyebrow">MESA (${st.equipment.length}/2 Equipo · ${st.pacts.length}/2 Pactos${st.heroId === 'rastreanombres' ? ` · ${st.familiar ? 1 : 0}/1 Familiar` : ''})</div>
            <div class="table-grid">${familiarHtml}${equipHtml}${pactsHtml}</div>
          </div>`
        : ''
    }

    <div class="panel hand-panel">
      <div class="hand-header">
        <span class="section-eyebrow">TU MANO (${st.hand.length}) · ${st.heroName}</span>
        <button class="btn-mini" data-action="toggle-compact">
          ${app.compactHand ? '☰ Detallada' : '⊞ Compacta'}
        </button>
      </div>
      <div class="hand-grid ${app.compactHand ? 'compact' : 'detailed'}">
        ${handHtml || '<div class="empty-note">Mano vacía. Pulsa Fin Turno.</div>'}
      </div>
    </div>
  `;
}

function renderEnemyPicker(app) {
  const heroSwitch = HERO_ORDER.map((hid) => {
    const h = HEROES[hid];
    return `
      <button class="hero-pill ${app.heroId === hid ? 'active' : ''}" data-action="select-hero" data-hero="${hid}">
        ${h.icon} ${h.shortName}
      </button>`;
  }).join('');

  const cards = ENEMY_ORDER.map((id) => {
    const e = ENEMIES[id];
    const selected = app.selectedEnemyId === id;
    return `
      <div class="enemy-pick-card ${selected ? 'selected' : ''}" data-action="choose-enemy" data-enemy="${id}">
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

  const hero = HEROES[app.heroId];

  return `
    <div class="panel">
      <div class="section-eyebrow">HÉROE ACTIVO</div>
      <div class="hero-switch">${heroSwitch}</div>
      <div class="insignia-banner">
        <strong>${hero.insignia.icon} ${hero.insignia.name}</strong>
        <span>${hero.insignia.desc}</span>
      </div>
    </div>
    <div class="panel">
      <div class="section-eyebrow">SELECCIONA TU ENEMIGO</div>
      <div class="enemy-pick-list">${cards}</div>
      <label class="toggle-row">
        <input type="checkbox" data-action="toggle-veil" ${app.veilEnabled ? 'checked' : ''} />
        <span>Activar modo <strong>Bajo el Velo</strong> (solo Jefe Final)</span>
      </label>
      <button class="btn-primary full-width" data-action="begin-combat">⚔️ Comenzar Combate</button>
    </div>
  `;
}

export function renderModal(app) {
  const st = app.combat;

  if (app.showLogModal && st) {
    const text = st.logs.join('\n');
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-card" data-stop="true">
          <div class="modal-head">
            <h3>📋 Registro de Combate</h3>
            <button class="btn-mini" data-action="close-modal">✕</button>
          </div>
          <pre class="log-pre">${escapeHtml(text)}</pre>
          <div class="modal-foot">
            <button class="btn-primary" data-action="copy-combat-log">📋 Copiar Log</button>
            <button class="btn-secondary" data-action="close-modal">Cerrar</button>
          </div>
        </div>
      </div>`;
  }

  if (!st || !st.pending) return '';

  if (st.pending.type === 'discard') {
    const title = st.pending.exhaustAny
      ? 'Elige 1 carta de tu mano para Agotarla (sin Ofrenda)'
      : st.pending.exhaustDespiste
      ? `Elige ${st.pending.count} carta para descartar (Despiste se Agota)`
      : `Elige ${st.pending.count} carta para descartar (sin Ofrenda)`;
    const items = st.hand
      .map(
        (c) => `
        <button class="modal-choice" data-action="resolve-discard" data-uid="${c.uid}">
          <strong>${CARDS[c.id].name}</strong>
          <span>${CARDS[c.id].short}</span>
        </button>`
      )
      .join('');
    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <h3>${title}</h3>
          <div class="modal-choices">${items}</div>
        </div>
      </div>`;
  }

  if (st.pending.type === 'perforar') {
    const open = st.syllables.filter((s) => !s.sealed && !s.locked);
    const items = open
      .map(
        (s) => `
        <button class="modal-choice" data-action="resolve-perforar" data-index="${s.index}">
          <strong>${s.name} (${s.current}/${s.max}${s.shield > 0 ? ` · 🛡${s.shield}` : ''})</strong>
          <span>${s.veiled ? 'Bajo el Velo' : `${s.desc} · ${s.donDesc}`}</span>
        </button>`
      )
      .join('');
    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <h3>Calar: redirige ${st.pending.amount} de Voluntad sobrante</h3>
          <div class="modal-choices">${items}</div>
        </div>
      </div>`;
  }

  if (st.pending.type === 'recover') {
    const items = getRecoverableCards(st)
      .map(
        (c) => `
        <button class="modal-choice" data-action="resolve-recover" data-uid="${c.uid}">
          <strong>${CARDS[c.id].name}</strong>
          <span>${CARDS[c.id].short}</span>
        </button>`
      )
      .join('');
    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <h3>Elige un Permanente Agotado para recuperarlo</h3>
          <div class="modal-choices">${items}</div>
        </div>
      </div>`;
  }

  if (st.pending.type === 'replace') {
    const list = st.pending.slotType === 'equipo' ? st.equipment : st.pacts;
    const items = list
      .map(
        (p) => `
        <button class="modal-choice" data-action="resolve-replace" data-uid="${p.uid}">
          <strong>Reemplazar ${CARDS[p.id].name}</strong>
          <span>Irá a tu pila de descarte</span>
        </button>`
      )
      .join('');
    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <h3>Ranuras llenas — Elige qué ${st.pending.slotType} reemplazar</h3>
          <div class="modal-choices">${items}</div>
          <button class="btn-secondary full-width" data-action="cancel-replace">Cancelar</button>
        </div>
      </div>`;
  }

  return '';
}

function escapeHtml(str) {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

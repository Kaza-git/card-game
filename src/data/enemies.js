/**
 * Catálogo de Enemigos v2.8 — El Bosque de los Umbrales
 * - El Señor de la Estación: 92 Voluntad (16/18/18/18/22) + Reloj de Estación (+2/ciclo de 3 turnos)
 * - Don de II. Cenit y III. Astas: +2 Voluntad a tu 1.er trazo de cada turno (resto del combate)
 * - Escudo de Glamour reactivo: sílaba abierta con más Voluntad acumulada (desempata mayor max)
 */

export const ENEMIES = {
  zorro: {
    id: 'zorro',
    name: 'Zorro de Zarza (v2)',
    icon: '🦊',
    nodeLabel: 'Nodo 1',
    summary: '3 sílabas · 30 Vol · Bucle 2 turnos.',
    supportsVeil: false,
    hasSeasonClock: false,
    syllables: [
      {
        key: 'espina',
        name: 'I. Espina',
        max: 8,
        lockedUntil: 0,
        effectId: 'damage_6',
        desc: '6 daño inmediato.',
        donId: 'don_next_atk_2',
        donDesc: 'Don: +2 Vol al próx. trazo.'
      },
      {
        key: 'eco',
        name: 'II. Eco',
        max: 10,
        lockedUntil: 0,
        effectId: 'law_max3_cards',
        desc: 'Ley: máx. 3 cartas/turno.',
        donId: 'don_essence_1',
        donDesc: 'Don: +1 Esencia inmediata.'
      },
      {
        key: 'bruma',
        name: 'III. Bruma',
        max: 12,
        lockedUntil: 0,
        effectId: 'add_2_persistent_despistes',
        desc: 'Baraja 2 Despistes Persistentes.',
        donId: 'don_draw_1',
        donDesc: 'Don: robas 1 carta.'
      }
    ],
    getIntent(turn, sealed) {
      const phase = (turn - 1) % 2;
      if (phase === 0) {
        const dmg = 5 + 2 * sealed;
        return {
          id: 'zarpazo',
          name: 'Zarpazo de Zarza',
          damage: dmg,
          desc: `Inflige ${dmg} daño.`
        };
      }
      const dmg = 2 + 1 * sealed;
      return {
        id: 'maleza',
        name: 'Ocultarse en la Maleza',
        damage: dmg,
        shield: { amount: 3, mode: 'most_accumulated' },
        desc: `+3 Escudo a la más tocada e inflige ${dmg} daño.`
      };
    }
  },

  urraca: {
    id: 'urraca',
    name: 'La Urraca Ladrona',
    icon: '🐦‍⬛',
    nodeLabel: 'Expedición',
    summary: '3 sílabas · 34 Vol · Roba cartas y las esconde.',
    supportsVeil: false,
    hasSeasonClock: false,
    syllables: [
      {
        key: 'brillo',
        name: 'I. Brillo',
        max: 10,
        lockedUntil: 0,
        effectId: 'shield_all_open_4',
        desc: '+4 Escudo en demás abiertas.',
        donId: 'don_calma_4',
        donDesc: 'Don: +4 Calma inmediata.'
      },
      {
        key: 'hurto',
        name: 'II. Hurto',
        max: 11,
        lockedUntil: 0,
        effectId: 'steal_card',
        desc: 'Agota 1 carta al azar de tu mazo este combate.',
        donId: 'don_essence_1',
        donDesc: 'Don: +1 Esencia inmediata.'
      },
      {
        key: 'canto',
        name: 'III. Canto',
        max: 13,
        lockedUntil: 0,
        effectId: 'damage_8',
        desc: 'Graznido: 8 daño inmediato.',
        donId: 'don_first_atk_2',
        donDesc: 'Don: +2 Vol al 1.er trazo/turno.'
      }
    ],
    getIntent(turn, sealed) {
      if ((turn - 1) % 2 === 0) {
        const dmg = 5 + 2 * sealed;
        return { id: 'picotazo', name: 'Picotazo', damage: dmg, desc: `Inflige ${dmg} daño.` };
      }
      const dmg = 3 + 1 * sealed;
      return {
        id: 'aleteo',
        name: 'Aleteo Brillante',
        damage: dmg,
        addEphemeralDespiste: 1,
        desc: `Inflige ${dmg} daño y baraja 1 Despiste Efímero.`
      };
    }
  },

  ciervo: {
    id: 'ciervo',
    name: 'El Ciervo de la Corona de Ámbar',
    icon: '🦌',
    nodeLabel: 'Élite Nodo 5',
    summary: '4 sílabas · 56 Vol · IV. Corona bloqueada.',
    supportsVeil: false,
    hasSeasonClock: false,
    syllables: [
      {
        key: 'raiz',
        name: 'I. Raíz',
        max: 12,
        lockedUntil: 0,
        effectId: 'shield_all_open_4',
        desc: '+4 Escudo en demás abiertas.',
        donId: 'don_calma_4',
        donDesc: 'Don: +4 Calma inmediata.'
      },
      {
        key: 'savia',
        name: 'II. Savia',
        max: 14,
        lockedUntil: 0,
        effectId: 'law_offer_pain_1',
        desc: 'Ley: -1 Compostura al ofrendar.',
        donId: 'don_essence_1',
        donDesc: 'Don: +1 Esencia inmediata.'
      },
      {
        key: 'astas',
        name: 'III. Astas',
        max: 14,
        lockedUntil: 0,
        effectId: 'damage_8',
        desc: 'Cornada inmediata de 8 daño.',
        donId: 'don_first_atk_2',
        donDesc: 'Don: +2 Vol al 1.er trazo/turno.'
      },
      {
        key: 'corona',
        name: 'IV. Corona',
        max: 16,
        lockedUntil: 2,
        effectId: 'law_max2_cards',
        desc: 'Ley: máx. 2 cartas/turno.',
        donId: 'don_draw_1',
        donDesc: 'Don: robas 1 carta.'
      }
    ],
    getIntent(turn, sealed) {
      const phase = (turn - 1) % 3;
      if (phase === 0) {
        const dmg = 7 + 2 * sealed;
        return {
          id: 'embestida',
          name: 'Embestida de Astas',
          damage: dmg,
          desc: `Inflige ${dmg} daño.`
        };
      }
      if (phase === 1) {
        const dmg = 4 + 1 * sealed;
        return {
          id: 'manto_savia',
          name: 'Manto de Savia',
          damage: dmg,
          shield: { amount: 5, mode: 'most_accumulated' },
          desc: `+5 Escudo a la más tocada e inflige ${dmg} daño.`
        };
      }
      const dmg = 6 + 2 * sealed;
      return {
        id: 'peso_claro',
        name: 'Peso del Claro',
        damage: dmg,
        zeroEssenceNextTurn: true,
        desc: `Inflige ${dmg} daño y 0 Esencia base próx. turno.`
      };
    }
  },

  jefe: {
    id: 'jefe',
    name: 'El Señor de la Estación',
    icon: '👑',
    nodeLabel: 'Jefe Nodo 7',
    summary: '5 sílabas · 92 Vol · Reloj de Estación (+2/ciclo) + Bajo el Velo.',
    supportsVeil: true,
    veilCount: 2,
    hasSeasonClock: true,
    syllables: [
      {
        key: 'brote',
        name: 'I. Brote',
        max: 16,
        lockedUntil: 0,
        effectId: 'brote_rupture',
        desc: '+4 Escudo en abiertas y 2 Despistes Persistentes.',
        donId: 'don_draw_1',
        donDesc: 'Don: robas 1 carta.'
      },
      {
        key: 'cenit',
        name: 'II. Cenit',
        max: 18,
        lockedUntil: 0,
        effectId: 'damage_10',
        desc: 'Llamarada Solar: 10 daño inmediato.',
        donId: 'don_first_atk_2',
        donDesc: 'Don: +2 Vol al 1.er trazo/turno.'
      },
      {
        key: 'ocaso',
        name: 'III. Ocaso',
        max: 18,
        lockedUntil: 0,
        effectId: 'law_ocaso',
        desc: 'Ley: 0 Esencia base el resto del combate.',
        donId: 'don_essence_1',
        donDesc: 'Don: +1 Esencia inmediata.'
      },
      {
        key: 'escarcha',
        name: 'IV. Escarcha',
        max: 18,
        lockedUntil: 0,
        effectId: 'law_escarcha',
        desc: 'Ley: robas 5 cartas/turno en vez de 6.',
        donId: 'don_calma_4',
        donDesc: 'Don: +4 Calma inmediata.'
      },
      {
        key: 'solsticio',
        name: 'V. Solsticio',
        max: 22,
        lockedUntil: 3,
        effectId: 'solsticio_rupture',
        desc: 'Desgarro del Trono: devuelve Equipos/Pactos/Familiar (Insignia inmune) + 6 daño.',
        donId: 'don_draw_1',
        donDesc: 'Don: robas 1 carta (si no es la última).'
      }
    ],
    getIntent(turn, sealed) {
      const phase = (turn - 1) % 3;
      if (phase === 0) {
        const dmg = 7 + 2 * sealed;
        return {
          id: 'filo_equinoccio',
          name: 'Filo del Equinoccio',
          damage: dmg,
          desc: `Inflige ${dmg} daño.`
        };
      }
      if (phase === 1) {
        const dmg = 4 + 2 * sealed;
        return {
          id: 'velo_solsticio',
          name: 'Velo del Solsticio',
          damage: dmg,
          shield: { amount: 6, mode: 'most_accumulated' },
          desc: `+6 Escudo a la más tocada e inflige ${dmg} daño.`
        };
      }
      const dmg = 9 + 2 * sealed;
      return {
        id: 'pulso_estacion',
        name: 'Pulso de la Estación',
        damage: dmg,
        addEphemeralDespiste: 1,
        desc: `Inflige ${dmg} daño y baraja 1 Despiste Efímero.`
      };
    }
  }
};

export const ENEMY_ORDER = ['zorro', 'urraca', 'ciervo', 'jefe'];

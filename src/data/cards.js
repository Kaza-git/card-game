/**
 * Catálogo de Cartas v2.6 — Tallanombres + La Tejedora de Pactos + Estados
 * Sincronizado con el Documento de Diseño v2.6 (Secciones 8, 10, 11, 12 y 13).
 */

export const CARDS = {
  // =========================================================================
  // ESPADACHÍN DEL UMBRAL — MAZO INICIAL (Básicas)
  // =========================================================================
  estocada: {
    id: 'estocada',
    name: 'Muesca de Hierro',
    hero: 'espadachin',
    archetype: 'Básica',
    rarity: 'basica',
    type: 'accion',
    subtype: 'ataque',
    cost: 1,
    offer: 1,
    damage: 4,
    perforar: false,
    desc: 'Graba 4 de Voluntad.',
    short: '4 Vol'
  },
  paso_firme: {
    id: 'paso_firme',
    name: 'Pulso Firme',
    hero: 'espadachin',
    archetype: 'Básica',
    rarity: 'basica',
    type: 'accion',
    subtype: 'defensa',
    cost: 1,
    offer: 1,
    calma: 4,
    desc: 'Ganas 4 de Calma.',
    short: '+4 Calma'
  },
  corte_fluido: {
    id: 'corte_fluido',
    name: 'Trazo Fluido',
    hero: 'espadachin',
    archetype: 'Básica',
    rarity: 'basica',
    type: 'accion',
    subtype: 'ataque',
    cost: 1,
    offer: 1,
    damage: 3,
    perforar: true,
    offerEffect: 'next_attack_plus_2',
    desc: 'Graba 3 de Voluntad con Calar. Al ofrendarla: tu próximo trazo este turno gana +2 de Voluntad.',
    short: '3 Vol (Cala) · Ofr: +2 próx.'
  },
  tajo_umbral: {
    id: 'tajo_umbral',
    name: 'Surco del Umbral',
    hero: 'espadachin',
    archetype: 'Básica',
    rarity: 'basica',
    type: 'accion',
    subtype: 'ataque',
    heavy: true,
    cost: 2,
    offer: 0,
    damage: 7,
    perforar: true,
    desc: 'Pesada (Ofrenda 0). Graba 7 de Voluntad con Calar.',
    short: '7 Vol (Cala) · Pesada'
  },

  // =========================================================================
  // ESPADACHÍN DEL UMBRAL — POOL: HOJA ÚNICA
  // =========================================================================
  afilar: {
    id: 'afilar',
    name: 'Afilar con Rocío',
    hero: 'espadachin',
    archetype: 'Trazo Único',
    rarity: 'poco_comun',
    type: 'accion',
    subtype: 'habilidad',
    cost: 1,
    offer: 1,
    exhaustOnPlay: true,
    upgradeTo: 'afilar_plus',
    desc: 'Tu próximo trazo este turno graba el doble de Voluntad. Agotar.',
    short: 'x2 Próx. Trazo · Agotar'
  },
  afilar_plus: {
    id: 'afilar_plus',
    name: 'Afilar con Rocío+',
    hero: 'espadachin',
    archetype: 'Trazo Único',
    rarity: 'mejora',
    type: 'accion',
    subtype: 'habilidad',
    cost: 1,
    offer: 1,
    exhaustOnPlay: false,
    desc: 'Mejora Fogata. Tu próximo trazo este turno graba el doble de Voluntad. (No se Agota).',
    short: 'x2 Próx. Trazo (Persistente)'
  },
  vaina_espino: {
    id: 'vaina_espino',
    name: 'Mango de Espino',
    hero: 'espadachin',
    archetype: 'Trazo Único',
    rarity: 'poco_comun',
    type: 'equipo',
    cost: 2,
    offer: 2,
    offerExhausts: true,
    calmaOnPlay: 4,
    desc: 'Al bajarla: ganas 4 de Calma. Pasiva: Tu primer trazo de cada turno gana +3 de Voluntad y Calar.',
    short: '+4 Calma · 1.er Trazo +3 y Cala'
  },
  sentencia: {
    id: 'sentencia',
    name: 'Última Palabra',
    hero: 'espadachin',
    archetype: 'Trazo Único',
    rarity: 'rara',
    type: 'accion',
    subtype: 'ataque',
    heavy: true,
    cost: 3,
    offer: 0,
    damage: 12,
    perforar: true,
    calmaOnSeal: 6,
    desc: 'Pesada (Ofrenda 0). Graba 12 de Voluntad con Calar. Si sella una sílaba, ganas 6 de Calma.',
    short: '12 Vol (Cala) · Sella→+6 Calma'
  },
  pacto_filo: {
    id: 'pacto_filo',
    name: 'Pacto del Trazo Único',
    hero: 'espadachin',
    archetype: 'Trazo Único',
    rarity: 'poco_comun',
    type: 'pacto',
    cost: 2,
    offer: 2,
    offerExhausts: true,
    desc: 'Ley: Solo puedes jugar 1 trazo por turno, pero tus trazos graban +5 de Voluntad y ganan Calar.',
    short: 'Máx 1 Trazo/T · +5 Vol y Cala'
  },

  // =========================================================================
  // ESPADACHÍN DEL UMBRAL — POOL: ALUVIÓN
  // =========================================================================
  finta_veloz: {
    id: 'finta_veloz',
    name: 'Apunte Veloz',
    hero: 'espadachin',
    archetype: 'Ráfaga',
    rarity: 'poco_comun',
    type: 'accion',
    subtype: 'ataque',
    cost: 0,
    offer: 1,
    damage: 2,
    drawOnPlay: 1,
    perforar: false,
    desc: 'Graba 2 de Voluntad y roba 1 carta.',
    short: '2 Vol · Roba 1'
  },
  reflejo: {
    id: 'reflejo',
    name: 'Viruta de Plata',
    hero: 'espadachin',
    archetype: 'Ráfaga',
    rarity: 'rara',
    type: 'accion',
    subtype: 'ataque',
    cost: 1,
    offer: 1,
    offerExhausts: true,
    offerEffect: 'draw_1',
    damage: 3,
    upgradeTo: 'reflejo_plus',
    desc: 'Graba 3 de Voluntad. Al ofrendarla: robas 1 carta y esta carta se Agota.',
    short: '3 Vol · Ofr: Roba 1 (Agota)'
  },
  reflejo_plus: {
    id: 'reflejo_plus',
    name: 'Viruta de Plata+',
    hero: 'espadachin',
    archetype: 'Ráfaga',
    rarity: 'mejora',
    type: 'accion',
    subtype: 'ataque',
    cost: 1,
    offer: 1,
    offerExhausts: false,
    offerEffect: 'draw_1',
    damage: 3,
    desc: 'Mejora Fogata. Graba 3 de Voluntad. Al ofrendarla: robas 1 carta. (No se Agota).',
    short: '3 Vol · Ofr: Roba 1'
  },
  danza_cuchillas: {
    id: 'danza_cuchillas',
    name: 'Danza de Buriles',
    hero: 'espadachin',
    archetype: 'Ráfaga',
    rarity: 'poco_comun',
    type: 'accion',
    subtype: 'ataque',
    cost: 1,
    offer: 1,
    damagePerAttack: 3,
    desc: 'Graba 3 de Voluntad por cada trazo jugado este turno (incluido este).',
    short: '3 Vol × Trazos jugados'
  },
  guantelete: {
    id: 'guantelete',
    name: 'Guante de Viento',
    hero: 'espadachin',
    archetype: 'Ráfaga',
    rarity: 'poco_comun',
    type: 'equipo',
    cost: 2,
    offer: 2,
    offerExhausts: true,
    desc: 'Pasiva: Cada vez que juegues tu 3.ª carta en un turno, robas 1 carta (1 vez/turno).',
    short: '3.ª carta/T → Roba 1'
  },

  // =========================================================================
  // ESPADACHÍN DEL UMBRAL — POOL: SOPORTE / RAMP
  // =========================================================================
  piedra_alba: {
    id: 'piedra_alba',
    name: 'Piedra de Alba',
    hero: 'espadachin',
    archetype: 'Soporte / Ramp',
    rarity: 'poco_comun',
    type: 'equipo',
    cost: 2,
    offer: 2,
    offerExhausts: true,
    activatable: true,
    activateLabel: '💎 Piedra +1',
    desc: 'Activar (0): Ganas +1 de Esencia.',
    short: 'Act(0): +1 Esencia'
  },
  temple: {
    id: 'temple',
    name: 'Temple en la Ofrenda',
    hero: 'espadachin',
    archetype: 'Soporte / Ramp',
    rarity: 'comun',
    type: 'accion',
    subtype: 'defensa',
    cost: 1,
    offer: 1,
    calmaPerOffer: 2,
    desc: 'Ganas 2 de Calma por cada carta que hayas ofrendado este turno.',
    short: '+2 Calma × Ofrendas'
  },
  paso_sombras: {
    id: 'paso_sombras',
    name: 'Boceto entre Sombras',
    hero: 'espadachin',
    archetype: 'Soporte / Ramp',
    rarity: 'comun',
    type: 'accion',
    subtype: 'defensa',
    cost: 1,
    offer: 1,
    calma: 4,
    drawThenDiscard: { draw: 2, discard: 1 },
    desc: 'Ganas 4 de Calma. Robas 2 cartas y descartas 1 (sin activar su Ofrenda).',
    short: '+4 Calma · Roba 2, Desc 1'
  },
  ley_silencio: {
    id: 'ley_silencio',
    name: 'Ley de Silencio',
    hero: 'espadachin',
    archetype: 'Soporte / Ramp',
    rarity: 'poco_comun',
    type: 'pacto',
    cost: 1,
    offer: 2,
    offerExhausts: true,
    desc: 'Pasiva: La próxima vez que selles una sílaba este combate, anula su efecto de ruptura y Agota este Pacto. (SÍ recibes el Don al Sellar).',
    short: 'Anula 1.ª ruptura · Cobras Don'
  },

  // =========================================================================
  // LA TEJEDORA DE PACTOS — MAZO INICIAL (Básicas)
  // =========================================================================
  hilo_voluntad: {
    id: 'hilo_voluntad',
    name: 'Hilo de Voluntad',
    hero: 'tejedora',
    archetype: 'Básica',
    rarity: 'basica',
    type: 'accion',
    subtype: 'ataque',
    cost: 1,
    offer: 1,
    damage: 3,
    splashDamage: 1,
    soloBonus: 1,
    desc: 'Graba 3 de Voluntad al objetivo y 1 a otra sílaba abierta (si solo queda 1, graba 4).',
    short: '3 Vol + 1 otra (4 si sola)'
  },
  velo_cortesia: {
    id: 'velo_cortesia',
    name: 'Velo de Cortesía',
    hero: 'tejedora',
    archetype: 'Básica',
    rarity: 'basica',
    type: 'accion',
    subtype: 'defensa',
    cost: 1,
    offer: 1,
    calma: 3,
    calmaIfNoSealThisTurn: 5,
    desc: 'Ganas 3 de Calma (5 de Calma si aún no has sellado ninguna sílaba este turno).',
    short: '+3 Calma (+5 sin sellar)'
  },
  nudo_espera: {
    id: 'nudo_espera',
    name: 'Nudo de Espera',
    hero: 'tejedora',
    archetype: 'Básica',
    rarity: 'basica',
    type: 'accion',
    subtype: 'ataque',
    cost: 1,
    offer: 1,
    damage: 5,
    cannotSeal: true,
    knotsTarget: true,
    essenceOnEdge: 1,
    desc: 'Graba 5 de Voluntad (no puede sellar; deja a 1) y Anuda la sílaba. Si la deja a 1 punto, ganas +1 de Esencia.',
    short: '5 Vol (no sella) · Anuda · 1→+1✨'
  },
  espejo_etiqueta: {
    id: 'espejo_etiqueta',
    name: 'Espejo de Etiqueta',
    hero: 'tejedora',
    archetype: 'Básica',
    rarity: 'basica',
    type: 'accion',
    subtype: 'defensa',
    cost: 1,
    offer: 1,
    calma: 3,
    vigilia: { cost: 1, type: 'espejo_etiqueta', amount: 6 },
    desc: 'Ganas 3 de Calma. Vigilia (1): Cuando el enemigo te ataque este turno, devuelves 6 de Voluntad a la sílaba objetivo.',
    short: '+3 Calma · Vig(1): devuelve 6 Vol'
  },
  edicto_cierre: {
    id: 'edicto_cierre',
    name: 'Edicto de Cierre',
    hero: 'tejedora',
    archetype: 'Básica',
    rarity: 'basica',
    type: 'accion',
    subtype: 'ataque',
    heavy: true,
    aoe: true,
    cost: 2,
    offer: 0,
    damage: 5,
    desc: 'Pesada (Ofrenda 0). Graba 5 de Voluntad a TODAS las sílabas abiertas.',
    short: '5 Vol a TODAS · Pesada'
  },

  // =========================================================================
  // LA TEJEDORA DE PACTOS — POOL: ARQUITECTA DE ESENCIA
  // =========================================================================
  tejido_nombre: {
    id: 'tejido_nombre',
    name: 'Tejido de Nombre',
    hero: 'tejedora',
    archetype: 'Arquitecta',
    rarity: 'comun',
    type: 'accion',
    subtype: 'ataque',
    cost: 2,
    offer: 1,
    damage: 6,
    damagePerTablePermanent: 2,
    vigilia: { cost: 1, type: 'tejido_nombre', calma: 4 },
    desc: 'Graba 6 de Voluntad (+2 extra por cada Equipo o Pacto en mesa). Vigilia (1): Ganas 4 de Calma al final del turno.',
    short: '6 Vol (+2×Perm) · Vig(1): +4🛡'
  },
  reloj_rocio: {
    id: 'reloj_rocio',
    name: 'Reloj de Rocío',
    hero: 'tejedora',
    archetype: 'Arquitecta',
    rarity: 'poco_comun',
    type: 'equipo',
    cost: 2,
    offer: 2,
    offerExhausts: true,
    activatable: true,
    activateLabel: '⏳ Reloj +1',
    desc: 'Activar (0): +1 de Esencia. Pasiva: Conservas hasta 1 de Esencia no gastada para el turno siguiente.',
    short: 'Act(0): +1✨ · Guarda 1✨/T'
  },
  pacto_abundancia: {
    id: 'pacto_abundancia',
    name: 'Pacto de Abundancia',
    hero: 'tejedora',
    archetype: 'Arquitecta',
    rarity: 'poco_comun',
    type: 'pacto',
    cost: 2,
    offer: 2,
    offerExhausts: true,
    desc: 'Al inicio de tu turno: +1 de Esencia y +2 de Calma por cada otro Equipo o Pacto en mesa.',
    short: 'Inicio T: +1✨ y +2🛡 × otro Perm'
  },
  decreto_corte: {
    id: 'decreto_corte',
    name: 'Decreto de la Corte',
    hero: 'tejedora',
    archetype: 'Arquitecta',
    rarity: 'rara',
    type: 'accion',
    subtype: 'ataque',
    heavy: true,
    aoe: true,
    cost: 4,
    offer: 0,
    damage: 9,
    calmaPerSealedHit: 4,
    upgradeTo: 'decreto_corte_plus',
    desc: 'Pesada (Ofrenda 0). Graba 9 de Voluntad a TODAS las sílabas abiertas. Ganas 4 de Calma por cada sílaba que selle.',
    short: '9 Vol TODAS · +4🛡/sellada'
  },
  decreto_corte_plus: {
    id: 'decreto_corte_plus',
    name: 'Decreto de la Corte+',
    hero: 'tejedora',
    archetype: 'Arquitecta',
    rarity: 'mejora',
    type: 'accion',
    subtype: 'ataque',
    heavy: true,
    aoe: true,
    cost: 3,
    offer: 0,
    damage: 9,
    calmaPerSealedHit: 4,
    desc: 'Mejora Fogata (Coste 3). Graba 9 de Voluntad a TODAS las sílabas abiertas. Ganas 4 de Calma por cada sílaba que selle.',
    short: '9 Vol TODAS (C:3) · +4🛡/sellada'
  },

  // =========================================================================
  // LA TEJEDORA DE PACTOS — POOL: ESPEJO Y ETIQUETA
  // =========================================================================
  postura_espejo: {
    id: 'postura_espejo',
    name: 'Postura del Espejo',
    hero: 'tejedora',
    archetype: 'Espejo',
    rarity: 'comun',
    type: 'accion',
    subtype: 'defensa',
    cost: 1,
    offer: 1,
    calma: 4,
    vigilia: { cost: 1, type: 'postura_espejo', max: 10 },
    desc: 'Ganas 4 de Calma. Vigilia (1): Cuando el enemigo ataque, grabas Voluntad a tu objetivo igual al daño bloqueado (máx. 10).',
    short: '+4 Calma · Vig(1): daño bloq (máx 10)'
  },
  pacto_espejo: {
    id: 'pacto_espejo',
    name: 'Pacto del Espejo',
    hero: 'tejedora',
    archetype: 'Espejo',
    rarity: 'poco_comun',
    type: 'pacto',
    cost: 2,
    offer: 2,
    offerExhausts: true,
    upgradeTo: 'pacto_espejo_plus',
    vigilia: { cost: 1, type: 'pacto_espejo', calma: 2, damage: 6, stripShield: 0 },
    desc: 'Pasiva — Vigilia (1): Al fin de turno, ganas 2 de Calma y grabas 6 de Voluntad al objetivo cuando el enemigo actúe.',
    short: 'Vig(1): +2🛡 y 6 Vol al actuar'
  },
  pacto_espejo_plus: {
    id: 'pacto_espejo_plus',
    name: 'Pacto del Espejo+',
    hero: 'tejedora',
    archetype: 'Espejo',
    rarity: 'mejora',
    type: 'pacto',
    cost: 2,
    offer: 2,
    offerExhausts: true,
    vigilia: { cost: 1, type: 'pacto_espejo', calma: 2, damage: 8, stripShield: 4 },
    desc: 'Mejora Fogata. Pasiva — Vigilia (1): Al fin de turno, ganas 2 de Calma, limpia 4 de Escudo y grabas 8 de Voluntad al objetivo cuando el enemigo actúe.',
    short: 'Vig(1): +2🛡, -4 Esc y 8 Vol'
  },
  reverencia_helada: {
    id: 'reverencia_helada',
    name: 'Reverencia Helada',
    hero: 'tejedora',
    archetype: 'Espejo',
    rarity: 'poco_comun',
    type: 'accion',
    subtype: 'defensa',
    cost: 1,
    offer: 1,
    reduceEnemyDamage: 4,
    stripAllTargetShield: true,
    vigilia: { cost: 1, type: 'reverencia_helada', drawNextTurn: 1 },
    desc: 'Reduce en 4 el daño de la intención enemiga este turno y elimina el Escudo de Glamour del objetivo. Vigilia (1): Robas 1 carta extra el próximo turno.',
    short: '-4 daño · Limpia Esc · Vig(1): +1 robo'
  },
  ley_reciprocidad: {
    id: 'ley_reciprocidad',
    name: 'Ley de Reciprocidad',
    hero: 'tejedora',
    archetype: 'Espejo',
    rarity: 'rara',
    type: 'pacto',
    cost: 3,
    offer: 2,
    offerExhausts: true,
    passiveDamage: 3,
    vigilia: { cost: 2, type: 'ley_reciprocidad' },
    desc: 'Pasiva: Cada vez que el enemigo te ataque, gane Escudo o baraje un Despiste, grabas 3 de Voluntad al objetivo. Vigilia (2): Duplica esa Voluntad este turno (6 Vol por evento).',
    short: 'Pasiva: 3 Vol/evento · Vig(2): x2'
  },

  // =========================================================================
  // LA TEJEDORA DE PACTOS — POOL: SOPORTE
  // =========================================================================
  hilo_contencion: {
    id: 'hilo_contencion',
    name: 'Hilo de Contención',
    hero: 'tejedora',
    archetype: 'Soporte',
    rarity: 'comun',
    type: 'accion',
    subtype: 'ataque',
    cost: 1,
    offer: 1,
    damage: 4,
    calma: 3,
    cannotSeal: true,
    knotsTarget: true,
    revealsVeil: true,
    desc: 'Graba 4 de Voluntad (no puede sellar; deja a 1), Anuda la sílaba, revela su efecto si está Bajo el Velo y ganas 3 de Calma.',
    short: '4 Vol (no sella) · Anuda · +3🛡'
  },
  archivo_nombres: {
    id: 'archivo_nombres',
    name: 'Archivo de Nombres',
    hero: 'tejedora',
    archetype: 'Soporte',
    rarity: 'comun',
    type: 'accion',
    subtype: 'habilidad',
    cost: 1,
    offer: 1,
    drawThenDiscard: { draw: 2, discard: 1, exhaustDespiste: true },
    desc: 'Robas 2 cartas y descartas 1 (sin Ofrenda). Si descartas un Despiste, se Agota permanentemente.',
    short: 'Roba 2, Desc 1 (Agota Despiste)'
  },
  clausula_silencio: {
    id: 'clausula_silencio',
    name: 'Cláusula de Silencio',
    hero: 'tejedora',
    archetype: 'Soporte',
    rarity: 'poco_comun',
    type: 'pacto',
    cost: 2,
    offer: 2,
    offerExhausts: true,
    desc: 'Pasiva: La próxima vez que selles una o más sílabas en un mismo turno, anula TODAS sus rupturas (SÍ recibes sus Dones) y Agota este Pacto al final del turno.',
    short: 'Anula rupturas del turno · Da Dones'
  },
  cierre_cascada: {
    id: 'cierre_cascada',
    name: 'Cierre en Cascada',
    hero: 'tejedora',
    archetype: 'Soporte',
    rarity: 'poco_comun',
    type: 'accion',
    subtype: 'ataque',
    cost: 2,
    offer: 1,
    damage: 6,
    cascadeDamage: 6,
    upgradeTo: 'cierre_cascada_plus',
    desc: 'Graba 6 de Voluntad. Si sella la sílaba, graba 6 de Voluntad a otra sílaba abierta (se repite mientras siga sellando).',
    short: '6 Vol · Sella→6 Vol en cadena'
  },
  cierre_cascada_plus: {
    id: 'cierre_cascada_plus',
    name: 'Cierre en Cascada+',
    hero: 'tejedora',
    archetype: 'Soporte',
    rarity: 'mejora',
    type: 'accion',
    subtype: 'ataque',
    cost: 1,
    offer: 1,
    damage: 6,
    cascadeDamage: 6,
    desc: 'Mejora Fogata (Coste 1). Graba 6 de Voluntad. Si sella la sílaba, graba 6 de Voluntad a otra sílaba abierta (se repite mientras siga sellando).',
    short: '6 Vol (C:1) · Sella→6 Vol cadena'
  },

  // =========================================================================
  // ESTADOS / DESPISTES (No elegibles en constructor)
  // =========================================================================
  despiste_efimero: {
    id: 'despiste_efimero',
    name: 'Despiste Efímero',
    hero: 'estado',
    archetype: 'Estado',
    rarity: 'estado',
    type: 'estado',
    unplayable: true,
    ephemeral: true,
    cost: null,
    offer: 0,
    desc: 'No jugable, Ofrenda 0. Se Agota automáticamente si permanece en tu mano al final del turno.',
    short: 'No jugable · Agota al fin de turno'
  },
  despiste_persistente: {
    id: 'despiste_persistente',
    name: 'Despiste Persistente',
    hero: 'estado',
    archetype: 'Estado',
    rarity: 'estado',
    type: 'estado',
    unplayable: true,
    ephemeral: false,
    cost: null,
    offer: 0,
    desc: 'No jugable, Ofrenda 0. Permanece en tu mazo durante todo el combate.',
    short: 'No jugable · Permanece todo el combate'
  }
};

export function getHeroCardIds(heroId) {
  return Object.keys(CARDS).filter((id) => CARDS[id].hero === heroId);
}

export const HERO_ARCHETYPE_GROUPS = {
  espadachin: ['Básica', 'Trazo Único', 'Ráfaga', 'Soporte / Ramp'],
  tejedora: ['Básica', 'Arquitecta', 'Espejo', 'Soporte']
};

export const RARITY_LABELS = {
  basica: 'Básica',
  comun: 'Común',
  poco_comun: 'Poco común',
  rara: 'Rara',
  mejora: 'Mejora',
  estado: 'Estado'
};

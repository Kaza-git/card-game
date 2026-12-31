/**
 * Mazos Predefinidos v2.4 — Espadachín del Umbral y La Tejedora de Pactos
 * (Las Insignias están preequipadas fuera del mazo; los iniciales tienen 10 cartas).
 */

export const PRESETS = {
  // === ESPADACHÍN DEL UMBRAL ===
  esp_starter: {
    id: 'esp_starter',
    hero: 'espadachin',
    name: 'Inicial Espadachín (10)',
    tag: 'Nodo 1',
    cards: {
      estocada: 4,
      paso_firme: 4,
      corte_fluido: 1,
      tajo_umbral: 1
    }
  },
  esp_hoja: {
    id: 'esp_hoja',
    hero: 'espadachin',
    name: 'Hoja Única Final (15)',
    tag: 'Final',
    isFinalPreset: true,
    cards: {
      estocada: 3,
      paso_firme: 3,
      corte_fluido: 1,
      tajo_umbral: 1,
      afilar: 1,
      vaina_espino: 1,
      sentencia: 1,
      pacto_filo: 1,
      piedra_alba: 1,
      paso_sombras: 1,
      ley_silencio: 1
    }
  },
  esp_aluvion: {
    id: 'esp_aluvion',
    hero: 'espadachin',
    name: 'Aluvión Final Realista (15)',
    tag: 'Final',
    isFinalPreset: true,
    cards: {
      estocada: 3,
      paso_firme: 2,
      corte_fluido: 1,
      finta_veloz: 2,
      reflejo: 1,
      danza_cuchillas: 2,
      guantelete: 1,
      temple: 1,
      paso_sombras: 2
    }
  },
  esp_good: {
    id: 'esp_good',
    hero: 'espadachin',
    name: 'Good Cards Espadachín (15)',
    tag: 'Final',
    isFinalPreset: true,
    cards: {
      estocada: 3,
      paso_firme: 2,
      corte_fluido: 1,
      tajo_umbral: 1,
      vaina_espino: 1,
      finta_veloz: 1,
      reflejo: 1,
      danza_cuchillas: 1,
      piedra_alba: 1,
      temple: 1,
      paso_sombras: 1,
      ley_silencio: 1
    }
  },

  // === LA TEJEDORA DE PACTOS ===
  tej_starter: {
    id: 'tej_starter',
    hero: 'tejedora',
    name: 'Inicial Tejedora (10)',
    tag: 'Nodo 1',
    cards: {
      hilo_voluntad: 4,
      velo_cortesia: 3,
      nudo_espera: 1,
      espejo_etiqueta: 1,
      edicto_cierre: 1
    }
  },
  tej_arquitecta: {
    id: 'tej_arquitecta',
    hero: 'tejedora',
    name: 'Arquitecta Final (15)',
    tag: 'Final',
    isFinalPreset: true,
    cards: {
      hilo_voluntad: 3,
      velo_cortesia: 2,
      nudo_espera: 1,
      edicto_cierre: 1,
      tejido_nombre: 2,
      reloj_rocio: 1,
      pacto_abundancia: 1,
      decreto_corte: 1,
      hilo_contencion: 1,
      archivo_nombres: 1,
      clausula_silencio: 1
    }
  },
  tej_espejo: {
    id: 'tej_espejo',
    hero: 'tejedora',
    name: 'Espejo y Etiqueta Final (15)',
    tag: 'Final',
    isFinalPreset: true,
    cards: {
      hilo_voluntad: 3,
      velo_cortesia: 2,
      nudo_espera: 1,
      espejo_etiqueta: 1,
      edicto_cierre: 1,
      postura_espejo: 2,
      pacto_espejo: 1,
      reverencia_helada: 1,
      ley_reciprocidad: 1,
      archivo_nombres: 1,
      cierre_cascada: 1
    }
  },
  tej_hibrido: {
    id: 'tej_hibrido',
    hero: 'tejedora',
    name: 'Híbrido Tejedora v2.4 (15)',
    tag: 'Final',
    isFinalPreset: true,
    cards: {
      hilo_voluntad: 3,
      velo_cortesia: 2,
      nudo_espera: 1,
      espejo_etiqueta: 1,
      edicto_cierre: 1,
      tejido_nombre: 1,
      reloj_rocio: 1,
      postura_espejo: 1,
      pacto_espejo: 1,
      reverencia_helada: 1,
      archivo_nombres: 1,
      cierre_cascada: 1
    }
  }
};

export const FINAL_PRESETS_BY_HERO = {
  espadachin: ['esp_hoja', 'esp_aluvion', 'esp_good'],
  tejedora: ['tej_arquitecta', 'tej_espejo', 'tej_hibrido']
};

export function getPresetsByHero(heroId) {
  return Object.values(PRESETS).filter((p) => p.hero === heroId);
}

const FOGATA_UPGRADE_PRIORITY = [
  ['afilar', 'afilar_plus'],
  ['reflejo', 'reflejo_plus'],
  ['decreto_corte', 'decreto_corte_plus'],
  ['pacto_espejo', 'pacto_espejo_plus'],
  ['cierre_cascada', 'cierre_cascada_plus']
];

export function expandDeckMap(deckMap, applyFogata = false) {
  const map = { ...deckMap };
  if (applyFogata) {
    for (const [fromId, toId] of FOGATA_UPGRADE_PRIORITY) {
      if (map[fromId] && map[fromId] > 0) {
        map[fromId] -= 1;
        map[toId] = (map[toId] || 0) + 1;
        break;
      }
    }
  }
  const list = [];
  for (const [id, count] of Object.entries(map)) {
    for (let i = 0; i < count; i++) list.push(id);
  }
  return list;
}

export function deckTotal(deckMap) {
  return Object.values(deckMap).reduce((acc, n) => acc + n, 0);
}

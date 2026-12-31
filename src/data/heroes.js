/**
 * Catálogo de Héroes e Insignias de Clase v2.5 (Ranura propia, preequipadas desde Turno 1).
 * Sincronizado con el Documento de Diseño v2.5 (Secciones 6, 7, 10 y 12).
 */

export const HEROES = {
  espadachin: {
    id: 'espadachin',
    name: 'Espadachín del Umbral',
    shortName: 'Espadachín',
    icon: '⚔️',
    tagline: 'Tempo, Perforar y cadenas de sellado.',
    insignia: {
      id: 'espada_hierro_frio',
      name: 'Espada de Hierro Frío',
      icon: '🗡️',
      activatable: true,
      activateLabel: '🗡️ Espada +1',
      desc: 'Activar (0): +1 de Voluntad a tu próximo ataque este turno. Si ese ataque sella una sílaba, robas 1 carta y el enemigo hace 3 menos de daño este turno.'
    }
  },
  tejedora: {
    id: 'tejedora',
    name: 'La Tejedora de Pactos',
    shortName: 'Tejedora',
    icon: '🪡',
    tagline: 'Demora (Anudar), Ramp de mesa y Vigilia (X) de umbral compartido.',
    insignia: {
      id: 'caliz_rocio',
      name: 'Cáliz de Rocío',
      icon: '🏆',
      activatable: true,
      activateLabel: '🏆 Cáliz',
      desc: 'Activar (0): Ganas 2 de Calma. A partir del Turno 2, si no sellaste ninguna sílaba en tu turno anterior, ganas además +1 de Esencia.'
    }
  }
};

export const HERO_ORDER = ['espadachin', 'tejedora'];

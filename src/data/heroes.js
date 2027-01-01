/**
 * Catálogo de Héroes e Insignias de Clase v2.7 (Ranura propia, preequipadas desde Turno 1).
 * Sincronizado con el Documento de Diseño v2.7 (Secciones 6, 7, 10 y 12).
 */

export const HEROES = {
  espadachin: {
    id: 'espadachin',
    name: 'Tallanombres',
    shortName: 'Tallanombres',
    icon: '🪶',
    tagline: 'Tempo, Calar y cadenas de sellado.',
    insignia: {
      id: 'espada_hierro_frio',
      name: 'Buril de Hierro Frío',
      icon: '✒️',
      activatable: true,
      activateLabel: '✒️ Buril +1',
      desc: 'Activar (0): +1 de Voluntad a tu próximo trazo este turno. Si ese trazo sella una sílaba, robas 1 carta y el enemigo hace 3 menos de daño este turno.'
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
  },
  rastreanombres: {
    id: 'rastreanombres',
    name: 'Rastreanombres',
    shortName: 'Rastreanombres',
    icon: '🦉',
    tagline: 'Familiares, talismanes y fuerza que crece con lo que se Agota.',
    insignia: {
      id: 'buho_musgo',
      name: 'Búho de Musgo',
      icon: '🦉',
      activatable: true,
      activateLabel: '🦉 Búho',
      desc: 'Activar (0): Graba 1 de Voluntad Etérea al objetivo (2 si tienes un Familiar). Pasiva: al ofrendar un Permanente, ganas 2 de Calma.'
    }
  }
};

export const HERO_ORDER = ['espadachin', 'tejedora', 'rastreanombres'];

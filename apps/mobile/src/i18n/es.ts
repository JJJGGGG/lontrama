// Spanish UI copy: the source. en.ts mirrors this shape, so a missing or extra key fails tsc.

export const es = {
  common: {
    back: 'Volver',
  },
  home: {
    title: 'Lontrama',
  },
  health: {
    title: 'Estado del servidor',
    checking: 'Comprobando…',
    ok: 'Conectado',
    version: 'Versión del servidor',
    retry: 'Reintentar',
    problem: {
      network: 'No se pudo conectar con el servidor.',
      server: 'El servidor respondió con un error.',
      contract: 'El servidor respondió algo inesperado.',
    },
  },
  category: {
    food: 'Gastronomía',
    outdoors: 'Aire libre',
    culture: 'Cultura',
  },
  price: {
    free: { short: 'Gratis', spoken: 'Gratis' },
    low: { short: '$', spoken: 'Precio bajo' },
    medium: { short: '$$', spoken: 'Precio medio' },
  },
  wallCard: {
    idea: 'Idea',
    plan: 'Plan',
    when: 'Cuándo',
    where: 'Dónde',
    participants: 'Participan',
  },
  config: {
    title: 'Configuración incorrecta',
    hint: 'Revisa EXPO_PUBLIC_API_URL en el archivo .env de la raíz y reinicia Metro.',
  },
};

export type Messages = typeof es;

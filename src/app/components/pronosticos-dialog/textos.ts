// Textos del diálogo de pronósticos de un juego (carga diferida).

export const ES_PRONOSTICOS_DIALOGO = {
  'pjd.titulo': '{visitante} vs {local}',
  'pjd.cargando': 'Cargando pronósticos...',
  'pjd.error': 'No fue posible cargar los pronósticos de este juego.',
  'pjd.pronosticos': 'Pronósticos',
  'pjd.resultados': 'Resultados de los pronósticos',
  'pjd.ganoPor': 'Ganó {equipo} por {n}',
  'pjd.empataron': 'El juego terminó empatado',
  'pjd.porN': 'por {n}',
  'pjd.sinPronosticar': 'Todavía no has pronosticado este juego.',
  'pjd.pronosticar': 'Pronosticar',
  'pjd.cambiar': 'Cambiar mi pronóstico',
  'pjd.porDiferencia': 'incluye +{n} por la diferencia',
} as const;

export const EN_PRONOSTICOS_DIALOGO: Record<keyof typeof ES_PRONOSTICOS_DIALOGO, string> = {
  'pjd.titulo': '{visitante} vs {local}',
  'pjd.cargando': 'Loading picks...',
  'pjd.error': "Couldn't load the picks for this game.",
  'pjd.pronosticos': 'Picks',
  'pjd.resultados': 'Pick results',
  'pjd.ganoPor': '{equipo} won by {n}',
  'pjd.empataron': 'The game ended in a tie',
  'pjd.porN': 'by {n}',
  'pjd.sinPronosticar': "You haven't picked this game yet.",
  'pjd.pronosticar': 'Make your pick',
  'pjd.cambiar': 'Change my pick',
  'pjd.porDiferencia': 'includes +{n} for the exact margin',
};

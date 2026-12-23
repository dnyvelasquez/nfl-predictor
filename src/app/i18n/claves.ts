// Todas las claves de texto, solo como tipo: los diccionarios de las páginas
// de carga diferida se importan con `import type`, así que no entran al bundle
// inicial. Al crear el `textos.ts` de una página nueva, agrégalo aquí.

import type { ES } from './textos.es';
import type { ES_FIXTURE } from '../components/fixture/textos';
import type { ES_EQUIPOS } from '../components/equipos/textos';
import type { ES_RANKING } from '../components/ranking/textos';
import type { ES_REGLAMENTO } from '../components/reglamento/textos';
import type { ES_ADMIN } from './textos.admin';
import type { ES_EQUIPO_DIALOGO } from '../components/equipo-dialog/textos';
import type { ES_PRONOSTICOS_DIALOGO } from '../components/pronosticos-dialog/textos';

export type Clave =
  | keyof typeof ES
  | keyof typeof ES_FIXTURE
  | keyof typeof ES_EQUIPOS
  | keyof typeof ES_RANKING
  | keyof typeof ES_REGLAMENTO
  | keyof typeof ES_ADMIN
  | keyof typeof ES_EQUIPO_DIALOGO
  | keyof typeof ES_PRONOSTICOS_DIALOGO;

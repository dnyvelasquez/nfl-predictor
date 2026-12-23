import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { forkJoin } from 'rxjs';
import { ParticipantesService } from '../../services/participantes';
import { PronosticosService, Pronostico, cierrePronosticoMs, pronosticoAbierto } from '../../services/pronosticos';
import { Eleccion, bonoDiferencia, puntosPorAcierto, resultadoComoEleccion } from '../../services/core/etapas';
import { fechaCortaLocal, horaLocal, horaLocalDeMs, tieneHora } from '../../services/core/hora-local';
import { mascotaIzquierda, mascotaDerecha } from '../../services/core/mascotas';
import { IdiomaService, registrarTextos, traducirPeriodo } from '../../i18n/idioma';
import { TPipe } from '../../i18n/t.pipe';
import { estadoVisible } from '../home/portada';
import { PronosticosDialogData } from './abrir-pronosticos';
import { ES_PRONOSTICOS_DIALOGO, EN_PRONOSTICOS_DIALOGO } from './textos';

registrarTextos(ES_PRONOSTICOS_DIALOGO, EN_PRONOSTICOS_DIALOGO);

const TICK_MS = 15_000;

interface Fila {
  id: string;
  nombre: string;
  mio: boolean;
  pronostico: Pronostico | null;
  /** Puntos por resultado y por diferencia; null si el juego no ha terminado. */
  puntos: { total: number; diferencia: number } | null;
}

/**
 * Pronósticos de un juego (Modo Pronóstico). Mientras se puede pronosticar solo
 * se muestra el propio (los demás son privados hasta el cierre); al cerrar, los
 * de todo el grupo; y al terminar el juego, los puntos que dio cada uno.
 */
@Component({
  selector: 'app-pronosticos-dialog',
  standalone: true,
  imports: [RouterLink, MatDialogModule, MatIconModule, MatProgressSpinnerModule, TPipe],
  templateUrl: './pronosticos-dialog.html',
  styleUrls: ['./pronosticos-dialog.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PronosticosDialog {
  private pronosticosService = inject(PronosticosService);
  private participantesService = inject(ParticipantesService);
  protected idioma = inject(IdiomaService);
  protected data = inject<PronosticosDialogData>(MAT_DIALOG_DATA);

  readonly juego = this.data.juego;
  readonly cargando = signal(true);
  readonly error = signal(false);
  private readonly ahora = signal(Date.now());
  private readonly miId = signal<string | null>(null);
  private readonly participantes = signal<{ id: string; nombre: string }[]>([]);
  private readonly pronosticos = signal<Pronostico[]>([]);

  readonly estado = computed(() => estadoVisible(this.juego()));
  readonly abierto = computed(() => pronosticoAbierto(this.juego(), this.ahora()));
  readonly soyParticipante = computed(() => this.miId() !== null);
  readonly miPronostico = computed(() => this.pronosticos().find(p => p.participante_id === this.miId()) ?? null);
  /** Resultado final como elección; null mientras no termine. */
  readonly resultado = computed(() => this.estado() === 'final' ? resultadoComoEleccion(this.juego()) : null);

  /** Todos los participantes (también quien no pronosticó): por puntos si terminó; si no, el propio primero. */
  readonly filas = computed<Fila[]>(() => {
    const j = this.juego();
    const resultado = this.resultado();
    const porParticipante = new Map(this.pronosticos().map(p => [p.participante_id, p]));
    return this.participantes()
      .map(({ id, nombre }): Fila => {
        const p = porParticipante.get(id) ?? null;
        const diferencia = p && resultado ? bonoDiferencia(p.diferencia, j) : 0;
        const acierto = p && resultado === p.eleccion ? puntosPorAcierto(j.etapa) : 0;
        return { id, nombre, mio: id === this.miId(), pronostico: p, puntos: resultado ? { total: acierto + diferencia, diferencia } : null };
      })
      .sort((a, b) =>
        (b.puntos?.total ?? 0) - (a.puntos?.total ?? 0)
        || Number(!!b.pronostico) - Number(!!a.pronostico)
        || Number(b.mio) - Number(a.mio)
        || a.nombre.localeCompare(b.nombre));
  });

  /** Cuántos eligieron cada opción (el empate solo existe en temporada regular). */
  readonly resumen = computed(() => {
    const j = this.juego();
    const opciones: { eleccion: Eleccion; nombre: string }[] = [
      { eleccion: 'visitante', nombre: j.visitante },
      ...(j.etapa === 'regular' ? [{ eleccion: 'empate' as Eleccion, nombre: this.idioma.t('comun.empate') }] : []),
      { eleccion: 'local', nombre: j.local },
    ];
    return opciones.map(o => ({
      ...o,
      n: this.pronosticos().filter(p => p.eleccion === o.eleccion).length,
      correcta: this.resultado() === o.eleccion,
    }));
  });

  readonly textoResultado = computed(() => {
    const j = this.juego();
    const r = this.resultado();
    if (!r) return null;
    if (r === 'empate') return this.idioma.t('pjd.empataron');
    return this.idioma.t('pjd.ganoPor', {
      equipo: r === 'local' ? j.local : j.visitante,
      n: Math.abs(j.resultado_local! - j.resultado_visitante!),
    });
  });

  mascotaIzquierda = mascotaIzquierda;
  mascotaDerecha = mascotaDerecha;

  constructor() {
    const reloj = setInterval(() => this.ahora.set(Date.now()), TICK_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(reloj));

    // Al abrir, y otra vez si el juego cierra con el diálogo abierto (ahí se
    // vuelven visibles los pronósticos de los demás).
    effect((limpiar) => {
      this.abierto();
      const sub = this.cargar();
      limpiar(() => sub.unsubscribe());
    });
  }

  private cargar() {
    const { grupoId } = this.data;
    return forkJoin({
      miId: this.pronosticosService.getMiParticipanteId(grupoId),
      participantes: this.participantesService.getParticipantes(grupoId),
      pronosticos: this.pronosticosService.getPronosticos(grupoId, [Number(this.data.juego().id)]),
    }).subscribe({
      next: ({ miId, participantes, pronosticos }) => {
        this.miId.set(miId);
        this.participantes.set(participantes);
        this.pronosticos.set(pronosticos);
        this.error.set(false);
        this.cargando.set(false);
      },
      error: (e) => {
        console.error('[pronósticos] No se pudieron cargar los del juego', e);
        this.error.set(true);
        this.cargando.set(false);
      },
    });
  }

  eleccion(p: Pronostico): string {
    const j = this.juego();
    return p.eleccion === 'empate' ? this.idioma.t('comun.empate') : p.eleccion === 'local' ? j.local : j.visitante;
  }

  fecha(): string {
    return fechaCortaLocal(this.juego(), this.idioma.actual());
  }

  hora(): string {
    return tieneHora(this.juego()) ? horaLocal(this.juego(), this.idioma.actual()) : '';
  }

  horaCierre(): string {
    const cierre = cierrePronosticoMs(this.juego());
    return cierre === null ? '' : horaLocalDeMs(cierre, this.idioma.actual());
  }

  periodo(): string {
    return traducirPeriodo(this.idioma.actual(), this.juego().periodo);
  }
}

// Abrir los pronósticos de un juego desde el letrero central de la portada
// (Modo Pronóstico). El diálogo y sus textos se cargan bajo demanda con
// `import()`, así no entran al bundle inicial.

import { Directive, HostListener, Injectable, Signal, inject, input, output } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Juego } from '../../services/juegos';
import { IdiomaService } from '../../i18n/idioma';

export interface PronosticosDialogData {
  /** Señal, para que el marcador siga los refrescos de la portada con el diálogo abierto. */
  juego: Signal<Juego>;
  grupoId: string;
  nombreGrupo: string;
}

@Injectable({ providedIn: 'root' })
export class PronosticosDialogService {
  private dialog = inject(MatDialog);
  private abriendo = false;

  async abrir(data: PronosticosDialogData): Promise<void> {
    if (this.abriendo || this.dialog.openDialogs.length > 0) return;
    this.abriendo = true;
    try {
      const { PronosticosDialog } = await import('./pronosticos-dialog');
      this.dialog.open(PronosticosDialog, {
        data,
        width: '520px',
        maxWidth: 'calc(100vw - 16px)',
        maxHeight: '92vh',
        panelClass: 'equipo-dialog-panel',
        autoFocus: 'dialog',
        restoreFocus: true,
      });
    } finally {
      this.abriendo = false;
    }
  }
}

/** Vuelve botón (clic, Enter, espacio) el letrero central de un juego cuando la condición se cumple. */
@Directive({
  selector: '[appVerPronosticos]',
  standalone: true,
  host: {
    '[class.ver-pronosticos]': 'appVerPronosticos()',
    '[attr.role]': 'appVerPronosticos() ? "button" : null',
    '[attr.tabindex]': 'appVerPronosticos() ? 0 : null',
    '[attr.aria-haspopup]': 'appVerPronosticos() ? "dialog" : null',
    '[attr.title]': 'appVerPronosticos() ? idioma.t("home.verPronosticos") : null',
  },
})
export class VerPronosticos {
  readonly appVerPronosticos = input.required<boolean>();
  readonly abrirPronosticos = output<void>();
  protected idioma = inject(IdiomaService);

  @HostListener('click', ['$event'])
  @HostListener('keydown.enter', ['$event'])
  @HostListener('keydown.space', ['$event'])
  activar(event: Event): void {
    if (!this.appVerPronosticos()) return;
    event.preventDefault();
    this.abrirPronosticos.emit();
  }
}

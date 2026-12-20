import { Component, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardSubtitle,
  IonCardContent,
  IonButton
} from '@ionic/angular/standalone';
import { CartasService, InfoRegla } from 'src/app/core/services/cartas.service';
import { ModoJuego, ReglaPartida, TipoLoteria } from 'src/app/core/models/carta.model';

@Component({
  selector: 'app-bienvenida',
  templateUrl: './bienvenida.page.html',
  styleUrls: ['./bienvenida.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
    IonButton
  ]
})
export class BienvenidaPage {
  modo: ModoJuego = 'automatico';
  intervaloMs = 3000;
  regla: ReglaPartida = 'llena';
  reglas: InfoRegla[] = [];

  modalConfigAbierto = false;
  loteriaPendiente: TipoLoteria | null = null;

  readonly intervalos = [
    { label: '2.5s', ms: 2500 },
    { label: '3s', ms: 3000 },
    { label: '4s', ms: 4000 },
    { label: '5s', ms: 5000 }
  ];

  constructor(
    private router: Router,
    private cartasService: CartasService
  ) {
    this.reglas = this.cartasService.reglasDisponibles;
    const actuales = this.cartasService.getAjustes();
    this.modo = actuales.modo;
    this.intervaloMs = Math.min(5000, Math.max(2500, actuales.intervaloMs));
    this.regla = actuales.regla;
  }

  prepararLoteria(tipo: TipoLoteria) {
    this.loteriaPendiente = tipo;
    this.modalConfigAbierto = true;
  }

  abrirModalAjustes() {
    this.loteriaPendiente = null;
    this.modalConfigAbierto = true;
  }

  cerrarModal() {
    this.guardarAjustes();
    this.modalConfigAbierto = false;
    this.loteriaPendiente = null;
  }

  seleccionarModo(modo: ModoJuego) {
    this.modo = modo;
    this.guardarAjustes();
  }

  seleccionarIntervalo(ms: number) {
    this.intervaloMs = Math.min(5000, Math.max(2500, ms));
    this.guardarAjustes();
  }

  seleccionarRegla(regla: ReglaPartida) {
    this.regla = regla;
    this.guardarAjustes();
  }

  getNombreReglaActiva(): string {
    return this.reglas.find(r => r.id === this.regla)?.nombre ?? 'Lotería llena';
  }

  getDescripcionReglaActiva(): string {
    return this.reglas.find(r => r.id === this.regla)?.descripcion ?? '';
  }

  private guardarAjustes() {
    this.cartasService.setAjustes({
      modo: this.modo,
      intervaloMs: this.intervaloMs,
      regla: this.regla
    });
  }

  confirmarYEntrar() {
    if (!this.loteriaPendiente) {
      this.cerrarModal();
      return;
    }
    const tipo = this.loteriaPendiente;
    this.guardarAjustes();
    this.modalConfigAbierto = false;
    this.loteriaPendiente = null;

    this.router.navigate(['/loteria', tipo], {
      queryParams: {
        modo: this.modo,
        intervalo: this.intervaloMs,
        regla: this.regla
      }
    });
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent) {
    if (this.modalConfigAbierto && event.code === 'Escape') {
      this.cerrarModal();
    }
  }
}

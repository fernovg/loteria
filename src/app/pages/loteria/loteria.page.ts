import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButton,
  IonButtons
} from '@ionic/angular/standalone';
import { CartasService, InfoRegla } from 'src/app/core/services/cartas.service';
import { Carta, ConfigLoteria, ModoJuego, ReglaPartida, TipoLoteria } from 'src/app/core/models/carta.model';

@Component({
  selector: 'app-loteria',
  templateUrl: './loteria.page.html',
  styleUrls: ['./loteria.page.scss'],
  standalone: true,
  imports: [IonButton, IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, IonButtons]
})
export class LoteriaPage implements OnInit, OnDestroy {

  tipoLoteria: TipoLoteria = 'dia-de-muertos';
  config?: ConfigLoteria;
  cartasBase: Carta[] = [];
  cartas: Carta[] = [];
  cartaActual?: Carta;
  cartasCantadas: Carta[] = [];
  indiceActual = 0;

  intervalo: ReturnType<typeof setInterval> | null = null;
  jugando = false;
  pausado = false;
  juegoTerminado = false;
  iniciando = false;

  private partidaId = 0;
  private audioContext: AudioContext | null = null;
  private audio: HTMLAudioElement = new Audio();
  private audioEfecto: HTMLAudioElement | null = null;
  private pausoAutomaticoPorValidacion = false;

  modo: ModoJuego = 'automatico';
  intervaloMs = 3000;
  regla: ReglaPartida = 'llena';
  infoRegla?: InfoRegla;

  validacionAbierta = false;
  filtroValidacion = '';

  constructor(
    private route: ActivatedRoute,
    private cartasService: CartasService,
    private router: Router
  ) {}

  async ngOnInit() {
    this.aplicarAjustes();

    const param = this.route.snapshot.paramMap.get('tipo') as TipoLoteria | null;
    this.tipoLoteria = param === 'navidena' ? 'navidena' : 'dia-de-muertos';

    try {
      this.config = await this.cartasService.cargarLoteria(this.tipoLoteria);
      this.cartasBase = this.config.cartas ?? [];
    } catch (err) {
      console.error('Error cargando configuración de lotería:', err);
      this.cartasBase = [];
    }

    this.resetear();
  }

  ionViewWillEnter() {
    this.aplicarAjustes();
  }

  ngOnDestroy() {
    this.partidaId++;
    this.iniciando = false;
    this.limpiarIntervalo();
    this.detenerAudios();
  }

  private aplicarAjustes() {
    const queryModo = this.route.snapshot.queryParamMap.get('modo');
    const queryIntervalo = Number(this.route.snapshot.queryParamMap.get('intervalo'));
    const queryRegla = this.route.snapshot.queryParamMap.get('regla') as ReglaPartida | null;
    const ajustes = this.cartasService.getAjustes();

    if (queryModo === 'manual' || queryModo === 'automatico') {
      this.modo = queryModo;
    } else {
      this.modo = ajustes.modo === 'manual' ? 'manual' : 'automatico';
    }

    const msBase = Number.isFinite(queryIntervalo) && queryIntervalo > 0 ? queryIntervalo : ajustes.intervaloMs;
    this.intervaloMs = Math.min(5000, Math.max(2500, msBase));

    const reglasValidas: ReglaPartida[] = [
      'llena',
      'cuatro-esquinas',
      'centro',
      'diagonal',
      'vertical-horizontal',
      'x'
    ];
    const reglaElegida = queryRegla && reglasValidas.includes(queryRegla) ? queryRegla : ajustes.regla;
    this.regla = reglaElegida;
    this.infoRegla = this.cartasService.getInfoRegla(reglaElegida);
  }

  private limpiarIntervalo() {
    if (this.intervalo !== null) {
      clearInterval(this.intervalo);
      this.intervalo = null;
    }
  }

  private detenerAudios() {
    this.audio.pause();
    this.audio.currentTime = 0;

    if (this.audioEfecto) {
      this.audioEfecto.pause();
      this.audioEfecto.currentTime = 0;
      this.audioEfecto = null;
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  resetear() {
    this.limpiarIntervalo();
    this.cartas = this.cartasService.barajear(this.cartasBase);
    this.cartasCantadas = [];
    this.indiceActual = 0;
    this.cartaActual = undefined;
    this.jugando = false;
    this.pausado = false;
    this.iniciando = false;
    this.pausoAutomaticoPorValidacion = false;
  }

  desbloquearAudio() {
    try {
      if (!this.audioContext) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.audioContext = new AudioCtx();
          const buffer = this.audioContext.createBuffer(1, 1, 22050);
          const source = this.audioContext.createBufferSource();
          source.buffer = buffer;
          source.connect(this.audioContext.destination);
          source.start(0);
        }
      } else if (this.audioContext.state === 'suspended') {
        this.audioContext.resume().catch(() => {});
      }

      const srcBienvenida = this.config?.audios?.bienvenida || 'assets/audios/bienvenida.mp3';
      this.audio.src = srcBienvenida;
      this.audio.muted = true;
      this.audio.load();
      this.audio.play()
        .then(() => {
          this.audio.pause();
          this.audio.currentTime = 0;
          this.audio.muted = false;
        })
        .catch(() => {
          this.audio.muted = false;
        });
    } catch {
      this.audio.muted = false;
    }
  }

  async iniciarJuego() {
    if (this.iniciando || !this.cartasBase.length) {
      return;
    }

    // Reanudar si estaba pausado
    if (this.jugando && this.pausado) {
      this.pausado = false;
      this.pausoAutomaticoPorValidacion = false;
      if (this.modo === 'automatico') {
        this.reanudarIntervalo();
      }
      return;
    }

    if (this.jugando) {
      return;
    }

    this.desbloquearAudio();

    const idActual = ++this.partidaId;
    this.resetear();
    this.juegoTerminado = false;
    this.jugando = true;
    this.pausado = false;
    this.iniciando = true;

    await this.reproducirBienvenida(idActual);

    this.iniciando = false;

    if (idActual !== this.partidaId || !this.jugando) {
      return;
    }

    this.mostrarCarta();

    if (this.modo === 'automatico' && this.jugando && !this.pausado) {
      this.reanudarIntervalo();
    } else {
      this.limpiarIntervalo();
    }
  }

  reanudarIntervalo() {
    this.limpiarIntervalo();
    if (this.modo !== 'automatico') {
      return;
    }

    this.intervalo = setInterval(() => {
      if (this.modo === 'automatico' && this.jugando && !this.pausado) {
        this.mostrarCarta();
      }
    }, this.intervaloMs);
  }

  mostrarCarta() {
    if (this.indiceActual < this.cartas.length) {
      this.cartaActual = this.cartas[this.indiceActual];
      this.cartasCantadas.unshift(this.cartaActual);
      this.reproducirAudio(this.cartaActual.audio);
      this.indiceActual++;
    } else {
      this.terminarJuego();
    }
  }

  reproducirAudio(src?: string) {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    if (!src) {
      if (this.cartaActual && 'speechSynthesis' in window) {
        const utter = new SpeechSynthesisUtterance(this.cartaActual.nombre);
        utter.lang = 'es-MX';
        window.speechSynthesis.speak(utter);
      }
      return;
    }

    this.audio.muted = false;
    this.audio.pause();
    this.audio.src = src;
    this.audio.currentTime = 0;
    this.audio.load();

    this.audio.play().catch(err => {
      console.warn('Error reproduciendo audio:', err);
    });
  }

  pausarJuego() {
    if (this.jugando && !this.pausado) {
      this.limpiarIntervalo();
      this.pausado = true;
      this.audio.pause();
    }
  }

  terminarJuego() {
    this.partidaId++;
    this.iniciando = false;
    this.limpiarIntervalo();
    this.jugando = false;
    this.pausado = false;
    this.pausoAutomaticoPorValidacion = false;
    this.juegoTerminado = true;
    this.detenerAudios();

    const srcCierre = this.config?.audios?.cierre || 'assets/audios/cierre.mp3';
    this.audioEfecto = new Audio(srcCierre);
    this.audioEfecto.play().catch(err => {
      console.warn('Error reproduciendo audio de cierre:', err);
    });
  }

  reiniciarJuego() {
    this.resetear();
    this.juegoTerminado = false;
    this.iniciarJuego();
  }

  reproducirBienvenida(idActual: number): Promise<void> {
    const srcBienvenida = this.config?.audios?.bienvenida || 'assets/audios/bienvenida.mp3';

    return new Promise((resolve) => {
      let resuelto = false;
      const finalizar = () => {
        if (!resuelto) {
          resuelto = true;
          clearInterval(watcher);
          clearTimeout(limiteSeguridad);
          resolve();
        }
      };

      const audioBienvenida = new Audio(srcBienvenida);
      this.audioEfecto = audioBienvenida;

      audioBienvenida.onended = finalizar;
      audioBienvenida.onerror = finalizar;

      audioBienvenida.play().catch(() => {
        finalizar();
      });

      const limiteSeguridad = setTimeout(finalizar, 8000);

      const watcher = setInterval(() => {
        if (idActual !== this.partidaId || !this.jugando) {
          audioBienvenida.pause();
          finalizar();
        }
      }, 100);
    });
  }

  volverABienvenida() {
    this.partidaId++;
    this.iniciando = false;
    this.juegoTerminado = false;
    this.resetear();
    this.detenerAudios();
    this.router.navigate(['/bienvenida']);
  }

  repetirCarta() {
    if (!this.cartaActual || this.juegoTerminado) {
      return;
    }
    this.reproducirAudio(this.cartaActual.audio);
  }

  siguienteCartaManual() {
    if (!this.cartas.length || this.juegoTerminado || this.iniciando) {
      return;
    }

    this.limpiarIntervalo();

    if (!this.jugando) {
      this.desbloquearAudio();
      this.resetear();
      this.juegoTerminado = false;
      this.jugando = true;
      this.pausado = false;
    }

    this.mostrarCarta();
  }

  abrirValidacion() {
    this.filtroValidacion = '';
    this.validacionAbierta = true;

    if (this.modo === 'automatico' && this.jugando && !this.pausado) {
      this.pausoAutomaticoPorValidacion = true;
      this.pausarJuego();
    }
  }

  cerrarValidacion() {
    this.validacionAbierta = false;

    if (this.pausoAutomaticoPorValidacion && this.jugando && this.pausado) {
      this.pausoAutomaticoPorValidacion = false;
      this.pausado = false;
      if (this.modo === 'automatico') {
        this.reanudarIntervalo();
      }
    }
  }

  get resultadosValidacion() {
    const termino = this.filtroValidacion.trim().toLowerCase();
    const base = termino
      ? this.cartasBase.filter(c => c.nombre.toLowerCase().includes(termino))
      : this.cartasBase;

    return base.map(carta => {
      const idxHistorial = this.cartasCantadas.findIndex(c => c.id === carta.id);
      return {
        carta,
        cantada: idxHistorial !== -1,
        ordenReciente: idxHistorial !== -1 ? idxHistorial + 1 : null
      };
    });
  }

  @HostListener('window:keydown', ['$event'])
  manejarTeclado(event: KeyboardEvent) {
    if (this.validacionAbierta && event.code === 'Escape') {
      this.cerrarValidacion();
      return;
    }

    if (this.modo !== 'manual' || this.juegoTerminado || this.iniciando || this.validacionAbierta) {
      return;
    }

    if (event.code === 'ArrowRight' || event.code === 'Space') {
      const tag = (event.target as HTMLElement)?.tagName;
      if (tag !== 'BUTTON' && tag !== 'ION-BUTTON' && tag !== 'INPUT') {
        event.preventDefault();
        this.siguienteCartaManual();
      }
    }
  }

    // Índices de un cartón de 4x4 (0 a 15) para la mini guía visual de la regla
  readonly patronIndices: number[] = Array.from({ length: 16 }, (_, idx) => idx);

  esCasillaActivaRegla(indice: number): boolean {
    const fila = Math.floor(indice / 4);
    const col = indice % 4;

    switch (this.regla) {
      case 'llena':
        return true;
      case 'cuatro-esquinas':
        return (fila === 0 || fila === 3) && (col === 0 || col === 3);
      case 'centro':
        return (fila === 1 || fila === 2) && (col === 1 || col === 2);
      case 'diagonal':
        return fila === col;
      case 'vertical-horizontal':
        // Muestra una fila horizontal y una columna vertical de ejemplo
        return fila === 1 || col === 2;
      case 'x':
        return fila === col || fila + col === 3;
      default:
        return true;
    }
  }

}

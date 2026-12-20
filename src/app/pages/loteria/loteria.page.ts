import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonButton, IonButtons, IonIcon } from '@ionic/angular/standalone';
import { CartasService } from 'src/app/core/services/cartas.service';
import { Carta, ConfigLoteria, TipoLoteria } from 'src/app/core/models/carta.model';
import { Router } from '@angular/router';

@Component({
  selector: 'app-loteria',
  templateUrl: './loteria.page.html',
  styleUrls: ['./loteria.page.scss'],
  standalone: true,
  imports: [IonIcon, IonButton, IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, IonButtons]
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

  constructor(
    private route: ActivatedRoute,
    private cartasService: CartasService,
    private router: Router
  ) {}

  async ngOnInit() {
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

  ngOnDestroy() {
    this.partidaId++;
    this.iniciando = false;
    this.limpiarIntervalo();
    this.detenerAudios();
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
      this.reanudarIntervalo();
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

    // Si el usuario detuvo o cambió de vista mientras sonaba la bienvenida, no arrancar
    if (idActual !== this.partidaId || !this.jugando) {
      return;
    }

    this.mostrarCarta();
    if (this.jugando && !this.pausado) {
      this.reanudarIntervalo();
    }
  }

  reanudarIntervalo() {
    this.limpiarIntervalo();
    this.intervalo = setInterval(() => {
      if (this.jugando && !this.pausado) {
        this.mostrarCarta();
      }
    }, 2500);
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

      // Si el usuario cancela o sale mientras suena, resolver para no colgar la promesa
      const watcher = setInterval(() => {
        if (idActual !== this.partidaId || !this.jugando) {
          clearInterval(watcher);
          audioBienvenida.pause();
          finalizar();
        }
      }, 100);

      audioBienvenida.addEventListener('ended', () => clearInterval(watcher), { once: true });
      audioBienvenida.addEventListener('error', () => clearInterval(watcher), { once: true });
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

}

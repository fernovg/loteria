// src/app/core/models/carta.model.ts
export interface Carta {
  id: number;
  nombre: string;
  imagen: string;
  audio?: string;
}

export type TipoLoteria = 'dia-de-muertos' | 'navidena';
export type ModoJuego = 'automatico' | 'manual';
export type ReglaPartida = 'llena' | 'cuatro-esquinas' | 'centro' | 'diagonal' | 'vertical-horizontal' | 'x';

export interface AjustesJuego {
  modo: ModoJuego;
  intervaloMs: number;
  regla: ReglaPartida;
}

export interface ConfigLoteria {
  id: TipoLoteria;
  titulo: string;
  audios?: {
    bienvenida?: string;
    cierre?: string;
  };
  cartas: Carta[];
}

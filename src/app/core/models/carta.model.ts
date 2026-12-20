export interface Carta {
  id: number;
  nombre: string;
  imagen: string;
  audio?: string;
}

export type TipoLoteria = 'dia-de-muertos' | 'navidena';

export interface ConfigLoteria {
  id: TipoLoteria;
  titulo: string;
  audios?: {
    bienvenida?: string;
    cierre?: string;
  };
  cartas: Carta[];
}

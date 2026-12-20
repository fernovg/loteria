import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AjustesJuego, Carta, ConfigLoteria, ReglaPartida, TipoLoteria } from '../models/carta.model';

export interface InfoRegla {
  id: ReglaPartida;
  nombre: string;
  descripcion: string;
}

@Injectable({
  providedIn: 'root'
})
export class CartasService {
  private readonly rutas: Record<TipoLoteria, string> = {
    'dia-de-muertos': 'assets/data/dia-de-muertos.json',
    'navidena': 'assets/data/navidena.json'
  };

  readonly reglasDisponibles: InfoRegla[] = [
    {
      id: 'llena',
      nombre: 'Lotería llena',
      descripcion: 'Gana quien llene todas las casillas de su cartón.'
    },
    {
      id: 'cuatro-esquinas',
      nombre: '4 esquinas',
      descripcion: 'Gana quien marque las cuatro cartas de las esquinas.'
    },
    {
      id: 'centro',
      nombre: 'Centro',
      descripcion: 'Gana quien marque las casillas centrales del cartón.'
    },
    {
      id: 'diagonal',
      nombre: 'Diagonal',
      descripcion: 'Gana quien complete una línea diagonal de esquina a esquina.'
    },
    {
      id: 'vertical-horizontal',
      nombre: 'Vertical / Horizontal',
      descripcion: 'Gana quien complete una fila horizontal o columna vertical.'
    },
    {
      id: 'x',
      nombre: 'X',
      descripcion: 'Gana quien marque ambas diagonales formando una X en el cartón.'
    }
  ];


  private ajustes: AjustesJuego = {
    modo: 'automatico',
    intervaloMs: 3000,
    regla: 'llena'
  };

  constructor(private http: HttpClient) {}

  setAjustes(ajustes: Partial<AjustesJuego>) {
    this.ajustes = {
      ...this.ajustes,
      ...ajustes
    };
  }

  getAjustes(): AjustesJuego {
    return { ...this.ajustes };
  }

  getInfoRegla(regla: ReglaPartida): InfoRegla {
    return this.reglasDisponibles.find(r => r.id === regla) ?? this.reglasDisponibles[0];
  }

  async cargarLoteria(tipo: TipoLoteria): Promise<ConfigLoteria> {
    const ruta = this.rutas[tipo];
    return await firstValueFrom(this.http.get<ConfigLoteria>(ruta));
  }

  barajear(cartas: Carta[]): Carta[] {
    const copia = [...cartas];
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  }
}

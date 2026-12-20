import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Carta, ConfigLoteria, TipoLoteria } from '../models/carta.model';

@Injectable({
  providedIn: 'root'
})
export class CartasService {
  private readonly rutas: Record<TipoLoteria, string> = {
    'dia-de-muertos': 'assets/data/dia-de-muertos.json',
    'navidena': 'assets/data/navidena.json'
  };

  constructor(private http: HttpClient) {}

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

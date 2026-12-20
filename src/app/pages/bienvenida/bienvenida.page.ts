import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  IonContent, IonHeader, IonTitle, IonToolbar,
  IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonCardSubtitle } from '@ionic/angular/standalone';
import { TipoLoteria } from 'src/app/core/models/carta.model';

@Component({
  selector: 'app-bienvenida',
  templateUrl: './bienvenida.page.html',
  styleUrls: ['./bienvenida.page.scss'],
  standalone: true,
  imports: [IonCardSubtitle, 
    CommonModule, IonContent, IonHeader, IonTitle, IonToolbar,
    IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton
  ]
})
export class BienvenidaPage {
  constructor(private router: Router) {}

  seleccionarLoteria(tipo: TipoLoteria) {
    this.router.navigate(['/loteria', tipo]);
  }
}

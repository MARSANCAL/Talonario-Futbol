import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  IonContent, IonGrid, IonRow, IonCol,
  IonButton, IonImg, IonCard
} from '@ionic/angular/standalone';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  standalone: true,
  imports: [
    CommonModule,
    IonCard, IonImg, IonContent,
    IonGrid, IonRow, IonCol, IonButton,
  ],
})
export class HomePage {

  constructor(private router: Router) {}

  ir(ruta: string) {
    this.router.navigate([ruta], {
      queryParams: {
        origen: 'cajera',
        accion: 'crear'
      }
    });
  }

  iniciarSesion() {
    this.router.navigate(['/login']);

  
  }
}
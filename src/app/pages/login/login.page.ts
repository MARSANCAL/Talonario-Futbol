import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { 
  IonContent, IonInput, IonGrid, IonRow, 
  IonCol, IonButton, IonImg, IonCard, IonText, IonIcon
} from '@ionic/angular/standalone';
import {
  arrowBackOutline
} from 'ionicons/icons';
import { addIcons } from 'ionicons';


@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonCard, IonText, IonInput,
    IonImg, IonContent, IonGrid,
    IonRow, IonCol, IonButton, IonIcon
  ],
})
export class LoginPage {

  form: any;
  errorMessage: string = '';
  private readonly CLAVE_CORRECTA = 'clave1230';

  constructor(private fb: FormBuilder, private router: Router) {

    addIcons({ arrowBackOutline });

    this.form = this.fb.group({
      password: ['', Validators.required]
    });
  }

  ingresar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const claveIngresada = this.form.get('password')?.value;

    if (claveIngresada === this.CLAVE_CORRECTA) {
      localStorage.setItem('sesion_activa', 'true');  // guardamos sesión
      this.errorMessage = '';
      this.router.navigate(['/configuraciones']);
    } else {
      this.errorMessage = 'Contraseña incorrecta. Intente nuevamente.';
      this.form.get('password')?.reset();  // limpia el campo
    }
  }

  volver() {
    this.router.navigate(['/home']);
  }
}
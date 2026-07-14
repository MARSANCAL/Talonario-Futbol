import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
  AbstractControl,
  ValidationErrors,
  ValidatorFn
} from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import {
  IonContent, IonCard, IonCardContent,
  IonGrid, IonRow, IonCol, IonInput, IonTextarea,
  IonButton, IonIcon, IonText,
  AlertController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { arrowBackOutline, exitOutline } from 'ionicons/icons';
import { DataService } from '../../services/data';
import { Temporada } from '../../models/temporada.model';

@Component({
  selector: 'app-temporadas',
  templateUrl: './temporadas.page.html',
  styleUrls: ['./temporadas.page.scss'],
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    IonContent, IonCard, IonCardContent,
    IonGrid, IonRow, IonCol, IonInput, IonTextarea,
    IonButton, IonIcon, IonText
  ]
})
export class TemporadasPage implements OnInit {

  form!: FormGroup;
  guardando = false;
  modoEditar = false;
  idEditando = '';
  valoresOriginales: any = null;
  temporadasCache: Temporada[] = [];
  temporadaCruzadaInfo: Temporada | null = null;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private dataService: DataService,
    private alertCtrl: AlertController
  ) {
    addIcons({ arrowBackOutline, exitOutline });
  }

  async ngOnInit() {
    this.form = this.fb.group({
      Nombre: ['', Validators.required],
      fechaInicio: ['', Validators.required],
      FechaTermino: ['', Validators.required],
      observaciones: ['']
    });

    this.form.get('fechaInicio')?.addValidators(this.fechaInicioDesdeHoyValidator());

    this.form.addValidators([
      this.fechaTerminoMinimoUnDiaValidator('fechaInicio', 'FechaTermino'),
      this.temporadaNoSeCruzaValidator('fechaInicio', 'FechaTermino')
    ]);

    this.form.get('fechaInicio')?.valueChanges.subscribe(() => {
      this.form.get('FechaTermino')?.updateValueAndValidity({ emitEvent: false });
      this.form.updateValueAndValidity({ emitEvent: false });
    });

    this.form.get('FechaTermino')?.valueChanges.subscribe(() => {
      this.form.updateValueAndValidity({ emitEvent: false });
    });

    this.temporadasCache = await this.dataService.getTemporadas();

    this.form.get('fechaInicio')?.updateValueAndValidity({ emitEvent: false });
    this.form.get('FechaTermino')?.updateValueAndValidity({ emitEvent: false });
    this.form.updateValueAndValidity({ emitEvent: false });

    const id = this.route.snapshot.queryParamMap.get('id');
    const modo = this.route.snapshot.queryParamMap.get('modo');

    if (id && modo === 'editar') {
      this.modoEditar = true;
      this.idEditando = id;

      const registro = this.temporadasCache.find(t => t.id === id);

      if (registro) {
        this.valoresOriginales = { ...registro };
        this.form.patchValue({
          Nombre: registro.nombre,
          fechaInicio: registro.fechaInicio,
          FechaTermino: registro.fechaTermino,
          observaciones: registro.observaciones ?? ''
        });

        this.form.updateValueAndValidity({ emitEvent: false });
      }
    }
  }

  private normalizarFecha(fecha: string): Date | null {
    if (!fecha) return null;

    const partes = fecha.split('-');
    if (partes.length !== 3) return null;

    const anio = Number(partes[0]);
    const mes = Number(partes[1]);
    const dia = Number(partes[2]);

    if (!anio || !mes || !dia) return null;

    const fechaLocal = new Date(anio, mes - 1, dia);
    fechaLocal.setHours(0, 0, 0, 0);

    return fechaLocal;
  }

  fechaInicioDesdeHoyValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const fecha = control.value;
      if (!fecha) return null;

      const fechaIngresada = this.normalizarFecha(fecha);
      if (!fechaIngresada) return null;

      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);

      return fechaIngresada >= hoy ? null : { fechaInicioMenorHoy: true };
    };
  }

  fechaTerminoMinimoUnDiaValidator(inicioKey: string, terminoKey: string): ValidatorFn {
    return (group: AbstractControl): ValidationErrors | null => {
      const fechaInicio = group.get(inicioKey)?.value;
      const fechaTermino = group.get(terminoKey)?.value;

      if (!fechaInicio || !fechaTermino) return null;

      const inicio = this.normalizarFecha(fechaInicio);
      const termino = this.normalizarFecha(fechaTermino);

      if (!inicio || !termino) return null;

      const minimoTermino = new Date(inicio);
      minimoTermino.setDate(minimoTermino.getDate() + 1);

      return termino >= minimoTermino ? null : { fechaTerminoInvalida: true };
    };
  }
      
 temporadaNoSeCruzaValidator(inicioKey: string, terminoKey: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const fechaInicio = group.get(inicioKey)?.value;
    const fechaTermino = group.get(terminoKey)?.value;

    if (!fechaInicio) {
      this.temporadaCruzadaInfo = null;
      return null;
    }

    const inicioNueva = this.normalizarFecha(fechaInicio);
    const terminoNueva = fechaTermino ? this.normalizarFecha(fechaTermino) : null;

    if (!inicioNueva) {
      this.temporadaCruzadaInfo = null;
      return null;
    }

    const temporadasComparar = this.temporadasCache.filter(t => t.id !== this.idEditando);

    const temporadaCruzada = temporadasComparar.find(temp => {
      const inicioExistente = this.normalizarFecha(temp.fechaInicio);
      const terminoExistente = this.normalizarFecha(temp.fechaTermino);

      if (!inicioExistente || !terminoExistente) return false;

      // Caso 1: solo se ha elegido fecha de inicio
      if (!terminoNueva) {
        return inicioNueva >= inicioExistente && inicioNueva <= terminoExistente;
      }

      // Caso 2: ya hay inicio y término, validar cruce completo
      return inicioNueva <= terminoExistente && terminoNueva >= inicioExistente;
    });

    this.temporadaCruzadaInfo = temporadaCruzada ?? null;

    return temporadaCruzada ? { temporadaCruzada: true } : null;
  };
}


  async guardar() {
    this.form.markAllAsTouched();
    this.form.updateValueAndValidity();

    if (this.form.invalid) {
      return;
    }

    const alert = await this.alertCtrl.create({
      header: this.modoEditar ? 'Confirmar edición' : 'Confirmar Temporada',
      message: this.modoEditar
        ? '¿Deseas guardar los cambios realizados?'
        : '¿Confirmas el registro de la temporada?',
      cssClass: 'alert-personalizado',
      buttons: [
        { text: 'Cerrar', role: 'cancel' },
        { text: 'Aceptar', handler: () => this.ejecutarGuardado() }
      ]
    });

    await alert.present();
  }

  private async ejecutarGuardado() {
    this.guardando = true;

    try {
      this.form.markAllAsTouched();
      this.form.updateValueAndValidity();

      if (this.form.invalid) {
        return;
      }

      const actual = this.form.getRawValue();

      if (this.modoEditar) {
        const original = this.valoresOriginales;

        const huboCambios =
          String(actual.Nombre) !== String(original.nombre) ||
          String(actual.fechaInicio) !== String(original.fechaInicio) ||
          String(actual.FechaTermino) !== String(original.fechaTermino) ||
          String(actual.observaciones ?? '') !== String(original.observaciones ?? '');

        if (!huboCambios) {
          localStorage.setItem('historial_mensaje', 'Sin cambios. Los datos se mantienen igual.');
          localStorage.setItem('historial_mensaje_color', 'warning');
        } else {
          const actualizado: Temporada = {
            ...original,
            id: this.idEditando,
            nombre: actual.Nombre,
            fechaInicio: actual.fechaInicio,
            fechaTermino: actual.FechaTermino,
            observaciones: actual.observaciones ?? ''
          };

          await this.dataService.actualizarTemporada(actualizado);
          localStorage.setItem('historial_mensaje', '✅ Temporada actualizada correctamente.');
          localStorage.setItem('historial_mensaje_color', 'success');
        }
      } else {
        const nuevo: Temporada = {
          id: this.dataService.generarId(),
          correlativo: await this.dataService.generarCorrelativoTemporada(),
          nombre: actual.Nombre,
          fechaInicio: actual.fechaInicio,
          fechaTermino: actual.FechaTermino,
          observaciones: actual.observaciones ?? ''
        };

        await this.dataService.guardarTemporada(nuevo);
        localStorage.setItem('historial_mensaje', '✅ Temporada registrada correctamente.');
        localStorage.setItem('historial_mensaje_color', 'success');
      }

      this.router.navigate(['/historial-partidos']);
    } catch (error) {
      console.error('Error al guardar temporada:', error);
    } finally {
      this.guardando = false;
    }
  }

  volver() {
    this.router.navigate(['/configuraciones']);
  }
}
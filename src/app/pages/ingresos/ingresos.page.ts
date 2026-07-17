import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import {
  IonContent, IonCard, IonCardContent,
  IonGrid, IonRow, IonCol, IonInput, IonTextarea, IonSelect,
  IonSelectOption, IonButton, IonIcon, IonText, AlertController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { arrowBackOutline, enterOutline } from 'ionicons/icons';
import { DataService } from '../../services/data';
import { Ingreso } from '../../models/ingreso.model';
import { Club } from '../../models/club.model';

@Component({
  selector: 'app-ingresos',
  templateUrl: './ingresos.page.html',
  styleUrls: ['./ingresos.page.scss'],
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    IonContent, IonCard, IonCardContent,
    IonGrid, IonRow, IonCol, IonInput, IonTextarea,
    IonSelect, IonSelectOption, IonButton, IonIcon, IonText
  ]
})
export class IngresosPage implements OnInit {
  selectOpts = {
    cssClass: 'alert-personalizado',
    header: 'Selecciona una opción',
  };

  form!: FormGroup;
  guardando = false;
  modoEditar = false;
  idEditando = '';
  valoresOriginales: Ingreso | null = null;

  clubes: Club[] = [];
  divisiones: string[] = [];
  subdivisionesFiltradas: string[] = [];
  conceptos: string[] = [];
  formatosPago: string[] = [];
  estados: string[] = [];

  esperandoConfirmacion = false;

  origen: 'cajera' | 'admin' = 'cajera';

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private dataService: DataService,
    private alertController: AlertController
  ) {
    addIcons({ arrowBackOutline, enterOutline });
  }

  ngOnInit() {
    
    this.clubes = this.dataService.clubes;
    this.divisiones = this.dataService.divisiones;
    this.conceptos = this.dataService.conceptosIngreso;
    this.formatosPago = this.dataService.formatosPago;
    this.estados = this.dataService.estadosIngreso;

    this.form = this.fb.group({
      club: ['', Validators.required],
      division: ['', Validators.required],
      subdivision: ['', Validators.required],
      concepto: ['', Validators.required],
      formatoPago: ['', Validators.required],
      estado: ['', Validators.required],
      monto: ['', [Validators.required, Validators.min(1)]],
      responsable: ['', Validators.required],
      fechaCreacion: [{ value: this.dataService.getFechaHoy(), disabled: true }],
      fechaLimite: [{ value: this.dataService.getFechaLimite(), disabled: true }],
      observaciones: ['']
    });

    this.form.get('division')?.valueChanges.subscribe((division: string) => {
      this.subdivisionesFiltradas = this.dataService.getSubdivisionesPorDivision(division);
      this.form.get('subdivision')?.setValue('', { emitEvent: false });
    });
  }

  async ionViewWillEnter() {
  const id = this.route.snapshot.queryParamMap.get('id');
  const modo = this.route.snapshot.queryParamMap.get('modo');
  const origen = this.route.snapshot.queryParamMap.get('origen');

  this.origen = origen === 'admin' ? 'admin' : 'cajera';

  if (id && modo === 'editar') {
    this.modoEditar = true;
    this.idEditando = id;

    const ingresos = await this.dataService.getIngresos();
    const registro = ingresos.find(i => i.id === id);

    if (registro) {
      this.valoresOriginales = { ...registro };
      this.subdivisionesFiltradas =
        this.dataService.getSubdivisionesPorDivision(registro.division);

      this.form.patchValue({
        club: registro.club,
        division: registro.division,
        subdivision: registro.subdivision,
        concepto: registro.concepto,
        formatoPago: registro.formatoPago,
        estado: registro.estado,
        monto: registro.monto,
        responsable: registro.responsable,
        fechaCreacion: registro.fechaCreacion,
        fechaLimite: registro.fechaLimite,
        observaciones: registro.observaciones ?? ''
      }, { emitEvent: false });
    }
  } else {
    this.resetFormularioNuevo();
  }
}
  resetFormularioNuevo() {
    this.modoEditar = false;
    this.idEditando = '';
    this.valoresOriginales = null;
    this.subdivisionesFiltradas = [];
    this.guardando = false;
    this.esperandoConfirmacion = false;

    this.form.reset({
      club: '',
      division: '',
      subdivision: '',
      concepto: '',
      formatoPago: '',
      estado: '',
      monto: '',
      responsable: '',
      fechaCreacion: this.dataService.getFechaHoy(),
      fechaLimite: this.dataService.getFechaLimite(),
      observaciones: ''
    }, { emitEvent: false });

    this.form.markAsPristine();
    this.form.markAsUntouched();
  }

  async guardar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.esperandoConfirmacion || this.guardando) return;
    this.esperandoConfirmacion = true;

    const alert = await this.alertController.create({
      header: this.modoEditar ? 'Confirmar edición' : 'Confirmar registro',
      message: this.modoEditar
        ? '¿Deseas guardar los cambios realizados?'
        : '¿Confirmas el registro del ingreso?',
      cssClass: 'alert-personalizado',
      buttons: [
        {
          text: 'Cerrar',
          role: 'cancel',
          handler: () => {
            this.esperandoConfirmacion = false;
          }
        },
        {
          text: 'Aceptar',
          handler: () => this.ejecutarGuardado()
        }
      ]
    });

    await alert.present();
  }

  private async ejecutarGuardado() {
    if (this.guardando) return;
    this.guardando = true;

    try {
      const actual = this.form.getRawValue();

      const clubExiste = this.clubes.some(c => c.nombre === actual.club);
      const divisionExiste = this.divisiones.some(d => String(d) === String(actual.division));
      const subdivisionExiste = this.dataService
        .getSubdivisionesPorDivision(actual.division)
        .some(s => String(s) === String(actual.subdivision));
      const conceptoExiste = this.conceptos.some(c => String(c) === String(actual.concepto));
      const formatoPagoExiste = this.formatosPago.some(f => String(f) === String(actual.formatoPago));
      const estadoExiste = this.estados.some(e => String(e) === String(actual.estado));

      if (!clubExiste) {
        console.error('El club seleccionado no existe');
        return;
      }

      if (!divisionExiste) {
        console.error('La división seleccionada no existe');
        return;
      }

      if (!subdivisionExiste) {
        console.error('La subdivisión no corresponde a la división seleccionada');
        return;
      }

      if (!conceptoExiste) {
        console.error('El concepto seleccionado no existe');
        return;
      }

      if (!formatoPagoExiste) {
        console.error('El formato de pago seleccionado no existe');
        return;
      }

      if (!estadoExiste) {
        console.error('El estado seleccionado no existe');
        return;
      }

      if (this.modoEditar && this.valoresOriginales) {
        const original = this.valoresOriginales;

        const huboCambios = Object.keys(actual).some(
          key => String(actual[key as keyof typeof actual]) !== String(original[key as keyof Ingreso])
        );

        if (!huboCambios) {
          localStorage.setItem('historial_mensaje', 'Sin cambios. Los datos se mantienen igual.');
          localStorage.setItem('historial_mensaje_color', 'warning');
        } else {
          const actualizado: Ingreso = {
            ...original,
            ...actual,
            id: this.idEditando
          };

          await this.dataService.actualizarIngreso(actualizado);
          localStorage.setItem('historial_mensaje', '✅ Ingreso actualizado correctamente.');
          localStorage.setItem('historial_mensaje_color', 'success');
        }
      } else {
        const nuevo: Ingreso = {
          id: this.dataService.generarId(),
          correlativo: await this.dataService.generarCorrelativoIngreso(),
          club: actual.club,
          division: actual.division,
          subdivision: actual.subdivision,
          concepto: actual.concepto,
          formatoPago: actual.formatoPago,
          estado: actual.estado,
          monto: actual.monto,
          responsable: actual.responsable,
          fechaCreacion: this.dataService.getFechaHoy(),
          fechaLimite: this.dataService.getFechaLimite(),
          observaciones: actual.observaciones ?? ''
        };

        await this.dataService.guardarIngreso(nuevo);
        localStorage.setItem('historial_mensaje', '✅ Ingreso registrado correctamente.');
        localStorage.setItem('historial_mensaje_color', 'success');
      }

      this.resetFormularioNuevo();
      if (this.origen === 'admin') {
        this.router.navigate(['/historial-admin']);
      } else {
        this.router.navigate(['/historial']);
      }
    } catch (e) {
      console.error('Error al guardar:', e);
    } finally {
      this.guardando = false;
      this.esperandoConfirmacion = false;
    }
  }

  getLogoClub(nombre: string): string {
    return this.dataService.getLogoClub(nombre);
  }

  volver() {
  if (this.origen === 'admin') {
    this.router.navigate(['/configuraciones']);
  } else {
    this.router.navigate(['/home']);
  }
}
}
import { Component, OnInit, OnDestroy } from '@angular/core';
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
import { Subscription } from 'rxjs';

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
export class IngresosPage implements OnInit, OnDestroy {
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
  divisionesFiltradas: string[] = [];
  subdivisionesFiltradas: string[] = [];
  conceptos: string[] = [];
  formatosPago: string[] = [];
  estados: string[] = [];

  logosClubes: Record<string, string> = {};

  esperandoConfirmacion = false;
  origen: 'cajera' | 'admin' = 'cajera';

  private routeSub?: Subscription;
  private clubSub?: Subscription;
  private divisionSub?: Subscription;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private dataService: DataService,
    private alertController: AlertController
  ) {
    addIcons({ arrowBackOutline, enterOutline });
  }

  async ngOnInit() {
    this.conceptos = this.dataService.conceptosIngreso;
    this.formatosPago = this.dataService.formatosPago;
    this.estados = this.dataService.estadosIngreso;

    this.clubes = await this.dataService.getClubes();
    console.log('clubes cargados en ingresos', this.clubes);

    this.logosClubes = {};
    for (const club of this.clubes) {
      this.logosClubes[club.nombre] = club.logo || 'assets/img/clubs/default.png';
    }

    this.form = this.fb.group({
      club: ['', Validators.required],
      division: ['', Validators.required],
      subdivision: [[], Validators.required],
      concepto: ['', Validators.required],
      formatoPago: ['', Validators.required],
      estado: ['', Validators.required],
      monto: ['', [Validators.required, Validators.min(1)]],
      responsable: ['', Validators.required],
      fechaCreacion: [{ value: this.dataService.getFechaHoy(), disabled: true }],
      fechaLimite: [{ value: this.dataService.getFechaLimite(), disabled: true }],
      observaciones: ['']
    });

    this.clubSub = this.form.get('club')?.valueChanges.subscribe(async (club: string) => {
      this.divisionesFiltradas = await this.dataService.getDivisionesPorClub(club);
      console.log('club seleccionado', club);
      console.log('divisiones encontradas', this.divisionesFiltradas);
      this.subdivisionesFiltradas = [];

      this.form.patchValue({
        division: '',
        subdivision: ''
      }, { emitEvent: false });
    });

    this.divisionSub = this.form.get('division')?.valueChanges.subscribe(async (division: string) => {
      const club = this.form.get('club')?.value;

      if (!club || !division) {
        this.subdivisionesFiltradas = [];
        this.form.get('subdivision')?.setValue('', { emitEvent: false });
        return;
      }

      this.subdivisionesFiltradas =
        await this.dataService.getSubdivisionesPorClubYDivision(club, division);

      const subdivisionActual = this.form.get('subdivision')?.value;
      const subdivisionValida = this.subdivisionesFiltradas.includes(subdivisionActual);

      if (!subdivisionValida) {
        this.form.get('subdivision')?.setValue('', { emitEvent: false });
      }
    });

    this.routeSub = this.route.queryParamMap.subscribe(async params => {
      const id = params.get('id');
      const modo = params.get('modo');
      const origen = params.get('origen');

      this.origen = origen === 'admin' ? 'admin' : 'cajera';

      if (id && modo === 'editar') {
        await this.cargarModoEdicion(id);
      } else {
        this.resetFormularioNuevo();
      }
    });
  }

  ngOnDestroy() {
    this.routeSub?.unsubscribe();
    this.clubSub?.unsubscribe();
    this.divisionSub?.unsubscribe();
  }

  private async cargarModoEdicion(id: string) {
    this.modoEditar = true;
    this.idEditando = id;
    this.guardando = false;
    this.esperandoConfirmacion = false;

    const ingresos = await this.dataService.getIngresos();
    const registro = ingresos.find(i => i.id === id);

    if (!registro) {
      console.error('No se encontró el ingreso a editar');
      return;
    }

    this.valoresOriginales = { ...registro };

    this.divisionesFiltradas =
      await this.dataService.getDivisionesPorClub(registro.club);

    this.subdivisionesFiltradas =
      await this.dataService.getSubdivisionesPorClubYDivision(
        registro.club,
        registro.division
      );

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

    this.form.markAsPristine();
    this.form.markAsUntouched();
  }

  resetFormularioNuevo() {
    this.modoEditar = false;
    this.idEditando = '';
    this.valoresOriginales = null;
    this.divisionesFiltradas = [];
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
      const divisionExiste = await this.dataService.clubTieneDivision(
        actual.club,
        actual.division
      );
      const subdivisionExiste = await this.dataService.clubTieneSubdivision(
        actual.club,
        actual.division,
        actual.subdivision
      );
      const conceptoExiste = this.conceptos.some(c => String(c) === String(actual.concepto));
      const formatoPagoExiste = this.formatosPago.some(f => String(f) === String(actual.formatoPago));
      const estadoExiste = this.estados.some(e => String(e) === String(actual.estado));

      if (!clubExiste) {
        console.error('El club seleccionado no existe');
        return;
      }

      if (!divisionExiste) {
        console.error('La división seleccionada no existe para el club');
        return;
      }

      if (!subdivisionExiste) {
        console.error('La subdivisión no corresponde al club y división seleccionados');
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

      const destino = this.origen === 'admin' ? '/historial-admin' : '/historial';
      this.router.navigate([destino]);
    } catch (e) {
      console.error('Error al guardar:', e);
    } finally {
      this.guardando = false;
      this.esperandoConfirmacion = false;
    }
  }

  getLogoClub(nombre: string): string {
    return this.logosClubes[nombre] || 'assets/img/clubs/default.png';
  }

  volver() {
    if (this.origen === 'admin') {
      this.router.navigate(['/historial-admin']);
    } else {
      this.router.navigate(['/home']);
    }
  }
}
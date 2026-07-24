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
  IonButton, IonIcon, IonText, IonSelect, IonSelectOption,
  AlertController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { arrowBackOutline, saveOutline } from 'ionicons/icons';
import { DataService } from '../../services/data';
import { Partido } from '../../models/partido.model';
import { Temporada } from '../../models/temporada.model';
import { Club } from '../../models/club.model';

function normalizarFecha(valor: any): Date | null {
  if (!valor) return null;

  if (valor instanceof Date) {
    return isNaN(valor.getTime()) ? null : valor;
  }

  if (typeof valor === 'string') {
    const texto = valor.trim();

    if (texto.includes('/')) {
      const [d, m, a] = texto.split('/');
      const fecha = new Date(Number(a), Number(m) - 1, Number(d));
      return isNaN(fecha.getTime()) ? null : fecha;
    }

    if (texto.includes('-')) {
      const [a, m, d] = texto.split('-');
      const fecha = new Date(Number(a), Number(m) - 1, Number(d));
      return isNaN(fecha.getTime()) ? null : fecha;
    }

    const fecha = new Date(texto);
    return isNaN(fecha.getTime()) ? null : fecha;
  }

  return null;
}

export function equiposDistintosValidator(localKey: string, visitanteKey: string): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const local = control.get(localKey)?.value;
    const visitante = control.get(visitanteKey)?.value;

    if (!local || !visitante) {
      return null;
    }

    return String(local) === String(visitante)
      ? { equiposIguales: true }
      : null;
  };
}

export function fechaDentroTemporadaValidator(
  getTemporadas: () => Temporada[]
): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const temporadaId = control.get('temporadaId')?.value;
    const fechaPartido = control.get('fecha')?.value;

    if (!temporadaId || !fechaPartido) {
      return null;
    }

    const temporada = getTemporadas().find(
      t => String(t.id) === String(temporadaId)
    );

    if (!temporada) {
      return null;
    }

    const fecha = normalizarFecha(fechaPartido);
    const inicio = normalizarFecha(temporada.fechaInicio);
    const termino = normalizarFecha(temporada.fechaTermino);

    if (!fecha || !inicio || !termino) {
      return null;
    }

    fecha.setHours(0, 0, 0, 0);
    inicio.setHours(0, 0, 0, 0);
    termino.setHours(0, 0, 0, 0);

    if (fecha < inicio || fecha > termino) {
      return { fechaFueraTemporada: true };
    }

    return null;
  };
}

@Component({
  selector: 'app-partidos',
  templateUrl: './partidos.page.html',
  styleUrls: ['./partidos.page.scss'],
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    IonContent, IonCard, IonCardContent,
    IonGrid, IonRow, IonCol, IonInput, IonTextarea,
    IonButton, IonIcon, IonText, IonSelect, IonSelectOption
  ]
})
export class PartidosPage implements OnInit {
  form!: FormGroup;
  guardando = false;
  modoEditar = false;
  idEditando = '';
  valoresOriginales: Partido | null = null;

  temporadas: Temporada[] = [];
  clubes: Club[] = [];
  divisionesFiltradas: string[] = [];
  subdivisionesFiltradas: string[] = [];

  selectOpts = {
    cssClass: 'alert-personalizado',
    header: 'Seleccionar opción'
  };

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private dataService: DataService,
    private alertCtrl: AlertController
  ) {
    addIcons({ arrowBackOutline, saveOutline });
  }

  async ngOnInit() {
    this.form = this.fb.group({
      temporadaId: [null, Validators.required],
      division: ['', Validators.required],
      subdivision: ['', Validators.required],
      equipoLocal: ['', Validators.required],
      equipoVisitante: ['', Validators.required],
      fecha: ['', Validators.required],
      hora: ['', Validators.required],
      observaciones: ['']
    }, {
      validators: [
        equiposDistintosValidator('equipoLocal', 'equipoVisitante'),
        fechaDentroTemporadaValidator(() => this.temporadas)
      ]
    });

    this.temporadas = await this.dataService.getTemporadas();
    this.clubes = await this.dataService.getClubes();

    this.form.get('equipoLocal')?.valueChanges.subscribe(async (club: string) => {
      this.divisionesFiltradas = await this.dataService.getDivisionesPorClub(club);
      this.subdivisionesFiltradas = [];

      this.form.patchValue({
        division: '',
        subdivision: ''
      }, { emitEvent: false });

      this.form.updateValueAndValidity();
    });

    this.form.get('division')?.valueChanges.subscribe(async (division: string) => {
      const club = this.form.get('equipoLocal')?.value;

      if (!club || !division) {
        this.subdivisionesFiltradas = [];
        this.form.get('subdivision')?.setValue('', { emitEvent: false });
        this.form.updateValueAndValidity();
        return;
      }

      this.subdivisionesFiltradas =
        await this.dataService.getSubdivisionesPorClubYDivision(club, division);

      const subdivisionActual = this.form.get('subdivision')?.value;
      const subdivisionValida = this.subdivisionesFiltradas.includes(subdivisionActual);

      if (!subdivisionValida) {
        this.form.get('subdivision')?.setValue('', { emitEvent: false });
      }

      this.form.updateValueAndValidity();
    });

    this.form.get('temporadaId')?.valueChanges.subscribe(() => {
      this.form.updateValueAndValidity();
    });

    this.form.get('fecha')?.valueChanges.subscribe(() => {
      this.form.updateValueAndValidity();
    });

    const id = this.route.snapshot.queryParamMap.get('id');
    const modo = this.route.snapshot.queryParamMap.get('modo');

    if (id && modo === 'editar') {
      this.modoEditar = true;
      this.idEditando = id;

      const partidos = await this.dataService.getPartidos();
      const registro = partidos.find(p => p.id === id);

      if (registro) {
        this.valoresOriginales = { ...registro };

        this.divisionesFiltradas =
          await this.dataService.getDivisionesPorClub(registro.equipoLocal);

        this.subdivisionesFiltradas =
          await this.dataService.getSubdivisionesPorClubYDivision(
            registro.equipoLocal,
            registro.division
          );

        this.form.patchValue({
          temporadaId: registro.temporadaId,
          division: registro.division,
          subdivision: registro.subdivision,
          equipoLocal: registro.equipoLocal,
          equipoVisitante: registro.equipoVisitante,
          fecha: this.normalizarFechaInput(registro.fecha),
          hora: registro.hora,
          observaciones: registro.observaciones ?? ''
        }, { emitEvent: false });

        this.form.updateValueAndValidity();
      }
    }
  }

  controlInvalido(nombre: string): boolean {
    const control = this.form.get(nombre);
    return !!(control && control.touched && control.invalid);
  }

  normalizarFechaInput(fecha: string): string {
    if (!fecha) return '';

    if (fecha.includes('/')) {
      const [d, m, a] = fecha.split('/');
      return `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }

    return fecha;
  }

  formatearFechaGuardar(fecha: string): string {
    if (!fecha) return '';

    if (fecha.includes('-')) {
      const [a, m, d] = fecha.split('-');
      return `${d}/${m}/${a}`;
    }

    return fecha;
  }

  obtenerTemporadaSeleccionada(): Temporada | null {
    const temporadaId = this.form.get('temporadaId')?.value;

    if (!temporadaId) return null;

    return this.temporadas.find(
      t => String(t.id) === String(temporadaId)
    ) ?? null;
  }

  async guardar() {
    if (
      this.temporadas.length === 0 ||
      this.clubes.length === 0
    ) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.form.updateValueAndValidity();
      return;
    }

    const alert = await this.alertCtrl.create({
      header: this.modoEditar ? 'Confirmar edición' : 'Confirmar partido',
      message: this.modoEditar
        ? '¿Deseas guardar los cambios realizados?'
        : '¿Confirmas el registro del partido?',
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
      const actual = this.form.getRawValue();
      const fechaFormateada = this.formatearFechaGuardar(actual.fecha);

      const temporadaSeleccionada = this.temporadas.find(
        t => String(t.id) === String(actual.temporadaId)
      );

      const temporadaExiste = !!temporadaSeleccionada;

      const divisionExiste = await this.dataService.clubTieneDivision(
        actual.equipoLocal,
        actual.division
      );

      const subdivisionExiste = await this.dataService.clubTieneSubdivision(
        actual.equipoLocal,
        actual.division,
        actual.subdivision
      );

      const clubLocalExiste = this.clubes.some(
        c => c.nombre === String(actual.equipoLocal)
      );

      const clubVisitanteExiste = this.clubes.some(
        c => c.nombre === String(actual.equipoVisitante)
      );

      if (!temporadaExiste) {
        console.error('La temporada seleccionada no existe');
        return;
      }

      if (!divisionExiste) {
        console.error('La división seleccionada no existe para el club local');
        return;
      }

      if (!subdivisionExiste) {
        console.error('La subdivisión no corresponde a la división seleccionada para el club local');
        return;
      }

      if (!clubLocalExiste || !clubVisitanteExiste) {
        console.error('Uno o ambos clubes seleccionados no existen');
        return;
      }

      if (String(actual.equipoLocal) === String(actual.equipoVisitante)) {
        console.error('El equipo local y visitante no pueden ser iguales');
        return;
      }

      const fechaPartido = normalizarFecha(fechaFormateada);
      const fechaInicio = normalizarFecha(temporadaSeleccionada!.fechaInicio);
      const fechaTermino = normalizarFecha(temporadaSeleccionada!.fechaTermino);

      if (!fechaPartido || !fechaInicio || !fechaTermino) {
        console.error('No fue posible validar el rango de fechas de la temporada');
        return;
      }

      fechaPartido.setHours(0, 0, 0, 0);
      fechaInicio.setHours(0, 0, 0, 0);
      fechaTermino.setHours(0, 0, 0, 0);

      if (this.form.hasError('fechaFueraTemporada')) {
        this.form.markAllAsTouched();
        console.error('La fecha del partido está fuera del rango de la temporada');
        return;
      }

      if (this.modoEditar && this.valoresOriginales) {
        const original = this.valoresOriginales;

        const huboCambios =
          String(actual.temporadaId) !== String(original.temporadaId) ||
          String(actual.division) !== String(original.division) ||
          String(actual.subdivision) !== String(original.subdivision) ||
          String(actual.equipoLocal) !== String(original.equipoLocal) ||
          String(actual.equipoVisitante) !== String(original.equipoVisitante) ||
          String(fechaFormateada) !== String(original.fecha) ||
          String(actual.hora) !== String(original.hora) ||
          String(actual.observaciones ?? '') !== String(original.observaciones ?? '');

        if (!huboCambios) {
          localStorage.setItem('historial_mensaje', 'Sin cambios. Los datos se mantienen igual.');
          localStorage.setItem('historial_mensaje_color', 'warning');
        } else {
          const actualizado: Partido = {
            ...original,
            id: this.idEditando,
            correlativo: original.correlativo,
            temporadaId: actual.temporadaId,
            division: actual.division,
            subdivision: actual.subdivision,
            equipoLocal: actual.equipoLocal,
            equipoVisitante: actual.equipoVisitante,
            fecha: fechaFormateada,
            hora: actual.hora,
            observaciones: actual.observaciones ?? ''
          };

          await this.dataService.actualizarPartido(actualizado);
          localStorage.setItem('historial_mensaje', '✅ Partido actualizado correctamente.');
          localStorage.setItem('historial_mensaje_color', 'success');
        }
      } else {
        const nuevo: Partido = {
          id: this.dataService.generarId(),
          correlativo: await this.dataService.generarCorrelativoPartido(),
          temporadaId: actual.temporadaId,
          division: actual.division,
          subdivision: actual.subdivision,
          equipoLocal: actual.equipoLocal,
          equipoVisitante: actual.equipoVisitante,
          fecha: fechaFormateada,
          hora: actual.hora,
          observaciones: actual.observaciones ?? ''
        };

        await this.dataService.guardarPartido(nuevo);
        localStorage.setItem('historial_mensaje', '✅ Partido registrado correctamente.');
        localStorage.setItem('historial_mensaje_color', 'success');
      }

      this.router.navigate(['/configuraciones']);
    } catch (error) {
      console.error('Error al guardar partido:', error);
    } finally {
      this.guardando = false;
    }
  }

  volver() {
    this.router.navigate(['/configuraciones']);
  }
}
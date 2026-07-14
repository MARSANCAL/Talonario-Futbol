import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import {
  IonContent, IonCard, IonCardContent,
  IonGrid, IonRow, IonCol, IonInput, IonTextarea, IonSelect,
  IonSelectOption, IonButton, IonIcon, IonText,
  AlertController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { arrowBackOutline, exitOutline } from 'ionicons/icons';
import { DataService } from '../../services/data';  // ✅ corregido
import { Egreso } from '../../models/egreso.model';

@Component({
  selector: 'app-egresos',
  templateUrl: './egresos.page.html',
  styleUrls: ['./egresos.page.scss'],
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    IonContent, IonCard, IonCardContent,
    IonGrid, IonRow, IonCol, IonInput, IonTextarea,
    IonSelect, IonSelectOption, IonButton, IonIcon, IonText
  ]
})
export class EgresosPage implements OnInit {
selectOpts = {
  cssClass: 'alert-personalizado',  // ← usa tu clase ya funcionando
  header: 'Selecciona una opción',};

  form!: FormGroup;
  guardando        = false;
  modoEditar       = false;
  idEditando       = '';
  valoresOriginales: any = null;

  categorias:   string[] = [];
  formatosPago: string[] = [];
  comprobantes: string[] = [];
  estados:      string[] = [];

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
    this.categorias   = this.dataService.categoriasEgreso;
    this.formatosPago = this.dataService.formatosPago;
    this.comprobantes = this.dataService.comprobantes;
    this.estados      = this.dataService.estadosEgreso;

    this.form = this.fb.group({
      categoria:       ['', Validators.required],
      formatoPago:     ['', Validators.required],
      tipoComprobante: ['', Validators.required],
      estado:          ['', Validators.required],
      total:           ['', [Validators.required, Validators.min(1)]],
      responsable:     ['', Validators.required],
      fechaCreacion:   [{ value: this.dataService.getFechaHoy(), disabled: true }],
      observaciones:   ['']
    });

    const id   = this.route.snapshot.queryParamMap.get('id');
    const modo = this.route.snapshot.queryParamMap.get('modo');

    if (id && modo === 'editar') {
      this.modoEditar = true;
      this.idEditando = id;

      const egresos  = await this.dataService.getEgresos();
      const registro = egresos.find(e => e.id === id);

      if (registro) {
        this.valoresOriginales = { ...registro };
        this.form.patchValue(registro);
      }
    }
  }

  async guardar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const alert = await this.alertCtrl.create({
      header:   this.modoEditar ? 'Confirmar edición' : 'Confirmar egreso',
      message:  this.modoEditar
        ? '¿Deseas guardar los cambios realizados?'
        : '¿Confirmas el registro del egreso?',
      cssClass: 'alert-personalizado',   // ✅ estilo verde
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
      if (this.modoEditar) {
        const actual      = { ...this.form.getRawValue() };
        const original    = this.valoresOriginales;
        const huboCambios = Object.keys(actual).some(
          key => String(actual[key]) !== String(original[key])
        );

        if (!huboCambios) {
          localStorage.setItem('historial_mensaje', 'Sin cambios. Los datos se mantienen igual.');
          localStorage.setItem('historial_mensaje_color', 'warning');
        } else {
          const actualizado: Egreso = { ...original, ...actual, id: this.idEditando };
          await this.dataService.actualizarEgreso(actualizado);
          localStorage.setItem('historial_mensaje', '✅ Egreso actualizado correctamente.');
          localStorage.setItem('historial_mensaje_color', 'success');
        }

      } else {
        const nuevo: Egreso = {
          id:              this.dataService.generarId(),
          correlativo:   await this.dataService.generarCorrelativoEgreso(),
          categoria:       this.form.value.categoria,
          formatoPago:     this.form.value.formatoPago,
          tipoComprobante: this.form.value.tipoComprobante,
          estado:          this.form.value.estado,
          total:           this.form.value.total,
          responsable:     this.form.value.responsable,
          fechaCreacion:   this.dataService.getFechaHoy(),
          observaciones:   this.form.value.observaciones ?? ''
        };
        await this.dataService.guardarEgreso(nuevo);
        localStorage.setItem('historial_mensaje', '✅ Egreso registrado correctamente.');
        localStorage.setItem('historial_mensaje_color', 'success');
      }

      this.router.navigate(['/historial']);

    } catch (e) {
      console.error('Error al guardar egreso:', e);
    } finally {
      this.guardando = false;
    }
  }

  volver() {
    this.router.navigate(['/home']);
  }
}
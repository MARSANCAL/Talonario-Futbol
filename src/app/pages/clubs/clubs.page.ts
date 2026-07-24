import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormsModule, ReactiveFormsModule,
  FormBuilder, FormGroup, Validators
} from '@angular/forms';
import {
  IonContent,
  IonButton,
  IonIcon,
  IonCard,
  IonGrid,
  IonRow,
  IonCol,
  IonCardContent,
  AlertController,
  IonText,
  IonAccordion,
  IonAccordionGroup,
  IonItem,
  IonSelect,
  IonSelectOption
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { addIcons } from 'ionicons';
import {
  arrowBackOutline,
  saveOutline,
  createOutline,
  trashOutline,
  shieldOutline,
  imageOutline,
  chevronDownOutline 
} from 'ionicons/icons';
import { DataService } from '../../services/data';
import { Club, ClubDivision } from '../../models/club.model';

type DivisionCatalogo = {
  nombre: string;
  subdivisiones: string[];
};

type ClubCatalogo = {
  nombre: string;
  logo: string;
};

@Component({
  selector: 'app-clubs',
  templateUrl: './clubs.page.html',
  styleUrls: ['./clubs.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    IonContent,
    IonButton,
    IonIcon,
    IonCard,
    IonGrid,
    IonRow,
    IonCol,
    IonCardContent,
    IonText,
    IonAccordion,
    IonAccordionGroup,
    IonItem,
    IonSelect,
    IonSelectOption
  ]
})
export class ClubsPage implements OnInit {
  selectOpts = {
  cssClass: 'alert-personalizado',  // ← usa tu clase ya funcionando
  header: 'Selecciona una opción',};

  form!: FormGroup;

  clubes: Club[] = [];
  clubesCatalogo: ClubCatalogo[] = [];

  modoEditar = false;
  guardando = false;
  idEditando = '';

  mensaje = '';
  mensajeColor = 'success';

  logoDefault = 'assets/img/clubs/default.png';
  previewLogo = '';

  catalogoDivisiones: DivisionCatalogo[] = [];

  seleccionSubdivisiones: Record<string, string[]> = {
    Adulto: [],
    Cadetes: []
  };

  constructor(
    private router: Router,
    private fb: FormBuilder,
    private dataService: DataService,
    private alertCtrl: AlertController
  ) {
    addIcons({
      arrowBackOutline,
      saveOutline,
      createOutline,
      trashOutline,
      shieldOutline,
      imageOutline,
      chevronDownOutline 
    });
  }

  async ngOnInit() {
    this.form = this.fb.group({
      nombre: ['', Validators.required],
      logo: ['']
    });

    this.catalogoDivisiones = this.dataService.getCatalogoDivisionesConSubdivisiones();
    this.clubesCatalogo = this.dataService.getClubesCatalogo();
    this.previewLogo = '';

    await this.cargarClubes();
    this.mostrarMensajeNavegacion();
  }

  async ionViewWillEnter() {
    await this.cargarClubes();
    this.mostrarMensajeNavegacion();
  }

  async cargarClubes() {
    const data = await this.dataService.getClubes();
    this.clubes = (data || []).map((club: Club) => ({
      ...club,
      logo: club.logo || '',
      activo: typeof club.activo === 'boolean' ? club.activo : true,
      divisiones: Array.isArray(club.divisiones) ? club.divisiones : []
    }));
  }

  controlInvalido(nombre: string): boolean {
    const control = this.form.get(nombre);
    return !!(control && control.touched && control.invalid);
  }

  onClubCatalogoChange(event: Event) {
    const nombreSeleccionado = String((event.target as HTMLSelectElement).value || '').trim();
    const logo = nombreSeleccionado
      ? this.dataService.getLogoCatalogoPorNombre(nombreSeleccionado)
      : '';

    this.form.patchValue({
      nombre: nombreSeleccionado,
      logo
    });

    this.previewLogo = logo;
  }

  estaSubdivisionSeleccionada(division: string, subdivision: string): boolean {
    return this.seleccionSubdivisiones[division]?.includes(subdivision) || false;
  }

  toggleSubdivision(division: string, subdivision: string, event: Event) {
    const checked = (event.target as HTMLInputElement).checked;

    if (!this.seleccionSubdivisiones[division]) {
      this.seleccionSubdivisiones[division] = [];
    }

    if (checked) {
      if (!this.seleccionSubdivisiones[division].includes(subdivision)) {
        this.seleccionSubdivisiones[division].push(subdivision);
      }
    } else {
      this.seleccionSubdivisiones[division] =
        this.seleccionSubdivisiones[division].filter(s => s !== subdivision);
    }
  }

  construirDivisionesSeleccionadas(): ClubDivision[] {
    return this.catalogoDivisiones
      .map(division => ({
        nombre: division.nombre,
        subdivisiones: [...(this.seleccionSubdivisiones[division.nombre] || [])]
      }))
      .filter(division => division.subdivisiones.length > 0);
  }

  async guardarClub() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const divisionesSeleccionadas = this.construirDivisionesSeleccionadas();

    if (divisionesSeleccionadas.length === 0) {
      this.mostrarMensaje('Debes seleccionar al menos una subdivisión para el club.', 'danger');
      return;
    }

    if (this.guardando) return;
    this.guardando = true;

    try {
      const actual = this.form.getRawValue();
      const ahora = new Date().toISOString();

      const nombreNormalizado = String(actual.nombre).trim();
      const logoFinal = String(actual.logo || '');

      const nombreDuplicado = this.clubes.some((c: Club) =>
        c.nombre.trim().toLowerCase() === nombreNormalizado.toLowerCase() &&
        c.id !== this.idEditando
      );

      if (nombreDuplicado) {
        this.mostrarMensaje('Ya existe un club con ese nombre.', 'danger');
        return;
      }

      if (this.modoEditar) {
        const original = this.clubes.find((c: Club) => c.id === this.idEditando);

        if (!original) {
          this.mostrarMensaje('No se encontró el club a editar.', 'danger');
          return;
        }

        const actualizado: Club = {
          ...original,
          nombre: nombreNormalizado,
          logo: logoFinal,
          activo: original.activo,
          divisiones: divisionesSeleccionadas,
          creadoEn: original.creadoEn,
          actualizadoEn: ahora
        };

        await this.dataService.actualizarClub(actualizado);
        this.mostrarMensaje('✅ Club actualizado correctamente.', 'success');
      } else {
        const id = this.dataService.generarId();

        const nuevo: Club = {
          id,
          nombre: nombreNormalizado,
          logo: logoFinal,
          activo: true,
          divisiones: divisionesSeleccionadas,
          creadoEn: ahora,
          actualizadoEn: ahora
        };

        await this.dataService.guardarClub(nuevo);
        this.mostrarMensaje('✅ Club agregado correctamente.', 'success');
      }

      await this.cargarClubes();
      this.cancelarEdicionInterna();
    } catch (error) {
      console.error('Error al guardar club:', error);
      this.mostrarMensaje('Ocurrió un error al guardar el club.', 'danger');
    } finally {
      this.guardando = false;
    }
  }

  editarClub(club: Club) {
    this.modoEditar = true;
    this.idEditando = club.id;

    this.form.patchValue({
      nombre: club.nombre || '',
      logo: club.logo || ''
    });

    this.previewLogo = club.logo || '';

    this.seleccionSubdivisiones = {
      Adulto: [],
      Cadetes: []
    };

    for (const division of club.divisiones || []) {
      this.seleccionSubdivisiones[division.nombre] = [...division.subdivisiones];
    }

    this.mostrarMensaje(`Editando club: ${club.nombre}`, 'warning');
  }

  async eliminarClub(club: Club) {
    const alert = await this.alertCtrl.create({
      header: 'Eliminar club',
      message: `¿Deseas eliminar el club ${club.nombre}? Esta acción no se puede deshacer.`,
      cssClass: 'alert-personalizado',
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: async () => {
            try {
              await this.dataService.eliminarClub(club.id);

              if (this.idEditando === club.id) {
                this.cancelarEdicionInterna();
              }

              await this.cargarClubes();
              this.mostrarMensaje('✅ Club eliminado correctamente.', 'danger');
            } catch (error) {
              console.error('Error al eliminar club:', error);
              this.mostrarMensaje('No fue posible eliminar el club.', 'danger');
            }
          }
        }
      ]
    });

    await alert.present();
  }

  cancelarEdicion() {
    this.cancelarEdicionInterna();
    this.mostrarMensaje('Edición cancelada.', 'medium');
  }

  cancelarEdicionInterna() {
    this.modoEditar = false;
    this.idEditando = '';
    this.previewLogo = '';

    this.seleccionSubdivisiones = {
      Adulto: [],
      Cadetes: []
    };

    this.form.reset({
      nombre: '',
      logo: ''
    });

    this.form.markAsPristine();
    this.form.markAsUntouched();
  }

  getResumenDivisiones(club: Club): string {
    return (club.divisiones || [])
      .map(d => `${d.nombre}: ${d.subdivisiones.join(', ')}`)
      .join(' | ');
  }

  onLogoError(event: any) {
    event.target.style.display = 'none';
    this.previewLogo = '';
  }

  mostrarMensaje(texto: string, color: string = 'success', duracion = 3000) {
    this.mensaje = texto;
    this.mensajeColor = color;

    setTimeout(() => {
      this.mensaje = '';
    }, duracion);
  }

  mostrarMensajeNavegacion() {
    const msg = localStorage.getItem('clubes_mensaje');
    const color = localStorage.getItem('clubes_mensaje_color');

    if (msg) {
      this.mensaje = msg;
      this.mensajeColor = color ?? 'success';

      localStorage.removeItem('clubes_mensaje');
      localStorage.removeItem('clubes_mensaje_color');

      setTimeout(() => {
        this.mensaje = '';
      }, 4000);
    }
  }

  volver() {
    this.router.navigate(['/configuraciones']);
  }
}
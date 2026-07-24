import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonSearchbar } from '@ionic/angular/standalone';
import {
  IonImg, IonContent, IonCard, IonCardContent,
  IonGrid, IonRow, IonCol, IonButton, IonIcon,
  IonSelect, IonSelectOption, IonText,
  AlertController, IonAccordion, IonAccordionGroup, IonItem, IonLabel
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { DataService } from '../../services/data';
import { Club } from '../../models/club.model';
import {
  arrowBackOutline, createOutline, trashOutline,
  documentOutline, refreshOutline, documentTextOutline,
  closeOutline, calendarOutline, trophyOutline, footballOutline,
  chevronUpOutline, chevronDownOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-configuraciones',
  templateUrl: './configuraciones.page.html',
  styleUrls: ['./configuraciones.page.scss'],
  standalone: true,
  imports: [
    IonImg, CommonModule, FormsModule,
    IonContent, IonCard, IonCardContent,
    IonGrid, IonRow, IonCol, IonButton, IonIcon,
    IonSearchbar, IonSelect, IonSelectOption, IonText,
    IonAccordion, IonAccordionGroup, IonItem, IonLabel
  ]
})
export class ConfiguracionesPage implements OnInit {

  terminoBusqueda = '';
  filtroDivision = 'todos';
  filtroSubdivision = 'todos';

  divisiones: string[] = [];
  subdivisiones: string[] = [];

  clubes: Club[] = [];
  logosClubes: Record<string, string> = {};

  fichaVisible = false;
  fichaItem: any = null;

  mensaje = '';
  mensajeColor = 'success';

  // Estructura original sin filtrar
  datosOriginales: {
    anio: string;
    temporadas: {
      id: string;
      nombre: string;
      datos: any;
      expandido: boolean;
      partidos: any[];
    }[];
  }[] = [];

  // Estructura filtrada que se muestra
  datosAgrupados: typeof this.datosOriginales = [];

  constructor(
    private dataService: DataService,
    private router: Router,
    private alertCtrl: AlertController
  ) {
    addIcons({
      arrowBackOutline, createOutline, trashOutline,
      documentOutline, refreshOutline, documentTextOutline,
      closeOutline, calendarOutline, trophyOutline, footballOutline,
      chevronUpOutline, chevronDownOutline
    });
  }

  async ngOnInit() {
    await this.cargarClubes();
  }

  async ionViewWillEnter() {
    await this.cargarClubes();
    await this.cargarDatos();
    this.mostrarMensajeNavegacion();
  }

  async cargarClubes() {
    this.clubes = await this.dataService.getClubes();
    this.logosClubes = {};

    for (const club of this.clubes) {
      this.logosClubes[club.nombre] = club.logo || 'assets/img/clubs/default.png';
    }
  }

  actualizarSubdivisiones() {
    if (this.filtroDivision === 'todos') {
      this.subdivisiones = [];
      this.filtroSubdivision = 'todos';
      return;
    }

    const subdivisionesSet = new Set<string>();

    for (const grupo of this.datosOriginales) {
      for (const temp of grupo.temporadas) {
        for (const partido of temp.partidos) {
          if (String(partido.division) === String(this.filtroDivision) && partido.subdivision) {
            subdivisionesSet.add(String(partido.subdivision));
          }
        }
      }
    }

    this.subdivisiones = Array.from(subdivisionesSet).sort((a, b) => a.localeCompare(b));

    if (
      this.filtroSubdivision !== 'todos' &&
      !this.subdivisiones.includes(this.filtroSubdivision)
    ) {
      this.filtroSubdivision = 'todos';
    }
  }

  onDivisionChange() {
    this.actualizarSubdivisiones();
    this.aplicarFiltros();
  }

  async cargarDatos() {
    const temporadas = await this.dataService.getTemporadas();
    const partidos = await this.dataService.getPartidos();

    const divisionesSet = new Set<string>();
    for (const p of partidos) {
      if (p.division) {
        divisionesSet.add(String(p.division));
      }
    }
    this.divisiones = Array.from(divisionesSet).sort((a, b) => a.localeCompare(b));
    this.actualizarSubdivisiones();

    const partidosPorTemporada = new Map<string, any[]>();
    for (const p of partidos) {
      const tid = String(p.temporadaId);
      if (!partidosPorTemporada.has(tid)) partidosPorTemporada.set(tid, []);
      partidosPorTemporada.get(tid)!.push(p);
    }

    const porAnio = new Map<string, any[]>();
    for (const t of temporadas) {
      const anio = this.obtenerAnio(t.fechaInicio);
      if (!porAnio.has(anio)) porAnio.set(anio, []);
      porAnio.get(anio)!.push(t);
    }

    this.datosOriginales = [...porAnio.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([anio, temps]) => ({
        anio,
        temporadas: temps.map(t => ({
          id: String(t.id),
          nombre: t.nombre,
          datos: t,
          expandido: false,
          partidos: (partidosPorTemporada.get(String(t.id)) ?? [])
            .sort((a: any, b: any) =>
              this.dataService.parsearFecha(a.fecha).getTime() -
              this.dataService.parsearFecha(b.fecha).getTime()
            )
        }))
      }));

    this.aplicarFiltros();
  }

  aplicarFiltros() {
    const termino = this.terminoBusqueda.toLowerCase().trim();
    const hayBusqueda = termino.length > 0;
    const hayFiltro =
      this.filtroDivision !== 'todos' ||
      this.filtroSubdivision !== 'todos';

    this.datosAgrupados = this.datosOriginales
      .map(grupo => {
        const temporadasFiltradas = grupo.temporadas
          .map(temp => {
            const nombreTemporada = String(temp.nombre ?? '').toLowerCase();
            const correlativoTemporada = String(temp.datos?.correlativo ?? '').toLowerCase();

            let partidosFiltrados = temp.partidos.filter(p => {
              if (this.filtroDivision !== 'todos' && p.division !== this.filtroDivision) {
                return false;
              }

              if (this.filtroSubdivision !== 'todos' && p.subdivision !== this.filtroSubdivision) {
                return false;
              }

              if (hayBusqueda) {
                return (
                  String(p.equipoLocal ?? '').toLowerCase().includes(termino) ||
                  String(p.equipoVisitante ?? '').toLowerCase().includes(termino) ||
                  String(p.correlativo ?? '').toLowerCase().includes(termino) ||
                  String(p.division ?? '').toLowerCase().includes(termino) ||
                  String(p.subdivision ?? '').toLowerCase().includes(termino) ||
                  String(p.fecha ?? '').toLowerCase().includes(termino)
                );
              }

              return true;
            });

            const coincideTemporada = hayBusqueda && (
              nombreTemporada.includes(termino) ||
              correlativoTemporada.includes(termino)
            );

            if (coincideTemporada && !hayFiltro) {
              partidosFiltrados = [...temp.partidos];
            }

            const mostrarTemporada = coincideTemporada || partidosFiltrados.length > 0;

            return {
              ...temp,
              expandido: hayBusqueda || hayFiltro,
              partidos: partidosFiltrados,
              mostrarTemporada
            };
          })
          .filter(temp => temp.mostrarTemporada);

        return {
          ...grupo,
          temporadas: temporadasFiltradas
        };
      })
      .filter(grupo => grupo.temporadas.length > 0);
  }

  getLogoClub(nombre: string): string {
    return this.logosClubes[nombre] || 'assets/img/clubs/default.png';
  }

  limpiarFiltros() {
    this.terminoBusqueda = '';
    this.filtroDivision = 'todos';
    this.filtroSubdivision = 'todos';
    this.actualizarSubdivisiones();
    this.aplicarFiltros();
  }

  buscar(evento: any) {
    this.terminoBusqueda = evento.target.value ?? '';
    this.aplicarFiltros();
  }

  toggleTemporada(temp: any) {
    temp.expandido = !temp.expandido;
  }

  obtenerAnio(fecha: string): string {
    if (!fecha) return '';
    if (fecha.includes('/')) return fecha.split('/')[2] ?? '';
    if (fecha.includes('-')) return fecha.split('-')[0] ?? '';
    return '';
  }

  // ── Helpers para evitar spread en template ────────
  verFichaTemporada(temp: any) {
    this.verFicha({ ...temp.datos, _tipo: 'Temporada' });
  }

  editarTemporada(temp: any) {
    this.editar({ ...temp.datos, _tipo: 'Temporada' });
  }

  eliminarTemporada(temp: any) {
    this.eliminar({ ...temp.datos, _tipo: 'Temporada' });
  }

  verFichaPartido(p: any, temporadaNombre: string) {
    this.verFicha({ ...p, _tipo: 'Partido', temporadaNombre });
  }

  editarPartido(p: any) {
    this.editar({ ...p, _tipo: 'Partido' });
  }

  eliminarPartido(p: any) {
    this.eliminar({ ...p, _tipo: 'Partido' });
  }

  verFicha(item: any) {
    this.fichaItem = item;
    this.fichaVisible = true;
  }

  cerrarFicha() {
    this.fichaVisible = false;
    this.fichaItem = null;
  }

  async editar(item: any) {
    const alert = await this.alertCtrl.create({
      header: 'Editar registro',
      message: `¿Deseas editar esta ${item._tipo.toLowerCase()}?`,
      cssClass: 'alert-personalizado',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Editar',
          handler: () => {
            const ruta = item._tipo === 'Temporada' ? '/temporadas' : '/partidos';
            this.router.navigate([ruta], {
              queryParams: {
                id: item.id,
                modo: 'editar',
                origen: 'admin'
              }
            });
          }
        }
      ]
    });

    await alert.present();
  }

  async eliminar(item: any) {
    const alert = await this.alertCtrl.create({
      header: 'Eliminar registro',
      message: `¿Estás seguro de eliminar esta ${item._tipo.toLowerCase()}?`,
      cssClass: 'alert-eliminar',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: async () => {
            if (item._tipo === 'Temporada') {
              const partidos = await this.dataService.getPartidos();
              const asociados = partidos.some(
                p => String(p.temporadaId) === String(item.id)
              );

              if (asociados) {
                localStorage.setItem(
                  'historial_mensaje',
                  'No puedes eliminar una temporada con partidos asociados.'
                );
                localStorage.setItem('historial_mensaje_color', 'danger');
                this.mostrarMensajeNavegacion();
                return;
              }

              await this.dataService.eliminarTemporada(item.id);
              localStorage.setItem('historial_mensaje', '✅ Temporada eliminada.');
              localStorage.setItem('historial_mensaje_color', 'success');
            } else {
              await this.dataService.eliminarPartido(item.id);
              localStorage.setItem('historial_mensaje', '✅ Partido eliminado.');
              localStorage.setItem('historial_mensaje_color', 'success');
            }

            await this.cargarDatos();
            this.mostrarMensajeNavegacion();
          }
        }
      ]
    });

    await alert.present();
  }

  cerrarSesion() {
    localStorage.removeItem('sesion_activa');
    this.router.navigate(['/home']);
  }

  ir(ruta: string) {
    this.router.navigate([ruta], {
      queryParams: {
        origen: 'admin'
      }
    });
  }

  mostrarMensajeNavegacion() {
    const msg = localStorage.getItem('historial_mensaje');
    const color = localStorage.getItem('historial_mensaje_color');

    if (msg) {
      this.mensaje = msg;
      this.mensajeColor = color ?? 'success';
      localStorage.removeItem('historial_mensaje');
      localStorage.removeItem('historial_mensaje_color');
      setTimeout(() => this.mensaje = '', 4000);
    }
  }
}
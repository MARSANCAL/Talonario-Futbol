import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonSearchbar } from '@ionic/angular/standalone';
import {
  IonContent, IonCard, IonCardContent,
  IonGrid, IonRow, IonCol, IonButton, IonIcon, IonBadge,
  IonSelect, IonSelectOption, IonText,
  AlertController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { DataService } from '../../services/data';
import {
  arrowBackOutline, timeOutline,
  documentOutline, refreshOutline,
  alertCircleOutline, filterOutline,
  warningOutline, chevronUpOutline, chevronDownOutline,
  documentTextOutline, peopleOutline, closeOutline,
  checkmarkDoneOutline, createOutline, trashOutline
} from 'ionicons/icons';
import { Club } from '../../models/club.model';

@Component({
  selector: 'app-historial-admin',
  templateUrl: './historial-admin.page.html',
  styleUrls: ['./historial-admin.page.scss'],
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    IonContent, IonCard, IonCardContent,
    IonGrid, IonRow, IonCol, IonButton, IonIcon, IonBadge,
    IonSearchbar, IonSelect, IonSelectOption, IonText
  ]
})
export class HistorialAdminPage implements OnInit {
  terminoBusqueda = '';

  fichaVisible = false;
  fichaItem: any = null;

  fichaClubVisible = false;
  fichaClub: any = null;
  fichaClubNombre = '';

  totalIngresosGlobal = 0;
  totalEgresosGlobal = 0;
  balanceGlobal = 0;

  totalFiltrado = 0;
  cantidadFiltrada = 0;
  labelFiltrado = '';
  mostrarResumen = false;

  filtroPeriodo = 'todos';
  filtroTipo = 'todos';
  filtroEstado = 'todos';
  filtroClub = 'todos';

  clubes: Club[] = [];
  logosClubes: Record<string, string> = {};

  listaCompleta: any[] = [];
  listaFiltrada: any[] = [];

  mensaje = '';
  mensajeColor = 'success';

  proximosVencer: any[] = [];
  ingresosAtrasados: any[] = [];
  bannerExpandido = false;

  constructor(
    private dataService: DataService,
    private router: Router,
    private alertCtrl: AlertController
  ) {
    addIcons({
      arrowBackOutline, timeOutline,
      documentOutline, refreshOutline,
      alertCircleOutline, filterOutline,
      warningOutline, chevronUpOutline, chevronDownOutline,
      documentTextOutline, peopleOutline, closeOutline,
      checkmarkDoneOutline, createOutline, trashOutline
    });
  }

  async ngOnInit() {
    await this.cargarClubes();
  }

  async ionViewWillEnter() {
    await this.cargarClubes();
    await this.dataService.verificarAtrasados();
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

  async cargarDatos() {
    const ingresos: any[] = (await this.dataService.getIngresos())
      .map(i => ({
        ...i,
        _tipo: 'Ingreso',
        fechaCreacion: this.dataService.formatearFecha(i.fechaCreacion),
        fechaLimite: i.fechaLimite ? this.dataService.formatearFecha(i.fechaLimite) : ''
      }));

    const egresos: any[] = (await this.dataService.getEgresos())
      .map(e => ({
        ...e,
        _tipo: 'Egreso',
        fechaCreacion: this.dataService.formatearFecha(e.fechaCreacion),
        fechaLimite: ''
      }));

    this.totalIngresosGlobal = ingresos.reduce((acc, i) => acc + Number(i.monto || 0), 0);
    this.totalEgresosGlobal = egresos.reduce((acc, e) => acc + Number(e.total || 0), 0);
    this.balanceGlobal = this.totalIngresosGlobal - this.totalEgresosGlobal;

    this.listaCompleta = [...ingresos, ...egresos]
      .sort((a, b) =>
        this.parsearFecha(b.fechaCreacion).getTime() - this.parsearFecha(a.fechaCreacion).getTime()
      );

    this.calcularProximosVencer(ingresos);
    this.aplicarFiltros();
  }

  parsearFecha(fecha: any): Date {
    return this.dataService.parsearFecha(fecha);
  }

  formatearFecha(fecha: any): string {
    return this.dataService.formatearFecha(fecha);
  }

  buscar(evento: any) {
    this.terminoBusqueda = evento.target.value?.toLowerCase().trim() ?? '';
    this.aplicarFiltros();
  }

  verFicha(item: any) {
    this.fichaItem = item;
    this.fichaVisible = true;
  }

  cerrarFicha() {
    this.fichaVisible = false;
    this.fichaItem = null;
  }

  verFichaClub(item: any) {
    if (item._tipo !== 'Ingreso') return;

    const club = item.club;
    const ingresos = this.listaCompleta.filter(
      i => i._tipo === 'Ingreso' && i.club === club
    );

    const total = ingresos.reduce((acc, i) => acc + Number(i.monto || 0), 0);
    const pagado = ingresos
      .filter(i => i.estado === 'Pagado')
      .reduce((acc, i) => acc + Number(i.monto || 0), 0);
    const porPagar = ingresos
      .filter(i => i.estado === 'Por Pagar')
      .reduce((acc, i) => acc + Number(i.monto || 0), 0);
    const atrasado = ingresos
      .filter(i => i.estado === 'Atrasado')
      .reduce((acc, i) => acc + Number(i.monto || 0), 0);

    this.fichaClub = {
      total,
      pagado,
      porPagar,
      atrasado,
      ultimos: ingresos.slice(0, 5)
    };

    this.fichaClubNombre = club;
    this.fichaClubVisible = true;
  }

  cerrarFichaClub() {
    this.fichaClubVisible = false;
    this.fichaClub = null;
  }

  calcularProximosVencer(ingresos: any[]) {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    this.proximosVencer = ingresos.filter(i => {
      if (i.estado !== 'Por Pagar') return false;
      const limite = this.parsearFecha(i.fechaLimite);
      limite.setHours(0, 0, 0, 0);
      const diff = (limite.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24);
      return diff >= 0 && diff <= 3;
    });

    this.ingresosAtrasados = ingresos.filter(i => i.estado === 'Atrasado');
  }

  aplicarFiltros() {
    let lista = [...this.listaCompleta];
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    if (this.filtroPeriodo !== 'todos') {
      lista = lista.filter(item => {
        const fecha = this.parsearFecha(item.fechaCreacion);
        fecha.setHours(0, 0, 0, 0);

        if (this.filtroPeriodo === 'hoy') {
          return fecha.getTime() === hoy.getTime();
        } else if (this.filtroPeriodo === 'semana') {
          const hace7 = new Date(hoy);
          hace7.setDate(hoy.getDate() - 7);
          return fecha >= hace7;
        } else if (this.filtroPeriodo === 'mes') {
          return fecha.getMonth() === hoy.getMonth() &&
                 fecha.getFullYear() === hoy.getFullYear();
        } else if (this.filtroPeriodo === 'anio') {
          return fecha.getFullYear() === hoy.getFullYear();
        }
        return true;
      });
    }

    if (this.filtroTipo !== 'todos') {
      lista = lista.filter(item => item._tipo === this.filtroTipo);
    }

    if (this.filtroEstado !== 'todos') {
      lista = lista.filter(item => item.estado === this.filtroEstado);
    }

    if (this.filtroClub !== 'todos') {
      lista = lista.filter(item =>
        item._tipo === 'Ingreso' && item.club === this.filtroClub
      );
    }

    if (this.terminoBusqueda) {
      const termino = this.terminoBusqueda.toLowerCase();

      lista = lista.filter(item =>
        item.correlativo?.toLowerCase().includes(termino) ||
        item.id?.toLowerCase().includes(termino) ||
        item._tipo?.toLowerCase().includes(termino) ||
        item.estado?.toLowerCase().includes(termino) ||
        item.club?.toLowerCase().includes(termino) ||
        item.subdivision?.toLowerCase().includes(termino) ||
        item.division?.toLowerCase().includes(termino) ||
        item.concepto?.toLowerCase().includes(termino) ||
        item.tipoComprobante?.toLowerCase().includes(termino)
      );
    }

    this.listaFiltrada = lista;
    this.calcularResumenFiltrado();
  }

  calcularResumenFiltrado() {
    const hayFiltroActivo =
      this.filtroClub !== 'todos' ||
      this.filtroEstado !== 'todos' ||
      this.filtroTipo !== 'todos' ||
      this.filtroPeriodo !== 'todos' ||
      this.terminoBusqueda !== '';

    if (!hayFiltroActivo) {
      this.mostrarResumen = false;
      return;
    }

    this.mostrarResumen = true;
    this.cantidadFiltrada = this.listaFiltrada.length;
    this.totalFiltrado = this.listaFiltrada.reduce((acc, item) => {
      return acc + Number(item.monto || item.total || 0);
    }, 0);

    const partes: string[] = [];

    if (this.terminoBusqueda) partes.push(`Búsqueda: ${this.terminoBusqueda}`);
    if (this.filtroClub !== 'todos') partes.push(`Club: ${this.filtroClub}`);
    if (this.filtroTipo !== 'todos') partes.push(this.filtroTipo === 'Ingreso' ? 'Ingresos' : 'Egresos');
    if (this.filtroEstado !== 'todos') partes.push(`Estado: ${this.filtroEstado}`);

    if (this.filtroPeriodo !== 'todos') {
      const labels: Record<string, string> = {
        hoy: 'Hoy',
        semana: 'Última semana',
        mes: 'Este mes',
        anio: 'Este año'
      };
      partes.push(labels[this.filtroPeriodo] ?? this.filtroPeriodo);
    }

    this.labelFiltrado = partes.join(' · ');
  }

  limpiarFiltros() {
    this.terminoBusqueda = '';
    this.filtroPeriodo = 'todos';
    this.filtroTipo = 'todos';
    this.filtroEstado = 'todos';
    this.filtroClub = 'todos';
    this.aplicarFiltros();
  }

  onTipoChange() {
    if (this.filtroTipo === 'Egreso') {
      this.filtroClub = 'todos';
    }
    this.aplicarFiltros();
  }

  colorEstado(estado: string): string {
    switch (estado) {
      case 'Pagado': return 'success';
      case 'Por Pagar': return 'warning';
      case 'Atrasado': return 'danger';
      default: return 'medium';
    }
  }

  async pagar(item: any) {
    const alert = await this.alertCtrl.create({
      header: 'Confirmar pago',
      message: `¿Deseas marcar como pagado el registro ${item.correlativo}?`,
      cssClass: 'alert-personalizado',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Confirmar',
          handler: async () => {
            const actualizado = {
              ...item,
              estado: 'Pagado'
            };

            if (item._tipo === 'Ingreso') {
              await this.dataService.actualizarIngreso(actualizado);
            } else {
              await this.dataService.actualizarEgreso(actualizado);
            }

            this.fichaVisible = false;
            this.fichaItem = null;

            this.mensaje = `${item.correlativo} marcado como Pagado`;
            this.mensajeColor = 'success';

            await this.cargarDatos();

            setTimeout(() => {
              this.mensaje = '';
            }, 3000);
          }
        }
      ]
    });

    await alert.present();
  }

  editar(item: any) {
    this.fichaVisible = false;
    this.fichaItem = null;

    const ruta = item._tipo === 'Ingreso' ? '/ingresos' : '/egresos';

    this.router.navigate([ruta], {
      queryParams: {
        id: item.id,
        modo: 'editar',
        origen: 'admin'
      }
    });
  }

  async eliminar(item: any) {
    const alert = await this.alertCtrl.create({
      header: 'Eliminar registro',
      message: `¿Deseas eliminar ${item.correlativo}? Esta acción no se puede deshacer.`,
      cssClass: 'alert-personalizado',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: async () => {
            if (item._tipo === 'Ingreso') {
              await this.dataService.eliminarIngreso(item.id);
            } else {
              await this.dataService.eliminarEgreso(item.id);
            }

            this.fichaVisible = false;
            this.fichaItem = null;

            this.mensaje = `${item.correlativo} eliminado correctamente`;
            this.mensajeColor = 'danger';

            await this.cargarDatos();

            setTimeout(() => {
              this.mensaje = '';
            }, 3000);
          }
        }
      ]
    });

    await alert.present();
  }

  getLogoClub(nombre: string): string {
    return this.logosClubes[nombre] || 'assets/img/clubs/default.png';
  }

  puedePagarse(item: any): boolean {
    return item.estado === 'Por Pagar' || item.estado === 'Atrasado';
  }

  volver() {
    this.router.navigate(['/configuraciones']);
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
import { Injectable } from '@angular/core';
import { LocalStorageService } from './local-storage';
import { FirebaseService } from './firebase';
import { StorageService } from './storage';
import { Ingreso } from '../models/ingreso.model';
import { Egreso } from '../models/egreso.model';
import { Temporada } from '../models/temporada.model';
import { Partido } from '../models/partido.model';
import { Club } from '../models/club.model';

const MODO: 'local' | 'firebase' = 'firebase';

export interface ClubCatalogo {
  nombre: string;
  logo: string;
}

export interface DivisionCatalogo {
  nombre: string;
  subdivisiones: string[];
}

@Injectable({ providedIn: 'root' })
export class DataService {
  private storage: StorageService;

  readonly logoClubDefault = 'assets/img/clubs/default.png';

  readonly clubesCatalogo: ClubCatalogo[] = [
    { nombre: 'Bandera de Chile', logo: 'assets/img/clubs/logo-Bandera-de-Chile.png' },
    { nombre: 'Canal Beagle', logo: 'assets/img/clubs/logo-Canal-Beagle.png' },
    { nombre: 'Cardenal Caro', logo: 'assets/img/clubs/logo-Cardenal-Caro.png' },
    { nombre: 'Carmelo y Praga', logo: 'assets/img/clubs/logo-Carmelo-y-Praga.png' },
    { nombre: 'Centro América', logo: 'assets/img/clubs/logo-Centro-America.png' },
    { nombre: 'Cóndor', logo: 'assets/img/clubs/logo-Condor.png' },
    { nombre: 'Forestal', logo: 'assets/img/clubs/logo-Forestal.png' },
    { nombre: 'José Miguel Carrera', logo: 'assets/img/clubs/logo-Jose-Miguel-Carrera.png' },
    { nombre: 'Juventud Santa María', logo: 'assets/img/clubs/logo-Juventud-Santa-Maria.png' },
    { nombre: 'Las Colinas', logo: 'assets/img/clubs/logo-Las-Colinas.png' },
    { nombre: 'Lomas Chorrillos', logo: 'assets/img/clubs/logo-Lomas-de-Chorrillos.png' },
    { nombre: 'Monterrey', logo: 'assets/img/clubs/logo-Monterrey.png' },
    { nombre: 'René Quitral', logo: 'assets/img/clubs/logo-Rene-Quitral.png' },
    { nombre: 'Serena', logo: 'assets/img/clubs/logo-Serena.png' },
    { nombre: 'Tamarugal', logo: 'assets/img/clubs/logo-Tamarugal.png' },
    { nombre: 'Tarapacá', logo: 'assets/img/clubs/logo-Tarapaca.png' },
    { nombre: 'Villa Dulce CRAV', logo: 'assets/img/clubs/logo-Villa-Dulce.png' }
  ];

  readonly divisionesCatalogo: string[] = ['Adulto', 'Cadetes'];

  readonly subdivisionesAdulto: string[] = [
    '1º Adulto',
    '2º Adulto',
    '3º Adulto',
    'Femenino',
    'Senior',
    'Super Senior',
    'Viejos Tercios',
    'Senior+60'
  ];

  readonly subdivisionesCadetes: string[] = [
    '1º Infantil',
    '2º Infantil',
    '3º Infantil',
    '4º Infantil',
    'Juvenil'
  ];

  readonly conceptosIngreso = ['Vale Cancha', 'Multa', 'Otro'];
  readonly formatosPago = ['Efectivo', 'Cheque', 'Transferencia'];
  readonly estadosIngreso = ['Pagado', 'Por Pagar'];
  readonly categoriasEgreso = ['Insumos de oficina', 'Servicios', 'Mantenimiento', 'Otro'];
  readonly comprobantes = ['Boleta', 'Factura', 'Sin comprobante'];
  readonly estadosEgreso = ['Pagado', 'Por Pagar'];

  constructor(
    private localService: LocalStorageService,
    private firebaseService: FirebaseService
  ) {
    this.storage = MODO === 'firebase'
      ? this.firebaseService
      : this.localService;
  }

  private normalizarTexto(texto: string): string {
    return (texto || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
  }

  parsearFecha(fecha: any): Date {
    if (!fecha) return new Date(0);

    if (fecha instanceof Date) {
      return fecha;
    }

    if (typeof fecha?.toDate === 'function') {
      return fecha.toDate();
    }

    if (fecha?.seconds) {
      return new Date(fecha.seconds * 1000);
    }

    if (typeof fecha === 'string') {
      if (fecha.includes('/')) {
        const [d, m, a] = fecha.split('/');
        return new Date(Number(a), Number(m) - 1, Number(d));
      }

      if (fecha.includes('-')) {
        const [a, m, d] = fecha.split('-');
        return new Date(Number(a), Number(m) - 1, Number(d));
      }

      return new Date(fecha);
    }

    return new Date(0);
  }

  formatearFecha(fecha: any): string {
    const d = this.parsearFecha(fecha);

    if (isNaN(d.getTime())) return '';

    const dia = String(d.getDate()).padStart(2, '0');
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const anio = d.getFullYear();

    return `${dia}/${mes}/${anio}`;
  }

  generarId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
  }

  getFechaHoy(): string {
    const hoy = new Date();
    const dia = String(hoy.getDate()).padStart(2, '0');
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const anio = hoy.getFullYear();
    return `${dia}/${mes}/${anio}`;
  }

  getFechaLimite(): string {
    const hoy = new Date();
    const dia = hoy.getDay();
    const diasHastaLunes = dia === 0 ? 1 : (8 - dia) % 7 || 7;
    const diasHastaMiercoles = diasHastaLunes + 2;

    const fecha = new Date(hoy);
    fecha.setDate(hoy.getDate() + diasHastaMiercoles);

    const d = String(fecha.getDate()).padStart(2, '0');
    const m = String(fecha.getMonth() + 1).padStart(2, '0');
    const a = fecha.getFullYear();

    return `${d}/${m}/${a}`;
  }

  async generarCorrelativoIngreso(): Promise<string> {
    const lista = await this.getIngresos();
    const num = lista.length + 1;
    return `I-${String(num).padStart(3, '0')}`;
  }

  async generarCorrelativoEgreso(): Promise<string> {
    const lista = await this.getEgresos();
    const num = lista.length + 1;
    return `E-${String(num).padStart(3, '0')}`;
  }

  async generarCorrelativoTemporada(): Promise<string> {
    const lista = await this.getTemporadas();
    const num = lista.length + 1;
    return `T-${String(num).padStart(3, '0')}`;
  }

  async generarCorrelativoPartido(): Promise<string> {
    const lista = await this.getPartidos();
    const num = lista.length + 1;
    return `P-${String(num).padStart(3, '0')}`;
  }

  async verificarAtrasados(): Promise<void> {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const ingresos = await this.getIngresos();

    for (const ingreso of ingresos) {
      if (ingreso.estado === 'Pagado') continue;

      const fechaLimite = this.parsearFecha(ingreso.fechaLimite);
      fechaLimite.setHours(0, 0, 0, 0);

      if (fechaLimite < hoy && ingreso.estado !== 'Atrasado') {
        const actualizado: Ingreso = { ...ingreso, estado: 'Atrasado' };
        await this.actualizarIngreso(actualizado);
      }
    }
  }

  obtenerAnioDesdeFecha(fecha: any): string {
    const d = this.parsearFecha(fecha);
    if (isNaN(d.getTime())) return '';
    return String(d.getFullYear());
  }

  esAnioActual(fecha: any): boolean {
    const anioActual = String(new Date().getFullYear());
    const anioFecha = this.obtenerAnioDesdeFecha(fecha);
    return anioFecha === anioActual;
  }

  getClubesCatalogo(): ClubCatalogo[] {
    return [...this.clubesCatalogo];
  }

  getLogoCatalogoPorNombre(nombre: string): string {
    const nombreNormalizado = this.normalizarTexto(nombre);

    const clubCatalogo = this.clubesCatalogo.find(
      c => this.normalizarTexto(c.nombre) === nombreNormalizado
    );

    return clubCatalogo?.logo || this.logoClubDefault;
  }

  getSubdivisionesCatalogoPorDivision(division: string): string[] {
    switch (division) {
      case 'Adulto':
        return [...this.subdivisionesAdulto];
      case 'Cadetes':
        return [...this.subdivisionesCadetes];
      default:
        return [];
    }
  }

  getCatalogoDivisionesConSubdivisiones(): DivisionCatalogo[] {
    return this.divisionesCatalogo.map(nombre => ({
      nombre,
      subdivisiones: this.getSubdivisionesCatalogoPorDivision(nombre)
    }));
  }

  getIngresos() {
    return this.storage.getIngresos();
  }

  guardarIngreso(i: Ingreso) {
    return this.storage.guardarIngreso(i);
  }

  actualizarIngreso(i: Ingreso) {
    return this.storage.actualizarIngreso(i);
  }

  eliminarIngreso(id: string) {
    return this.storage.eliminarIngreso(id);
  }

  getEgresos() {
    return this.storage.getEgresos();
  }

  guardarEgreso(e: Egreso) {
    return this.storage.guardarEgreso(e);
  }

  actualizarEgreso(e: Egreso) {
    return this.storage.actualizarEgreso(e);
  }

  eliminarEgreso(id: string) {
    return this.storage.eliminarEgreso(id);
  }

  getTemporadas() {
    return this.storage.getTemporadas();
  }

  guardarTemporada(t: Temporada) {
    return this.storage.guardarTemporada(t);
  }

  actualizarTemporada(t: Temporada) {
    return this.storage.actualizarTemporada(t);
  }

  eliminarTemporada(id: string) {
    return this.storage.eliminarTemporada(id);
  }

  getPartidos() {
    return this.storage.getPartidos();
  }

  guardarPartido(p: Partido) {
    return this.storage.guardarPartido(p);
  }

  actualizarPartido(p: Partido) {
    return this.storage.actualizarPartido(p);
  }

  eliminarPartido(id: string) {
    return this.storage.eliminarPartido(id);
  }

  getClubes() {
    return this.storage.getClubes();
  }

  guardarClub(club: Club) {
    return this.storage.guardarClub(club);
  }

  actualizarClub(club: Club) {
    return this.storage.actualizarClub(club);
  }

  eliminarClub(id: string) {
    return this.storage.eliminarClub(id);
  }

  subirLogoClub(file: File, clubId: string): Promise<string> {
    return Promise.resolve(this.logoClubDefault);
  }

  async getLogoClub(nombre: string): Promise<string> {
    const clubes = await this.getClubes();

    const clubGuardado = clubes.find(
      c => this.normalizarTexto(c.nombre) === this.normalizarTexto(nombre)
    );

    if (clubGuardado?.logo) {
      return clubGuardado.logo;
    }

    return this.getLogoCatalogoPorNombre(nombre);
  }

  async getClubPorNombre(nombre: string): Promise<Club | null> {
    const clubes = await this.getClubes();

    return clubes.find(
      c => this.normalizarTexto(c.nombre) === this.normalizarTexto(nombre)
    ) ?? null;
  }

  async getDivisionesPorClub(nombreClub: string): Promise<string[]> {
    const club = await this.getClubPorNombre(nombreClub);

    if (!club || !Array.isArray(club.divisiones)) return [];

    return club.divisiones
      .filter(d => Array.isArray(d.subdivisiones) && d.subdivisiones.length > 0)
      .map(d => d.nombre);
  }

  async getSubdivisionesPorClubYDivision(
    nombreClub: string,
    nombreDivision: string
  ): Promise<string[]> {
    const club = await this.getClubPorNombre(nombreClub);

    if (!club || !Array.isArray(club.divisiones)) return [];

    const division = club.divisiones.find(
      d => this.normalizarTexto(d.nombre) === this.normalizarTexto(nombreDivision)
    );

    if (!division || !Array.isArray(division.subdivisiones)) return [];

    return [...division.subdivisiones];
  }

  async clubTieneDivision(nombreClub: string, division: string): Promise<boolean> {
    const divisiones = await this.getDivisionesPorClub(nombreClub);
    return divisiones.some(d => this.normalizarTexto(d) === this.normalizarTexto(division));
  }

  async clubTieneSubdivision(
    nombreClub: string,
    division: string,
    subdivision: string
  ): Promise<boolean> {
    const subdivisiones = await this.getSubdivisionesPorClubYDivision(nombreClub, division);

    return subdivisiones.some(
      s => this.normalizarTexto(s) === this.normalizarTexto(subdivision)
    );
  }
}
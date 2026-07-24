import { Injectable } from '@angular/core';
import { StorageService } from './storage';
import { Ingreso } from '../models/ingreso.model';
import { Egreso } from '../models/egreso.model';
import { Temporada } from '../models/temporada.model';
import { Partido } from '../models/partido.model';
import { Club } from '../models/club.model';

@Injectable({ providedIn: 'root' })
export class LocalStorageService extends StorageService {

  private readonly KEY_INGRESOS = 'adf_ingresos';
  private readonly KEY_EGRESOS  = 'adf_egresos';
  private readonly KEY_TEMPORADAS = 'adf_temporadas';
  private readonly KEY_PARTIDOS = 'adf_partidos';
  private readonly KEY_CLUBES = 'adf_clubes';
  // ── Helpers privados ──────────────────────────────

  private leer<T>(key: string): T[] {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  }

  private escribir<T>(key: string, data: T[]): void {
    localStorage.setItem(key, JSON.stringify(data));
  }

  // ── Ingresos ──────────────────────────────────────

  async getIngresos(): Promise<Ingreso[]> {
    return this.leer<Ingreso>(this.KEY_INGRESOS);
  }

  async guardarIngreso(ingreso: Ingreso): Promise<void> {
    const lista = this.leer<Ingreso>(this.KEY_INGRESOS);
    lista.push(ingreso);
    this.escribir(this.KEY_INGRESOS, lista);
  }

  async actualizarIngreso(actualizado: Ingreso): Promise<void> {
    const lista = this.leer<Ingreso>(this.KEY_INGRESOS)
      .map(i => i.id === actualizado.id ? actualizado : i);
    this.escribir(this.KEY_INGRESOS, lista);
  }

  async eliminarIngreso(id: string): Promise<void> {
    const lista = this.leer<Ingreso>(this.KEY_INGRESOS)
      .filter(i => i.id !== id);
    this.escribir(this.KEY_INGRESOS, lista);
  }

  // ── Egresos ───────────────────────────────────────

  async getEgresos(): Promise<Egreso[]> {
    return this.leer<Egreso>(this.KEY_EGRESOS);
  }

  async guardarEgreso(egreso: Egreso): Promise<void> {
    const lista = this.leer<Egreso>(this.KEY_EGRESOS);
    lista.push(egreso);
    this.escribir(this.KEY_EGRESOS, lista);
  }

  async actualizarEgreso(actualizado: Egreso): Promise<void> {
    const lista = this.leer<Egreso>(this.KEY_EGRESOS)
      .map(e => e.id === actualizado.id ? actualizado : e);
    this.escribir(this.KEY_EGRESOS, lista);
  }

  async eliminarEgreso(id: string): Promise<void> {
    const lista = this.leer<Egreso>(this.KEY_EGRESOS)
      .filter(e => e.id !== id);
    this.escribir(this.KEY_EGRESOS, lista);
  }

  // ── Temporadas ───────────────────────────────────────

  async getTemporadas(): Promise<Temporada[]> {
    return this.leer<Temporada>(this.KEY_TEMPORADAS );
  }

  async guardarTemporada(temporada: Temporada): Promise<void> {
    const lista = this.leer<Temporada>(this.KEY_TEMPORADAS );
    lista.push(temporada);
    this.escribir(this.KEY_TEMPORADAS , lista);
  }

  async actualizarTemporada(actualizado: Temporada): Promise<void> {
    const lista = this.leer<Temporada>(this.KEY_TEMPORADAS )
      .map(t => t.id === actualizado.id ? actualizado : t);
    this.escribir(this.KEY_TEMPORADAS , lista);
  }

  async eliminarTemporada(id: string): Promise<void> {
    const lista = this.leer<Temporada>(this.KEY_TEMPORADAS )
      .filter(t => t.id !== id);
    this.escribir(this.KEY_TEMPORADAS , lista);
  }

  // ── Partidos ───────────────────────────────────────

  async getPartidos(): Promise<Partido[]> {
    return this.leer<Partido>(this.KEY_PARTIDOS);
  }

  async guardarPartido(partido: Partido): Promise<void> {
    const lista = this.leer<Partido>(this.KEY_PARTIDOS);
    lista.push(partido);
    this.escribir(this.KEY_PARTIDOS, lista);
  }

  async actualizarPartido(actualizado: Partido): Promise<void> {
    const lista = this.leer<Partido>(this.KEY_PARTIDOS)
      .map(p => p.id === actualizado.id ? actualizado : p);
    this.escribir(this.KEY_PARTIDOS, lista);
  }

  async eliminarPartido(id: string): Promise<void> {
    const lista = this.leer<Partido>(this.KEY_PARTIDOS)
      .filter(p => p.id !== id);
    this.escribir(this.KEY_PARTIDOS, lista);
  }

  // ── Clubes ──────────────────────────────────────

  async getClubes(): Promise<Club[]> {
    return this.leer<Club>(this.KEY_CLUBES);
  }

  async guardarClub(club: Club): Promise<void> {
    const lista = this.leer<Club>(this.KEY_CLUBES);
    lista.push(club);
    this.escribir(this.KEY_CLUBES, lista);
  }

  async actualizarClub(club: Club): Promise<void> {
    const lista = this.leer<Club>(this.KEY_CLUBES)
      .map(c => c.id === club.id ? club : c);
    this.escribir(this.KEY_CLUBES, lista);
  }

  async eliminarClub(id: string): Promise<void> {
    const lista = this.leer<Club>(this.KEY_CLUBES)
      .filter(c => c.id !== id);
    this.escribir(this.KEY_CLUBES, lista);
  }
  
  async subirLogoClub(file: File, clubId: string): Promise<string> {
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
}
import { Ingreso } from '../models/ingreso.model';
import { Egreso } from '../models/egreso.model';
import { Temporada } from '../models/temporada.model';
import { Partido } from '../models/partido.model';
import { Club } from '../models/club.model';

export abstract class StorageService {

  abstract getIngresos(): Promise<Ingreso[]>;
  abstract guardarIngreso(ingreso: Ingreso): Promise<void>;
  abstract actualizarIngreso(ingreso: Ingreso): Promise<void>;
  abstract eliminarIngreso(id: string): Promise<void>;

  abstract getEgresos(): Promise<Egreso[]>;
  abstract guardarEgreso(egreso: Egreso): Promise<void>;
  abstract actualizarEgreso(egreso: Egreso): Promise<void>;
  abstract eliminarEgreso(id: string): Promise<void>;

  abstract getTemporadas(): Promise<Temporada[]>;
  abstract guardarTemporada(temporada: Temporada): Promise<void>;
  abstract actualizarTemporada(temporada: Temporada): Promise<void>;
  abstract eliminarTemporada(id: string): Promise<void>;

  abstract getPartidos(): Promise<Partido[]>;
  abstract guardarPartido(partido: Partido): Promise<void>;
  abstract actualizarPartido(partido: Partido): Promise<void>;
  abstract eliminarPartido(id: string): Promise<void>;

  abstract getClubes(): Promise<Club[]>;
  abstract guardarClub(club: Club): Promise<void>;
  abstract actualizarClub(club: Club): Promise<void>;
  abstract eliminarClub(id: string): Promise<void>;

  abstract subirLogoClub(file: File, clubId: string): Promise<string>;
}
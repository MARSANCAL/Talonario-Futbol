export interface ClubDivision {
  nombre: string;
  subdivisiones: string[];
}

export interface Club {
  id: string;
  nombre: string;
  logo: string;
  activo: boolean;
  divisiones: ClubDivision[];
  creadoEn?: string;
  actualizadoEn?: string;
}
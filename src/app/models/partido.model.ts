export interface Partido {
  id: string;
  correlativo: string;
  temporadaId: string;        
  equipoLocal: string;
  equipoVisitante: string;
  fecha: string;
  hora: string;
  observaciones?: string;
  division:  'Adulto' | 'Cadetes';
  subdivision: string;
}

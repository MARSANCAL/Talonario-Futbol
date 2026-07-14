export interface Ingreso {
  id: string;
  correlativo: string;      
  club: string;
  division:  'Adulto' | 'Cadetes';
  subdivision: string;
  concepto: 'Vale cancha' | 'Multa' | 'Otro';
  formatoPago: 'Efectivo' | 'Cheque' | 'Transferencia';
  monto: number;
  estado: 'Pagado' | 'Por Pagar' | 'Atrasado';
  responsable: string;
  fechaCreacion: string;
  fechaLimite: string;
  observaciones?: string;
}
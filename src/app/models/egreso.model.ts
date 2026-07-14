export interface Egreso {
  id: string;
  correlativo: string;      
  categoria: 'Insumos de oficina' | 'Servicios' | 'Mantenimiento' | 'Otro';
  formatoPago: 'Efectivo' | 'Cheque' | 'Transferencia';
  tipoComprobante: 'Boleta' | 'Factura' | 'Sin comprobante';
  total: number;
  estado: 'Pagado' | 'Por Pagar';
  responsable: string;
  fechaCreacion: string;
  observaciones?: string;
}
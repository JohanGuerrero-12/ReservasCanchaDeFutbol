export type UserRole = 'CLIENTE' | 'ADMIN';

export interface UserSummary {
  id: number;
  nombreCompleto: string;
  email: string;
  telefono: string;
  rol: UserRole;
}

export interface UserProfile extends UserSummary {
  activo: boolean;
  createdAt: string;
}

export interface Court {
  id: number;
  nombre: string;
  modalidad: string;
  descripcion: string | null;
  tipoSuperficie: string;
  capacidadJugadores: number;
  precioBaseHora: number;
  estado: 'ACTIVA' | 'INACTIVA' | 'MANTENIMIENTO';
  direccion: string;
  telefonoContacto: string;
  emailContacto: string | null;
  imagenUrl: string | null;
  caracteristicasJson: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CourtImage {
  id: number;
  canchaId: number;
  nombreArchivo: string;
  tipoMime: string;
  tamanoBytes: number;
  esPrincipal: boolean;
  orden: number;
  url: string;
  createdAt: string;
}

export interface OperatingSchedule {
  id: number;
  canchaId: number;
  diaSemana: number;
  horaApertura: string;
  horaCierre: string;
  activo: boolean;
}

export interface Tariff {
  id: number;
  canchaId: number;
  nombre: string;
  diaSemana: number | null;
  horaInicio: string;
  horaFin: string;
  precio: number;
  esFinDeSemana: boolean;
  prioridad: number;
  activo: boolean;
  fechaInicioVigencia: string | null;
  fechaFinVigencia: string | null;
}

export interface CourtBlock {
  id: number;
  canchaId: number;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  tipo: 'MANTENIMIENTO' | 'REPARACION' | 'EVENTO' | 'CIERRE';
  motivo: string;
  activo: boolean;
}

export interface SlotStatus {
  horaInicio: string;
  horaFin: string;
  disponible: boolean;
  estadoSlot: 'DISPONIBLE' | 'OCUPADO' | 'RETENIDO' | 'BLOQUEADO' | 'PASADO' | 'CANCHA_NO_ACTIVA';
  precio: number;
  detalle: string;
}

export interface DayAvailabilityResponse {
  canchaId: number;
  canchaNombre: string;
  canchaEstado: string;
  fecha: string;
  slots: SlotStatus[];
}

export interface Booking {
  id: number;
  codigoReserva: string;
  canchaId: number;
  canchaNombre: string;
  canchaModalidad: string;
  clienteId: number;
  clienteNombre: string;
  clienteEmail: string;
  clienteTelefono: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  duracionMinutos: number;
  precioAplicado: number;
  valorPagado: number;
  saldoPendiente: number;
  metodoPago: string;
  tienePagosAsociados: boolean;
  estado: 'PENDIENTE_PAGO' | 'CONFIRMADA' | 'CANCELADA' | 'COMPLETADA' | 'NO_ASISTIO' | 'EXPIRADA';
  estadoPago: 'PENDIENTE' | 'PARCIAL' | 'PAGADO' | 'REEMBOLSADO';
  metodoReserva: 'DIGITAL' | 'PRESENCIAL';
  retencionHasta: string | null;
  motivoCancelacion: string | null;
  notas: string | null;
  createdAt: string;
}

export interface Payment {
  id: number;
  reservaId: number;
  codigoReserva: string;
  clienteNombre: string;
  referenciaUnica: string;
  tipoPago: 'PRESENCIAL' | 'ONLINE';
  metodoPago: string;
  monto: number;
  precioTotalReserva: number;
  saldoPendiente: number;
  moneda: string;
  estado: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO' | 'ANULADO' | 'REEMBOLSADO';
  comprobanteReferencia: string | null;
  registradoPorNombre: string | null;
  confirmadoEn: string | null;
  createdAt: string;
}

export interface CheckoutResponse {
  paymentId: number;
  reference: string;
  amountInCents: number;
  amountCop: number;
  currency: string;
  environment: string;
  publicKey: string;
  signatureIntegrity: string;
  gatewayConfigured: boolean;
  message: string;
}

export interface DashboardSummary {
  fecha: string;
  reservasDelDia: number;
  reservasPendientes: number;
  reservasConfirmadas: number;
  horariosDisponiblesHoy: number;
  horariosOcupadosHoy: number;
  ingresosDiarios: number;
  ingresosMensuales: number;
  pagosPendientesTotal: number;
  cancelacionesMes: number;
}

export interface IncomeReport {
  fechaDesde: string;
  fechaHasta: string;
  totalIngresos: number;
  cantidadPagos: number;
  porMetodoPago: Record<string, number>;
}

export interface SystemConfigItem {
  clave: string;
  valor: string;
  descripcion: string;
}

export interface AuditLogItem {
  id: number;
  usuarioId: number | null;
  accion: string;
  entidad: string;
  entidadId: string | null;
  detalleJson: string | null;
  createdAt: string;
}

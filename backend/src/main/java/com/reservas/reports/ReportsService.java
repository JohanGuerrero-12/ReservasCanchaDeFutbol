package com.reservas.reports;

import com.reservas.availability.AvailabilityService;
import com.reservas.booking.Booking;
import com.reservas.booking.BookingDto;
import com.reservas.booking.BookingRepository;
import com.reservas.booking.BookingService;
import com.reservas.common.TimeConstants;
import com.reservas.payment.Payment;
import com.reservas.payment.PaymentRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class ReportsService {

    public record DashboardSummary(
        LocalDate fecha,
        long reservasDelDia,
        long reservasPendientes,
        long reservasConfirmadas,
        long horariosDisponiblesHoy,
        long horariosOcupadosHoy,
        BigDecimal ingresosDiarios,
        BigDecimal ingresosMensuales,
        BigDecimal pagosPendientesTotal,
        long cancelacionesMes
    ) {}

    public record IncomeReport(
        LocalDate fechaDesde,
        LocalDate fechaHasta,
        BigDecimal totalIngresos,
        long cantidadPagos,
        Map<String, BigDecimal> porMetodoPago
    ) {}

    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;
    private final AvailabilityService availabilityService;
    private final BookingService bookingService;

    public ReportsService(
        BookingRepository bookingRepository,
        PaymentRepository paymentRepository,
        AvailabilityService availabilityService,
        BookingService bookingService
    ) {
        this.bookingRepository = bookingRepository;
        this.paymentRepository = paymentRepository;
        this.availabilityService = availabilityService;
        this.bookingService = bookingService;
    }

    public DashboardSummary getDashboard(Long canchaId) {
        LocalDate today = TimeConstants.nowBogota().toLocalDate();
        LocalDate monthStart = today.withDayOfMonth(1);
        LocalDate monthEnd = today.withDayOfMonth(today.lengthOfMonth());

        List<Booking> todayBookings = bookingRepository.findByCanchaIdAndFechaOrderByHoraInicioAsc(canchaId, today);
        long reservasDelDia = todayBookings.stream()
            .filter(b -> !"CANCELADA".equals(b.getEstado()) && !"EXPIRADA".equals(b.getEstado()))
            .count();
        long pendientes = todayBookings.stream()
            .filter(b -> "PENDIENTE_PAGO".equals(b.getEstado()))
            .count();
        long confirmadas = todayBookings.stream()
            .filter(b -> "CONFIRMADA".equals(b.getEstado()) || "COMPLETADA".equals(b.getEstado()))
            .count();

        AvailabilityService.DayAvailabilityResponse availability = availabilityService.getAvailability(canchaId, today);
        long disponiblesHoy = availability.slots().stream().filter(AvailabilityService.SlotStatus::disponible).count();
        long ocupadosHoy = availability.slots().stream()
            .filter(s -> "OCUPADO".equals(s.estadoSlot()) || "RETENIDO".equals(s.estadoSlot()))
            .count();

        LocalDateTime dayStartDt = today.atStartOfDay();
        LocalDateTime dayEndDt = today.plusDays(1).atStartOfDay();
        BigDecimal ingresosDiarios = paymentRepository.sumApprovedBetween(dayStartDt, dayEndDt);

        LocalDateTime monthStartDt = monthStart.atStartOfDay();
        LocalDateTime monthEndDt = monthEnd.plusDays(1).atStartOfDay();
        BigDecimal ingresosMensuales = paymentRepository.sumApprovedBetween(monthStartDt, monthEndDt);

        List<Booking> monthBookings = bookingRepository.findByFechaBetweenOrderByFechaAscHoraInicioAsc(monthStart, monthEnd);
        long cancelacionesMes = monthBookings.stream()
            .filter(b -> "CANCELADA".equals(b.getEstado()))
            .count();

        BigDecimal pagosPendientesTotal = monthBookings.stream()
            .filter(b -> ("CONFIRMADA".equals(b.getEstado()) || "PENDIENTE_PAGO".equals(b.getEstado()))
                && !"PAGADO".equals(b.getEstadoPago()))
            .map(b -> b.getPrecioAplicado().subtract(paymentRepository.sumApprovedByBookingId(b.getId())).max(BigDecimal.ZERO))
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new DashboardSummary(
            today,
            reservasDelDia,
            pendientes,
            confirmadas,
            disponiblesHoy,
            ocupadosHoy,
            ingresosDiarios,
            ingresosMensuales,
            pagosPendientesTotal,
            cancelacionesMes
        );
    }

    public IncomeReport getIncomeReport(LocalDate fechaDesde, LocalDate fechaHasta) {
        LocalDateTime start = fechaDesde.atStartOfDay();
        LocalDateTime end = fechaHasta.plusDays(1).atStartOfDay();

        List<Payment> payments = paymentRepository.findAllWithBooking().stream()
            .filter(p -> "APROBADO".equals(p.getEstado())
                && p.getConfirmadoEn() != null
                && !p.getConfirmadoEn().isBefore(start)
                && p.getConfirmadoEn().isBefore(end))
            .toList();

        BigDecimal total = payments.stream()
            .map(Payment::getMonto)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, BigDecimal> porMetodo = payments.stream()
            .collect(Collectors.groupingBy(
                Payment::getMetodoPago,
                Collectors.reducing(BigDecimal.ZERO, Payment::getMonto, BigDecimal::add)
            ));

        return new IncomeReport(fechaDesde, fechaHasta, total, payments.size(), porMetodo);
    }

    public List<BookingDto.BookingResponse> getBookingsReport(
        LocalDate fechaDesde,
        LocalDate fechaHasta,
        String estado,
        String metodo,
        Long clienteId
    ) {
        return bookingService.searchAdmin(fechaDesde, fechaHasta, estado, metodo, clienteId, null);
    }
}

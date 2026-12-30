package com.reservas.booking;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public final class BookingDto {

    private BookingDto() {}

    public record CreateDigitalBookingRequest(
        @NotNull Long canchaId,
        @NotNull LocalDate fecha,
        @NotNull LocalTime horaInicio,
        @NotBlank @Pattern(regexp = "ONLINE|PRESENCIAL") String tipoPagoSeleccionado,
        @Size(max = 500) String notas
    ) {}

    public record CreateWalkInBookingRequest(
        @NotNull Long canchaId,
        @NotNull Long clienteId,
        @NotNull LocalDate fecha,
        @NotNull LocalTime horaInicio,
        @NotBlank @Pattern(regexp = "PENDIENTE|PARCIAL|PAGADO") String estadoPagoInicial,
        @DecimalMin("0.00") BigDecimal montoAbonoInicial,
        @Pattern(regexp = "EFECTIVO|TRANSFERENCIA|OTRO") String metodoPagoInicial,
        @Size(max = 120) String comprobanteReferencia,
        @Size(max = 500) String notas
    ) {
        public CreateWalkInBookingRequest(
            Long canchaId,
            Long clienteId,
            LocalDate fecha,
            LocalTime horaInicio,
            String estadoPagoInicial,
            String notas
        ) {
            this(canchaId, clienteId, fecha, horaInicio, estadoPagoInicial, null, "EFECTIVO", null, notas);
        }
    }

    public record CancelBookingRequest(
        @Size(max = 255) String motivo
    ) {}

    public record AdminUpdateBookingStatusRequest(
        @NotBlank @Pattern(regexp = "CONFIRMADA|COMPLETADA|NO_ASISTIO") String estado
    ) {}

    public record BookingResponse(
        Long id,
        String codigoReserva,
        Long canchaId,
        String canchaNombre,
        String canchaModalidad,
        Long clienteId,
        String clienteNombre,
        String clienteEmail,
        String clienteTelefono,
        LocalDate fecha,
        LocalTime horaInicio,
        LocalTime horaFin,
        int duracionMinutos,
        BigDecimal precioAplicado,
        BigDecimal valorPagado,
        BigDecimal saldoPendiente,
        String metodoPago,
        boolean tienePagosAsociados,
        String estado,
        String estadoPago,
        String metodoReserva,
        LocalDateTime retencionHasta,
        String motivoCancelacion,
        String notas,
        LocalDateTime createdAt
    ) {}
}

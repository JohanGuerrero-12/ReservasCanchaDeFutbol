package com.reservas.booking;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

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
        @Size(max = 500) String notas
    ) {}

    public record CancelBookingRequest(
        @NotBlank @Size(min = 3, max = 255) String motivo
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
        String estado,
        String estadoPago,
        String metodoReserva,
        LocalDateTime retencionHasta,
        String motivoCancelacion,
        String notas,
        LocalDateTime createdAt
    ) {}
}

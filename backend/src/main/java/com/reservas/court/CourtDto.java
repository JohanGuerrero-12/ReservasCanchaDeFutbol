package com.reservas.court;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

public final class CourtDto {

    private CourtDto() {}

    public record CreateCourtRequest(
        @NotBlank @Size(max = 120) String nombre,
        @NotBlank @Size(max = 30) String modalidad,
        String descripcion,
        @NotBlank @Size(max = 80) String tipoSuperficie,
        @Min(2) @Max(30) int capacidadJugadores,
        @NotNull @DecimalMin("0.00") BigDecimal precioBaseHora,
        @NotBlank @Pattern(regexp = "ACTIVA|INACTIVA|MANTENIMIENTO") String estado,
        @NotBlank @Size(max = 255) String direccion,
        @NotBlank @Size(max = 30) String telefonoContacto,
        @Email String emailContacto,
        String imagenUrl,
        String caracteristicasJson
    ) {}

    public record UpdateCourtRequest(
        @NotBlank @Size(max = 120) String nombre,
        @NotBlank @Size(max = 30) String modalidad,
        String descripcion,
        @NotBlank @Size(max = 80) String tipoSuperficie,
        @Min(2) @Max(30) int capacidadJugadores,
        @NotNull @DecimalMin("0.00") BigDecimal precioBaseHora,
        @NotBlank @Pattern(regexp = "ACTIVA|INACTIVA|MANTENIMIENTO") String estado,
        @NotBlank @Size(max = 255) String direccion,
        @NotBlank @Size(max = 30) String telefonoContacto,
        @Email String emailContacto,
        String imagenUrl,
        String caracteristicasJson
    ) {}

    public record UpdateScheduleRequest(
        @NotNull LocalTime horaApertura,
        @NotNull LocalTime horaCierre,
        boolean activo
    ) {}

    public record CreateTariffRequest(
        @NotBlank @Size(max = 100) String nombre,
        @Min(1) @Max(7) Integer diaSemana,
        @NotNull LocalTime horaInicio,
        @NotNull LocalTime horaFin,
        @NotNull @DecimalMin("0.00") BigDecimal precio,
        boolean esFinDeSemana,
        int prioridad,
        boolean activo,
        LocalDate fechaInicioVigencia,
        LocalDate fechaFinVigencia
    ) {}

    public record CreateBlockRequest(
        @NotNull Long canchaId,
        @NotNull LocalDate fecha,
        @NotNull LocalTime horaInicio,
        @NotNull LocalTime horaFin,
        @NotBlank @Pattern(regexp = "MANTENIMIENTO|REPARACION|EVENTO|CIERRE") String tipo,
        @NotBlank @Size(max = 255) String motivo
    ) {}
}

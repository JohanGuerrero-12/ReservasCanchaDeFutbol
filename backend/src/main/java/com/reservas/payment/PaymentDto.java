package com.reservas.payment;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public final class PaymentDto {

    private PaymentDto() {}

    public record WalkInPaymentRequest(
        @NotNull Long reservaId,
        @NotNull @DecimalMin("1.00") BigDecimal monto,
        @NotBlank @Pattern(regexp = "EFECTIVO|TRANSFERENCIA|OTRO") String metodoPago,
        @Size(max = 120) String comprobanteReferencia
    ) {}

    public record CheckoutRequest(
        @NotNull Long reservaId,
        @NotBlank @Pattern(regexp = "WOMPI_CARD|WOMPI_PSE|WOMPI_NEQUI") String metodoPago
    ) {}

    public record CheckoutResponse(
        Long paymentId,
        String reference,
        long amountInCents,
        BigDecimal amountCop,
        String currency,
        String environment,
        String publicKey,
        String signatureIntegrity,
        boolean gatewayConfigured,
        String message
    ) {}

    public record PaymentResponse(
        Long id,
        Long reservaId,
        String codigoReserva,
        String clienteNombre,
        String referenciaUnica,
        String tipoPago,
        String metodoPago,
        BigDecimal monto,
        BigDecimal precioTotalReserva,
        BigDecimal saldoPendiente,
        String moneda,
        String estado,
        String comprobanteReferencia,
        String registradoPorNombre,
        LocalDateTime confirmadoEn,
        LocalDateTime createdAt
    ) {}

    public record BookingBalanceResponse(
        Long reservaId,
        BigDecimal precioTotal,
        BigDecimal totalPagado,
        BigDecimal saldoPendiente,
        String estadoPago
    ) {}
}

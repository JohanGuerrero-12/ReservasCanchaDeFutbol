package com.reservas.payment;

import com.reservas.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@Tag(name = "Pagos", description = "Registro de pagos presenciales, checkout en línea Wompi y webhooks")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/api/admin/pagos")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Registrar pago presencial (total o abono)")
    public ResponseEntity<PaymentDto.PaymentResponse> registerWalkIn(
        @Valid @RequestBody PaymentDto.WalkInPaymentRequest request,
        @AuthenticationPrincipal AuthenticatedUser admin
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(paymentService.registerWalkInPayment(request, admin.getId()));
    }

    @GetMapping("/api/admin/pagos")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Listar todos los pagos")
    public ResponseEntity<List<PaymentDto.PaymentResponse>> listAll() {
        return ResponseEntity.ok(paymentService.listAllPayments());
    }

    @GetMapping("/api/admin/pagos/reserva/{reservaId}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Listar pagos asociados a una reserva")
    public ResponseEntity<List<PaymentDto.PaymentResponse>> listByBooking(@PathVariable Long reservaId) {
        return ResponseEntity.ok(paymentService.listByBooking(reservaId));
    }

    @GetMapping("/api/pagos/mis-pagos")
    @Operation(summary = "Listar pagos del cliente autenticado")
    public ResponseEntity<List<PaymentDto.PaymentResponse>> myPayments(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(paymentService.listMyPayments(user.getId()));
    }

    @GetMapping("/api/pagos/reserva/{reservaId}/saldo")
    @Operation(summary = "Consultar saldo pagado y pendiente de una reserva")
    public ResponseEntity<PaymentDto.BookingBalanceResponse> getBalance(
        @PathVariable Long reservaId,
        @AuthenticationPrincipal AuthenticatedUser user
    ) {
        boolean isAdmin = "ADMIN".equals(user.getRoleName());
        return ResponseEntity.ok(paymentService.getBalance(reservaId, user.getId(), isAdmin));
    }

    @PostMapping("/api/pagos/checkout")
    @Operation(summary = "Preparar checkout de pago en línea (Wompi)")
    public ResponseEntity<PaymentDto.CheckoutResponse> checkout(
        @Valid @RequestBody PaymentDto.CheckoutRequest request,
        @AuthenticationPrincipal AuthenticatedUser user
    ) {
        return ResponseEntity.ok(paymentService.createOnlineCheckout(request, user.getId()));
    }

    @PostMapping("/api/webhooks/pagos")
    @Operation(summary = "Webhook de confirmación de pasarela Wompi")
    public ResponseEntity<Map<String, String>> wompiWebhook(
        @RequestBody Map<String, Object> payload,
        @RequestHeader(value = "X-Event-Checksum", required = false) String checksum
    ) {
        paymentService.processWompiWebhook(payload, checksum);
        return ResponseEntity.ok(Map.of("status", "PROCESSED"));
    }
}

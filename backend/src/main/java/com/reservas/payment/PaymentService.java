package com.reservas.payment;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.reservas.audit.AuditService;
import com.reservas.booking.Booking;
import com.reservas.booking.BookingRepository;
import com.reservas.common.TimeConstants;
import com.reservas.common.exception.BusinessException;
import com.reservas.common.exception.ConflictException;
import com.reservas.common.exception.ResourceNotFoundException;
import com.reservas.common.exception.UnauthorizedException;
import com.reservas.notification.NotificationService;
import com.reservas.user.User;
import com.reservas.user.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final WompiSignatureService signatureService;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    private final String wompiEnvironment;
    private final String wompiPublicKey;
    private final String wompiEventsSecret;
    private final String wompiIntegritySecret;

    public PaymentService(
        PaymentRepository paymentRepository,
        BookingRepository bookingRepository,
        WompiSignatureService signatureService,
        NotificationService notificationService,
        AuditService auditService,
        UserRepository userRepository,
        ObjectMapper objectMapper,
        @Value("${app.wompi.environment:sandbox}") String wompiEnvironment,
        @Value("${app.wompi.public-key:}") String wompiPublicKey,
        @Value("${app.wompi.events-secret:}") String wompiEventsSecret,
        @Value("${app.wompi.integrity-secret:}") String wompiIntegritySecret
    ) {
        this.paymentRepository = paymentRepository;
        this.bookingRepository = bookingRepository;
        this.signatureService = signatureService;
        this.notificationService = notificationService;
        this.auditService = auditService;
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;
        this.wompiEnvironment = wompiEnvironment;
        this.wompiPublicKey = wompiPublicKey;
        this.wompiEventsSecret = wompiEventsSecret;
        this.wompiIntegritySecret = wompiIntegritySecret;
    }

    @Transactional
    public PaymentDto.PaymentResponse registerWalkInPayment(PaymentDto.WalkInPaymentRequest req, Long adminId) {
        Booking booking = bookingRepository.findById(req.reservaId())
            .orElseThrow(() -> new ResourceNotFoundException("Reserva no encontrada."));

        if ("CANCELADA".equals(booking.getEstado()) || "EXPIRADA".equals(booking.getEstado())) {
            throw new BusinessException("No se puede registrar un pago sobre una reserva " + booking.getEstado() + ".");
        }

        BigDecimal alreadyPaid = paymentRepository.sumApprovedByBookingId(booking.getId());
        BigDecimal pending = booking.getPrecioAplicado().subtract(alreadyPaid);
        if (pending.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ConflictException("Esta reserva ya se encuentra pagada en su totalidad.");
        }
        if (req.monto().compareTo(pending) > 0) {
            throw new BusinessException("El monto supera el saldo pendiente (" + pending + " COP).");
        }

        LocalDateTime now = TimeConstants.nowBogota().toLocalDateTime();
        Payment payment = new Payment();
        payment.setReserva(booking);
        payment.setReferenciaUnica("PRES-" + booking.getCodigoReserva() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
        payment.setTipoPago("PRESENCIAL");
        payment.setMetodoPago(req.metodoPago());
        payment.setMonto(req.monto());
        payment.setMoneda("COP");
        payment.setEstado("APROBADO");
        payment.setComprobanteReference(req.comprobanteReferencia());
        payment.setRegistradoPorId(adminId);
        payment.setConfirmadoEn(now);
        payment.setCreatedAt(now);
        payment.setUpdatedAt(now);
        payment = paymentRepository.save(payment);

        BigDecimal newTotal = alreadyPaid.add(req.monto());
        booking.setEstadoPago(newTotal.compareTo(booking.getPrecioAplicado()) >= 0 ? "PAGADO" : "PARCIAL");
        if ("PENDIENTE_PAGO".equals(booking.getEstado())) {
            booking.setEstado("CONFIRMADA");
            booking.setRetencionHasta(null);
        }
        booking.setUpdatedAt(now);
        bookingRepository.save(booking);

        auditService.log(adminId, "REGISTRAR_PAGO_PRESENCIAL", "pagos", payment.getId().toString(),
            "{\"monto\":" + req.monto() + ",\"metodo\":\"" + req.metodoPago() + "\"}", null);
        return toDto(payment);
    }

    @Transactional
    public PaymentDto.CheckoutResponse createOnlineCheckout(PaymentDto.CheckoutRequest req, Long clientId) {
        Booking booking = bookingRepository.findById(req.reservaId())
            .orElseThrow(() -> new ResourceNotFoundException("Reserva no encontrada."));

        if (!booking.getCliente().getId().equals(clientId)) {
            throw new UnauthorizedException("No puedes pagar una reserva que no te pertenece.");
        }
        LocalDateTime now = TimeConstants.nowBogota().toLocalDateTime();
        if ("EXPIRADA".equals(booking.getEstado()) || "CANCELADA".equals(booking.getEstado())) {
            throw new BusinessException("La reserva está " + booking.getEstado() + " y no puede pagarse.");
        }
        if ("PENDIENTE_PAGO".equals(booking.getEstado())
            && booking.getRetencionHasta() != null
            && booking.getRetencionHasta().isBefore(now)) {
            throw new BusinessException("El tiempo de retención de esta reserva expiró.");
        }

        BigDecimal alreadyPaid = paymentRepository.sumApprovedByBookingId(booking.getId());
        BigDecimal pending = booking.getPrecioAplicado().subtract(alreadyPaid);
        if (pending.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ConflictException("La reserva ya fue pagada.");
        }

        String reference = "WOMPI-" + booking.getCodigoReserva() + "-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        Payment payment = new Payment();
        payment.setReserva(booking);
        payment.setReferenciaUnica(reference);
        payment.setTipoPago("ONLINE");
        payment.setMetodoPago(req.metodoPago());
        payment.setMonto(pending);
        payment.setMoneda("COP");
        payment.setEstado("PENDIENTE");
        payment.setCreatedAt(now);
        payment.setUpdatedAt(now);
        payment = paymentRepository.save(payment);

        long amountInCents = pending.multiply(BigDecimal.valueOf(100)).longValueExact();
        boolean configured = wompiPublicKey != null && !wompiPublicKey.isBlank()
            && wompiIntegritySecret != null && !wompiIntegritySecret.isBlank();

        String signature = configured
            ? signatureService.buildIntegritySignature(reference, amountInCents, "COP", wompiIntegritySecret)
            : "";

        return new PaymentDto.CheckoutResponse(
            payment.getId(),
            reference,
            amountInCents,
            pending,
            "COP",
            wompiEnvironment,
            configured ? wompiPublicKey : "",
            signature,
            configured,
            configured
                ? "Checkout preparado para pasarela Wompi."
                : "Pasarela Wompi en espera de credenciales (WOMPI_PUBLIC_KEY / WOMPI_INTEGRITY_SECRET)."
        );
    }

    @Transactional
    @SuppressWarnings("unchecked")
    public void processWompiWebhook(Map<String, Object> payload, String headerChecksum) {
        if (!signatureService.verifyWebhookSignature(payload, headerChecksum, wompiEventsSecret)) {
            throw new UnauthorizedException("Firma de webhook inválida o secreto no configurado.");
        }

        Object dataObj = payload.get("data");
        if (!(dataObj instanceof Map<?, ?> dataMap) || !(dataMap.get("transaction") instanceof Map<?, ?> tx)) {
            throw new BusinessException("Payload de webhook inválido.");
        }

        String txId = tx.get("id") != null ? tx.get("id").toString() : null;
        String reference = tx.get("reference") != null ? tx.get("reference").toString() : null;
        String status = tx.get("status") != null ? tx.get("status").toString() : "";

        if (reference == null || txId == null) {
            throw new BusinessException("Referencia o ID de transacción faltante.");
        }

        // Protección contra notificaciones repetidas (idempotencia)
        if (paymentRepository.findByPasarelaTransaccionId(txId).isPresent()) {
            return;
        }

        Payment payment = paymentRepository.findByReferenciaUnica(reference)
            .orElseThrow(() -> new ResourceNotFoundException("Pago no encontrado para referencia: " + reference));

        if ("APROBADO".equals(payment.getEstado()) || "RECHAZADO".equals(payment.getEstado())) {
            return;
        }

        LocalDateTime now = TimeConstants.nowBogota().toLocalDateTime();
        payment.setPasarelaTransaccionId(txId);
        payment.setPayloadWebhookJson(toJson(payload));
        payment.setUpdatedAt(now);

        Booking booking = payment.getReserva();

        if ("APPROVED".equalsIgnoreCase(status)) {
            // Evitar confirmar una reserva cuyo horario ya expiró o fue cancelado
            boolean expiredOrCancelled = "EXPIRADA".equals(booking.getEstado())
                || "CANCELADA".equals(booking.getEstado())
                || ("PENDIENTE_PAGO".equals(booking.getEstado())
                    && booking.getRetencionHasta() != null
                    && booking.getRetencionHasta().isBefore(now));

            if (expiredOrCancelled) {
                payment.setEstado("APROBADO");
                payment.setConfirmadoEn(now);
                payment.setComprobanteReference("PAGO_TARDIO_REQUIERE_REVISION");
                paymentRepository.save(payment);
                notificationService.register(
                    booking.getCliente().getId(),
                    booking.getId(),
                    "PAGO_TARDIO",
                    "Pago tardío recibido: " + booking.getCodigoReserva(),
                    "El pago fue aprobado después de expirar la retención. Un administrador gestionará la reprogramación o reembolso."
                );
                return;
            }

            payment.setEstado("APROBADO");
            payment.setConfirmadoEn(now);
            paymentRepository.save(payment);

            booking.setEstado("CONFIRMADA");
            booking.setEstadoPago("PAGADO");
            booking.setRetencionHasta(null);
            booking.setUpdatedAt(now);
            bookingRepository.save(booking);

            notificationService.register(
                booking.getCliente().getId(),
                booking.getId(),
                "PAGO_CONFIRMADO",
                "Pago confirmado: " + booking.getCodigoReserva(),
                "Tu pago en línea por " + payment.getMonto() + " COP fue confirmado."
            );
        } else {
            payment.setEstado("RECHAZADO");
            paymentRepository.save(payment);
            notificationService.register(
                booking.getCliente().getId(),
                booking.getId(),
                "PAGO_RECHAZADO",
                "Pago no aprobado: " + booking.getCodigoReserva(),
                "El pago en línea fue reportado con estado " + status + "."
            );
        }
    }

    @Transactional(readOnly = true)
    public List<PaymentDto.PaymentResponse> listMyPayments(Long clientId) {
        return paymentRepository.findByClientId(clientId).stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentDto.PaymentResponse> listAllPayments() {
        return paymentRepository.findAllWithBooking().stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentDto.PaymentResponse> listByBooking(Long reservaId) {
        return paymentRepository.findByReservaIdOrderByCreatedAtDesc(reservaId).stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public PaymentDto.BookingBalanceResponse getBalance(Long bookingId, Long requesterId, boolean isAdmin) {
        Booking booking = bookingRepository.findById(bookingId)
            .orElseThrow(() -> new ResourceNotFoundException("Reserva no encontrada."));
        if (!isAdmin && !booking.getCliente().getId().equals(requesterId)) {
            throw new UnauthorizedException("No tienes acceso a esta reserva.");
        }
        BigDecimal paid = paymentRepository.sumApprovedByBookingId(bookingId);
        BigDecimal pending = booking.getPrecioAplicado().subtract(paid).max(BigDecimal.ZERO);
        return new PaymentDto.BookingBalanceResponse(
            bookingId,
            booking.getPrecioAplicado(),
            paid,
            pending,
            booking.getEstadoPago()
        );
    }

    private PaymentDto.PaymentResponse toDto(Payment p) {
        Booking booking = p.getReserva();
        BigDecimal totalPaid = paymentRepository.sumApprovedByBookingId(booking.getId());
        BigDecimal pending = booking.getPrecioAplicado().subtract(totalPaid).max(BigDecimal.ZERO);
        String adminName = p.getRegistradoPorId() != null
            ? userRepository.findById(p.getRegistradoPorId()).map(User::getNombreCompleto).orElse("Administrador")
            : "Pasarela en línea";

        return new PaymentDto.PaymentResponse(
            p.getId(),
            booking.getId(),
            booking.getCodigoReserva(),
            booking.getCliente().getNombreCompleto(),
            p.getReferenciaUnica(),
            p.getTipoPago(),
            p.getMetodoPago(),
            p.getMonto(),
            booking.getPrecioAplicado(),
            pending,
            p.getMoneda(),
            p.getEstado(),
            p.getComprobanteReference(),
            adminName,
            p.getConfirmadoEn(),
            p.getCreatedAt()
        );
    }

    private String toJson(Map<String, Object> payload) {
        try {
            return objectMapper.writeValueAsString(payload);
        } catch (JsonProcessingException e) {
            return "{}";
        }
    }
}

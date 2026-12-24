package com.reservas;

import com.reservas.auth.AuthDto;
import com.reservas.auth.AuthService;
import com.reservas.availability.AvailabilityService;
import com.reservas.booking.Booking;
import com.reservas.booking.BookingDto;
import com.reservas.booking.BookingRepository;
import com.reservas.booking.BookingService;
import com.reservas.common.TimeConstants;
import com.reservas.common.exception.ConflictException;
import com.reservas.common.exception.UnauthorizedException;
import com.reservas.court.CourtDto;
import com.reservas.court.CourtService;
import com.reservas.payment.PaymentDto;
import com.reservas.payment.PaymentRepository;
import com.reservas.payment.PaymentService;
import com.reservas.user.UserDto;
import com.reservas.user.UserRepository;
import com.reservas.user.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
@TestPropertySource(properties = {
    "app.wompi.public-key=pub_test_123456",
    "app.wompi.integrity-secret=test_integrity_secret",
    "app.wompi.events-secret=test_events_secret"
})
class CriticalIntegrationTests {

    @Autowired private AuthService authService;
    @Autowired private UserService userService;
    @Autowired private UserRepository userRepository;
    @Autowired private CourtService courtService;
    @Autowired private AvailabilityService availabilityService;
    @Autowired private BookingService bookingService;
    @Autowired private BookingRepository bookingRepository;
    @Autowired private PaymentService paymentService;
    @Autowired private PaymentRepository paymentRepository;

    @Test
    void walkInBookingImmediatelyBlocksDigitalAvailability() {
        Long adminId = userRepository.findByEmailIgnoreCase("admin@canchasintetica.local")
            .orElseThrow().getId();

        UserDto.UserProfileResponse client = userService.createWalkInClient(
            new UserDto.CreateWalkInClientRequest("Cliente Presencial", "presencial.test@test.com", "3009998877"),
            adminId
        );

        LocalDate targetDate = TimeConstants.nowBogota().toLocalDate().plusDays(4);
        LocalTime slotTime = LocalTime.of(16, 0);

        bookingService.createWalkInBooking(
            new BookingDto.CreateWalkInBookingRequest(1L, client.id(), targetDate, slotTime, "PAGADO", "Pago en caja"),
            adminId
        );

        var slot = availabilityService.getAvailability(1L, targetDate).slots().stream()
            .filter(s -> s.horaInicio().equals(slotTime))
            .findFirst()
            .orElseThrow();

        assertThat(slot.disponible()).isFalse();
        assertThat(slot.estadoSlot()).isEqualTo("OCUPADO");
    }

    @Test
    void expiredRetentionReleasesSlotAndRejectsLateWebhookConfirmation() throws Exception {
        AuthDto.AuthResponse client = authService.register(
            new AuthDto.RegisterRequest("Andres Online", "andres.online@test.com", "3005554433", "ClaveSegura123"),
            "127.0.0.1"
        );

        LocalDate targetDate = TimeConstants.nowBogota().toLocalDate().plusDays(5);
        LocalTime slotTime = LocalTime.of(20, 0);

        BookingDto.BookingResponse bookingDto = bookingService.createDigitalBooking(
            new BookingDto.CreateDigitalBookingRequest(1L, targetDate, slotTime, "ONLINE", null),
            client.user().id()
        );
        assertThat(bookingDto.estado()).isEqualTo("PENDIENTE_PAGO");

        PaymentDto.CheckoutResponse checkout = paymentService.createOnlineCheckout(
            new PaymentDto.CheckoutRequest(bookingDto.id(), "WOMPI_PSE"),
            client.user().id()
        );
        assertThat(checkout.gatewayConfigured()).isTrue();
        assertThat(checkout.signatureIntegrity()).isNotBlank();

        // Simular cierre de navegador y vencimiento de los 10 minutos de retención
        Booking booking = bookingRepository.findById(bookingDto.id()).orElseThrow();
        booking.setRetencionHasta(TimeConstants.nowBogota().toLocalDateTime().minusMinutes(1));
        bookingRepository.save(booking);

        int released = bookingService.expirePendingBookings();
        assertThat(released).isGreaterThanOrEqualTo(1);

        var expiredBooking = bookingRepository.findById(bookingDto.id()).orElseThrow();
        assertThat(expiredBooking.getEstado()).isEqualTo("EXPIRADA");

        // El horario debe estar disponible nuevamente
        var slot = availabilityService.getAvailability(1L, targetDate).slots().stream()
            .filter(s -> s.horaInicio().equals(slotTime))
            .findFirst()
            .orElseThrow();
        assertThat(slot.disponible()).isTrue();

        // Si llega un webhook tardío de Wompi, NO debe confirmar la reserva expirada
        Map<String, Object> lateWebhook = buildWompiPayload("tx_late_001", checkout.reference(), "APPROVED", "test_events_secret");
        paymentService.processWompiWebhook(lateWebhook, null);

        var afterLateWebhook = bookingRepository.findById(bookingDto.id()).orElseThrow();
        assertThat(afterLateWebhook.getEstado()).isEqualTo("EXPIRADA");
    }

    @Test
    void wompiWebhookIsIdempotentAndDoesNotDuplicatePayments() throws Exception {
        AuthDto.AuthResponse client = authService.register(
            new AuthDto.RegisterRequest("Sofia Wompi", "sofia.wompi@test.com", "3007776655", "ClaveSegura123"),
            "127.0.0.1"
        );

        LocalDate targetDate = TimeConstants.nowBogota().toLocalDate().plusDays(6);
        LocalTime slotTime = LocalTime.of(17, 0);

        BookingDto.BookingResponse bookingDto = bookingService.createDigitalBooking(
            new BookingDto.CreateDigitalBookingRequest(1L, targetDate, slotTime, "ONLINE", null),
            client.user().id()
        );
        PaymentDto.CheckoutResponse checkout = paymentService.createOnlineCheckout(
            new PaymentDto.CheckoutRequest(bookingDto.id(), "WOMPI_NEQUI"),
            client.user().id()
        );

        Map<String, Object> webhook = buildWompiPayload("tx_ok_999", checkout.reference(), "APPROVED", "test_events_secret");
        paymentService.processWompiWebhook(webhook, null);
        // Notificación repetida con la misma transacción
        paymentService.processWompiWebhook(webhook, null);

        var confirmed = bookingRepository.findById(bookingDto.id()).orElseThrow();
        assertThat(confirmed.getEstado()).isEqualTo("CONFIRMADA");
        assertThat(confirmed.getEstadoPago()).isEqualTo("PAGADO");
        assertThat(paymentRepository.findByReservaIdOrderByCreatedAtDesc(bookingDto.id())).hasSize(1);
    }

    @Test
    void maintenanceBlockPreventsBookingAndLoginLocksAfterRepeatedFailures() {
        Long adminId = userRepository.findByEmailIgnoreCase("admin@canchasintetica.local")
            .orElseThrow().getId();
        LocalDate targetDate = TimeConstants.nowBogota().toLocalDate().plusDays(7);

        courtService.createBlock(
            new CourtDto.CreateBlockRequest(1L, targetDate, LocalTime.of(14, 0), LocalTime.of(16, 0), "MANTENIMIENTO", "Cambio de malla"),
            adminId
        );

        AuthDto.AuthResponse client = authService.register(
            new AuthDto.RegisterRequest("Mateo Bloqueo", "mateo.lock@test.com", "3004443322", "ClaveSegura123"),
            "127.0.0.1"
        );

        assertThatThrownBy(() -> bookingService.createDigitalBooking(
            new BookingDto.CreateDigitalBookingRequest(1L, targetDate, LocalTime.of(14, 0), "PRESENCIAL", null),
            client.user().id()
        )).isInstanceOf(ConflictException.class);

        // Probar bloqueo por 5 intentos fallidos de login
        for (int i = 0; i < 5; i++) {
            assertThatThrownBy(() -> authService.login(
                new AuthDto.LoginRequest("mateo.lock@test.com", "ClaveIncorrecta"),
                "127.0.0.1"
            )).isInstanceOf(UnauthorizedException.class);
        }

        // Incluso con la clave correcta debe estar bloqueado temporalmente
        assertThatThrownBy(() -> authService.login(
            new AuthDto.LoginRequest("mateo.lock@test.com", "ClaveSegura123"),
            "127.0.0.1"
        )).isInstanceOf(UnauthorizedException.class)
            .hasMessageContaining("bloqueada temporalmente");
    }

    private Map<String, Object> buildWompiPayload(String txId, String reference, String status, String secret) throws Exception {
        long timestamp = 1766000000L;
        String raw = txId + status + reference + timestamp + secret;
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        String checksum = HexFormat.of().formatHex(md.digest(raw.getBytes(StandardCharsets.UTF_8)));

        return Map.of(
            "timestamp", timestamp,
            "data", Map.of(
                "transaction", Map.of(
                    "id", txId,
                    "status", status,
                    "reference", reference
                )
            ),
            "signature", Map.of(
                "properties", List.of("transaction.id", "transaction.status", "transaction.reference"),
                "checksum", checksum
            )
        );
    }
}

package com.reservas;

import com.reservas.auth.AuthDto;
import com.reservas.auth.AuthService;
import com.reservas.availability.AvailabilityService;
import com.reservas.booking.Booking;
import com.reservas.booking.BookingDto;
import com.reservas.booking.BookingRepository;
import com.reservas.booking.BookingService;
import com.reservas.common.TimeConstants;
import com.reservas.common.exception.BusinessException;
import com.reservas.common.exception.UnauthorizedException;
import com.reservas.court.CourtImageService;
import com.reservas.payment.PaymentDto;
import com.reservas.payment.PaymentRepository;
import com.reservas.payment.PaymentService;
import com.reservas.user.UserDto;
import com.reservas.user.UserRepository;
import com.reservas.user.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = {
    "app.uploads.dir=./target/test-uploads"
})
class Update2FeaturesTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private AuthService authService;
    @Autowired private UserService userService;
    @Autowired private UserRepository userRepository;
    @Autowired private BookingService bookingService;
    @Autowired private BookingRepository bookingRepository;
    @Autowired private PaymentService paymentService;
    @Autowired private PaymentRepository paymentRepository;
    @Autowired private AvailabilityService availabilityService;
    @Autowired private CourtImageService imageService;

    @Test
    void adminSearchByFullAndPartialCodeAndSecurityCheck() throws Exception {
        Long adminId = userRepository.findByEmailIgnoreCase("admin@canchasintetica.local")
            .orElseThrow().getId();

        AuthDto.AuthResponse clientAuth = authService.register(
            new AuthDto.RegisterRequest("Pedro Busqueda", "pedro.search@test.com", "3001239988", "ClaveSegura123"),
            "127.0.0.1"
        );

        LocalDate targetDate = TimeConstants.nowBogota().toLocalDate().plusDays(12);
        BookingDto.BookingResponse created = bookingService.createDigitalBooking(
            new BookingDto.CreateDigitalBookingRequest(1L, targetDate, LocalTime.of(11, 0), "PRESENCIAL", null),
            clientAuth.user().id()
        );

        // Cliente no puede usar buscador administrativo
        mockMvc.perform(get("/api/admin/reservas?codigo=" + created.codigoReserva())
                .header("Authorization", "Bearer " + clientAuth.token()))
            .andExpect(status().isForbidden());

        // Búsqueda completa con espacios y minúsculas
        List<BookingDto.BookingResponse> full = bookingService.searchAdmin(
            null, null, null, null, null, "  " + created.codigoReserva().toLowerCase() + "  "
        );
        assertThat(full).hasSize(1);
        assertThat(full.get(0).codigoReserva()).isEqualTo(created.codigoReserva());

        // Búsqueda parcial
        String partial = created.codigoReserva().substring(4, 8);
        List<BookingDto.BookingResponse> partialRes = bookingService.searchAdmin(
            null, null, null, null, null, partial
        );
        assertThat(partialRes).extracting(BookingDto.BookingResponse::codigoReserva)
            .contains(created.codigoReserva());

        // Búsqueda inexistente
        List<BookingDto.BookingResponse> empty = bookingService.searchAdmin(
            null, null, null, null, null, "RES-NOEXISTE"
        );
        assertThat(empty).isEmpty();
    }

    @Test
    void walkInBookingWithPaidOrPartialCreatesRealPaymentsAndCalculatesBalances() {
        Long adminId = userRepository.findByEmailIgnoreCase("admin@canchasintetica.local")
            .orElseThrow().getId();

        UserDto.UserProfileResponse client = userService.createWalkInClient(
            new UserDto.CreateWalkInClientRequest("Cliente Caja", "caja.real@test.com", "3004445566"),
            adminId
        );

        LocalDate targetDate = TimeConstants.nowBogota().toLocalDate().plusDays(13);

        // Reserva presencial con abono parcial
        BookingDto.BookingResponse partialBooking = bookingService.createWalkInBooking(
            new BookingDto.CreateWalkInBookingRequest(
                1L, client.id(), targetDate, LocalTime.of(12, 0),
                "PARCIAL", new BigDecimal("40000.00"), "TRANSFERENCIA", "TRF-101", null
            ),
            adminId
        );

        assertThat(partialBooking.valorPagado()).isEqualByComparingTo(new BigDecimal("40000.00"));
        assertThat(partialBooking.saldoPendiente()).isEqualByComparingTo(partialBooking.precioAplicado().subtract(new BigDecimal("40000.00")));
        assertThat(partialBooking.metodoPago()).isEqualTo("TRANSFERENCIA");

        List<PaymentDto.PaymentResponse> allPayments = paymentService.listAllPayments();
        assertThat(allPayments).anyMatch(p ->
            p.codigoReserva().equals(partialBooking.codigoReserva())
                && "TRANSFERENCIA".equals(p.metodoPago())
                && p.registradoPorNombre() != null
        );
    }

    @Test
    void courtImageUploadReplacePrincipalAndDelete() {
        Long adminId = userRepository.findByEmailIgnoreCase("admin@canchasintetica.local")
            .orElseThrow().getId();

        MockMultipartFile invalidFile = new MockMultipartFile("file", "doc.txt", "text/plain", "hola".getBytes());
        assertThatThrownBy(() -> imageService.upload(1L, invalidFile, false, adminId))
            .isInstanceOf(BusinessException.class);

        MockMultipartFile img1 = new MockMultipartFile("file", "cancha1.jpg", "image/jpeg", new byte[]{1, 2, 3, 4});
        MockMultipartFile img2 = new MockMultipartFile("file", "cancha2.png", "image/png", new byte[]{5, 6, 7, 8});

        var uploaded1 = imageService.upload(1L, img1, false, adminId);
        var uploaded2 = imageService.upload(1L, img2, false, adminId);
        assertThat(uploaded1.esPrincipal()).isTrue();
        assertThat(uploaded2.esPrincipal()).isFalse();

        imageService.setPrincipal(1L, uploaded2.id(), adminId);
        var list = imageService.listByCourt(1L);
        assertThat(list).hasSize(2);
        assertThat(list.stream().filter(i -> i.id().equals(uploaded2.id())).findFirst().orElseThrow().esPrincipal()).isTrue();

        MockMultipartFile replacement = new MockMultipartFile("file", "cancha2_new.webp", "image/webp", new byte[]{9, 10});
        var replaced = imageService.replace(uploaded2.id(), replacement, adminId);
        assertThat(replaced.tipoMime()).isEqualTo("image/webp");

        imageService.delete(uploaded1.id(), adminId);
        imageService.delete(uploaded2.id(), adminId);
        assertThat(imageService.listByCourt(1L)).isEmpty();
    }

    @Test
    void clientCancellationEnforcesOneHourPolicyAndPreservesPayments() {
        Long adminId = userRepository.findByEmailIgnoreCase("admin@canchasintetica.local")
            .orElseThrow().getId();

        AuthDto.AuthResponse owner = authService.register(
            new AuthDto.RegisterRequest("Juan Cancelacion", "juan.cancel@test.com", "3006667788", "ClaveSegura123"),
            "127.0.0.1"
        );
        AuthDto.AuthResponse other = authService.register(
            new AuthDto.RegisterRequest("Otro Usuario", "otro.cancel@test.com", "3006667799", "ClaveSegura123"),
            "127.0.0.1"
        );

        // 1. Reserva con más de 1 hora de anticipación y con pago registrado
        LocalDate futureDate = TimeConstants.nowBogota().toLocalDate().plusDays(14);
        LocalTime slotTime = LocalTime.of(13, 0);
        BookingDto.BookingResponse futureBooking = bookingService.createDigitalBooking(
            new BookingDto.CreateDigitalBookingRequest(1L, futureDate, slotTime, "PRESENCIAL", null),
            owner.user().id()
        );
        paymentService.registerWalkInPayment(
            new PaymentDto.WalkInPaymentRequest(futureBooking.id(), new BigDecimal("50000.00"), "EFECTIVO", "REC-CANCEL"),
            adminId
        );

        // Otro cliente no puede cancelarla
        assertThatThrownBy(() -> bookingService.cancelBooking(futureBooking.id(), "Prueba", other.user().id(), false))
            .isInstanceOf(UnauthorizedException.class);

        // El propietario sí puede cancelarla
        BookingDto.BookingResponse cancelled = bookingService.cancelBooking(futureBooking.id(), "No podemos asistir", owner.user().id(), false);
        assertThat(cancelled.estado()).isEqualTo("CANCELADA");

        // Se libera el horario y se conserva el pago en BD
        var slot = availabilityService.getAvailability(1L, futureDate).slots().stream()
            .filter(s -> s.horaInicio().equals(slotTime)).findFirst().orElseThrow();
        assertThat(slot.disponible()).isTrue();
        assertThat(paymentRepository.findByReservaIdOrderByCreatedAtDesc(futureBooking.id())).hasSize(1);

        // 2. Reserva con menos de 60 minutos para iniciar: debe rechazarse
        BookingDto.BookingResponse nearBookingDto = bookingService.createDigitalBooking(
            new BookingDto.CreateDigitalBookingRequest(1L, futureDate, LocalTime.of(14, 0), "PRESENCIAL", null),
            owner.user().id()
        );
        Booking nearBooking = bookingRepository.findById(nearBookingDto.id()).orElseThrow();
        var in30Min = TimeConstants.nowBogota().toLocalDateTime().plusMinutes(30);
        nearBooking.setFecha(in30Min.toLocalDate());
        nearBooking.setHoraInicio(in30Min.toLocalTime().withSecond(0).withNano(0));
        nearBooking.setHoraFin(nearBooking.getHoraInicio().plusHours(1));
        bookingRepository.save(nearBooking);

        assertThatThrownBy(() -> bookingService.cancelBooking(nearBooking.getId(), "Tarde", owner.user().id(), false))
            .isInstanceOf(BusinessException.class)
            .hasMessageContaining("al menos una hora de anticipación");
    }
}

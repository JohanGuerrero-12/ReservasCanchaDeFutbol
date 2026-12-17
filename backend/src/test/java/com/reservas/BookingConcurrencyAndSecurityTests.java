package com.reservas;

import com.reservas.auth.AuthDto;
import com.reservas.auth.AuthService;
import com.reservas.availability.AvailabilityService;
import com.reservas.booking.BookingDto;
import com.reservas.booking.BookingRepository;
import com.reservas.booking.BookingService;
import com.reservas.common.TimeConstants;
import com.reservas.common.exception.BusinessException;
import com.reservas.payment.PaymentDto;
import com.reservas.payment.PaymentService;
import com.reservas.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BookingConcurrencyAndSecurityTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private AuthService authService;
    @Autowired private BookingService bookingService;
    @Autowired private AvailabilityService availabilityService;
    @Autowired private PaymentService paymentService;
    @Autowired private BookingRepository bookingRepository;
    @Autowired private UserRepository userRepository;

    @Test
    void clientCannotAccessAdminEndpoints() throws Exception {
        AuthDto.AuthResponse clientAuth = authService.register(
            new AuthDto.RegisterRequest("Carlos Cliente", "carlos.sec@test.com", "3001112233", "ClaveSegura123"),
            "127.0.0.1"
        );

        mockMvc.perform(get("/api/admin/dashboard")
                .header("Authorization", "Bearer " + clientAuth.token())
                .contentType(MediaType.APPLICATION_JSON))
            .andExpect(status().isForbidden());
    }

    @Test
    void concurrentBookingAllowsOnlyOneSuccess() throws Exception {
        AuthDto.AuthResponse user1 = authService.register(
            new AuthDto.RegisterRequest("Jugador Uno", "j1@test.com", "3001110001", "ClaveSegura123"),
            "127.0.0.1"
        );
        AuthDto.AuthResponse user2 = authService.register(
            new AuthDto.RegisterRequest("Jugador Dos", "j2@test.com", "3001110002", "ClaveSegura123"),
            "127.0.0.1"
        );

        LocalDate tomorrow = TimeConstants.nowBogota().toLocalDate().plusDays(2);
        LocalTime slotTime = LocalTime.of(19, 0);

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);

        Callable<Boolean> task1 = () -> {
            ready.countDown();
            start.await(5, TimeUnit.SECONDS);
            try {
                bookingService.createDigitalBooking(
                    new BookingDto.CreateDigitalBookingRequest(1L, tomorrow, slotTime, "PRESENCIAL", null),
                    user1.user().id()
                );
                return true;
            } catch (Exception e) {
                return false;
            }
        };

        Callable<Boolean> task2 = () -> {
            ready.countDown();
            start.await(5, TimeUnit.SECONDS);
            try {
                bookingService.createDigitalBooking(
                    new BookingDto.CreateDigitalBookingRequest(1L, tomorrow, slotTime, "PRESENCIAL", null),
                    user2.user().id()
                );
                return true;
            } catch (Exception e) {
                return false;
            }
        };

        Future<Boolean> f1 = pool.submit(task1);
        Future<Boolean> f2 = pool.submit(task2);
        ready.await(5, TimeUnit.SECONDS);
        start.countDown();

        List<Boolean> results = new ArrayList<>();
        results.add(f1.get(10, TimeUnit.SECONDS));
        results.add(f2.get(10, TimeUnit.SECONDS));
        pool.shutdown();

        long successes = results.stream().filter(Boolean::booleanValue).count();
        assertThat(successes).isEqualTo(1);

        var dayAvailability = availabilityService.getAvailability(1L, tomorrow);
        var slot = dayAvailability.slots().stream()
            .filter(s -> s.horaInicio().equals(slotTime))
            .findFirst()
            .orElseThrow();
        assertThat(slot.disponible()).isFalse();
        assertThat(slot.estadoSlot()).isEqualTo("OCUPADO");
    }

    @Test
    void partialAndFullWalkInPaymentsCalculateBalanceAndCancelReleasesSlot() {
        AuthDto.AuthResponse user = authService.register(
            new AuthDto.RegisterRequest("Laura Pagos", "laura.pagos@test.com", "3001110003", "ClaveSegura123"),
            "127.0.0.1"
        );
        Long adminId = userRepository.findAll().stream().findFirst().orElseThrow().getId();

        LocalDate futureDate = TimeConstants.nowBogota().toLocalDate().plusDays(3);
        LocalTime slotTime = LocalTime.of(15, 0);

        BookingDto.BookingResponse booking = bookingService.createDigitalBooking(
            new BookingDto.CreateDigitalBookingRequest(1L, futureDate, slotTime, "PRESENCIAL", "Reserva prueba"),
            user.user().id()
        );

        BigDecimal total = booking.precioAplicado();
        BigDecimal abono = new BigDecimal("30000.00");

        paymentService.registerWalkInPayment(
            new PaymentDto.WalkInPaymentRequest(booking.id(), abono, "EFECTIVO", "REC-001"),
            adminId
        );

        var balanceAfterAbono = paymentService.getBalance(booking.id(), user.user().id(), false);
        assertThat(balanceAfterAbono.totalPagado()).isEqualByComparingTo(abono);
        assertThat(balanceAfterAbono.saldoPendiente()).isEqualByComparingTo(total.subtract(abono));
        assertThat(balanceAfterAbono.estadoPago()).isEqualTo("PARCIAL");

        // No permitir pagar más del saldo pendiente
        assertThatThrownBy(() -> paymentService.registerWalkInPayment(
            new PaymentDto.WalkInPaymentRequest(booking.id(), total, "EFECTIVO", "REC-002"),
            adminId
        )).isInstanceOf(BusinessException.class);

        // Pagar el saldo exacto restante
        paymentService.registerWalkInPayment(
            new PaymentDto.WalkInPaymentRequest(booking.id(), balanceAfterAbono.saldoPendiente(), "TRANSFERENCIA", "TRF-002"),
            adminId
        );

        var balanceFull = paymentService.getBalance(booking.id(), user.user().id(), false);
        assertThat(balanceFull.saldoPendiente()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(balanceFull.estadoPago()).isEqualTo("PAGADO");

        // Cancelar libera el horario
        bookingService.cancelBooking(booking.id(), "Lluvia intensa", user.user().id(), false);
        var cancelled = bookingRepository.findById(booking.id()).orElseThrow();
        assertThat(cancelled.getEstado()).isEqualTo("CANCELADA");

        var slotAfterCancel = availabilityService.getAvailability(1L, futureDate).slots().stream()
            .filter(s -> s.horaInicio().equals(slotTime))
            .findFirst()
            .orElseThrow();
        assertThat(slotAfterCancel.disponible()).isTrue();
    }
}

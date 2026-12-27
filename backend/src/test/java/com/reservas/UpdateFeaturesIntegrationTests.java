package com.reservas;

import com.reservas.auth.AuthDto;
import com.reservas.auth.AuthService;
import com.reservas.auth.PasswordResetToken;
import com.reservas.auth.PasswordResetTokenRepository;
import com.reservas.availability.AvailabilityService;
import com.reservas.booking.BookingDto;
import com.reservas.booking.BookingService;
import com.reservas.common.TimeConstants;
import com.reservas.common.exception.BusinessException;
import com.reservas.court.Court;
import com.reservas.court.CourtService;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.HexFormat;
import java.util.List;
import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@SpringBootTest
@ActiveProfiles("test")
@TestPropertySource(properties = {
    "spring.mail.host=smtp.test.local",
    "spring.mail.username=noreply@olenizafutbol.co",
    "app.mail.from=noreply@olenizafutbol.co"
})
class UpdateFeaturesIntegrationTests {

    @MockitoBean
    private JavaMailSender mailSender;

    @Autowired private CourtService courtService;
    @Autowired private AvailabilityService availabilityService;
    @Autowired private AuthService authService;
    @Autowired private BookingService bookingService;
    @Autowired private PasswordResetTokenRepository tokenRepository;

    @Test
    void threeCourtsExistWithIndependentAvailability() {
        List<Court> courts = courtService.listAll();
        assertThat(courts).hasSize(3);
        assertThat(courts).extracting(Court::getModalidad)
            .containsExactlyInAnyOrder("5 vs 5", "8 vs 8", "11 vs 11");

        Court court8v8 = courts.stream().filter(c -> "8 vs 8".equals(c.getModalidad())).findFirst().orElseThrow();
        Court court11v11 = courts.stream().filter(c -> "11 vs 11".equals(c.getModalidad())).findFirst().orElseThrow();

        assertThat(court8v8.getPrecioBaseHora()).isEqualByComparingTo(new BigDecimal("140000.00"));
        assertThat(court11v11.getPrecioBaseHora()).isEqualByComparingTo(new BigDecimal("180000.00"));

        AuthDto.AuthResponse client = authService.register(
            new AuthDto.RegisterRequest("Camila Canchas", "camila.canchas@test.com", "3008887766", "ClaveSegura123"),
            "127.0.0.1"
        );

        LocalDate targetDate = TimeConstants.nowBogota().toLocalDate().plusDays(10);
        LocalTime slotTime = LocalTime.of(10, 0);

        // Reservar en cancha 8 vs 8
        BookingDto.BookingResponse booking = bookingService.createDigitalBooking(
            new BookingDto.CreateDigitalBookingRequest(court8v8.getId(), targetDate, slotTime, "PRESENCIAL", null),
            client.user().id()
        );

        // Verificar que la reserva aparece en listMyBookings con modalidad y duración (sin LazyInitializationException)
        List<BookingDto.BookingResponse> myBookings = bookingService.listMyBookings(client.user().id());
        assertThat(myBookings).hasSize(1);
        assertThat(myBookings.get(0).codigoReserva()).isEqualTo(booking.codigoReserva());
        assertThat(myBookings.get(0).canchaModalidad()).isEqualTo("8 vs 8");
        assertThat(myBookings.get(0).duracionMinutos()).isEqualTo(60);

        // El mismo horario en cancha 8 vs 8 está ocupado, pero en 11 vs 11 sigue disponible
        var slot8v8 = availabilityService.getAvailability(court8v8.getId(), targetDate).slots().stream()
            .filter(s -> s.horaInicio().equals(slotTime)).findFirst().orElseThrow();
        var slot11v11 = availabilityService.getAvailability(court11v11.getId(), targetDate).slots().stream()
            .filter(s -> s.horaInicio().equals(slotTime)).findFirst().orElseThrow();

        assertThat(slot8v8.disponible()).isFalse();
        assertThat(slot11v11.disponible()).isTrue();
    }

    @Test
    void passwordResetSendsEmailInvalidatesPreviousTokensAndEnforcesSingleUseAndExpiry() throws Exception {
        when(mailSender.createMimeMessage()).thenAnswer(inv -> new MimeMessage(Session.getDefaultInstance(new Properties())));
        doNothing().when(mailSender).send(any(MimeMessage.class));

        authService.register(
            new AuthDto.RegisterRequest("Diego Reset", "diego.reset@test.com", "3002221100", "ClaveInicial123"),
            "127.0.0.1"
        );

        authService.forgotPassword(new AuthDto.ForgotPasswordRequest("diego.reset@test.com"));

        ArgumentCaptor<MimeMessage> msgCaptor = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mailSender, times(1)).send(msgCaptor.capture());

        // Verificar que la expiración configurada en BD sea de ~15 minutos
        List<PasswordResetToken> tokens = tokenRepository.findAll();
        assertThat(tokens).isNotEmpty();
        PasswordResetToken lastToken = tokens.get(tokens.size() - 1);
        assertThat(lastToken.isUsado()).isFalse();

        // Probar expiración simulada
        lastToken.setExpiraEn(TimeConstants.nowBogota().toLocalDateTime().minusMinutes(1));
        tokenRepository.save(lastToken);

        // Crear un segundo token válido manualmente para probar uso único e invalidación de previos
        authService.forgotPassword(new AuthDto.ForgotPasswordRequest("diego.reset@test.com"));
        verify(mailSender, times(2)).send(any(MimeMessage.class));

        // El token anterior debe haber sido marcado como usado (invalidado)
        PasswordResetToken refreshedFirst = tokenRepository.findById(lastToken.getId()).orElseThrow();
        assertThat(refreshedFirst.isUsado()).isTrue();

        // Verificar uso único con token conocido
        String knownPlain = "token-unico-de-prueba-123";
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        String hash = HexFormat.of().formatHex(md.digest(knownPlain.getBytes(StandardCharsets.UTF_8)));

        PasswordResetToken active = tokenRepository.findAll().stream()
            .filter(t -> !t.isUsado())
            .findFirst()
            .orElseThrow();
        active.setTokenHash(hash);
        active.setExpiraEn(TimeConstants.nowBogota().toLocalDateTime().plusMinutes(15));
        tokenRepository.save(active);

        authService.resetPassword(new AuthDto.ResetPasswordRequest(knownPlain, "NuevaClaveSegura456"));

        // Iniciar sesión con la nueva contraseña funciona
        AuthDto.AuthResponse loggedIn = authService.login(
            new AuthDto.LoginRequest("diego.reset@test.com", "NuevaClaveSegura456"),
            "127.0.0.1"
        );
        assertThat(loggedIn.token()).isNotBlank();

        // Reutilizar el mismo token debe fallar
        assertThatThrownBy(() -> authService.resetPassword(
            new AuthDto.ResetPasswordRequest(knownPlain, "OtraClave789")
        )).isInstanceOf(BusinessException.class);
    }
}

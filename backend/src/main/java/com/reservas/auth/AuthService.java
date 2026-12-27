package com.reservas.auth;

import com.reservas.audit.AuditService;
import com.reservas.common.TimeConstants;
import com.reservas.common.config.SystemConfigService;
import com.reservas.common.exception.BusinessException;
import com.reservas.common.exception.ConflictException;
import com.reservas.common.exception.UnauthorizedException;
import com.reservas.notification.EmailService;
import com.reservas.notification.NotificationService;
import com.reservas.security.AuthenticatedUser;
import com.reservas.security.JwtService;
import com.reservas.user.Role;
import com.reservas.user.RoleRepository;
import com.reservas.user.User;
import com.reservas.user.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final SystemConfigService configService;
    private final AuditService auditService;
    private final NotificationService notificationService;
    private final EmailService emailService;
    private final String frontendUrl;
    private final SecureRandom secureRandom = new SecureRandom();

    public AuthService(
        UserRepository userRepository,
        RoleRepository roleRepository,
        PasswordResetTokenRepository tokenRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService,
        SystemConfigService configService,
        AuditService auditService,
        NotificationService notificationService,
        EmailService emailService,
        @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.configService = configService;
        this.auditService = auditService;
        this.notificationService = notificationService;
        this.emailService = emailService;
        this.frontendUrl = frontendUrl;
    }

    @Transactional
    public AuthDto.AuthResponse register(AuthDto.RegisterRequest request, String ip) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("Ya existe una cuenta registrada con ese correo electrónico.");
        }

        Role clienteRole = roleRepository.findByNombre("CLIENTE")
            .orElseThrow(() -> new IllegalStateException("Rol CLIENTE no inicializado."));

        LocalDateTime now = TimeConstants.nowBogota().toLocalDateTime();
        User user = new User();
        user.setRol(clienteRole);
        user.setNombreCompleto(request.nombreCompleto().trim());
        user.setEmail(normalizedEmail);
        user.setTelefono(request.telefono().trim());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setActivo(true);
        user.setCreatedAt(now);
        user.setUpdatedAt(now);
        user = userRepository.save(user);

        auditService.log(user.getId(), "REGISTRO_CLIENTE", "usuarios", user.getId().toString(), null, ip);
        return buildAuthResponse(user);
    }

    @Transactional(noRollbackFor = UnauthorizedException.class)
    public AuthDto.AuthResponse login(AuthDto.LoginRequest request, String ip) {
        String normalizedEmail = request.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
            .orElseThrow(() -> new UnauthorizedException("Credenciales inválidas."));

        if (!user.isActivo()) {
            throw new UnauthorizedException("Esta cuenta se encuentra desactivada. Contacta al administrador.");
        }

        LocalDateTime now = TimeConstants.nowBogota().toLocalDateTime();
        if (user.getBloqueadoHasta() != null && user.getBloqueadoHasta().isAfter(now)) {
            throw new UnauthorizedException("Cuenta bloqueada temporalmente por múltiples intentos fallidos. Intenta más tarde.");
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            int maxAttempts = configService.getInt("MAX_INTENTOS_LOGIN", 5);
            int lockMinutes = configService.getInt("MINUTOS_BLOQUEO_LOGIN", 15);
            int attempts = user.getIntentosFallidos() + 1;
            user.setIntentosFallidos(attempts);
            if (attempts >= maxAttempts) {
                user.setBloqueadoHasta(now.plusMinutes(lockMinutes));
                user.setIntentosFallidos(0);
            }
            user.setUpdatedAt(now);
            userRepository.save(user);
            auditService.log(user.getId(), "LOGIN_FALLIDO", "usuarios", user.getId().toString(), null, ip);
            throw new UnauthorizedException("Credenciales inválidas.");
        }

        user.setIntentosFallidos(0);
        user.setBloqueadoHasta(null);
        user.setUpdatedAt(now);
        userRepository.save(user);

        auditService.log(user.getId(), "LOGIN_EXITOSO", "usuarios", user.getId().toString(), null, ip);
        return buildAuthResponse(user);
    }

    @Transactional
    public void forgotPassword(AuthDto.ForgotPasswordRequest request) {
        if (!emailService.isConfigured()) {
            throw new BusinessException(
                "El servicio de correo electrónico (SMTP) no está configurado. Contacta al administrador."
            );
        }

        userRepository.findByEmailIgnoreCase(request.email().trim()).ifPresent(user -> {
            LocalDateTime now = TimeConstants.nowBogota().toLocalDateTime();
            int maxResetAttempts = configService.getInt("MAX_INTENTOS_RECUPERACION", 5);
            long recentRequests = tokenRepository.countByUsuarioIdAndCreatedAtAfter(user.getId(), now.minusHours(1));
            if (recentRequests >= maxResetAttempts) {
                throw new BusinessException("Has superado el límite de solicitudes de recuperación. Intenta en 1 hora.");
            }

            // Invalidar tokens anteriores no usados
            tokenRepository.invalidateActiveTokensForUser(user.getId());

            byte[] raw = new byte[32];
            secureRandom.nextBytes(raw);
            String plainToken = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
            String tokenHash = sha256(plainToken);

            int expirationMinutes = configService.getInt("RESET_TOKEN_EXPIRACION_MINUTOS", 15);
            PasswordResetToken resetToken = new PasswordResetToken();
            resetToken.setUsuario(user);
            resetToken.setTokenHash(tokenHash);
            resetToken.setExpiraEn(now.plusMinutes(expirationMinutes));
            resetToken.setUsado(false);
            resetToken.setCreatedAt(now);
            tokenRepository.save(resetToken);

            String baseUrl = frontendUrl.endsWith("/") ? frontendUrl.substring(0, frontendUrl.length() - 1) : frontendUrl;
            String resetUrl = baseUrl + "/forgot-password?token=" + plainToken;
            emailService.sendPasswordResetEmail(user.getEmail(), resetUrl, expirationMinutes);

            notificationService.register(
                user.getId(),
                null,
                "RECUPERACION_PASSWORD",
                "Recuperación de contraseña",
                "Se envió un enlace de recuperación válido por " + expirationMinutes + " minutos."
            );
        });
    }

    @Transactional
    public void resetPassword(AuthDto.ResetPasswordRequest request) {
        String tokenHash = sha256(request.token().trim());
        PasswordResetToken resetToken = tokenRepository.findByTokenHashAndUsadoFalse(tokenHash)
            .orElseThrow(() -> new BusinessException("El enlace o token de recuperación es inválido."));

        LocalDateTime now = TimeConstants.nowBogota().toLocalDateTime();
        if (resetToken.getExpiraEn().isBefore(now)) {
            throw new BusinessException("El token de recuperación ha expirado.");
        }

        User user = resetToken.getUsuario();
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setIntentosFallidos(0);
        user.setBloqueadoHasta(null);
        user.setUpdatedAt(now);
        userRepository.save(user);

        resetToken.setUsado(true);
        tokenRepository.save(resetToken);
    }

    private AuthDto.AuthResponse buildAuthResponse(User user) {
        AuthenticatedUser principal = new AuthenticatedUser(user);
        String token = jwtService.generateToken(principal);
        return new AuthDto.AuthResponse(
            token,
            new AuthDto.UserSummary(
                user.getId(),
                user.getNombreCompleto(),
                user.getEmail(),
                user.getTelefono(),
                user.getRol().getNombre()
            )
        );
    }

    private String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 no disponible", e);
        }
    }
}

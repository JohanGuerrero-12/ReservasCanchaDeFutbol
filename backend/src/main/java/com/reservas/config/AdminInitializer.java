package com.reservas.config;

import com.reservas.common.TimeConstants;
import com.reservas.user.Role;
import com.reservas.user.RoleRepository;
import com.reservas.user.User;
import com.reservas.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Component
public class AdminInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminInitializer.class);

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminEmail;
    private final String adminPassword;
    private final String adminName;
    private final String adminPhone;

    public AdminInitializer(
        UserRepository userRepository,
        RoleRepository roleRepository,
        PasswordEncoder passwordEncoder,
        @Value("${app.admin.email:}") String adminEmail,
        @Value("${app.admin.password:}") String adminPassword,
        @Value("${app.admin.name:Administrador Principal}") String adminName,
        @Value("${app.admin.phone:3000000000}") String adminPhone
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.adminName = adminName;
        this.adminPhone = adminPhone;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.existsByRolNombre("ADMIN")) {
            return;
        }
        if (adminEmail == null || adminEmail.isBlank() || adminPassword == null || adminPassword.isBlank()) {
            log.warn("No existe usuario ADMIN y APP_ADMIN_EMAIL / APP_ADMIN_PASSWORD no están configurados.");
            return;
        }

        Role adminRole = roleRepository.findByNombre("ADMIN")
            .orElseThrow(() -> new IllegalStateException("Rol ADMIN no encontrado."));

        LocalDateTime now = TimeConstants.nowBogota().toLocalDateTime();
        User admin = new User();
        admin.setRol(adminRole);
        admin.setNombreCompleto(adminName.trim());
        admin.setEmail(adminEmail.trim().toLowerCase());
        admin.setTelefono(adminPhone.trim());
        admin.setPasswordHash(passwordEncoder.encode(adminPassword));
        admin.setActivo(true);
        admin.setCreatedAt(now);
        admin.setUpdatedAt(now);
        userRepository.save(admin);

        log.info("Usuario administrador inicializado de forma segura para: {}", admin.getEmail());
    }
}

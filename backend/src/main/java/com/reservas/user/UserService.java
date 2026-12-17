package com.reservas.user;

import com.reservas.audit.AuditService;
import com.reservas.common.TimeConstants;
import com.reservas.common.exception.ConflictException;
import com.reservas.common.exception.ResourceNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    public UserService(
        UserRepository userRepository,
        RoleRepository roleRepository,
        PasswordEncoder passwordEncoder,
        AuditService auditService
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
    }

    public User getById(Long id) {
        return userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado."));
    }

    public UserDto.UserProfileResponse getProfile(Long userId) {
        return toDto(getById(userId));
    }

    @Transactional
    public UserDto.UserProfileResponse updateProfile(Long userId, UserDto.UpdateProfileRequest request) {
        User user = getById(userId);
        user.setNombreCompleto(request.nombreCompleto().trim());
        user.setTelefono(request.telefono().trim());
        user.setUpdatedAt(TimeConstants.nowBogota().toLocalDateTime());
        return toDto(userRepository.save(user));
    }

    public List<UserDto.UserProfileResponse> listClients() {
        return userRepository.findByRolNombreOrderByNombreCompletoAsc("CLIENTE")
            .stream()
            .map(this::toDto)
            .toList();
    }

    public List<UserDto.UserProfileResponse> listAllUsers() {
        return userRepository.findAll()
            .stream()
            .map(this::toDto)
            .toList();
    }

    @Transactional
    public UserDto.UserProfileResponse createWalkInClient(UserDto.CreateWalkInClientRequest request, Long adminId) {
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("Ya existe un cliente registrado con ese correo.");
        }
        Role clienteRole = roleRepository.findByNombre("CLIENTE")
            .orElseThrow(() -> new IllegalStateException("Rol CLIENTE no encontrado."));
        LocalDateTime now = TimeConstants.nowBogota().toLocalDateTime();
        User client = new User();
        client.setRol(clienteRole);
        client.setNombreCompleto(request.nombreCompleto().trim());
        client.setEmail(email);
        client.setTelefono(request.telefono().trim());
        client.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
        client.setActivo(true);
        client.setCreatedAt(now);
        client.setUpdatedAt(now);
        client = userRepository.save(client);

        auditService.log(adminId, "CREAR_CLIENTE_PRESENCIAL", "usuarios", client.getId().toString(), null, null);
        return toDto(client);
    }

    @Transactional
    public UserDto.UserProfileResponse updateStatus(Long targetUserId, boolean activo, Long adminId) {
        User user = getById(targetUserId);
        user.setActivo(activo);
        user.setUpdatedAt(TimeConstants.nowBogota().toLocalDateTime());
        user = userRepository.save(user);
        auditService.log(adminId, "CAMBIAR_ESTADO_USUARIO", "usuarios", targetUserId.toString(),
            "{\"activo\":" + activo + "}", null);
        return toDto(user);
    }

    public UserDto.UserProfileResponse toDto(User user) {
        return new UserDto.UserProfileResponse(
            user.getId(),
            user.getNombreCompleto(),
            user.getEmail(),
            user.getTelefono(),
            user.getRol().getNombre(),
            user.isActivo(),
            user.getCreatedAt()
        );
    }
}

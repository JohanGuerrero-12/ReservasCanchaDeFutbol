package com.reservas.user;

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

@RestController
@Tag(name = "Usuarios y Clientes", description = "Gestión de perfil y administración de clientes")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/api/usuarios/me")
    @Operation(summary = "Consultar mi perfil")
    public ResponseEntity<UserDto.UserProfileResponse> getMe(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(userService.getProfile(user.getId()));
    }

    @PutMapping("/api/usuarios/me")
    @Operation(summary = "Actualizar mi perfil")
    public ResponseEntity<UserDto.UserProfileResponse> updateMe(
        @AuthenticationPrincipal AuthenticatedUser user,
        @Valid @RequestBody UserDto.UpdateProfileRequest request
    ) {
        return ResponseEntity.ok(userService.updateProfile(user.getId(), request));
    }

    @GetMapping("/api/admin/clientes")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Listar clientes")
    public ResponseEntity<List<UserDto.UserProfileResponse>> listClients() {
        return ResponseEntity.ok(userService.listClients());
    }

    @PostMapping("/api/admin/clientes")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Registrar cliente presencial")
    public ResponseEntity<UserDto.UserProfileResponse> createWalkInClient(
        @AuthenticationPrincipal AuthenticatedUser admin,
        @Valid @RequestBody UserDto.CreateWalkInClientRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(userService.createWalkInClient(request, admin.getId()));
    }

    @GetMapping("/api/admin/usuarios")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Listar todos los usuarios")
    public ResponseEntity<List<UserDto.UserProfileResponse>> listUsers() {
        return ResponseEntity.ok(userService.listAllUsers());
    }

    @PatchMapping("/api/admin/usuarios/{id}/estado")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Activar o desactivar usuario")
    public ResponseEntity<UserDto.UserProfileResponse> updateUserStatus(
        @PathVariable Long id,
        @RequestBody UserDto.AdminUpdateUserStatusRequest request,
        @AuthenticationPrincipal AuthenticatedUser admin
    ) {
        return ResponseEntity.ok(userService.updateStatus(id, request.activo(), admin.getId()));
    }
}

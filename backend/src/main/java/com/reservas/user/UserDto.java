package com.reservas.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class UserDto {

    private UserDto() {}

    public record UserProfileResponse(
        Long id,
        String nombreCompleto,
        String email,
        String telefono,
        String rol,
        boolean activo,
        LocalDateTime createdAt
    ) {}

    public record UpdateProfileRequest(
        @NotBlank @Size(min = 3, max = 120) String nombreCompleto,
        @NotBlank @Size(min = 7, max = 30) String telefono
    ) {}

    public record CreateWalkInClientRequest(
        @NotBlank @Size(min = 3, max = 120) String nombreCompleto,
        @NotBlank @Email String email,
        @NotBlank @Size(min = 7, max = 30) String telefono
    ) {}

    public record AdminUpdateUserStatusRequest(
        boolean activo
    ) {}
}

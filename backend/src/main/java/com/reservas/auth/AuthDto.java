package com.reservas.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDto {

    private AuthDto() {}

    public record RegisterRequest(
        @NotBlank(message = "El nombre completo es obligatorio")
        @Size(min = 3, max = 120)
        String nombreCompleto,

        @NotBlank(message = "El correo electrónico es obligatorio")
        @Email(message = "Formato de correo electrónico inválido")
        String email,

        @NotBlank(message = "El teléfono es obligatorio")
        @Size(min = 7, max = 30)
        String telefono,

        @NotBlank(message = "La contraseña es obligatoria")
        @Size(min = 8, max = 100, message = "La contraseña debe tener al menos 8 caracteres")
        String password
    ) {}

    public record LoginRequest(
        @NotBlank(message = "El correo electrónico es obligatorio")
        @Email
        String email,

        @NotBlank(message = "La contraseña es obligatoria")
        String password
    ) {}

    public record ForgotPasswordRequest(
        @NotBlank @Email String email
    ) {}

    public record ResetPasswordRequest(
        @NotBlank String token,
        @NotBlank @Size(min = 8, max = 100) String newPassword
    ) {}

    public record UserSummary(
        Long id,
        String nombreCompleto,
        String email,
        String telefono,
        String rol
    ) {}

    public record AuthResponse(
        String token,
        UserSummary user
    ) {}
}

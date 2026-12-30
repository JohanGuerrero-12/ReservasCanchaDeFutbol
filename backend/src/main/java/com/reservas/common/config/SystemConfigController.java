package com.reservas.common.config;

import com.reservas.audit.AuditLog;
import com.reservas.audit.AuditService;
import com.reservas.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.NotBlank;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@Tag(name = "Configuración y Auditoría", description = "Parámetros del sistema y registro de auditoría")
public class SystemConfigController {

    private final SystemConfigService configService;
    private final AuditService auditService;

    public SystemConfigController(SystemConfigService configService, AuditService auditService) {
        this.configService = configService;
        this.auditService = auditService;
    }

    public record UpdateConfigRequest(@NotBlank String valor) {}

    @GetMapping("/api/configuracion/publica")
    @Operation(summary = "Consultar configuración pública del establecimiento")
    public ResponseEntity<Map<String, Object>> getPublicConfig() {
        return ResponseEntity.ok(Map.of(
            "nombreEstablecimiento", configService.getString("NOMBRE_ESTABLECIMIENTO", "Canchas Sinteticas Olé Niza | Futbol"),
            "retencionMinutos", configService.getInt("RETENCION_MINUTOS", 10),
            "horasMinimasCancelacion", configService.getInt("HORAS_MINIMAS_CANCELACION", 1),
            "minutosMinimosCancelacion", configService.getInt("MINUTOS_MINIMOS_CANCELACION", 60),
            "duracionReservaMinutos", configService.getInt("DURACION_RESERVA_MINUTOS", 60),
            "moneda", "COP",
            "zonaHoraria", "America/Bogota"
        ));
    }

    @GetMapping("/api/admin/configuracion")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Listar parámetros de configuración")
    public ResponseEntity<List<SystemConfig>> listAll() {
        return ResponseEntity.ok(configService.listAll());
    }

    @PutMapping("/api/admin/configuracion/{clave}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Actualizar parámetro de configuración")
    public ResponseEntity<SystemConfig> update(
        @PathVariable String clave,
        @RequestBody UpdateConfigRequest request,
        @AuthenticationPrincipal AuthenticatedUser admin
    ) {
        SystemConfig updated = configService.update(clave, request.valor().trim());
        auditService.log(admin.getId(), "ACTUALIZAR_CONFIG", "configuracion_sistema", clave,
            "{\"valor\":\"" + request.valor().trim() + "\"}", null);
        return ResponseEntity.ok(updated);
    }

    @GetMapping("/api/admin/auditoria")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Consultar últimos eventos de auditoría")
    public ResponseEntity<Page<AuditLog>> listAudit(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "30") int size
    ) {
        return ResponseEntity.ok(auditService.listRecent(PageRequest.of(page, Math.min(size, 100))));
    }
}

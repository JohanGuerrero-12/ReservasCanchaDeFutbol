package com.reservas.court;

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
@Tag(name = "Canchas, Horarios, Tarifas y Bloqueos", description = "Consulta pública y administración operativa de la cancha")
public class CourtController {

    private final CourtService courtService;

    public CourtController(CourtService courtService) {
        this.courtService = courtService;
    }

    @GetMapping("/api/canchas")
    @Operation(summary = "Listar canchas")
    public ResponseEntity<List<Court>> listAll() {
        return ResponseEntity.ok(courtService.listAll());
    }

    @GetMapping("/api/canchas/{id}")
    @Operation(summary = "Consultar detalle de una cancha")
    public ResponseEntity<Court> getById(@PathVariable Long id) {
        return ResponseEntity.ok(courtService.getById(id));
    }

    @GetMapping("/api/canchas/{id}/horarios")
    @Operation(summary = "Consultar horarios de operación de la cancha")
    public ResponseEntity<List<OperatingSchedule>> getSchedules(@PathVariable Long id) {
        return ResponseEntity.ok(courtService.getSchedules(id));
    }

    @GetMapping("/api/canchas/{id}/tarifas")
    @Operation(summary = "Consultar tarifas activas e históricas")
    public ResponseEntity<List<Tariff>> getTariffs(@PathVariable Long id) {
        return ResponseEntity.ok(courtService.listTariffs(id));
    }

    @PostMapping("/api/admin/canchas")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Crear nueva cancha")
    public ResponseEntity<Court> createCourt(
        @Valid @RequestBody CourtDto.CreateCourtRequest request,
        @AuthenticationPrincipal AuthenticatedUser admin
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(courtService.createCourt(request, admin.getId()));
    }

    @PutMapping("/api/admin/canchas/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Actualizar información, precio base o estado de la cancha")
    public ResponseEntity<Court> updateCourt(
        @PathVariable Long id,
        @Valid @RequestBody CourtDto.UpdateCourtRequest request,
        @AuthenticationPrincipal AuthenticatedUser admin
    ) {
        return ResponseEntity.ok(courtService.updateCourt(id, request, admin.getId()));
    }

    @PutMapping("/api/admin/canchas/{id}/horarios/{diaSemana}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Actualizar horario de operación para un día (1=Lunes..7=Domingo)")
    public ResponseEntity<OperatingSchedule> updateSchedule(
        @PathVariable Long id,
        @PathVariable int diaSemana,
        @Valid @RequestBody CourtDto.UpdateScheduleRequest request,
        @AuthenticationPrincipal AuthenticatedUser admin
    ) {
        return ResponseEntity.ok(courtService.updateSchedule(id, diaSemana, request, admin.getId()));
    }

    @PostMapping("/api/admin/canchas/{id}/tarifas")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Crear tarifa especial")
    public ResponseEntity<Tariff> createTariff(
        @PathVariable Long id,
        @Valid @RequestBody CourtDto.CreateTariffRequest request,
        @AuthenticationPrincipal AuthenticatedUser admin
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(courtService.createTariff(id, request, admin.getId()));
    }

    @PatchMapping("/api/admin/tarifas/{tariffId}/estado")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Activar o desactivar tarifa")
    public ResponseEntity<Void> toggleTariff(
        @PathVariable Long tariffId,
        @RequestParam boolean activo,
        @AuthenticationPrincipal AuthenticatedUser admin
    ) {
        courtService.toggleTariff(tariffId, activo, admin.getId());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/admin/canchas/{id}/bloqueos")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Listar bloqueos de mantenimiento/eventos")
    public ResponseEntity<List<CourtBlock>> listBlocks(@PathVariable Long id) {
        return ResponseEntity.ok(courtService.listBlocks(id));
    }

    @PostMapping("/api/admin/bloqueos")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Crear bloqueo de mantenimiento o cierre")
    public ResponseEntity<CourtBlock> createBlock(
        @Valid @RequestBody CourtDto.CreateBlockRequest request,
        @AuthenticationPrincipal AuthenticatedUser admin
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(courtService.createBlock(request, admin.getId()));
    }

    @PatchMapping("/api/admin/bloqueos/{blockId}/desactivar")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Desactivar bloqueo")
    public ResponseEntity<Void> deactivateBlock(
        @PathVariable Long blockId,
        @AuthenticationPrincipal AuthenticatedUser admin
    ) {
        courtService.deactivateBlock(blockId, admin.getId());
        return ResponseEntity.noContent().build();
    }
}

package com.reservas.availability;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/disponibilidad")
@Tag(name = "Disponibilidad", description = "Consulta de horarios disponibles y tarifas por fecha")
public class AvailabilityController {

    private final AvailabilityService availabilityService;

    public AvailabilityController(AvailabilityService availabilityService) {
        this.availabilityService = availabilityService;
    }

    @GetMapping
    @Operation(summary = "Consultar disponibilidad de la cancha para una fecha")
    public ResponseEntity<AvailabilityService.DayAvailabilityResponse> getAvailability(
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha,
        @RequestParam(defaultValue = "1") Long canchaId
    ) {
        return ResponseEntity.ok(availabilityService.getAvailability(canchaId, fecha));
    }
}

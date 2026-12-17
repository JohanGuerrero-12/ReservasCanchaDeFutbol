package com.reservas.reports;

import com.reservas.booking.BookingDto;
import com.reservas.common.TimeConstants;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Dashboard y Reportes", description = "Métricas en tiempo real e informes operativos")
public class ReportsController {

    private final ReportsService reportsService;

    public ReportsController(ReportsService reportsService) {
        this.reportsService = reportsService;
    }

    @GetMapping("/dashboard")
    @Operation(summary = "Resumen en tiempo real del dashboard")
    public ResponseEntity<ReportsService.DashboardSummary> getDashboard(
        @RequestParam(defaultValue = "1") Long canchaId
    ) {
        return ResponseEntity.ok(reportsService.getDashboard(canchaId));
    }

    @GetMapping("/reportes/ingresos")
    @Operation(summary = "Reporte de ingresos por rango de fechas")
    public ResponseEntity<ReportsService.IncomeReport> getIncomeReport(
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaDesde,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaHasta
    ) {
        LocalDate today = TimeConstants.nowBogota().toLocalDate();
        LocalDate from = fechaDesde != null ? fechaDesde : today.withDayOfMonth(1);
        LocalDate to = fechaHasta != null ? fechaHasta : today;
        return ResponseEntity.ok(reportsService.getIncomeReport(from, to));
    }

    @GetMapping("/reportes/reservas")
    @Operation(summary = "Reporte filtrado de reservas y cancelaciones")
    public ResponseEntity<List<BookingDto.BookingResponse>> getBookingsReport(
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaDesde,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaHasta,
        @RequestParam(required = false) String estado,
        @RequestParam(required = false) String metodo,
        @RequestParam(required = false) Long clienteId
    ) {
        return ResponseEntity.ok(reportsService.getBookingsReport(fechaDesde, fechaHasta, estado, metodo, clienteId));
    }
}

package com.reservas.booking;

import com.reservas.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@Tag(name = "Reservas", description = "Gestión de reservas digitales, presenciales y cancelaciones")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping("/api/reservas")
    @Operation(summary = "Crear reserva digital (cliente)")
    public ResponseEntity<BookingDto.BookingResponse> createDigital(
        @Valid @RequestBody BookingDto.CreateDigitalBookingRequest request,
        @AuthenticationPrincipal AuthenticatedUser user
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(bookingService.createDigitalBooking(request, user.getId()));
    }

    @GetMapping("/api/reservas/mis-reservas")
    @Operation(summary = "Listar reservas del cliente autenticado")
    public ResponseEntity<List<BookingDto.BookingResponse>> myBookings(
        @AuthenticationPrincipal AuthenticatedUser user
    ) {
        return ResponseEntity.ok(bookingService.listMyBookings(user.getId()));
    }

    @GetMapping("/api/reservas/{id}")
    @Operation(summary = "Consultar detalle de una reserva")
    public ResponseEntity<BookingDto.BookingResponse> getById(
        @PathVariable Long id,
        @AuthenticationPrincipal AuthenticatedUser user
    ) {
        boolean isAdmin = "ADMIN".equals(user.getRoleName());
        return ResponseEntity.ok(bookingService.getBooking(id, user.getId(), isAdmin));
    }

    @PatchMapping("/api/reservas/{id}/cancelar")
    @Operation(summary = "Cancelar una reserva propia (cliente)")
    public ResponseEntity<BookingDto.BookingResponse> cancelByClient(
        @PathVariable Long id,
        @Valid @RequestBody BookingDto.CancelBookingRequest request,
        @AuthenticationPrincipal AuthenticatedUser user
    ) {
        boolean isAdmin = "ADMIN".equals(user.getRoleName());
        return ResponseEntity.ok(bookingService.cancelBooking(id, request.motivo(), user.getId(), isAdmin));
    }

    @GetMapping("/api/admin/reservas")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Listar y filtrar reservas (administrador)")
    public ResponseEntity<List<BookingDto.BookingResponse>> searchAdmin(
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaDesde,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaHasta,
        @RequestParam(required = false) String estado,
        @RequestParam(required = false) String metodo,
        @RequestParam(required = false) Long clienteId,
        @RequestParam(required = false) String codigo
    ) {
        return ResponseEntity.ok(bookingService.searchAdmin(fechaDesde, fechaHasta, estado, metodo, clienteId, codigo));
    }

    @PostMapping("/api/admin/reservas")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Crear reserva presencial (administrador)")
    public ResponseEntity<BookingDto.BookingResponse> createWalkIn(
        @Valid @RequestBody BookingDto.CreateWalkInBookingRequest request,
        @AuthenticationPrincipal AuthenticatedUser admin
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(bookingService.createWalkInBooking(request, admin.getId()));
    }

    @PatchMapping("/api/admin/reservas/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Actualizar estado operativo de reserva")
    public ResponseEntity<BookingDto.BookingResponse> updateStatus(
        @PathVariable Long id,
        @Valid @RequestBody BookingDto.AdminUpdateBookingStatusRequest request,
        @AuthenticationPrincipal AuthenticatedUser admin
    ) {
        return ResponseEntity.ok(bookingService.updateAdminStatus(id, request.estado(), admin.getId()));
    }

    @PatchMapping("/api/admin/reservas/{id}/cancelar")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Cancelar reserva desde panel administrativo")
    public ResponseEntity<BookingDto.BookingResponse> cancelByAdmin(
        @PathVariable Long id,
        @Valid @RequestBody BookingDto.CancelBookingRequest request,
        @AuthenticationPrincipal AuthenticatedUser admin
    ) {
        return ResponseEntity.ok(bookingService.cancelBooking(id, request.motivo(), admin.getId(), true));
    }
}

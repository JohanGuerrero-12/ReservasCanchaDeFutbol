package com.reservas.availability;

import com.reservas.booking.Booking;
import com.reservas.booking.BookingRepository;
import com.reservas.booking.OccupiedSlot;
import com.reservas.booking.OccupiedSlotRepository;
import com.reservas.common.TimeConstants;
import com.reservas.common.exception.ResourceNotFoundException;
import com.reservas.court.*;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AvailabilityService {

    public record SlotStatus(
        LocalTime horaInicio,
        LocalTime horaFin,
        boolean disponible,
        String estadoSlot,
        BigDecimal precio,
        String detalle
    ) {}

    public record DayAvailabilityResponse(
        Long canchaId,
        String canchaNombre,
        String canchaEstado,
        LocalDate fecha,
        List<SlotStatus> slots
    ) {}

    private final CourtRepository courtRepository;
    private final OperatingScheduleRepository scheduleRepository;
    private final CourtBlockRepository blockRepository;
    private final OccupiedSlotRepository occupiedSlotRepository;
    private final BookingRepository bookingRepository;
    private final TariffRepository tariffRepository;
    private final PricingService pricingService;

    public AvailabilityService(
        CourtRepository courtRepository,
        OperatingScheduleRepository scheduleRepository,
        CourtBlockRepository blockRepository,
        OccupiedSlotRepository occupiedSlotRepository,
        BookingRepository bookingRepository,
        TariffRepository tariffRepository,
        PricingService pricingService
    ) {
        this.courtRepository = courtRepository;
        this.scheduleRepository = scheduleRepository;
        this.blockRepository = blockRepository;
        this.occupiedSlotRepository = occupiedSlotRepository;
        this.bookingRepository = bookingRepository;
        this.tariffRepository = tariffRepository;
        this.pricingService = pricingService;
    }

    public DayAvailabilityResponse getAvailability(Long canchaId, LocalDate fecha) {
        Court court = courtRepository.findById(canchaId)
            .orElseThrow(() -> new ResourceNotFoundException("Cancha no encontrada."));

        int dayOfWeek = fecha.getDayOfWeek().getValue();
        OperatingSchedule schedule = scheduleRepository.findByCanchaIdAndDiaSemana(canchaId, dayOfWeek)
            .orElse(null);

        if (schedule == null || !schedule.isActivo()) {
            return new DayAvailabilityResponse(canchaId, court.getNombre(), court.getEstado(), fecha, List.of());
        }

        LocalDateTime now = TimeConstants.nowBogota().toLocalDateTime();
        List<CourtBlock> blocks = blockRepository.findByCanchaIdAndFechaAndActivoTrue(canchaId, fecha);
        List<Tariff> activeTariffs = tariffRepository.findByCanchaIdAndActivoTrueOrderByPrioridadDesc(canchaId);
        Map<LocalTime, OccupiedSlot> occupiedByTime = occupiedSlotRepository.findByCanchaIdAndFecha(canchaId, fecha)
            .stream()
            .collect(Collectors.toMap(OccupiedSlot::getHoraInicio, s -> s, (a, b) -> a));

        Map<Long, Booking> bookingsById = bookingRepository.findByCanchaIdAndFechaOrderByHoraInicioAsc(canchaId, fecha)
            .stream()
            .collect(Collectors.toMap(Booking::getId, b -> b));

        List<SlotStatus> slots = new ArrayList<>();
        LocalTime cursor = schedule.getHoraApertura();
        while (true) {
            LocalTime slotEnd = cursor.plusHours(1);
            // Evitar ciclo infinito cuando LocalTime cruza medianoche (ej. 23:00 + 1h = 00:00)
            if (!slotEnd.isAfter(cursor) || slotEnd.isAfter(schedule.getHoraCierre())) {
                break;
            }
            BigDecimal price = pricingService.calculatePrice(court, fecha, cursor, activeTariffs);
            slots.add(evaluateSlot(court, fecha, cursor, slotEnd, price, now, blocks, occupiedByTime, bookingsById));
            cursor = slotEnd;
        }

        return new DayAvailabilityResponse(canchaId, court.getNombre(), court.getEstado(), fecha, slots);
    }

    private SlotStatus evaluateSlot(
        Court court,
        LocalDate fecha,
        LocalTime start,
        LocalTime end,
        BigDecimal price,
        LocalDateTime now,
        List<CourtBlock> blocks,
        Map<LocalTime, OccupiedSlot> occupiedByTime,
        Map<Long, Booking> bookingsById
    ) {
        if (!"ACTIVA".equals(court.getEstado())) {
            return new SlotStatus(start, end, false, "CANCHA_NO_ACTIVA", price, "Cancha en estado " + court.getEstado());
        }
        if (LocalDateTime.of(fecha, start).isBefore(now)) {
            return new SlotStatus(start, end, false, "PASADO", price, "Horario pasado");
        }
        for (CourtBlock b : blocks) {
            if (start.isBefore(b.getHoraFin()) && end.isAfter(b.getHoraInicio())) {
                return new SlotStatus(start, end, false, "BLOQUEADO", price, b.getTipo() + ": " + b.getMotivo());
            }
        }
        OccupiedSlot occupied = occupiedByTime.get(start);
        if (occupied != null) {
            Booking booking = bookingsById.get(occupied.getReservaId());
            if (booking != null && "PENDIENTE_PAGO".equals(booking.getEstado())
                && booking.getRetencionHasta() != null
                && booking.getRetencionHasta().isBefore(now)) {
                return new SlotStatus(start, end, true, "DISPONIBLE", price, "Disponible");
            }
            String estadoSlot = (booking != null && "PENDIENTE_PAGO".equals(booking.getEstado()))
                ? "RETENIDO"
                : "OCUPADO";
            return new SlotStatus(start, end, false, estadoSlot, price, "Horario reservado");
        }
        return new SlotStatus(start, end, true, "DISPONIBLE", price, "Disponible");
    }
}

package com.reservas.booking;

import com.reservas.audit.AuditService;
import com.reservas.common.TimeConstants;
import com.reservas.common.config.SystemConfigService;
import com.reservas.common.exception.BusinessException;
import com.reservas.common.exception.ConflictException;
import com.reservas.common.exception.ResourceNotFoundException;
import com.reservas.common.exception.UnauthorizedException;
import com.reservas.court.*;
import com.reservas.notification.NotificationService;
import com.reservas.payment.Payment;
import com.reservas.payment.PaymentRepository;
import com.reservas.user.User;
import com.reservas.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

@Service
public class BookingService {

    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private final SecureRandom random = new SecureRandom();

    private final BookingRepository bookingRepository;
    private final OccupiedSlotRepository occupiedSlotRepository;
    private final CourtRepository courtRepository;
    private final OperatingScheduleRepository scheduleRepository;
    private final CourtBlockRepository blockRepository;
    private final UserRepository userRepository;
    private final PricingService pricingService;
    private final SystemConfigService configService;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final PaymentRepository paymentRepository;

    public BookingService(
        BookingRepository bookingRepository,
        OccupiedSlotRepository occupiedSlotRepository,
        CourtRepository courtRepository,
        OperatingScheduleRepository scheduleRepository,
        CourtBlockRepository blockRepository,
        UserRepository userRepository,
        PricingService pricingService,
        SystemConfigService configService,
        NotificationService notificationService,
        AuditService auditService,
        PaymentRepository paymentRepository
    ) {
        this.bookingRepository = bookingRepository;
        this.occupiedSlotRepository = occupiedSlotRepository;
        this.courtRepository = courtRepository;
        this.scheduleRepository = scheduleRepository;
        this.blockRepository = blockRepository;
        this.userRepository = userRepository;
        this.pricingService = pricingService;
        this.configService = configService;
        this.notificationService = notificationService;
        this.auditService = auditService;
        this.paymentRepository = paymentRepository;
    }

    @Transactional
    public BookingDto.BookingResponse createDigitalBooking(BookingDto.CreateDigitalBookingRequest req, Long clientId) {
        User client = userRepository.findById(clientId)
            .orElseThrow(() -> new ResourceNotFoundException("Cliente no encontrado."));

        boolean isOnline = "ONLINE".equals(req.tipoPagoSeleccionado());
        int retentionMinutes = configService.getInt("RETENCION_MINUTOS", 10);
        LocalDateTime now = TimeConstants.nowBogota().toLocalDateTime();

        String initialStatus = isOnline ? "PENDIENTE_PAGO" : "CONFIRMADA";
        LocalDateTime retentionUntil = isOnline ? now.plusMinutes(retentionMinutes) : null;

        Booking saved = createBookingCore(
            req.canchaId(),
            client,
            clientId,
            req.fecha(),
            req.horaInicio(),
            initialStatus,
            "PENDIENTE",
            "DIGITAL",
            retentionUntil,
            req.notas()
        );

        notificationService.register(
            client.getId(),
            saved.getId(),
            "RESERVA_CREADA",
            "Reserva " + saved.getCodigoReserva(),
            isOnline
                ? "Tu horario ha sido retenido por " + retentionMinutes + " minutos mientras completas el pago en línea."
                : "Tu reserva ha sido confirmada para pago presencial."
        );
        return toDto(saved);
    }

    @Transactional
    public BookingDto.BookingResponse createWalkInBooking(BookingDto.CreateWalkInBookingRequest req, Long adminId) {
        User client = userRepository.findById(req.clienteId())
            .orElseThrow(() -> new ResourceNotFoundException("Cliente no encontrado."));

        Booking saved = createBookingCore(
            req.canchaId(),
            client,
            adminId,
            req.fecha(),
            req.horaInicio(),
            "CONFIRMADA",
            req.estadoPagoInicial(),
            "PRESENCIAL",
            null,
            req.notas()
        );

        // Si la reserva presencial inicia PAGADA o PARCIAL, persistir el pago real en la tabla pagos
        if ("PAGADO".equals(req.estadoPagoInicial()) || "PARCIAL".equals(req.estadoPagoInicial())) {
            BigDecimal montoPago;
            if ("PAGADO".equals(req.estadoPagoInicial())) {
                montoPago = saved.getPrecioAplicado();
            } else {
                if (req.montoAbonoInicial() == null || req.montoAbonoInicial().compareTo(BigDecimal.ZERO) <= 0) {
                    throw new BusinessException("Para un abono parcial debes indicar un monto mayor a 0.");
                }
                if (req.montoAbonoInicial().compareTo(saved.getPrecioAplicado()) >= 0) {
                    throw new BusinessException("El abono parcial debe ser menor al valor total de la reserva.");
                }
                montoPago = req.montoAbonoInicial();
            }

            LocalDateTime now = TimeConstants.nowBogota().toLocalDateTime();
            Payment payment = new Payment();
            payment.setReserva(saved);
            payment.setReferenciaUnica("PRES-" + saved.getCodigoReserva() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
            payment.setTipoPago("PRESENCIAL");
            payment.setMetodoPago(req.metodoPagoInicial() != null && !req.metodoPagoInicial().isBlank() ? req.metodoPagoInicial() : "EFECTIVO");
            payment.setMonto(montoPago);
            payment.setMoneda("COP");
            payment.setEstado("APROBADO");
            payment.setComprobanteReference(req.comprobanteReferencia());
            payment.setRegistradoPorId(adminId);
            payment.setConfirmadoEn(now);
            payment.setCreatedAt(now);
            payment.setUpdatedAt(now);
            paymentRepository.save(payment);
        }

        auditService.log(adminId, "CREAR_RESERVA_PRESENCIAL", "reservas", saved.getId().toString(),
            "{\"codigo\":\"" + saved.getCodigoReserva() + "\"}", null);
        return toDto(saved);
    }

    private Booking createBookingCore(
        Long canchaId,
        User client,
        Long creatorId,
        LocalDate fecha,
        LocalTime horaInicio,
        String estado,
        String estadoPago,
        String metodoReserva,
        LocalDateTime retentionUntil,
        String notas
    ) {
        // Bloqueo pesimista sobre la cancha para serializar reservas concurrentes
        Court court = courtRepository.findByIdForUpdate(canchaId)
            .orElseThrow(() -> new ResourceNotFoundException("Cancha no encontrada."));

        if (!"ACTIVA".equals(court.getEstado())) {
            throw new BusinessException("La cancha no está disponible en este momento (estado: " + court.getEstado() + ").");
        }
        if (horaInicio.getMinute() != 0 || horaInicio.getSecond() != 0) {
            throw new BusinessException("Las reservas deben iniciar en hora en punto (ej. 18:00).");
        }

        LocalDateTime now = TimeConstants.nowBogota().toLocalDateTime();
        LocalDateTime slotStart = LocalDateTime.of(fecha, horaInicio);
        if (slotStart.isBefore(now)) {
            throw new BusinessException("No es posible reservar en fechas u horarios pasados.");
        }

        LocalTime horaFin = horaInicio.plusHours(1);
        int dayOfWeek = fecha.getDayOfWeek().getValue();
        OperatingSchedule schedule = scheduleRepository.findByCanchaIdAndDiaSemana(canchaId, dayOfWeek)
            .orElseThrow(() -> new BusinessException("No hay horario de operación configurado para ese día."));

        if (!schedule.isActivo()
            || horaInicio.isBefore(schedule.getHoraApertura())
            || horaFin.isAfter(schedule.getHoraCierre())) {
            throw new BusinessException("El horario solicitado está fuera del horario de atención.");
        }

        List<CourtBlock> blocks = blockRepository.findByCanchaIdAndFechaAndActivoTrue(canchaId, fecha);
        for (CourtBlock block : blocks) {
            if (horaInicio.isBefore(block.getHoraFin()) && horaFin.isAfter(block.getHoraInicio())) {
                throw new ConflictException("El horario está bloqueado por " + block.getTipo().toLowerCase() + ": " + block.getMotivo());
            }
        }

        // Si existe un slot ocupado por una retención ya expirada, liberarlo antes de verificar
        occupiedSlotRepository.findByCanchaIdAndFechaAndHoraInicio(canchaId, fecha, horaInicio)
            .ifPresent(existingSlot -> {
                Booking existingBooking = bookingRepository.findById(existingSlot.getReservaId()).orElse(null);
                if (existingBooking != null
                    && "PENDIENTE_PAGO".equals(existingBooking.getEstado())
                    && existingBooking.getRetencionHasta() != null
                    && existingBooking.getRetencionHasta().isBefore(now)) {
                    existingBooking.setEstado("EXPIRADA");
                    existingBooking.setUpdatedAt(now);
                    bookingRepository.save(existingBooking);
                    occupiedSlotRepository.delete(existingSlot);
                    occupiedSlotRepository.flush();
                } else {
                    throw new ConflictException("El horario acaba de ser ocupado por otra reserva.");
                }
            });

        BigDecimal precio = pricingService.calculatePrice(court, fecha, horaInicio);

        Booking booking = new Booking();
        booking.setCodigoReserva(generateCode());
        booking.setCancha(court);
        booking.setCliente(client);
        booking.setCreadoPorId(creatorId);
        booking.setFecha(fecha);
        booking.setHoraInicio(horaInicio);
        booking.setHoraFin(horaFin);
        booking.setPrecioAplicado(precio);
        booking.setEstado(estado);
        booking.setEstadoPago(estadoPago);
        booking.setMetodoReserva(metodoReserva);
        booking.setRetencionHasta(retentionUntil);
        booking.setNotas(notas);
        booking.setCreatedAt(now);
        booking.setUpdatedAt(now);
        booking = bookingRepository.save(booking);

        OccupiedSlot slot = new OccupiedSlot();
        slot.setCanchaId(canchaId);
        slot.setReservaId(booking.getId());
        slot.setFecha(fecha);
        slot.setHoraInicio(horaInicio);
        slot.setCreatedAt(now);
        occupiedSlotRepository.save(slot);

        return booking;
    }

    @Transactional(readOnly = true)
    public List<BookingDto.BookingResponse> listMyBookings(Long clientId) {
        return bookingRepository.findByClienteIdOrderByFechaDescHoraInicioDesc(clientId)
            .stream()
            .map(this::toDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public BookingDto.BookingResponse getBooking(Long bookingId, Long requesterId, boolean isAdmin) {
        Booking booking = bookingRepository.findDetailedById(bookingId)
            .orElseThrow(() -> new ResourceNotFoundException("Reserva no encontrada."));
        if (!isAdmin && !booking.getCliente().getId().equals(requesterId)) {
            throw new UnauthorizedException("No tienes acceso a esta reserva.");
        }
        return toDto(booking);
    }

    @Transactional(readOnly = true)
    public List<BookingDto.BookingResponse> searchAdmin(
        LocalDate fechaDesde,
        LocalDate fechaHasta,
        String estado,
        String metodo,
        Long clienteId,
        String codigo
    ) {
        String normalizedCode = (codigo != null && !codigo.trim().isEmpty())
            ? codigo.trim().toUpperCase()
            : null;
        return bookingRepository.searchAdmin(fechaDesde, fechaHasta, estado, metodo, clienteId, normalizedCode)
            .stream()
            .map(this::toDto)
            .toList();
    }

    @Transactional
    public BookingDto.BookingResponse cancelBooking(Long bookingId, String motivo, Long requesterId, boolean isAdmin) {
        Booking booking = bookingRepository.findDetailedById(bookingId)
            .orElseThrow(() -> new ResourceNotFoundException("Reserva no encontrada."));

        if (!isAdmin && !booking.getCliente().getId().equals(requesterId)) {
            throw new UnauthorizedException("No puedes cancelar una reserva que no te pertenece.");
        }
        if ("CANCELADA".equals(booking.getEstado()) || "EXPIRADA".equals(booking.getEstado()) || "COMPLETADA".equals(booking.getEstado())) {
            throw new BusinessException("La reserva no puede cancelarse en su estado actual (" + booking.getEstado() + ").");
        }

        LocalDateTime now = TimeConstants.nowBogota().toLocalDateTime();
        LocalDateTime bookingStart = LocalDateTime.of(booking.getFecha(), booking.getHoraInicio());
        if (!isAdmin) {
            if (!bookingStart.isAfter(now)) {
                throw new BusinessException("No puedes cancelar una reserva que ya comenzó o finalizó.");
            }
            int minMinutes = configService.getInt("MINUTOS_MINIMOS_CANCELACION", 60);
            // Permite cancelar exactamente con minMinutes de anticipación (ej. 7:00 PM para 8:00 PM)
            if (now.plusMinutes(minMinutes).isAfter(bookingStart)) {
                throw new BusinessException(
                    "Esta reserva ya no puede cancelarse. Las cancelaciones deben realizarse con al menos una hora de anticipación."
                );
            }
        }

        String finalMotivo = (motivo != null && !motivo.trim().isEmpty())
            ? motivo.trim()
            : "Cancelada por el usuario";

        booking.setEstado("CANCELADA");
        booking.setMotivoCancelacion(finalMotivo);
        booking.setCanceladoPorId(requesterId);
        booking.setCanceladoEn(now);
        booking.setUpdatedAt(now);
        booking = bookingRepository.save(booking);

        occupiedSlotRepository.deleteByReservaId(booking.getId());

        BigDecimal paid = paymentRepository.sumApprovedByBookingId(booking.getId());
        boolean hasPayments = paid.compareTo(BigDecimal.ZERO) > 0;

        auditService.log(requesterId, "CANCELAR_RESERVA", "reservas", booking.getId().toString(),
            "{\"motivo\":\"" + finalMotivo.replace("\"", "'") + "\",\"tienePagos\":" + hasPayments + "}", null);
        notificationService.register(
            booking.getCliente().getId(),
            booking.getId(),
            "RESERVA_CANCELADA",
            "Reserva cancelada: " + booking.getCodigoReserva(),
            hasPayments
                ? "Tu reserva fue cancelada. Tiene pagos registrados por " + paid + " COP pendientes de gestión administrativa."
                : "Tu reserva fue cancelada y el horario quedó disponible."
        );
        return toDto(booking);
    }

    @Transactional
    public BookingDto.BookingResponse updateAdminStatus(Long bookingId, String newStatus, Long adminId) {
        Booking booking = bookingRepository.findById(bookingId)
            .orElseThrow(() -> new ResourceNotFoundException("Reserva no encontrada."));
        if ("CANCELADA".equals(booking.getEstado()) || "EXPIRADA".equals(booking.getEstado())) {
            throw new BusinessException("No se puede cambiar el estado de una reserva cancelada o expirada.");
        }
        booking.setEstado(newStatus);
        booking.setUpdatedAt(TimeConstants.nowBogota().toLocalDateTime());
        booking = bookingRepository.save(booking);
        auditService.log(adminId, "ACTUALIZAR_ESTADO_RESERVA", "reservas", bookingId.toString(),
            "{\"estado\":\"" + newStatus + "\"}", null);
        return toDto(booking);
    }

    @Transactional
    public int expirePendingBookings() {
        LocalDateTime now = TimeConstants.nowBogota().toLocalDateTime();
        List<Booking> expired = bookingRepository.findByEstadoAndRetencionHastaLessThanEqual("PENDIENTE_PAGO", now);
        for (Booking b : expired) {
            b.setEstado("EXPIRADA");
            b.setUpdatedAt(now);
            bookingRepository.save(b);
            occupiedSlotRepository.deleteByReservaId(b.getId());
            notificationService.register(
                b.getCliente().getId(),
                b.getId(),
                "RETENCION_EXPIRADA",
                "Reserva expirada: " + b.getCodigoReserva(),
                "El tiempo de retención para completar el pago en línea venció y el horario fue liberado."
            );
        }
        return expired.size();
    }

    public BookingDto.BookingResponse toDto(Booking b) {
        int duracionMin = (int) java.time.Duration.between(b.getHoraInicio(), b.getHoraFin()).toMinutes();
        List<Payment> payments = paymentRepository.findByReservaIdOrderByCreatedAtDesc(b.getId());
        BigDecimal paid = payments.stream()
            .filter(p -> "APROBADO".equals(p.getEstado()))
            .map(Payment::getMonto)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal pending = b.getPrecioAplicado().subtract(paid).max(BigDecimal.ZERO);
        String metodoPago = payments.stream()
            .filter(p -> "APROBADO".equals(p.getEstado()))
            .map(Payment::getMetodoPago)
            .findFirst()
            .orElse(payments.isEmpty() ? "-" : payments.get(0).getMetodoPago());

        return new BookingDto.BookingResponse(
            b.getId(),
            b.getCodigoReserva(),
            b.getCancha().getId(),
            b.getCancha().getNombre(),
            b.getCancha().getModalidad(),
            b.getCliente().getId(),
            b.getCliente().getNombreCompleto(),
            b.getCliente().getEmail(),
            b.getCliente().getTelefono(),
            b.getFecha(),
            b.getHoraInicio(),
            b.getHoraFin(),
            duracionMin,
            b.getPrecioAplicado(),
            paid,
            pending,
            metodoPago,
            paid.compareTo(BigDecimal.ZERO) > 0,
            b.getEstado(),
            b.getEstadoPago(),
            b.getMetodoReserva(),
            b.getRetencionHasta(),
            b.getMotivoCancelacion(),
            b.getNotas(),
            b.getCreatedAt()
        );
    }

    private String generateCode() {
        StringBuilder sb = new StringBuilder("RES-");
        for (int i = 0; i < 6; i++) {
            sb.append(CODE_CHARS.charAt(random.nextInt(CODE_CHARS.length())));
        }
        return sb.toString();
    }
}

package com.reservas.court;

import com.reservas.audit.AuditService;
import com.reservas.common.TimeConstants;
import com.reservas.common.exception.BusinessException;
import com.reservas.common.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class CourtService {

    private final CourtRepository courtRepository;
    private final OperatingScheduleRepository scheduleRepository;
    private final TariffRepository tariffRepository;
    private final CourtBlockRepository blockRepository;
    private final AuditService auditService;

    public CourtService(
        CourtRepository courtRepository,
        OperatingScheduleRepository scheduleRepository,
        TariffRepository tariffRepository,
        CourtBlockRepository blockRepository,
        AuditService auditService
    ) {
        this.courtRepository = courtRepository;
        this.scheduleRepository = scheduleRepository;
        this.tariffRepository = tariffRepository;
        this.blockRepository = blockRepository;
        this.auditService = auditService;
    }

    public List<Court> listAll() {
        return courtRepository.findAll();
    }

    public Court getById(Long id) {
        return courtRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Cancha no encontrada."));
    }

    @Transactional
    public Court createCourt(CourtDto.CreateCourtRequest req, Long adminId) {
        LocalDateTime now = TimeConstants.nowBogota().toLocalDateTime();
        Court court = new Court();
        court.setNombre(req.nombre().trim());
        court.setModalidad(req.modalidad().trim());
        court.setDescripcion(req.descripcion());
        court.setTipoSuperficie(req.tipoSuperficie().trim());
        court.setCapacidadJugadores(req.capacidadJugadores());
        court.setPrecioBaseHora(req.precioBaseHora());
        court.setEstado(req.estado());
        court.setDireccion(req.direccion().trim());
        court.setTelefonoContacto(req.telefonoContacto().trim());
        court.setEmailContacto(req.emailContacto());
        court.setImagenUrl(req.imagenUrl());
        court.setCaracteristicasJson(req.caracteristicasJson());
        court.setCreatedAt(now);
        court.setUpdatedAt(now);
        court = courtRepository.save(court);

        for (int day = 1; day <= 7; day++) {
            OperatingSchedule s = new OperatingSchedule();
            s.setCanchaId(court.getId());
            s.setDiaSemana(day);
            s.setHoraApertura(java.time.LocalTime.of(day == 7 ? 8 : 7, 0));
            s.setHoraCierre(java.time.LocalTime.of(day == 6 ? 23 : 22, 0));
            s.setActivo(true);
            s.setCreatedAt(now);
            s.setUpdatedAt(now);
            scheduleRepository.save(s);
        }

        auditService.log(adminId, "CREAR_CANCHA", "canchas", court.getId().toString(),
            "{\"modalidad\":\"" + court.getModalidad() + "\"}", null);
        return court;
    }

    @Transactional
    public Court updateCourt(Long id, CourtDto.UpdateCourtRequest req, Long adminId) {
        Court court = getById(id);
        court.setNombre(req.nombre().trim());
        court.setModalidad(req.modalidad().trim());
        court.setDescripcion(req.descripcion());
        court.setTipoSuperficie(req.tipoSuperficie().trim());
        court.setCapacidadJugadores(req.capacidadJugadores());
        court.setPrecioBaseHora(req.precioBaseHora());
        court.setEstado(req.estado());
        court.setDireccion(req.direccion().trim());
        court.setTelefonoContacto(req.telefonoContacto().trim());
        court.setEmailContacto(req.emailContacto());
        court.setImagenUrl(req.imagenUrl());
        court.setCaracteristicasJson(req.caracteristicasJson());
        court.setUpdatedAt(TimeConstants.nowBogota().toLocalDateTime());
        court = courtRepository.save(court);

        auditService.log(adminId, "ACTUALIZAR_CANCHA", "canchas", id.toString(),
            "{\"estado\":\"" + court.getEstado() + "\"}", null);
        return court;
    }

    public List<OperatingSchedule> getSchedules(Long canchaId) {
        return scheduleRepository.findByCanchaIdOrderByDiaSemanaAsc(canchaId);
    }

    @Transactional
    public OperatingSchedule updateSchedule(Long canchaId, int diaSemana, CourtDto.UpdateScheduleRequest req, Long adminId) {
        if (!req.horaCierre().isAfter(req.horaApertura())) {
            throw new BusinessException("La hora de cierre debe ser posterior a la hora de apertura.");
        }
        OperatingSchedule schedule = scheduleRepository.findByCanchaIdAndDiaSemana(canchaId, diaSemana)
            .orElseThrow(() -> new ResourceNotFoundException("Horario de operación no encontrado."));
        schedule.setHoraApertura(req.horaApertura());
        schedule.setHoraCierre(req.horaCierre());
        schedule.setActivo(req.activo());
        schedule.setUpdatedAt(TimeConstants.nowBogota().toLocalDateTime());
        schedule = scheduleRepository.save(schedule);

        auditService.log(adminId, "ACTUALIZAR_HORARIO", "horarios_operacion", schedule.getId().toString(), null, null);
        return schedule;
    }

    public List<Tariff> listTariffs(Long canchaId) {
        return tariffRepository.findByCanchaIdOrderByPrioridadDesc(canchaId);
    }

    @Transactional
    public Tariff createTariff(Long canchaId, CourtDto.CreateTariffRequest req, Long adminId) {
        if (!req.horaFin().isAfter(req.horaInicio())) {
            throw new BusinessException("La hora fin de la tarifa debe ser posterior a la hora inicio.");
        }
        LocalDateTime now = TimeConstants.nowBogota().toLocalDateTime();
        Tariff tariff = new Tariff();
        tariff.setCanchaId(canchaId);
        tariff.setNombre(req.nombre().trim());
        tariff.setDiaSemana(req.diaSemana());
        tariff.setHoraInicio(req.horaInicio());
        tariff.setHoraFin(req.horaFin());
        tariff.setPrecio(req.precio());
        tariff.setEsFinDeSemana(req.esFinDeSemana());
        tariff.setPrioridad(req.prioridad());
        tariff.setActivo(req.activo());
        tariff.setFechaInicioVigencia(req.fechaInicioVigencia());
        tariff.setFechaFinVigencia(req.fechaFinVigencia());
        tariff.setCreatedAt(now);
        tariff.setUpdatedAt(now);
        tariff = tariffRepository.save(tariff);

        auditService.log(adminId, "CREAR_TARIFA", "tarifas", tariff.getId().toString(), null, null);
        return tariff;
    }

    @Transactional
    public void toggleTariff(Long tariffId, boolean activo, Long adminId) {
        Tariff tariff = tariffRepository.findById(tariffId)
            .orElseThrow(() -> new ResourceNotFoundException("Tarifa no encontrada."));
        tariff.setActivo(activo);
        tariff.setUpdatedAt(TimeConstants.nowBogota().toLocalDateTime());
        tariffRepository.save(tariff);
        auditService.log(adminId, "CAMBIAR_ESTADO_TARIFA", "tarifas", tariffId.toString(), null, null);
    }

    public List<CourtBlock> listBlocks(Long canchaId) {
        return blockRepository.findByCanchaIdOrderByFechaDescHoraInicioAsc(canchaId);
    }

    @Transactional
    public CourtBlock createBlock(CourtDto.CreateBlockRequest req, Long adminId) {
        if (!req.horaFin().isAfter(req.horaInicio())) {
            throw new BusinessException("La hora fin del bloqueo debe ser posterior a la hora inicio.");
        }
        LocalDateTime now = TimeConstants.nowBogota().toLocalDateTime();
        CourtBlock block = new CourtBlock();
        block.setCanchaId(req.canchaId());
        block.setFecha(req.fecha());
        block.setHoraInicio(req.horaInicio());
        block.setHoraFin(req.horaFin());
        block.setTipo(req.tipo());
        block.setMotivo(req.motivo().trim());
        block.setCreadoPorId(adminId);
        block.setActivo(true);
        block.setCreatedAt(now);
        block.setUpdatedAt(now);
        block = blockRepository.save(block);

        auditService.log(adminId, "CREAR_BLOQUEO", "bloqueos_cancha", block.getId().toString(), null, null);
        return block;
    }

    @Transactional
    public void deactivateBlock(Long blockId, Long adminId) {
        CourtBlock block = blockRepository.findById(blockId)
            .orElseThrow(() -> new ResourceNotFoundException("Bloqueo no encontrado."));
        block.setActivo(false);
        block.setUpdatedAt(TimeConstants.nowBogota().toLocalDateTime());
        blockRepository.save(block);
        auditService.log(adminId, "DESACTIVAR_BLOQUEO", "bloqueos_cancha", blockId.toString(), null, null);
    }
}

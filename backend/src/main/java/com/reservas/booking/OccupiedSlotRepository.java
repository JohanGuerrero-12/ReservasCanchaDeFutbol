package com.reservas.booking;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

public interface OccupiedSlotRepository extends JpaRepository<OccupiedSlot, Long> {
    boolean existsByCanchaIdAndFechaAndHoraInicio(Long canchaId, LocalDate fecha, LocalTime horaInicio);
    Optional<OccupiedSlot> findByCanchaIdAndFechaAndHoraInicio(Long canchaId, LocalDate fecha, LocalTime horaInicio);
    List<OccupiedSlot> findByCanchaIdAndFecha(Long canchaId, LocalDate fecha);
    void deleteByReservaId(Long reservaId);
}

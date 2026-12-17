package com.reservas.court;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OperatingScheduleRepository extends JpaRepository<OperatingSchedule, Long> {
    List<OperatingSchedule> findByCanchaIdOrderByDiaSemanaAsc(Long canchaId);
    Optional<OperatingSchedule> findByCanchaIdAndDiaSemana(Long canchaId, int diaSemana);
}

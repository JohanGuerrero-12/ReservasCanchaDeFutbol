package com.reservas.court;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface CourtBlockRepository extends JpaRepository<CourtBlock, Long> {
    List<CourtBlock> findByCanchaIdAndFechaAndActivoTrue(Long canchaId, LocalDate fecha);
    List<CourtBlock> findByCanchaIdOrderByFechaDescHoraInicioAsc(Long canchaId);
}

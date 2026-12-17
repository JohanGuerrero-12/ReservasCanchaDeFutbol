package com.reservas.court;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TariffRepository extends JpaRepository<Tariff, Long> {
    List<Tariff> findByCanchaIdAndActivoTrueOrderByPrioridadDesc(Long canchaId);
    List<Tariff> findByCanchaIdOrderByPrioridadDesc(Long canchaId);
}

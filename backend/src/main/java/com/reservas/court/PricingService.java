package com.reservas.court;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@Service
public class PricingService {

    private final TariffRepository tariffRepository;

    public PricingService(TariffRepository tariffRepository) {
        this.tariffRepository = tariffRepository;
    }

    public BigDecimal calculatePrice(Court court, LocalDate date, LocalTime startTime) {
        List<Tariff> activeTariffs = tariffRepository.findByCanchaIdAndActivoTrueOrderByPrioridadDesc(court.getId());
        return calculatePrice(court, date, startTime, activeTariffs);
    }

    public BigDecimal calculatePrice(Court court, LocalDate date, LocalTime startTime, List<Tariff> activeTariffs) {
        int dayOfWeek = date.getDayOfWeek().getValue();
        boolean isWeekend = date.getDayOfWeek() == DayOfWeek.SATURDAY || date.getDayOfWeek() == DayOfWeek.SUNDAY;

        for (Tariff t : activeTariffs) {
            if (!t.isActivo()) continue;
            if (t.getFechaInicioVigencia() != null && date.isBefore(t.getFechaInicioVigencia())) continue;
            if (t.getFechaFinVigencia() != null && date.isAfter(t.getFechaFinVigencia())) continue;
            if (t.getDiaSemana() != null && !t.getDiaSemana().equals(dayOfWeek)) continue;
            if (t.isEsFinDeSemana() && !isWeekend) continue;
            if (!t.isEsFinDeSemana() && t.getDiaSemana() == null && isWeekend) continue;

            if (!startTime.isBefore(t.getHoraInicio()) && startTime.isBefore(t.getHoraFin())) {
                return t.getPrecio();
            }
        }
        return court.getPrecioBaseHora();
    }
}

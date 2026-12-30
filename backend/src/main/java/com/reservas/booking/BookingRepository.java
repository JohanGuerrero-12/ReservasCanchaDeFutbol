package com.reservas.booking;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    @Query("""
        SELECT b FROM Booking b
        JOIN FETCH b.cliente
        JOIN FETCH b.cancha
        WHERE b.cliente.id = :clienteId
        ORDER BY b.fecha DESC, b.horaInicio DESC
        """)
    List<Booking> findByClienteIdOrderByFechaDescHoraInicioDesc(@Param("clienteId") Long clienteId);

    @Query("""
        SELECT b FROM Booking b
        JOIN FETCH b.cliente
        JOIN FETCH b.cancha
        WHERE b.id = :id
        """)
    Optional<Booking> findDetailedById(@Param("id") Long id);

    List<Booking> findByCanchaIdAndFechaOrderByHoraInicioAsc(Long canchaId, LocalDate fecha);

    List<Booking> findByFechaBetweenOrderByFechaAscHoraInicioAsc(LocalDate inicio, LocalDate fin);

    List<Booking> findByEstadoAndRetencionHastaLessThanEqual(String estado, LocalDateTime now);

    Optional<Booking> findByCanchaIdAndFechaAndHoraInicioAndEstado(
        Long canchaId,
        LocalDate fecha,
        LocalTime horaInicio,
        String estado
    );

    @Query("""
        SELECT b FROM Booking b
        JOIN FETCH b.cliente
        JOIN FETCH b.cancha
        WHERE (:fechaDesde IS NULL OR b.fecha >= :fechaDesde)
          AND (:fechaHasta IS NULL OR b.fecha <= :fechaHasta)
          AND (:estado IS NULL OR b.estado = :estado)
          AND (:metodo IS NULL OR b.metodoReserva = :metodo)
          AND (:clienteId IS NULL OR b.cliente.id = :clienteId)
          AND (:codigo IS NULL OR UPPER(b.codigoReserva) LIKE CONCAT('%', :codigo, '%'))
        ORDER BY b.fecha DESC, b.horaInicio DESC
        """)
    List<Booking> searchAdmin(
        @Param("fechaDesde") LocalDate fechaDesde,
        @Param("fechaHasta") LocalDate fechaHasta,
        @Param("estado") String estado,
        @Param("metodo") String metodo,
        @Param("clienteId") Long clienteId,
        @Param("codigo") String codigo
    );
}

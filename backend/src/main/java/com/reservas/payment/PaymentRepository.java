package com.reservas.payment;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    Optional<Payment> findByReferenciaUnica(String referenciaUnica);
    Optional<Payment> findByPasarelaTransaccionId(String pasarelaTransaccionId);
    List<Payment> findByReservaIdOrderByCreatedAtDesc(Long reservaId);

    @Query("SELECT p FROM Payment p JOIN FETCH p.reserva r WHERE r.cliente.id = :clienteId ORDER BY p.createdAt DESC")
    List<Payment> findByClientId(@Param("clienteId") Long clienteId);

    @Query("SELECT p FROM Payment p JOIN FETCH p.reserva r JOIN FETCH r.cliente ORDER BY p.createdAt DESC")
    List<Payment> findAllWithBooking();

    @Query("SELECT COALESCE(SUM(p.monto), 0) FROM Payment p WHERE p.reserva.id = :reservaId AND p.estado = 'APROBADO'")
    BigDecimal sumApprovedByBookingId(@Param("reservaId") Long reservaId);

    @Query("SELECT COALESCE(SUM(p.monto), 0) FROM Payment p WHERE p.estado = 'APROBADO' AND p.confirmadoEn >= :inicio AND p.confirmadoEn < :fin")
    BigDecimal sumApprovedBetween(@Param("inicio") LocalDateTime inicio, @Param("fin") LocalDateTime fin);
}

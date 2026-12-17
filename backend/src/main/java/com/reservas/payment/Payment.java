package com.reservas.payment;

import com.reservas.booking.Booking;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "pagos")
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reserva_id", nullable = false)
    private Booking reserva;

    @Column(name = "referencia_unica", nullable = false, unique = true, length = 80)
    private String referenciaUnica;

    @Column(name = "tipo_pago", nullable = false, length = 20)
    private String tipoPago;

    @Column(name = "metodo_pago", nullable = false, length = 30)
    private String metodoPago;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal monto;

    @Column(nullable = false, length = 10)
    private String moneda = "COP";

    @Column(nullable = false, length = 20)
    private String estado;

    @Column(name = "pasarela_transaccion_id", unique = true, length = 120)
    private String pasarelaTransaccionId;

    @Column(name = "comprobante_referencia", length = 120)
    private String comprobanteReference;

    @Column(name = "registrado_por_id")
    private Long registradoPorId;

    @Column(name = "payload_webhook_json", columnDefinition = "TEXT")
    private String payloadWebhookJson;

    @Column(name = "confirmado_en")
    private LocalDateTime confirmadoEn;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public Long getId() { return id; }
    public Booking getReserva() { return reserva; }
    public void setReserva(Booking reserva) { this.reserva = reserva; }
    public String getReferenciaUnica() { return referenciaUnica; }
    public void setReferenciaUnica(String referenciaUnica) { this.referenciaUnica = referenciaUnica; }
    public String getTipoPago() { return tipoPago; }
    public void setTipoPago(String tipoPago) { this.tipoPago = tipoPago; }
    public String getMetodoPago() { return metodoPago; }
    public void setMetodoPago(String metodoPago) { this.metodoPago = metodoPago; }
    public BigDecimal getMonto() { return monto; }
    public void setMonto(BigDecimal monto) { this.monto = monto; }
    public String getMoneda() { return moneda; }
    public void setMoneda(String moneda) { this.moneda = moneda; }
    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }
    public String getPasarelaTransaccionId() { return pasarelaTransaccionId; }
    public void setPasarelaTransaccionId(String pasarelaTransaccionId) { this.pasarelaTransaccionId = pasarelaTransaccionId; }
    public String getComprobanteReference() { return comprobanteReference; }
    public void setComprobanteReference(String comprobanteReference) { this.comprobanteReference = comprobanteReference; }
    public Long getRegistradoPorId() { return registradoPorId; }
    public void setRegistradoPorId(Long registradoPorId) { this.registradoPorId = registradoPorId; }
    public String getPayloadWebhookJson() { return payloadWebhookJson; }
    public void setPayloadWebhookJson(String payloadWebhookJson) { this.payloadWebhookJson = payloadWebhookJson; }
    public LocalDateTime getConfirmadoEn() { return confirmadoEn; }
    public void setConfirmadoEn(LocalDateTime confirmadoEn) { this.confirmadoEn = confirmadoEn; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}

package com.reservas.common.config;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "configuracion_sistema")
public class SystemConfig {

    @Id
    @Column(length = 80)
    private String clave;

    @Column(nullable = false, length = 255)
    private String valor;

    @Column(nullable = false, length = 255)
    private String descripcion;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public String getClave() { return clave; }
    public void setClave(String clave) { this.clave = clave; }
    public String getValor() { return valor; }
    public void setValor(String valor) { this.valor = valor; }
    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}

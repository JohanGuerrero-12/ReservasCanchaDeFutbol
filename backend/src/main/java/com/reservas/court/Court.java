package com.reservas.court;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "canchas")
public class Court {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String nombre;

    @Column(nullable = false, length = 30)
    private String modalidad = "5 vs 5";

    @Column(columnDefinition = "TEXT")
    private String descripcion;

    @Column(name = "tipo_superficie", nullable = false, length = 80)
    private String tipoSuperficie;

    @Column(name = "capacidad_jugadores", nullable = false)
    private int capacidadJugadores;

    @Column(name = "precio_base_hora", nullable = false, precision = 12, scale = 2)
    private BigDecimal precioBaseHora;

    @Column(nullable = false, length = 20)
    private String estado = "ACTIVA";

    @Column(nullable = false, length = 255)
    private String direccion;

    @Column(name = "telefono_contacto", nullable = false, length = 30)
    private String telefonoContacto;

    @Column(name = "email_contacto", length = 150)
    private String emailContacto;

    @Column(name = "imagen_url", length = 500)
    private String imagenUrl;

    @Column(name = "caracteristicas_json", columnDefinition = "TEXT")
    private String caracteristicasJson;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public Long getId() { return id; }
    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }
    public String getModalidad() { return modalidad; }
    public void setModalidad(String modalidad) { this.modalidad = modalidad; }
    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
    public String getTipoSuperficie() { return tipoSuperficie; }
    public void setTipoSuperficie(String tipoSuperficie) { this.tipoSuperficie = tipoSuperficie; }
    public int getCapacidadJugadores() { return capacidadJugadores; }
    public void setCapacidadJugadores(int capacidadJugadores) { this.capacidadJugadores = capacidadJugadores; }
    public BigDecimal getPrecioBaseHora() { return precioBaseHora; }
    public void setPrecioBaseHora(BigDecimal precioBaseHora) { this.precioBaseHora = precioBaseHora; }
    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }
    public String getDireccion() { return direccion; }
    public void setDireccion(String direccion) { this.direccion = direccion; }
    public String getTelefonoContacto() { return telefonoContacto; }
    public void setTelefonoContacto(String telefonoContacto) { this.telefonoContacto = telefonoContacto; }
    public String getEmailContacto() { return emailContacto; }
    public void setEmailContacto(String emailContacto) { this.emailContacto = emailContacto; }
    public String getImagenUrl() { return imagenUrl; }
    public void setImagenUrl(String imagenUrl) { this.imagenUrl = imagenUrl; }
    public String getCaracteristicasJson() { return caracteristicasJson; }
    public void setCaracteristicasJson(String caracteristicasJson) { this.caracteristicasJson = caracteristicasJson; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}

package com.reservas.notification;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByUsuarioIdOrderByCreatedAtDesc(Long usuarioId);
}

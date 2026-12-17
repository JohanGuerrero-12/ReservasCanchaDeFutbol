package com.reservas.notification;

import com.reservas.common.TimeConstants;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    private final NotificationRepository repository;

    public NotificationService(NotificationRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public void register(Long usuarioId, Long reservaId, String tipo, String asunto, String mensaje) {
        Notification notification = new Notification();
        notification.setUsuarioId(usuarioId);
        notification.setReservaId(reservaId);
        notification.setTipo(tipo);
        notification.setCanal("SISTEMA");
        notification.setAsunto(asunto);
        notification.setMensaje(mensaje);
        notification.setEstado("REGISTRADA");
        notification.setCreatedAt(TimeConstants.nowBogota().toLocalDateTime());
        repository.save(notification);
    }
}

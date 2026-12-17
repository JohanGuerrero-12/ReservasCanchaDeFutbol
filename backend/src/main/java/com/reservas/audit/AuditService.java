package com.reservas.audit;

import com.reservas.common.TimeConstants;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditService {

    private final AuditLogRepository repository;

    public AuditService(AuditLogRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public void log(Long usuarioId, String accion, String entidad, String entidadId, String detalle, String ipOrigen) {
        AuditLog log = new AuditLog();
        log.setUsuarioId(usuarioId);
        log.setAccion(accion);
        log.setEntidad(entidad);
        log.setEntidadId(entidadId);
        log.setDetalleJson(detalle);
        log.setIpOrigen(ipOrigen);
        log.setCreatedAt(TimeConstants.nowBogota().toLocalDateTime());
        repository.save(log);
    }

    public Page<AuditLog> listRecent(Pageable pageable) {
        return repository.findAllByOrderByCreatedAtDesc(pageable);
    }
}

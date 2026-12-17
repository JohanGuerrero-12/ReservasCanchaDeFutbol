package com.reservas.common.config;

import com.reservas.common.TimeConstants;
import com.reservas.common.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class SystemConfigService {

    private final SystemConfigRepository repository;

    public SystemConfigService(SystemConfigRepository repository) {
        this.repository = repository;
    }

    public int getInt(String key, int defaultValue) {
        return repository.findById(key)
            .map(cfg -> {
                try {
                    return Integer.parseInt(cfg.getValor().trim());
                } catch (NumberFormatException e) {
                    return defaultValue;
                }
            })
            .orElse(defaultValue);
    }

    public String getString(String key, String defaultValue) {
        return repository.findById(key)
            .map(SystemConfig::getValor)
            .orElse(defaultValue);
    }

    public List<SystemConfig> listAll() {
        return repository.findAll();
    }

    @Transactional
    public SystemConfig update(String key, String value) {
        SystemConfig config = repository.findById(key)
            .orElseThrow(() -> new ResourceNotFoundException("Configuración no encontrada: " + key));
        config.setValor(value);
        config.setUpdatedAt(TimeConstants.nowBogota().toLocalDateTime());
        return repository.save(config);
    }
}

-- ============================================================================
-- V4: Tabla de imágenes de canchas, especificaciones oficiales y política de
--     cancelación de 60 minutos
-- ============================================================================

CREATE TABLE cancha_imagenes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    cancha_id BIGINT NOT NULL,
    nombre_archivo VARCHAR(255) NOT NULL,
    ruta_relativa VARCHAR(500) NOT NULL,
    tipo_mime VARCHAR(60) NOT NULL,
    tamano_bytes BIGINT NOT NULL,
    es_principal BOOLEAN NOT NULL DEFAULT FALSE,
    orden INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_cancha_imagenes_cancha FOREIGN KEY (cancha_id) REFERENCES canchas(id),
    INDEX idx_cancha_imagenes_cancha (cancha_id, es_principal)
);

-- Actualizar especificaciones oficiales en todas las canchas existentes
UPDATE canchas
SET caracteristicas_json = '["Iluminación LED","Grama sintética profesional","Parqueadero","Zona de hidratación","Tienda de comestibles","Zona de descanso"]';

-- Política de cancelación: 60 minutos (1 hora) de anticipación
UPDATE configuracion_sistema
SET valor = '1'
WHERE clave = 'HORAS_MINIMAS_CANCELACION';

INSERT INTO configuracion_sistema (clave, valor, descripcion) VALUES
('MINUTOS_MINIMOS_CANCELACION', '60', 'Anticipación mínima en minutos para cancelación por parte del cliente');

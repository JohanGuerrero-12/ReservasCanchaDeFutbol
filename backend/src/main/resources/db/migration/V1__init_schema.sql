-- ============================================================================
-- V1: Esquema inicial normalizado - Sistema de Reservas de Cancha Sintética
-- Moneda: COP | Zona Horaria: America/Bogota
-- ============================================================================

CREATE TABLE roles (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(30) NOT NULL UNIQUE,
    descripcion VARCHAR(150) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE usuarios (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    rol_id BIGINT NOT NULL,
    nombre_completo VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    telefono VARCHAR(30) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    intentos_fallidos INT NOT NULL DEFAULT 0,
    bloqueado_hasta DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_usuarios_rol FOREIGN KEY (rol_id) REFERENCES roles(id),
    INDEX idx_usuarios_email (email),
    INDEX idx_usuarios_rol (rol_id)
);

CREATE TABLE tokens_recuperacion (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    usuario_id BIGINT NOT NULL,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    expira_en DATETIME NOT NULL,
    usado BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tokens_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    INDEX idx_tokens_usuario (usuario_id)
);

CREATE TABLE canchas (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    descripcion TEXT NULL,
    tipo_superficie VARCHAR(80) NOT NULL,
    capacidad_jugadores INT NOT NULL,
    precio_base_hora DECIMAL(12,2) NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'ACTIVA',
    direccion VARCHAR(255) NOT NULL,
    telefono_contacto VARCHAR(30) NOT NULL,
    email_contacto VARCHAR(150) NULL,
    imagen_url VARCHAR(500) NULL,
    caracteristicas_json TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_cancha_precio_positivo CHECK (precio_base_hora >= 0),
    CONSTRAINT chk_cancha_estado CHECK (estado IN ('ACTIVA', 'INACTIVA', 'MANTENIMIENTO'))
);

CREATE TABLE horarios_operacion (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    cancha_id BIGINT NOT NULL,
    dia_semana TINYINT NOT NULL,
    hora_apertura TIME NOT NULL,
    hora_cierre TIME NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_horarios_cancha FOREIGN KEY (cancha_id) REFERENCES canchas(id),
    CONSTRAINT uq_horario_cancha_dia UNIQUE (cancha_id, dia_semana),
    CONSTRAINT chk_dia_semana CHECK (dia_semana BETWEEN 1 AND 7)
);

CREATE TABLE tarifas (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    cancha_id BIGINT NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    dia_semana TINYINT NULL,
    hora_inicio TIME NOT NULL,
    hora_fin TIME NOT NULL,
    precio DECIMAL(12,2) NOT NULL,
    es_fin_de_semana BOOLEAN NOT NULL DEFAULT FALSE,
    prioridad INT NOT NULL DEFAULT 1,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_inicio_vigencia DATE NULL,
    fecha_fin_vigencia DATE NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_tarifas_cancha FOREIGN KEY (cancha_id) REFERENCES canchas(id),
    CONSTRAINT chk_tarifa_precio_positivo CHECK (precio >= 0),
    INDEX idx_tarifas_cancha_activo (cancha_id, activo)
);

CREATE TABLE bloqueos_cancha (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    cancha_id BIGINT NOT NULL,
    fecha DATE NOT NULL,
    hora_inicio TIME NOT NULL,
    hora_fin TIME NOT NULL,
    tipo VARCHAR(30) NOT NULL,
    motivo VARCHAR(255) NOT NULL,
    creado_por_id BIGINT NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_bloqueos_cancha FOREIGN KEY (cancha_id) REFERENCES canchas(id),
    CONSTRAINT fk_bloqueos_usuario FOREIGN KEY (creado_por_id) REFERENCES usuarios(id),
    CONSTRAINT chk_bloqueo_tipo CHECK (tipo IN ('MANTENIMIENTO', 'REPARACION', 'EVENTO', 'CIERRE')),
    INDEX idx_bloqueos_cancha_fecha (cancha_id, fecha, activo)
);

CREATE TABLE reservas (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    codigo_reserva VARCHAR(30) NOT NULL UNIQUE,
    cancha_id BIGINT NOT NULL,
    cliente_id BIGINT NOT NULL,
    creado_por_id BIGINT NOT NULL,
    fecha DATE NOT NULL,
    hora_inicio TIME NOT NULL,
    hora_fin TIME NOT NULL,
    precio_aplicado DECIMAL(12,2) NOT NULL,
    estado VARCHAR(25) NOT NULL,
    estado_pago VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE',
    metodo_reserva VARCHAR(20) NOT NULL,
    retencion_hasta DATETIME NULL,
    motivo_cancelacion VARCHAR(255) NULL,
    cancelado_por_id BIGINT NULL,
    cancelado_en DATETIME NULL,
    notas VARCHAR(500) NULL,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_reservas_cancha FOREIGN KEY (cancha_id) REFERENCES canchas(id),
    CONSTRAINT fk_reservas_cliente FOREIGN KEY (cliente_id) REFERENCES usuarios(id),
    CONSTRAINT fk_reservas_creador FOREIGN KEY (creado_por_id) REFERENCES usuarios(id),
    CONSTRAINT fk_reservas_cancelador FOREIGN KEY (cancelado_por_id) REFERENCES usuarios(id),
    CONSTRAINT chk_reserva_precio CHECK (precio_aplicado >= 0),
    CONSTRAINT chk_reserva_estado CHECK (estado IN ('PENDIENTE_PAGO', 'CONFIRMADA', 'CANCELADA', 'COMPLETADA', 'NO_ASISTIO', 'EXPIRADA')),
    CONSTRAINT chk_reserva_estado_pago CHECK (estado_pago IN ('PENDIENTE', 'PARCIAL', 'PAGADO', 'REEMBOLSADO')),
    CONSTRAINT chk_reserva_metodo CHECK (metodo_reserva IN ('DIGITAL', 'PRESENCIAL')),
    INDEX idx_reservas_cancha_fecha_estado (cancha_id, fecha, estado),
    INDEX idx_reservas_cliente (cliente_id, fecha),
    INDEX idx_reservas_retencion (estado, retencion_hasta)
);

CREATE TABLE slots_ocupados (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    cancha_id BIGINT NOT NULL,
    reserva_id BIGINT NOT NULL UNIQUE,
    fecha DATE NOT NULL,
    hora_inicio TIME NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_slots_cancha FOREIGN KEY (cancha_id) REFERENCES canchas(id),
    CONSTRAINT fk_slots_reserva FOREIGN KEY (reserva_id) REFERENCES reservas(id),
    CONSTRAINT uq_slot_activo UNIQUE (cancha_id, fecha, hora_inicio)
);

CREATE TABLE pagos (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    reserva_id BIGINT NOT NULL,
    referencia_unica VARCHAR(80) NOT NULL UNIQUE,
    tipo_pago VARCHAR(20) NOT NULL,
    metodo_pago VARCHAR(30) NOT NULL,
    monto DECIMAL(12,2) NOT NULL,
    moneda VARCHAR(10) NOT NULL DEFAULT 'COP',
    estado VARCHAR(20) NOT NULL,
    pasarela_transaccion_id VARCHAR(120) NULL UNIQUE,
    comprobante_referencia VARCHAR(120) NULL,
    registrado_por_id BIGINT NULL,
    payload_webhook_json TEXT NULL,
    confirmado_en DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_pagos_reserva FOREIGN KEY (reserva_id) REFERENCES reservas(id),
    CONSTRAINT fk_pagos_usuario FOREIGN KEY (registrado_por_id) REFERENCES usuarios(id),
    CONSTRAINT chk_pago_monto CHECK (monto > 0),
    CONSTRAINT chk_pago_tipo CHECK (tipo_pago IN ('PRESENCIAL', 'ONLINE')),
    CONSTRAINT chk_pago_estado CHECK (estado IN ('PENDIENTE', 'APROBADO', 'RECHAZADO', 'ANULADO', 'REEMBOLSADO')),
    INDEX idx_pagos_reserva (reserva_id, estado)
);

CREATE TABLE configuracion_sistema (
    clave VARCHAR(80) PRIMARY KEY,
    valor VARCHAR(255) NOT NULL,
    descripcion VARCHAR(255) NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE notificaciones (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    usuario_id BIGINT NOT NULL,
    reserva_id BIGINT NULL,
    tipo VARCHAR(40) NOT NULL,
    canal VARCHAR(20) NOT NULL,
    asunto VARCHAR(150) NOT NULL,
    mensaje TEXT NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'REGISTRADA',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    CONSTRAINT fk_notif_reserva FOREIGN KEY (reserva_id) REFERENCES reservas(id),
    INDEX idx_notif_usuario (usuario_id)
);

CREATE TABLE auditoria (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    usuario_id BIGINT NULL,
    accion VARCHAR(80) NOT NULL,
    entidad VARCHAR(60) NOT NULL,
    entidad_id VARCHAR(60) NULL,
    detalle_json TEXT NULL,
    ip_origen VARCHAR(45) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_auditoria_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    INDEX idx_auditoria_entidad (entidad, entidad_id),
    INDEX idx_auditoria_fecha (created_at)
);

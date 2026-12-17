-- ============================================================================
-- V2: Datos maestros iniciales (Roles, Configuración, Cancha única y Horarios)
-- ============================================================================

INSERT INTO roles (nombre, descripcion) VALUES
('CLIENTE', 'Cliente que consulta disponibilidad, realiza reservas y gestiona sus pagos'),
('ADMIN', 'Administrador general del complejo deportivo');

INSERT INTO configuracion_sistema (clave, valor, descripcion) VALUES
('NOMBRE_ESTABLECIMIENTO', 'Arena Sintética Fútbol 5', 'Nombre comercial del establecimiento'),
('RETENCION_MINUTOS', '10', 'Minutos de retención temporal de horario durante pago en línea'),
('HORAS_MINIMAS_CANCELACION', '4', 'Anticipación mínima en horas para cancelación por parte del cliente'),
('DURACION_RESERVA_MINUTOS', '60', 'Duración fija de cada reserva en minutos'),
('MAX_INTENTOS_LOGIN', '5', 'Número máximo de intentos fallidos antes de bloqueo temporal'),
('MINUTOS_BLOQUEO_LOGIN', '15', 'Minutos de bloqueo tras superar intentos fallidos de login');

INSERT INTO canchas (
    nombre,
    descripcion,
    tipo_superficie,
    capacidad_jugadores,
    precio_base_hora,
    estado,
    direccion,
    telefono_contacto,
    email_contacto,
    imagen_url,
    caracteristicas_json
) VALUES (
    'Cancha Sintética Principal Fútbol 5',
    'Cancha profesional con grama sintética de última generación, iluminación LED nocturna, mallas de protección y camerinos.',
    'Grama Sintética FIFA Quality',
    10,
    90000.00,
    'ACTIVA',
    'Calle 10 # 25-40, Barrio Deportivo',
    '3001234567',
    'contacto@arenasintetica.co',
    '/images/cancha-principal.jpg',
    '["Iluminación LED","Grama sintética profesional","Parqueadero","Camerinos y duchas","Zona de hidratación"]'
);

-- Horarios base de operación (1=Lunes .. 7=Domingo): 07:00 a 22:00
INSERT INTO horarios_operacion (cancha_id, dia_semana, hora_apertura, hora_cierre, activo) VALUES
(1, 1, '07:00:00', '22:00:00', TRUE),
(1, 2, '07:00:00', '22:00:00', TRUE),
(1, 3, '07:00:00', '22:00:00', TRUE),
(1, 4, '07:00:00', '22:00:00', TRUE),
(1, 5, '07:00:00', '22:00:00', TRUE),
(1, 6, '07:00:00', '23:00:00', TRUE),
(1, 7, '08:00:00', '22:00:00', TRUE);

-- Tarifas iniciales ejemplo configurables por el administrador
INSERT INTO tarifas (cancha_id, nombre, dia_semana, hora_inicio, hora_fin, precio, es_fin_de_semana, prioridad, activo) VALUES
(1, 'Tarifa Nocturna Entre Semana', NULL, '18:00:00', '22:00:00', 110000.00, FALSE, 2, TRUE),
(1, 'Tarifa Fin de Semana', NULL, '07:00:00', '23:00:00', 120000.00, TRUE, 3, TRUE);

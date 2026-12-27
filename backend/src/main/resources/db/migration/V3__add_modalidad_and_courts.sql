-- ============================================================================
-- V3: Soporte de modalidad en canchas, registro de canchas 8 vs 8 y 11 vs 11,
--     y configuración de expiración/límites de recuperación de contraseña
-- ============================================================================

ALTER TABLE canchas
    ADD COLUMN modalidad VARCHAR(30) NOT NULL DEFAULT '5 vs 5' AFTER nombre;

UPDATE canchas
SET modalidad = '5 vs 5'
WHERE id = 1;

INSERT INTO canchas (
    nombre,
    modalidad,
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
) VALUES
(
    'Cancha Sintética Olé Niza 8 vs 8',
    '8 vs 8',
    'Cancha amplia de fútbol 8 vs 8 con grama sintética profesional, iluminación LED de alta potencia y gradería.',
    'Grama Sintética FIFA Quality',
    16,
    140000.00,
    'ACTIVA',
    'Calle 10 # 25-40, Barrio Deportivo',
    '3001234567',
    'contacto@olenizafutbol.co',
    '/images/cancha-8v8.jpg',
    '["Modalidad 8 vs 8","Iluminación LED profesional","Grama sintética FIFA Quality","Gradería","Parqueadero y camerinos"]'
),
(
    'Cancha Sintética Olé Niza 11 vs 11',
    '11 vs 11',
    'Campo reglamentario fútbol 11 vs 11 con grama sintética de alto rendimiento, arcos profesionales y zona técnica.',
    'Grama Sintética FIFA Quality Pro',
    22,
    180000.00,
    'ACTIVA',
    'Calle 10 # 25-40, Barrio Deportivo',
    '3001234567',
    'contacto@olenizafutbol.co',
    '/images/cancha-11v11.jpg',
    '["Modalidad 11 vs 11","Medidas reglamentarias","Iluminación LED estadio","Bancas técnicas","Parqueadero y camerinos"]'
);

-- Horarios de operación independientes para Cancha 2 (8 vs 8)
INSERT INTO horarios_operacion (cancha_id, dia_semana, hora_apertura, hora_cierre, activo)
SELECT c.id, h.dia_semana, h.hora_apertura, h.hora_cierre, h.activo
FROM canchas c
JOIN horarios_operacion h ON h.cancha_id = 1
WHERE c.modalidad = '8 vs 8' AND c.id <> 1;

-- Horarios de operación independientes para Cancha 3 (11 vs 11)
INSERT INTO horarios_operacion (cancha_id, dia_semana, hora_apertura, hora_cierre, activo)
SELECT c.id, h.dia_semana, h.hora_apertura, h.hora_cierre, h.activo
FROM canchas c
JOIN horarios_operacion h ON h.cancha_id = 1
WHERE c.modalidad = '11 vs 11' AND c.id <> 1;

-- Actualizar nombre oficial del establecimiento y parámetros de recuperación
UPDATE configuracion_sistema
SET valor = 'Canchas Sinteticas Olé Niza | Futbol'
WHERE clave = 'NOMBRE_ESTABLECIMIENTO';

INSERT INTO configuracion_sistema (clave, valor, descripcion) VALUES
('RESET_TOKEN_EXPIRACION_MINUTOS', '15', 'Minutos de vigencia del token de recuperación de contraseña'),
('MAX_INTENTOS_RECUPERACION', '5', 'Máximo de solicitudes de recuperación permitidas por usuario en ventana reciente');

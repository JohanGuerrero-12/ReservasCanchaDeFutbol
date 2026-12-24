# Modelo de Base de Datos y Procedimientos de Respaldo MySQL

## 1. Tablas del esquema (Flyway V1 y V2)
1. `roles` (`CLIENTE`, `ADMIN`)
2. `usuarios` (cuentas, hash BCrypt, control de intentos fallidos y bloqueo temporal)
3. `tokens_recuperacion` (tokens SHA-256 de un solo uso con expiración)
4. `canchas` (datos de la cancha, precio base `DECIMAL(12,2)`, estado operativo)
5. `horarios_operacion` (apertura y cierre por día de la semana 1..7)
6. `tarifas` (tarifas especiales por franja horaria, día o fin de semana)
7. `bloqueos_cancha` (mantenimiento, reparación, eventos, cierres)
8. `reservas` (reservas `DIGITAL`/`PRESENCIAL`, estado, estado de pago, retención temporal)
9. `slots_ocupados` (`UNIQUE(cancha_id, fecha, hora_inicio)` — garantía física anti-solapamientos)
10. `pagos` (pagos presenciales y en línea, abonos parciales, referencia única, payload webhook)
11. `configuracion_sistema` (retención en minutos, anticipación de cancelación, límites de login)
12. `notificaciones` (registro de eventos al usuario)
13. `auditoria` (trazabilidad de operaciones administrativas y de seguridad)

## 2. Copia de seguridad (Backup)
```powershell
mysqldump -u reservas_app -p --single-transaction --routines --triggers reservas_cancha > backup_reservas_$(Get-Date -Format yyyyMMdd_HHmm).sql
```

## 3. Restauración
```powershell
mysql -u reservas_app -p reservas_cancha < backup_reservas_AAAAMMDD_HHMM.sql
```

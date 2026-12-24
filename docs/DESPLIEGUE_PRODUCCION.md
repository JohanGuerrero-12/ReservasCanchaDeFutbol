# Guía de Despliegue a Producción (Etapa Internet)

## 1. Arquitectura recomendada
- **Frontend**: Compilar con `npm run build` (`frontend/dist/`) y alojar en servicio web estático con HTTPS y dominio propio (ej. Vercel, Cloudflare Pages, Nginx). Configurar `VITE_API_BASE_URL=https://api.tudominio.com/api`.
- **Backend**: Empaquetar con `mvn clean package -DskipTests` (`backend/target/sistema-reservas-backend-0.1.0-SNAPSHOT.jar`) y ejecutar en servidor Linux/VPS/Cloud detrás de proxy inverso HTTPS (Nginx/Caddy) con perfil `SPRING_PROFILES_ACTIVE=prod`.
- **Base de datos**: MySQL 8.x administrado en red privada. **Nunca exponer el puerto 3306 públicamente a internet.**

## 2. Variables de entorno obligatorias en producción
- `SPRING_PROFILES_ACTIVE=prod`
- `DB_URL=jdbc:mysql://<host-privado>:3306/reservas_cancha?useSSL=true&serverTimezone=America/Bogota`
- `DB_USERNAME` y `DB_PASSWORD` (usuario exclusivo de la aplicación, nunca `root`)
- `JWT_SECRET` (cadena aleatoria de al menos 64 caracteres)
- `CORS_ALLOWED_ORIGINS=https://tudominio.com`
- `APP_ADMIN_EMAIL` y `APP_ADMIN_PASSWORD` (solo para el primer arranque; luego pueden rotarse desde la app)
- Credenciales reales de **Wompi Producción**:
  - `WOMPI_ENVIRONMENT=production`
  - `WOMPI_PUBLIC_KEY`
  - `WOMPI_PRIVATE_KEY`
  - `WOMPI_EVENTS_SECRET` (para validar firma SHA-256 de webhooks en `/api/webhooks/pagos`)
  - `WOMPI_INTEGRITY_SECRET` (para firmar montos en checkout)

## 3. Verificaciones antes de publicar
1. Habilitar certificado SSL/TLS (HTTPS) en frontend y backend.
2. Registrar la URL pública `https://api.tudominio.com/api/webhooks/pagos` en el panel de comercio de Wompi.
3. Configurar respaldos automáticos diarios de MySQL (ver `database/documentation/RESPALDO_Y_MODELO.md`).
4. Monitorear logs del servicio Spring Boot y alertas de espacio en disco/CPU.

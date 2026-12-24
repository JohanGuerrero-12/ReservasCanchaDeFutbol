# Guía de Instalación y Ejecución Local

## 1. Requisitos previos
- **Java JDK 21+** (probado con OpenJDK 25 compilando con target Java 21)
- **Apache Maven 3.9+**
- **Node.js 20+** y **npm**
- **MySQL Server 8.x** ejecutándose en `localhost:3306`

## 2. Preparación de Base de Datos (MySQL)
Ejecutar en MySQL Workbench o DBeaver:
```sql
CREATE DATABASE IF NOT EXISTS reservas_cancha
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'reservas_app'@'localhost' IDENTIFIED BY 'TU_CLAVE_SEGURA';
GRANT ALL PRIVILEGES ON reservas_cancha.* TO 'reservas_app'@'localhost';
FLUSH PRIVILEGES;
```

## 3. Variables de entorno
1. Copia `backend/.env.example` como `backend/.env` y completa:
   - `DB_USERNAME`, `DB_PASSWORD`
   - `JWT_SECRET` (mínimo 32 caracteres)
   - `APP_AD   MIN_EMAIL`, `APP_ADMIN_PASSWORD` (para crear el administrador inicial en el primer arranque)
2. Copia `frontend/.env.example` como `frontend/.env`.

## 4. Iniciar la aplicación
### Opción unificada (Windows PowerShell)
Desde la raíz del proyecto:
```powershell
.\start-local.ps1
```

### Opción manual
- **Backend**:
  ```powershell
  cd backend
  mvn spring-boot:run
  ```
  - API REST: `http://localhost:8080/api/health`
  - Swagger UI: `http://localhost:8080/swagger-ui.html`
- **Frontend**:
  ```powershell
  cd frontend
  npm install
  npm run dev
  ```
  - Interfaz web: `http://localhost:5173`

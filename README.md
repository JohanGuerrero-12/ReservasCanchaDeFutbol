# Sistema Web de Reservas de Cancha Sintética de Fútbol

Aplicación web full-stack para la administración y reserva de una cancha sintética de fútbol (moneda `COP`, zona horaria `America/Bogota`).

## Stack Tecnológico

- **Backend**: Java 21 (target), Spring Boot 3, Spring Security + JWT, Spring Data JPA, Hibernate, Bean Validation, Flyway, OpenAPI/Swagger, Maven.
- **Frontend**: React, TypeScript, Vite, Tailwind CSS, React Router, Axios, Lucide Icons.
- **Base de datos**: MySQL 8.x.

## Estructura del Proyecto

```text
SISTEMA RESERVA DE CANCHA/
├── backend/                  # API REST Spring Boot + Flyway
├── frontend/                 # SPA React + TypeScript + Vite
├── database/documentation/   # Diagramas y documentación de BD
└── docs/                     # Documentación técnica y despliegue
```

## Configuración Local (Fase 2)

1. Copiar `backend/.env.example` a `backend/.env` y completar `DB_USERNAME` y `DB_PASSWORD`.
2. Copiar `frontend/.env.example` a `frontend/.env`.
3. Ejecutar el backend:
   ```powershell
   cd backend
   mvn spring-boot:run
   ```
4. Ejecutar el frontend:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

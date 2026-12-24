# Sistema Web de Reservas de Cancha Sintética de Fútbol

Aplicación web full-stack para la administración y reserva de una cancha sintética de fútbol (moneda `COP`, zona horaria `America/Bogota`).

## Stack Tecnológico

- **Backend**: Java 21 (target), Spring Boot 3.4.5, Spring Security + JWT, Spring Data JPA, Hibernate, Bean Validation, Flyway, OpenAPI/Swagger, Maven.
- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS v4, React Router 7, Axios, Lucide Icons.
- **Base de datos**: MySQL 8.x.

## Estructura del Proyecto

```text
SISTEMA RESERVA DE CANCHA/
├── backend/                  # API REST Spring Boot + Flyway
├── frontend/                 # SPA React + TypeScript + Vite
├── database/documentation/   # Modelo de BD y guía de respaldos
├── docs/                     # Instalación local y despliegue a producción
└── start-local.ps1           # Script de inicio unificado en Windows
```

## Documentación

- [Instalación y ejecución local](docs/INSTALACION_LOCAL.md)
- [Despliegue a producción (Internet)](docs/DESPLIEGUE_PRODUCCION.md)
- [Modelo de datos y respaldo MySQL](database/documentation/RESPALDO_Y_MODELO.md)

## Inicio rápido local

```powershell
.\start-local.ps1
```

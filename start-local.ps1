$ErrorActionPreference = "Stop"

if (-not (Test-Path "backend\.env")) {
    Write-Host "ERROR: No existe backend\.env. Copia backend\.env.example a backend\.env y configura tus credenciales de MySQL." -ForegroundColor Red
    exit 1
}

if (-not (Test-Path "frontend\.env")) {
    Copy-Item "frontend\.env.example" "frontend\.env"
    Write-Host "Creado frontend\.env desde frontend\.env.example" -ForegroundColor Yellow
}

Write-Host "Iniciando Backend (Spring Boot) en una nueva ventana..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD\backend'; mvn spring-boot:run"

Write-Host "Iniciando Frontend (Vite + React) en una nueva ventana..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD\frontend'; npm run dev"

Write-Host "Sistema iniciándose:" -ForegroundColor Cyan
Write-Host "  Frontend: http://localhost:5173"
Write-Host "  Backend:  http://localhost:8080/api/health"
Write-Host "  Swagger:  http://localhost:8080/swagger-ui.html" 

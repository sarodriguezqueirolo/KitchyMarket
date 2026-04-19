# 🍽️ Almacén Gastronómico

Sistema de gestión de inventario especializado para restaurantes, bares y dark kitchens. Controla tu stock, recetas, ventas y alertas desde un solo lugar.

---

## ✨ Funcionalidades

- **Gestión de productos** — control de stock con unidades personalizadas, soft-delete y borrado total
- **Recetas y platos** — composición de platos a partir de ingredientes con conversión de unidades (kg ↔ g)
- **Órdenes y ventas** — ciclo completo de venta con estados (pendiente → pagado | cancelado) y reversión automática de stock
- **Dashboard de analytics** — gráfico de ventas por fecha con ingresos, unidades vendidas, mejor plato y margen de rentabilidad por plato
- **Alertas proactivas** — notificaciones por email y WhatsApp (Twilio) cuando el stock baja del umbral crítico, con cooldown de 24h anti-spam
- **Autenticación JWT** — sistema seguro con tres roles: `admin`, `manager` y `cajero`
- **Logging estructurado** — trazabilidad completa de eventos del sistema con structlog

---

## 🛠️ Stack Tecnológico

| Capa | Tecnología |
|---|---|
| Frontend | React + Vite + Tailwind CSS |
| Backend | FastAPI (Python) |
| Base de datos | PostgreSQL 16 |
| ORM | SQLAlchemy 2.0 |
| Migraciones | Alembic |
| Autenticación | JWT (python-jose + passlib) |
| Gestor de paquetes | uv |
| Contenedores | Docker + Docker Compose |

---

## 🚀 Inicio rápido

### Requisitos
- Docker y Docker Compose instalados

### Instalación

```bash
# Clonar el repositorio
git clone https://github.com/sarodriguezqueirolo/inventario-restaurante.git
cd inventario-restaurante

# Configurar variables de entorno
cp .env.example .env
# Edita .env con tus credenciales

# Levantar el proyecto
docker compose up --build
```

### URLs disponibles

| Servicio | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| Documentación API | http://localhost:8000/docs |
| pgAdmin (DB Admin) | http://localhost:5050 |

---

## 🔐 Roles de usuario

| Rol | Permisos |
|---|---|
| `admin` | Control total del sistema |
| `manager` | Control total sobre su local (productos, platos, ventas, reportes) |
| `cajero` | Crear órdenes, marcar como pagadas o cancelar |

---

## 📁 Estructura del proyecto

```
inventario-restaurante/
├── frontend/          # React + Vite
│   └── src/
│       ├── pages/     # Productos, Platos, Ordenes, Dashboard
│       ├── components/
│       └── services/  # Cliente API centralizado
├── src/               # FastAPI backend
│   ├── routers/       # productos, platos, ordenes, auth
│   ├── services/      # stock, alerts, auth
│   ├── db/            # models, connection
│   └── schemas/       # Pydantic schemas
├── migrations/        # Alembic
├── tests/             # Tests de integración
└── docker-compose.yml
```

---

## 🧪 Tests

```bash
docker compose exec app uv run python -m pytest tests/ -v
```

---

## ⚙️ Variables de entorno

Crea un archivo `.env` en la raíz con las siguientes variables:

```env
# Base de datos
POSTGRES_USER=usuario
POSTGRES_PASSWORD=password
POSTGRES_DB=nombre_db

# Autenticación
SECRET_KEY=tu-clave-secreta-minimo-32-caracteres

# Twilio (alertas WhatsApp)
TWILIO_ACCOUNT_SID=tu-sid
TWILIO_AUTH_TOKEN=tu-token
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
TWILIO_WHATSAPP_TO=whatsapp:+549...

# Email SMTP
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=tu-email
SMTP_PASS=tu-password
ALERTS_RECIPIENT=tu-email-de-destino
```

---

## 📄 Licencia

Proyecto privado — todos los derechos reservados.
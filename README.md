# 🍽️ Almacén Gastronómico

Sistema de gestión de inventario especializado para restaurantes, bares y dark kitchens. Controla tu stock, recetas, ventas y alertas desde un solo lugar.

---

## ✨ Funcionalidades

- **Gestión de productos** — control de stock con unidades personalizadas, soft-delete y borrado total.
- **Recetas y platos** — composición de platos a partir de ingredientes con conversión de unidades (kg ↔ g) y validaciones preventivas (alerta de precio 0).
- **Órdenes y ventas** — ciclo completo de venta con estados (pendiente → pagado | cancelado) y reversión automática de stock.
- **Filtrado y Exportación** — buscador avanzado de ventas por estado y rango de fechas (lógica centralizada) con exportación nativa a **Excel (.xlsx)**.
- **Dashboard de analytics** — gráfico de ventas por fecha con ingresos, unidades vendidas y mejor plato, utilizando componentes de filtrado reutilizables.
- **Alertas proactivas** — notificaciones batch cada 24h por email y WhatsApp (CallMeBot) cuando el stock baja del umbral crítico, acumulando todos los productos bajo mínimo en un solo mensaje.
- **Autenticación JWT** — sistema seguro con tres roles: `admin`, `manager` y `cajero`.
- **Logging estructurado** — trazabilidad completa de eventos del sistema con structlog.
- **Dark Mode** — tema oscuro conmutador con `useDarkMode` hook, detección automática y estilos dinámicos.
- **Animaciones optimizadas** — Framer Motion con `layout` prop para evitar re-animaciones innecesarias en listas.
- **Efecto hover escalado** — Componente `AnimatedHoverWrapper` con escala 20% en hover (tarjetas de Dashboard y Platos).
- **Botón "Generar"** — Filtro de fechas con botón manual para generar reportes (evita múltiples peticiones durante cambios).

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
│       ├── pages/     # Orquestadores visuales (Productos, Platos, Ordenes, Dashboard)
│       ├── components/# UI compartida (DateRangeFilter, NumpadModal, ThemeToggle, AnimatedWrapper)
│       ├── hooks/     # Lógica de UI y gestión de estado (usePlatos, useOrdenesForm)
│       ├── utils/     # Funciones puras (conversiones, cálculos, exportación xlsx)
│       └── services/  # Cliente API centralizado (Axios + interceptores)
├── src/               # FastAPI backend
│   ├── routers/       # Endpoints HTTP (productos, platos, ordenes, auth)
│   ├── services/      # Lógica de negocio core (stock, alerts, auth)
│   ├── db/            # Modelos SQLAlchemy y conexión
│   └── schemas/       # Validaciones Pydantic
├── migrations/        # Historial de base de datos (Alembic)
├── tests/             # Tests de integración y unitarios
└── docker-compose.yml
```

### Componentes destacados del Frontend

| Componente/Hook | Propósito |
|---|---|
| `ThemeToggle.jsx` | Toggle dark/light mode con hook `useDarkMode` exportable |
| `AnimatedWrapper.jsx` | Componentes animadas con Framer Motion (`AnimatedList`, `AnimatedCard`, `AnimatedHoverWrapper`, `AnimatedHoverRow`) |
| `usePlatos.js` | Hook con actualizaciones locales para evitar refetch innecesario |
| `DateRangeFilter.jsx` | Filtro de fechas con soporte dinámico para dark mode y botón "Generar" |
| `AnimatedHoverWrapper` | Efecto hover con escala 20% + transición 0.25s para tarjetas (Dashboard, Platos) |
| `AnimatedHoverRow` | Efecto hover color amarillo para filas de tabla (Órdenes, Productos) |

---

## 🧪 Tests

### Pytest

```bash
# Tests unitarios
docker compose exec app uv run python -m pytest tests/unit -v

# Tests de integración
docker compose exec app uv run python -m pytest tests/integration -v

# Todos los tests
docker compose exec app uv run python -m pytest tests/ -v
```

### Mutation Testing (mutmut)

Mutation testing para validar la robustez de los tests unitarios. Se ejecuta desde el contenedor para evitar conflictos de versiones.

```bash
# Instalar mutmut en el contenedor (una sola vez)
docker compose exec app uv pip install mutmut

# Ejecutar mutation testing
docker compose exec app uv run mutmut run
```

**Configuración**: `.mutmut` (strings deshabilitados para evitar ruido)

### SonarQube (IDE)

Análisis estático de código desde el IDE (extensión SonarLint).

---

## ⚙️ Variables de entorno

Crea un archivo `.env` en la raíz con las siguientes variables:

```env
# Base de datos
DATABASE_URL=postgresql://usuario:password@db:5432/nombre_db

# Autenticación
SECRET_KEY=tu-clave-secreta-minimo-32-caracteres
ACCESS_TOKEN_EXPIRE_MINUTES=480

# CallMeBot (alertas WhatsApp)
CALLMEBOT_PHONE=+34...
CALLMEBOT_APIKEY=...

# Email SMTP
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=tu-email@gmail.com
SMTP_PASS=tu-contraseña-app
ALERTS_RECIPIENT=destinatario@ejemplo.com
```

---

## 📄 Licencia

Proyecto privado — todos los derechos reservados.
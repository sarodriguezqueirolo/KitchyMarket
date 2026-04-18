# Architecture Overview: Almacén Gastronómico (Inventario)

## Estructura General del Sistema

El proyecto sigue una arquitectura clásica de cliente-servidor (N-Tiers) orientada a servicios REST, empaquetada y orquestada con Docker Compose para desarrollo local. El sistema está especializado en la gestión de inventario gastronómico, conversión de unidades y control de stock basado en recetas.

### Stack Tecnológico
- **Frontend**: React (Vite) + Vanilla CSS (en la carpeta `frontend/`).
- **Backend**: FastAPI (Python) (en la carpeta `src/`).
- **Autenticación**: JWT (JSON Web Tokens) con algoritmo HS256.
- **Base de Datos**: PostgreSQL 16 (contenedor `db`).
- **ORM & Migraciones**: SQLAlchemy 2.0 y Alembic.
- **Herramientas de Soporte**: pgAdmin4 para administración visual de base de datos.
- **Contenedores**: Docker y Docker Compose.

---

## Flujo de Autenticación (JWT Flow)

Se ha implementado un sistema de seguridad basado en tokens para proteger la integridad de los datos:

1.  **Inicio de Sesión**:
    - El usuario envía sus credenciales (`email` y `password`) desde `Login.jsx`.
    - El backend (`src/routers/auth.py`) verifica el hash de la contraseña usando `bcrypt`.
    - Si es correcto, genera un JWT firmado con una `SECRET_KEY` privada y lo devuelve al cliente.
2.  **Persistencia en el Cliente**:
    - El frontend recibe el token y lo almacena en `localStorage` mediante el `AuthContext`.
    - Los datos básicos del usuario (email, rol) se mantienen en el estado global para personalizar la UI.
3.  **Peticiones Autorizadas**:
    - Se utiliza un **interceptor de Axios** en `api.js` que adjunta automáticamente el token en la cabecera `Authorization: Bearer <token>` de cada petición HTTP.
4.  **Validación en el Servidor**:
    - Cada endpoint protegido utiliza la dependencia `get_current_user` (`src/db/connection.py`).
    - El servidor decodifica el token, verifica su firma y expiración, y recupera el objeto `Usuario` de la base de datos antes de permitir la ejecución de la lógica de negocio.
5.  **Expiración y Cierre**:
    - Si el token expira o es inválido, el backend responde con un error `401 Unauthorized`.
    - El interceptor del frontend detecta este error, limpia el `localStorage` y redirige al usuario a la página de `/login`.

---

## Control de Acceso Basado en Roles (RBAC)

El sistema ahora soporta diferentes niveles de acceso:
- **`admin` / `manager`**: Acceso total, incluyendo el Dashboard de reportes financieros.
- **`cajero`**: Acceso a operaciones diarias (Productos, Platos, Órdenes), pero sin acceso a reportes de ventas.

### Implementación:
1.  **Backend**: Se utiliza la clase `RoleChecker` (`src/db/connection.py`) como una dependencia inyectable en los routers de FastAPI. Si un usuario intenta acceder a un recurso sin el rol adecuado, se devuelve un error `403 Forbidden`.
2.  **Frontend**: 
    - El componente `ProtectedRoute` ha sido extendido para aceptar un array de `allowedRoles`.
    - El `Navbar` filtra dinámicamente los enlaces visibles basándose en el rol del usuario almacenado en el `AuthContext`.
    - **Indicador Visual**: Se ha implementado un distintivo (badge) de colores en el Navbar que muestra el rol activo del usuario para una confirmación visual rápida de su nivel de permisos.

---

## Módulo de Reportes y Dashboard

Se ha añadido una capa de inteligencia de negocio para visualizar el rendimiento de las ventas:

1.  **Agregación de Datos**: El endpoint `/ordenes/reportes` realiza cálculos en tiempo real en la base de datos (PostgreSQL), utilizando funciones de agregación (`SUM`, `COUNT`) y agrupamiento por fecha y producto.
2.  **Visualización**: El frontend utiliza la librería **Recharts** para renderizar un gráfico compuesto (`ComposedChart`) que combina:
    - **Barras Apiladas**: Ingresos por plato cada día.
    - **Línea de Tendencia**: Ingreso total diario.
3.  **Filtrado Dinámico**: Permite seleccionar rangos de fechas, disparando nuevas peticiones al backend para actualizar los gráficos y tablas resumen sin recargar la página.

---

## Flujo de Datos (Data Flow)

1. **Interacción del Usuario (UI)**: El usuario realiza una acción en `frontend/src/pages/`.
2. **Capa Inyectora (Service)**: Los componentes React llaman a `frontend/src/services/api.js`. El interceptor añade el JWT.
3. **Punto de Entrada API (FastAPI)**: La petición llega al enrutador (ej. `src/routers/ordenes.py`).
4. **Seguridad (Dependency Injection)**: FastAPI ejecuta `get_current_user`. Si el token es válido, inyecta el objeto `user` en el endpoint.
5. **Validación (Schemas)**: Pydantic valida la estructura del JSON recibido.
6. **Capa de Lógica y Transacción**: El router accede a la sesión de SQLAlchemy (`SessionDep`).
7. **Capa de Persistencia (Base de Datos)**: SQLAlchemy manda las sentencias SQL al contenedor PostgreSQL.
8. **Respuesta**: El router retorna el JSON hacia el frontend y la UI se actualiza.

---

## Módulos y Responsabilidades del Backend

El backend se organiza en una arquitectura modular por componentes de dominio dentro de `src/`:

*   **`main.py`**: Entry point. Registra CORS y vincula los routers (`productos`, `platos`, `ordenes`, `auth`).
*   **`src/db/connection.py`**: Gestión de sesiones de DB y dependencias de seguridad (`get_current_user`).
*   **`src/services/auth.py`**: Lógica centralizada de seguridad: hashing de contraseñas con `bcrypt` y generación/validación de tokens JWT.
*   **`src/db/models.py`**: Estructuras ORM. Incluye el nuevo modelo `Usuario`.
*   **`src/schemas/schemas.py`**: Definiciones Pydantic para entrada/salida de datos.
*   **`src/routers/`**: Controladores que exponen la funcionalidad vía HTTP.
*   **`src/services/`**: Lógica de negocio (Stock, Alertas, Auth).

---

## Arquitectura Frontend (React/Vite)

*   **`src/context/AuthContext.jsx`**: Provee el estado de autenticación (`user`, `token`, `login`, `logout`) a toda la aplicación.
*   **`src/components/ProtectedRoute.jsx`**: Componente de orden superior que envuelve las rutas privadas, redirigiendo al login si no hay un token válido.
*   **`src/services/api.js`**: Cliente API con interceptores para el manejo automático de JWT y errores de sesión.
*   **`src/pages/Login.jsx`**: Interfaz de acceso con manejo de errores dinámico.

---

## Diagrama de Arquitectura Textual

```text
               [FRONTEND (React + AuthContext)]
                         │
                [ProtectedRoute Check]
                         │
                frontend/src/services/api.js
             (Interceptor: añade JWT Bearer)
                         │
                HTTP / JSON (Puerto 8000)
                         │
┌───────────────────────┼───────────────────────┐
│ FASTAPI BACKEND       │                       │
│                       ▼                       │
│  [main.py] ----> [src/routers/auth.py]        │
│                (Login -> Genera JWT)          │
│                       │                       │
│  [src/routers/*.py] <──┘                       │
│  (Check get_current_user)                     │
│                       │                       │
│                       ▼                       │
│               Validación Pydantic             │
│                       │                       │
│              (Lógica de Negocio)              │
│          StockService / AlertService          │
│                       │                       │
│                       ▼                       │
│           src/db/connection.py (Session)      │
│       src/db/models.py (Base, Usuario)        │
└───────────────────────┼───────────────────────┘
                         │
                         ▼
      SQL TRANSACTIONS (PostgreSQL puerto 5432)
```
---

## Componentes Destacados (Nuevos)

*   **`Dashboard.jsx`**: Centraliza la visualización de datos económicos mediante Recharts.
*   **`NumericNumpad.jsx`**: Componente reutilizable de teclado virtual con lógica de reemplazo inteligente para mejorar la velocidad de entrada.
*   **`RoleChecker`**: Clase de utilidad en el backend para gestionar permisos granulares por rol de usuario.

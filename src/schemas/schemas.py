"""
Esquemas de Pydantic para validación, serialización y definición de la interfaz de la API.
"""
from pydantic import BaseModel, Field, EmailStr
from datetime import datetime
from typing import List, Optional


# ─── Stock Grupo ───────────────────────────────────────────────────────────────
class StockGrupoCreate(BaseModel):
    nombre: str
    descripcion: Optional[str] = None
    created_by_id: Optional[int] = None


class StockGrupoUpdate(BaseModel):
    nombre: Optional[str] = None
    descripcion: Optional[str] = None


class StockGrupoOut(BaseModel):
    id: int
    nombre: str
    descripcion: Optional[str] = None
    created_by_id: Optional[int] = None
    created_at: datetime

    model_config = {"from_attributes": True}

# ─── PRODUCTO (Materias Primas) ───────────────────────────────────────────────

class ProductoCreate(BaseModel):
    """Esquema para la creación de un nuevo producto (materia prima)."""
    nombre: str
    unidad: str                             # Unidad base de almacenamiento (ej: "kg", "l")
    unidad_preferida: Optional[str] = None  # Unidad para recetas (ej: "g" si base="kg")
    cantidad: float = Field(gt=0, description="El stock inicial debe ser mayor a 0")
    reposicion: float = 0.0
    costo_unitario: float = Field(gt=0, description="El costo unitario debe ser mayor a 0")
    grupo_id: Optional[int] = None

class ProductoUpdate(BaseModel):
    """Esquema para actualizar los campos de un producto existente. Todos opcionales."""
    nombre: Optional[str] = None
    unidad: Optional[str] = None
    unidad_preferida: Optional[str] = None
    cantidad: Optional[float] = None
    reposicion: Optional[float] = None
    costo_unitario: Optional[float] = None
    ultima_alerta: Optional[datetime] = None
    esta_activo: Optional[bool] = None
    grupo_id: Optional[int] = None

class ProductoOut(BaseModel):
    """Esquema de salida para representar un producto completo."""
    id: int
    nombre: str
    unidad: str
    unidad_preferida: Optional[str] = None
    cantidad: float
    reposicion: float
    costo_unitario: float
    ultima_alerta: Optional[datetime] = None
    esta_activo: bool
    grupo_id: Optional[int] = None
    grupo: Optional[StockGrupoOut] = None
    created_by_id: Optional[int] = None

    model_config = {"from_attributes": True}

class AlertaConfigUpdate(BaseModel):
    """Esquema para que un manager actualice su configuración de alertas."""
    alerta_email: Optional[str] = None
    alerta_email_activo: Optional[bool] = None
    alerta_whatsapp: Optional[str] = None
    alerta_whatsapp_key: Optional[str] = None
    alerta_whatsapp_activo: Optional[bool] = None
    alerta_grupo_id: Optional[int] = None

class AlertaConfigOut(BaseModel):
    """Esquema de salida para la configuración de alertas."""
    alerta_email: Optional[str] = None
    alerta_email_activo: bool
    alerta_whatsapp: Optional[str] = None
    alerta_whatsapp_activo: bool
    alerta_grupo_id: Optional[int] = None
    alerta_grupo: Optional[StockGrupoOut] = None

    model_config = {"from_attributes": True}


# ─── PLATO (Productos de Venta) ───────────────────────────────────────────────

class IngredienteReceta(BaseModel):
    """
    Representa un ingrediente dentro de la creación de una receta.
    La `unidad_receta` puede diferir de la unidad base del producto.

    Ejemplo:
      producto_id=1 (Pechuga de pollo, base=kg)
      cantidad=200
      unidad_receta="g"   → al descontar stock: 0.2 kg
    """
    producto_id: int
    cantidad: float = Field(gt=0, description="Cantidad en la unidad especificada en unidad_receta")
    unidad_receta: Optional[str] = None  # Si None, se usa la unidad base del producto
    rendimiento_id: Optional[int] = None

class PlatoCreate(BaseModel):
    """Esquema para crear un plato junto con su lista de ingredientes (receta)."""
    nombre: str
    precio_venta: float = Field(gt=0, description="El precio de venta debe ser mayor a 0")
    ingredientes: List[IngredienteReceta]
    created_by_id: Optional[int] = None
    grupo_id: Optional[int] = None

class PlatoUpdate(BaseModel):
    """Esquema para actualizar un plato y su receta. Los campos son opcionales."""
    nombre: Optional[str] = None
    precio_venta: Optional[float] = None
    ingredientes: Optional[List[IngredienteReceta]] = None
    esta_activo: Optional[bool] = None
    grupo_id: Optional[int] = None

class PlatoOut(BaseModel):
    """Representación básica de un plato para respuestas simples."""
    id: int
    nombre: str
    precio_venta: float
    esta_activo: bool
    created_by_id: Optional[int] = None
    grupo_id: Optional[int] = None          
    grupo: Optional[StockGrupoOut] = None   

    model_config = {"from_attributes": True}


class IngredienteOut(BaseModel):
    """
    Representación detallada de un ingrediente usado en un plato.
    Expone las unidades para que el frontend pueda mostrar la información correctamente.
    """
    id: int
    producto_id: int
    cantidad: float
    unidad_receta: Optional[str] = None  # Unidad en que está expresada la cantidad de receta
    rendimiento_id: Optional[int] = None          
    rendimiento: Optional["RendimientoOut"] = None 
    producto: ProductoOut

    model_config = {"from_attributes": True}


class PlatoRelacionesOut(PlatoOut):
    """Extiende PlatoOut para incluir la receta completa."""
    ingredientes: List[IngredienteOut] = []


# ─── ORDEN (Ventas Realizadas) ────────────────────────────────────────────────

class OrdenDetalleCreate(BaseModel):
    """Esquema para un plato individual dentro de una orden."""
    plato_id: int
    cantidad: int = Field(gt=0, description="Número de platos pedidos")

class OrdenCreate(BaseModel):
    """Esquema para registrar una venta con uno o varios platos."""
    items: List[OrdenDetalleCreate]

class OrdenUpdate(BaseModel):
    """Esquema para actualizar la cantidad de un item de orden."""
    cantidad: int = Field(gt=0)

class OrdenDetalleOut(BaseModel):
    """Representación de un plato dentro de una orden en las respuestas."""
    id: int
    plato_id: int
    cantidad: int
    precio_unitario: float
    plato: Optional[PlatoOut] = None

    model_config = {"from_attributes": True}

class OrdenOut(BaseModel):
    """Detalle completo de una orden de venta."""
    id: int
    status: str  # pending | paid | cancelled
    total: float
    creado_en: datetime
    items: List[OrdenDetalleOut] = []

    model_config = {"from_attributes": True}


# ─── REPORTES (Dashboard) ─────────────────────────────────────────────────────────────

class PlatoReporte(BaseModel):
    """Resumen de ventas por plato."""
    plato: str
    unidades: int
    ingresos: float


class DiaReporte(BaseModel):
    """Datos de un día para el gráfico."""
    dia: str
    total: float
    # Campos dinámicos basados en platos disponibles
    model_config = {"extra": "allow"}


class ReportesOut(BaseModel):
    """Respuesta del endpoint de reportes."""
    datos_grafico: List[DiaReporte]
    resumen_platos: List[PlatoReporte]
    platos_disponibles: List[str]


# ─── USUARIOS (Gestión de usuarios) ───────────────────────────────────────────────

class UsuarioCreate(BaseModel):
    """Esquema para crear un usuario."""
    email: EmailStr
    password: str = Field(min_length=4, description="Contraseña mínima 4 caracteres")
    rol: str = Field(default="cajero", description="Rol del usuario")
    plan_id: Optional[int] = None


class ManagerUpdate(BaseModel):
    """Actualización parcial de un manager. Todos los campos opcionales."""
    email: Optional[EmailStr] = None
    password: Optional[str] = Field(default=None, min_length=4)


class UsuarioUpdatePlan(BaseModel):
    """Esquema para asignar plan a un manager."""
    plan_id: int


class CajeroCreate(BaseModel):
    """Esquema para crear un cajero desde admin."""
    email: EmailStr
    password: str = Field(min_length=4, description="Contraseña mínima 4 caracteres")
    manager_id: int
    grupo_id: Optional[int] = None

class CajeroManagerCreate(BaseModel):
    """Esquema para que un manager cree un cajero (el manager_id viene del token)."""
    email: EmailStr
    password: str = Field(min_length=4)
    grupo_id: Optional[int] = None


class CajeroUpdate(BaseModel):
    """Actualización parcial de un cajero. Todos los campos son opcionales."""
    email: Optional[EmailStr] = None
    password: Optional[str] = Field(default=None, min_length=4)
    grupo_id: Optional[int] = None
    esta_activo: Optional[bool] = None


class CajeroOut(BaseModel):
    """Esquema de salida para un cajero."""
    id: int
    email: str
    esta_activo: bool
    grupo_id: Optional[int] = None         
    grupo: Optional[StockGrupoOut] = None

    model_config = {"from_attributes": True}


class UsuarioUpdateActivo(BaseModel):
    """Esquema para activar/desactivar un cajero."""
    esta_activo: bool


class PlanOut(BaseModel):
    """Esquema de salida para un plan."""
    id: int
    nombre: str
    max_cajeros: int
    max_grupos: int
    precio: float
    moneda: str
    intervalo: str

    model_config = {"from_attributes": True}


class SuscripcionOut(BaseModel):
    """Esquema de salida para una suscripción."""
    id: int
    usuario_id: int
    plan_id: int
    metodo: str
    estado: str
    gateway_suscripcion_id: Optional[str] = None
    fecha_inicio: datetime
    proximo_pago: Optional[datetime] = None
    fecha_fin: Optional[datetime] = None
    creado_en: datetime
    plan: Optional[PlanOut] = None

    model_config = {"from_attributes": True}


class SuscripcionAdminOut(BaseModel):
    """Esquema de salida para una suscripción (vista admin con email del usuario)."""
    id: int
    usuario_id: int
    usuario_email: str = ""
    plan_id: int
    metodo: str
    estado: str
    fecha_inicio: datetime
    proximo_pago: Optional[datetime] = None
    fecha_fin: Optional[datetime] = None
    creado_en: datetime
    plan: Optional[PlanOut] = None

    model_config = {"from_attributes": True}


class UsuarioOut(BaseModel):
    """Esquema de salida para un usuario."""
    id: int
    email: str
    rol: str
    esta_activo: bool
    plan_id: Optional[int] = None
    manager_id: Optional[int] = None
    plan: Optional[PlanOut] = None
    grupo_id: Optional[int] = None

    model_config = {"from_attributes": True}

    # ─── RENDIMIENTO DE ALIMENTO ───────────────────────────────────────────────────

class RendimientoCreate(BaseModel):
    """Crea un rendimiento asociado a un producto bruto."""
    producto_id: int
    nombre_trabajado: str               # "Papa pelada", "Filete limpio"
    porcentaje_rendimiento: float = Field(gt=0, le=1, description="Entre 0.01 y 1.0")
    reposicion_trabajado: float = 0.0
    grupo_id: Optional[int] = None


class RendimientoUpdate(BaseModel):
    """Actualización parcial de un rendimiento."""
    nombre_trabajado: Optional[str] = None
    porcentaje_rendimiento: Optional[float] = Field(default=None, gt=0, le=1)
    reposicion_trabajado: Optional[float] = None
    grupo_id: Optional[int] = None


class ProcesarRequest(BaseModel):
    """
    Solicitud para procesar (limpiar/pelar/filetear) una cantidad de producto bruto.
    El sistema descuenta del stock bruto y acumula en stock_trabajado.
    """
    cantidad_bruta: float = Field(gt=0, description="Cantidad a procesar en unidad base del producto")


class RendimientoOut(BaseModel):
    """Representación completa de un rendimiento con su estado de stock."""
    id: int
    producto_id: int
    nombre_trabajado: str
    porcentaje_rendimiento: float
    stock_trabajado: float
    reposicion_trabajado: float
    grupo_id: Optional[int] = None
    grupo: Optional[StockGrupoOut] = None
    created_by_id: Optional[int] = None
    created_at: datetime

    # Info del producto bruto de origen para contexto en el frontend
    producto: Optional[ProductoOut] = None

    model_config = {"from_attributes": True}


class EliminarRendimientoRequest(BaseModel):
    """
    Opciones de reposición al eliminar un rendimiento con stock trabajado.
    modo: 'reconvertir' | 'reponer' | 'descartar'
    """
    modo: str = Field(
        default='descartar',
        description="'reconvertir' aplica porcentaje inverso, 'reponer' suma directo, 'descartar' no repone nada"
    )

class PlatoAfectadoOut(BaseModel):
    """Plato que será afectado al eliminar un rendimiento."""
    id: int
    nombre: str
    grupo_id: Optional[int] = None
    grupo_nombre: Optional[str] = None

    model_config = {"from_attributes": True}


class EliminarRendimientoImpactoOut(BaseModel):
    """Respuesta del endpoint de consulta de impacto antes de eliminar."""
    rendimiento_id: int
    nombre_trabajado: str
    stock_trabajado: float
    platos_afectados: List[PlatoAfectadoOut]
    tiene_impacto: bool


# ─── AUTOREGISTRO DE MANAGER ─────────────────────────────────────────────────

class ManagerRegisterRequest(BaseModel):
    """Schema para el autoregistro de un manager."""
    email: EmailStr
    password: str = Field(min_length=4)
    password_confirm: str

    def validate_passwords_match(self):
        if self.password != self.password_confirm:
            raise ValueError("Las contraseñas no coinciden")


class VerificarEmailRequest(BaseModel):
    """Schema para verificar el token de email."""
    token: str


# ─── RECUPERACIÓN DE CONTRASEÑA ───────────────────────────────────────────────

class RecuperarPasswordRequest(BaseModel):
    """Solicitud de recuperación de contraseña."""
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    """Reseteo de contraseña con token."""
    token: str
    password: str = Field(min_length=4)
    password_confirm: str


class PagoOut(BaseModel):
    id: int
    usuario_id: int
    suscripcion_id: Optional[int] = None
    plan_nombre: str
    monto: float
    moneda: str
    metodo: str
    gateway_pago_id: Optional[str] = None
    hosted_invoice_url: Optional[str] = None
    estado: str
    creado_en: datetime

    model_config = {"from_attributes": True}

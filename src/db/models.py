from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship
from sqlalchemy import ForeignKey, String, Float, Integer, DateTime, func, Boolean, UniqueConstraint
import sqlalchemy as sa
from datetime import datetime
from typing import List, Optional
from src.config import CONFIG


USUARIOS_ID_FK = "usuarios.id"
STOCK_GRUPOS_ID_FK = "stock_grupos.id"
ONDELETE_SET_NULL = "SET NULL"

class Base(DeclarativeBase):
    pass

class StockGrupo(Base):
    __tablename__ = "stock_grupos"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    nombre: Mapped[str] = mapped_column(String(100), nullable=False)
    descripcion: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    created_by_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey(USUARIOS_ID_FK, ondelete=ONDELETE_SET_NULL), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)

    # Relaciones
    created_by: Mapped[Optional["Usuario"]] = relationship("Usuario", foreign_keys="[StockGrupo.created_by_id]")
    productos: Mapped[List["Producto"]] = relationship(back_populates="grupo")
    usuarios: Mapped[List["Usuario"]] = relationship(back_populates="alerta_grupo", foreign_keys="[Usuario.alerta_grupo_id]")

    def __repr__(self):
        return f"<StockGrupo(id={self.id}, nombre={self.nombre})>"



# ─── PRODUCTO (Materia Prima) ────────────────────────────────────────────────
class Producto(Base):
    __tablename__ = "productos"

    __table_args__ = (
        sa.CheckConstraint("cantidad >= 0", name="ck_productos_cantidad_no_negativa"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    nombre: Mapped[str] = None

    # Unidad de almacenamiento/stock (ej: "kg", "l"). Es la unidad BASE.
    unidad: Mapped[str] = mapped_column(String(20), nullable=False)

    # Unidad preferida para expresar cantidades en recetas (ej: "g" si base="kg").
    # Si es None, se usa `unidad` por defecto tanto en stock como en recetas.
    unidad_preferida: Mapped[Optional[str]] = mapped_column(String(20), nullable=True, default=None)

    cantidad: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    reposicion: Mapped[float] = None
    # Costo por unidad base (ej: coste por kg)
    costo_unitario: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    ultima_alerta: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    esta_activo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Identificador lógico de grupo de stock (opcional)
    grupo_id: Mapped[Optional[int]] = mapped_column(ForeignKey(STOCK_GRUPOS_ID_FK, ondelete=ONDELETE_SET_NULL), nullable=True, default=None)
    grupo: Mapped[Optional["StockGrupo"]] = relationship(back_populates="productos")

    # Quién creó este producto (para visibilidad por manager)
    created_by_id: Mapped[Optional[int]] = mapped_column(ForeignKey(USUARIOS_ID_FK, ondelete=ONDELETE_SET_NULL), nullable=True)
    created_by: Mapped[Optional["Usuario"]] = relationship("Usuario", foreign_keys="[Producto.created_by_id]", back_populates="productos")

    en_platos: Mapped[List["PlatoIngrediente"]] = relationship(
        back_populates="producto",
        cascade="all, delete-orphan"
    )

    rendimientos: Mapped[List["RendimientoAlimento"]] = relationship(
        back_populates="producto",
        cascade="all, delete-orphan"
    )

    def __repr__(self):
        return f"<Producto(id={self.id}, nombre={self.nombre}, activo={self.esta_activo})>"


# ─── PLATO (Producto de Venta) ───────────────────────────────────────────────
class Plato(Base):
    __tablename__ = "platos"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    nombre: Mapped[str] = mapped_column(String(100), unique=False, nullable=False)
    precio_venta: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    esta_activo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Grupo al que pertenece este plato
    grupo_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey(STOCK_GRUPOS_ID_FK, ondelete=ONDELETE_SET_NULL), nullable=True, default=None
    )

    # Quién creó este plato (para visibilidad por manager)
    created_by_id: Mapped[Optional[int]] = mapped_column(ForeignKey(USUARIOS_ID_FK, ondelete=ONDELETE_SET_NULL), nullable=True)

    # Relaciones
    grupo: Mapped[Optional["StockGrupo"]] = relationship("StockGrupo", foreign_keys="[Plato.grupo_id]")
    created_by: Mapped[Optional["Usuario"]] = relationship("Usuario", foreign_keys="[Plato.created_by_id]", back_populates="platos")
    ingredientes: Mapped[List["PlatoIngrediente"]] = relationship(
        back_populates="plato",
        cascade="all, delete-orphan"
    )
    items_orden: Mapped[List["OrdenDetalle"]] = relationship(back_populates="plato")

    def __repr__(self):
        return f"<Plato(id={self.id}, nombre={self.nombre}, activo={self.esta_activo})>"

# ─── PLATO INGREDIENTE (Tabla Receta) ────────────────────────────────────────
class PlatoIngrediente(Base):
    """
    Tabla intermedia que define la receta de cada plato.

    Flujo de conversión:
      - `cantidad` se almacena en la unidad en que el usuario la introdujo (`unidad_receta`).
      - Al descontar stock, se convierte: convertir_a_base(cantidad, unidad_receta, producto.unidad).

    Ejemplo (Pechuga de pollo, base=kg):
      cantidad=200, unidad_receta="g" → descuenta 0.2 kg del inventario.

    Ejemplo (Leche, base=l):
      cantidad=250, unidad_receta="ml" → descuenta 0.25 l del inventario.
    """
    __tablename__ = "plato_ingredientes"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    plato_id: Mapped[int] = mapped_column(ForeignKey("platos.id", ondelete="CASCADE"))
    producto_id: Mapped[int] = mapped_column(ForeignKey("productos.id", ondelete="CASCADE"))
    rendimiento_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("rendimientos_alimento.id", ondelete="RESTRICT"), nullable=True, default=None
    )
    rendimiento: Mapped[Optional["RendimientoAlimento"]] = relationship(back_populates="en_platos")


    # Cantidad expresada en `unidad_receta` (ej: 200 si unidad_receta="g")
    cantidad: Mapped[float] = mapped_column(Float, nullable=False)

    # Unidad en que fue registrada la cantidad (ej: "g", "ml").
    # Si es None, se asume que es la misma que producto.unidad (sin conversión).
    unidad_receta: Mapped[Optional[str]] = mapped_column(String(20), nullable=True, default=None)

    plato: Mapped["Plato"] = relationship(back_populates="ingredientes")
    producto: Mapped["Producto"] = relationship(back_populates="en_platos")

    

    def __repr__(self):
        return (
            f"<PlatoIngrediente(plato_id={self.plato_id}, "
            f"producto_id={self.producto_id}, "
            f"cantidad={self.cantidad} {self.unidad_receta or 'base'})>"
        )


# ─── ORDEN (Venta Realizada) ─────────────────────────────────────────────────
class Orden(Base):
    __tablename__ = "ordenes"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    creado_en: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), index=True)

    # Ciclo de vida: pending → paid | cancelled
    # pending   → stock reservado, aún no cobrada
    # paid      → cobrada, stock permanece descontado
    # cancelled → cancelada, stock devuelto
    status: Mapped[str] = mapped_column(String(21), default="pending", nullable=False)
    total: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)

    # Quién creó esta orden (para visibilidad por manager)
    created_by_id: Mapped[Optional[int]] = mapped_column(ForeignKey(USUARIOS_ID_FK, ondelete=ONDELETE_SET_NULL), nullable=True)
    created_by: Mapped[Optional["Usuario"]] = relationship("Usuario", foreign_keys="[Orden.created_by_id]")

    items: Mapped[List["OrdenDetalle"]] = relationship(
        back_populates="orden",
        cascade="all, delete-orphan"
    )

    def __repr__(self):
        return f"<Orden(id={self.id}, status={self.status}, creado_en={self.creado_en})>"


# ─── ORDEN DETALLE (Items de la Venta) ───────────────────────────────────────
class OrdenDetalle(Base):
    __tablename__ = "orden_detalles"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    orden_id: Mapped[int] = mapped_column(ForeignKey("ordenes.id", ondelete="CASCADE"))
    plato_id: Mapped[int] = mapped_column(ForeignKey("platos.id", ondelete="CASCADE"))
    cantidad: Mapped[int] = mapped_column(Integer, nullable=False)
    precio_unitario: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)

    orden: Mapped["Orden"] = relationship(back_populates="items")
    plato: Mapped["Plato"] = relationship(back_populates="items_orden")

    def __repr__(self):
        try:
            return f"<OrdenDetalle id={self.id}>"
        except Exception:
            return "<OrdenDetalle (detached)>"


# ─── PLAN (Planes de suscripción) ────────────────────────────────────────────
class Plan(Base):
    __tablename__ = "planes"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    nombre: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    max_cajeros: Mapped[int] = mapped_column(Integer, nullable=False)
    max_grupos: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    precio: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    moneda: Mapped[str] = mapped_column(String(3), default="EUR", nullable=False)
    intervalo: Mapped[str] = mapped_column(String(10), default="monthly", nullable=False)
    stripe_price_id: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    managers: Mapped[List["Usuario"]] = relationship(back_populates="plan")
    suscripciones: Mapped[List["Suscripcion"]] = relationship(back_populates="plan")

    def __repr__(self):
        return (
            f"<Plan(id={self.id}, nombre={self.nombre}, "
            f"precio={self.precio}{self.moneda}/{self.intervalo})>"
        )


# ─── SUSCRIPCIÓN (Pago de membresía) ─────────────────────────────────────────
class Suscripcion(Base):
    __tablename__ = "suscripciones"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    usuario_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False
    )
    plan_id: Mapped[int] = mapped_column(
        ForeignKey("planes.id", ondelete="RESTRICT"), nullable=False
    )
    metodo: Mapped[str] = mapped_column(String(20), nullable=False)
    estado: Mapped[str] = mapped_column(
        String(20), default="pending", nullable=False
    )
    gateway_suscripcion_id: Mapped[Optional[str]] = mapped_column(
        String(255), nullable=True, unique=True
    )
    gateway_cliente_id: Mapped[Optional[str]] = mapped_column(
        String(255), nullable=True
    )
    fecha_inicio: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    proximo_pago: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    fecha_fin: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    creado_en: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    actualizado_en: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    usuario: Mapped["Usuario"] = relationship(back_populates="suscripciones")
    plan: Mapped["Plan"] = relationship(back_populates="suscripciones")
    pagos: Mapped[List["Pago"]] = relationship(back_populates="suscripcion")

    def __repr__(self):
        return (
            f"<Suscripcion(id={self.id}, usuario_id={self.usuario_id}, "
            f"plan_id={self.plan_id}, estado={self.estado})>"
        )


# ─── USUARIO (Autenticación) ─────────────────────────────────────────────────
class Usuario(Base):
    __tablename__ = "usuarios"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    hashed_pwd: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    rol: Mapped[str] = mapped_column(String(20), default="cajero", nullable=False)
    esta_activo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    oauth_provider: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    oauth_id: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    nombre: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    avatar_url: Mapped[Optional[str]] = mapped_column(sa.Text(), nullable=True)

    plan_id: Mapped[Optional[int]] = mapped_column(ForeignKey("planes.id"), nullable=True)
    manager_id: Mapped[Optional[int]] = mapped_column(ForeignKey(USUARIOS_ID_FK, ondelete=ONDELETE_SET_NULL), nullable=True)

    plan: Mapped[Optional["Plan"]] = relationship(back_populates="managers")
    suscripciones: Mapped[List["Suscripcion"]] = relationship(back_populates="usuario")
    pagos: Mapped[List["Pago"]] = relationship(back_populates="usuario")
    manager: Mapped[Optional["Usuario"]] = relationship("Usuario", remote_side=[id], back_populates="cajeros")
    cajeros: Mapped[List["Usuario"]] = relationship("Usuario", back_populates="manager")
    productos: Mapped[List["Producto"]] = relationship(back_populates="created_by")
    platos: Mapped[List["Plato"]] = relationship(back_populates="created_by")

    # Configuración de alertas (opcional por usuario)
    alerta_email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    alerta_email_activo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    alerta_whatsapp: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    alerta_whatsapp_key: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    alerta_whatsapp_activo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    alerta_grupo_id: Mapped[Optional[int]] = mapped_column(ForeignKey(STOCK_GRUPOS_ID_FK, ondelete=ONDELETE_SET_NULL), nullable=True)
    alerta_grupo: Mapped[Optional["StockGrupo"]] = relationship(
        "StockGrupo",
        foreign_keys="[Usuario.alerta_grupo_id]",
        back_populates="usuarios"
    )
    grupo_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey(STOCK_GRUPOS_ID_FK, ondelete=ONDELETE_SET_NULL), nullable=True
    )
    grupo: Mapped[Optional["StockGrupo"]] = relationship(
        "StockGrupo", foreign_keys="[Usuario.grupo_id]"
    )

    @property
    def es_oauth(self) -> bool:
        return self.oauth_provider is not None

    def __repr__(self):
        return f"<Usuario(id={self.id}, email={self.email}, rol={self.rol})>"

# ─── RENDIMIENTO DE ALIMENTO ─────────────────────────────────────────────────
class RendimientoAlimento(Base):
    """
    Registra el porcentaje de aprovechamiento de un producto bruto
    y lleva el stock del producto ya trabajado (limpio/pelado/fileteado).

    Flujo:
      1. Producto bruto existe en `productos.cantidad`
      2. El chef "procesa" X unidades → se descuenta de `productos.cantidad`
      3. Se acumula en `stock_trabajado` según el % de rendimiento
      4. La receta del plato puede referenciar este trabajado (via PlatoIngrediente.rendimiento_id)

    Ejemplo:
      Papa (bruto, kg) → rendimiento 75% → Papa pelada (trabajada, kg)
      Procesar 4 kg brutos → descuenta 4 kg de Producto, acumula 3 kg en stock_trabajado
    """
    __tablename__ = "rendimientos_alimento"

    __table_args__ = (
        sa.CheckConstraint("stock_trabajado >= 0", name="ck_rendimientos_stock_trabajado_no_negativa"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)

    # Producto BRUTO de origen (el que está en almacén)
    producto_id: Mapped[int] = mapped_column(
        ForeignKey("productos.id", ondelete="CASCADE"), nullable=False
    )

    # Nombre descriptivo del producto resultante
    nombre_trabajado: Mapped[str] = mapped_column(String(150), nullable=False)
    # Ej: "Papa pelada", "Filete de merluza limpio", "Pollo despresado"

    # Porcentaje de rendimiento expresado entre 0.0 y 1.0
    porcentaje_rendimiento: Mapped[float] = mapped_column(Float, nullable=False)
    # Ej: 0.75 → de 1 kg bruto se obtienen 0.75 kg trabajados

    # Stock disponible del producto YA trabajado (en la misma unidad del producto bruto)
    stock_trabajado: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)

    # Nivel mínimo de stock trabajado para alertas (opcional)
    reposicion_trabajado: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)

    # Grupo de stock (hereda visibilidad del sistema de grupos existente)
    grupo_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey(STOCK_GRUPOS_ID_FK, ondelete=ONDELETE_SET_NULL), nullable=True, default=None
    )

    created_by_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey(USUARIOS_ID_FK, ondelete=ONDELETE_SET_NULL), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)

    # Relaciones
    producto: Mapped["Producto"] = relationship(back_populates="rendimientos")
    grupo: Mapped[Optional["StockGrupo"]] = relationship("StockGrupo", foreign_keys="[RendimientoAlimento.grupo_id]")
    created_by: Mapped[Optional["Usuario"]] = relationship("Usuario", foreign_keys="[RendimientoAlimento.created_by_id]")

    # Los ingredientes de recetas que usan este trabajado
    en_platos: Mapped[List["PlatoIngrediente"]] = relationship(back_populates="rendimiento")

    def __repr__(self):
        return (
            f"<RendimientoAlimento(id={self.id}, "
            f"nombre='{self.nombre_trabajado}', "
            f"rendimiento={self.porcentaje_rendimiento*100:.0f}%, "
            f"stock_trabajado={self.stock_trabajado})>"
        )


class Pago(Base):
    __tablename__ = "pagos"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False)
    suscripcion_id: Mapped[Optional[int]] = mapped_column(ForeignKey("suscripciones.id", ondelete="SET NULL"), nullable=True)
    plan_nombre: Mapped[str] = mapped_column(String(50), nullable=False)
    monto: Mapped[float] = mapped_column(Float, nullable=False)
    moneda: Mapped[str] = mapped_column(String(10), nullable=False)
    metodo: Mapped[str] = mapped_column(String(20), nullable=False)
    gateway_pago_id: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    hosted_invoice_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    estado: Mapped[str] = mapped_column(String(20), default="completed", nullable=False)
    creado_en: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    # ponytail: sin índice propio; el único query por esta columna es idempotencia del webhook (bajo volumen)
    email_factura_enviado: Mapped[bool] = mapped_column(Boolean, default=False, server_default=sa.false(), nullable=False)

    usuario: Mapped["Usuario"] = relationship(back_populates="pagos")
    suscripcion: Mapped[Optional["Suscripcion"]] = relationship(back_populates="pagos")


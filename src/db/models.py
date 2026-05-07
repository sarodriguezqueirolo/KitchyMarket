from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship
from sqlalchemy import ForeignKey, String, Float, Integer, DateTime, func, Boolean
from datetime import datetime
from typing import List, Optional


USUARIOS_ID_FK = "usuarios.id"

class Base(DeclarativeBase):
    pass

class StockGrupo(Base):
    __tablename__ = "stock_grupos"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    nombre: Mapped[str] = mapped_column(String(100), nullable=False)
    descripcion: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    created_by_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey(USUARIOS_ID_FK, ondelete="SET NULL"), nullable=True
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
    grupo_id: Mapped[Optional[int]] = mapped_column(ForeignKey("stock_grupos.id", ondelete="SET NULL"), nullable=True, default=None)
    grupo: Mapped[Optional["StockGrupo"]] = relationship(back_populates="productos")

    # Quién creó este producto (para visibilidad por manager)
    created_by_id: Mapped[Optional[int]] = mapped_column(ForeignKey(USUARIOS_ID_FK, ondelete="SET NULL"), nullable=True)
    created_by: Mapped[Optional["Usuario"]] = relationship("Usuario", foreign_keys="[Producto.created_by_id]", back_populates="productos")

    en_platos: Mapped[List["PlatoIngrediente"]] = relationship(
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
        ForeignKey("stock_grupos.id", ondelete="SET NULL"), nullable=True, default=None
    )

    # Quién creó este plato (para visibilidad por manager)
    created_by_id: Mapped[Optional[int]] = mapped_column(ForeignKey(USUARIOS_ID_FK, ondelete="SET NULL"), nullable=True)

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
    created_by_id: Mapped[Optional[int]] = mapped_column(ForeignKey(USUARIOS_ID_FK, ondelete="SET NULL"), nullable=True)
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
        return f"<OrdenDetalle(orden_id={self.orden_id}, plato_id={self.plato_id}, cantidad={self.cantidad})>"


# ─── PLAN (Planes de suscripción) ────────────────────────────────────────────
class Plan(Base):
    __tablename__ = "planes"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    nombre: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    max_cajeros: Mapped[int] = mapped_column(Integer, nullable=False)
    max_grupos: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    managers: Mapped[List["Usuario"]] = relationship(back_populates="plan")

    def __repr__(self):
        return f"<Plan(id={self.id}, nombre={self.nombre}, max_cajeros={self.max_cajeros}, max_grupos={self.max_grupos})>"


# ─── USUARIO (Autenticación) ─────────────────────────────────────────────────
class Usuario(Base):
    __tablename__ = "usuarios"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    hashed_pwd: Mapped[str] = mapped_column(String(255), nullable=False)
    rol: Mapped[str] = mapped_column(String(20), default="cajero", nullable=False)
    esta_activo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    plan_id: Mapped[Optional[int]] = mapped_column(ForeignKey("planes.id"), nullable=True)
    manager_id: Mapped[Optional[int]] = mapped_column(ForeignKey(USUARIOS_ID_FK, ondelete="SET NULL"), nullable=True)

    plan: Mapped[Optional["Plan"]] = relationship(back_populates="managers")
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
    alerta_grupo_id: Mapped[Optional[int]] = mapped_column(ForeignKey("stock_grupos.id", ondelete="SET NULL"), nullable=True)
    alerta_grupo: Mapped[Optional["StockGrupo"]] = relationship(
        "StockGrupo",
        foreign_keys="[Usuario.alerta_grupo_id]",
        back_populates="usuarios"
    )
    grupo_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("stock_grupos.id", ondelete="SET NULL"), nullable=True
    )
    grupo: Mapped[Optional["StockGrupo"]] = relationship(
        "StockGrupo", foreign_keys="[Usuario.grupo_id]"
    )

    def __repr__(self):
        return f"<Usuario(id={self.id}, email={self.email}, rol={self.rol})>"


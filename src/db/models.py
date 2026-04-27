from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship  # Importamos herramientas para definir la base, tipos de columnas y relaciones
from sqlalchemy import ForeignKey, String, Float, Integer, DateTime, func  # Importamos tipos de datos de SQL y funciones del servidor
from datetime import datetime  # Para el manejo de fechas en Python
from typing import List  # Para especificar listas en el tipado de las relaciones


# Clase base de la que heredarán todos los modelos (necesaria en SQLAlchemy 2.0)
class Base(DeclarativeBase):
    pass


# Modelo para la tabla de productos (materias primas)
class Producto(Base):
    __tablename__ = "productos"  # Nombre de la tabla en la base de datos

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)  # ID autoincremental único
    nombre: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)  # Nombre del producto (ej: Harina)
    unidad: Mapped[str] = mapped_column(String(20), nullable=False)  # Unidad de medida (kg, litros, etc.)
    cantidad: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)  # Stock actual en inventario
    reposicion: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)  # Stock mínimo antes de una alerta

    # Relación inversa: permite saber en qué platos se usa este producto a través de la tabla intermedia
    en_platos: Mapped[List["PlatoIngrediente"]] = relationship(back_populates="producto")

    def __repr__(self):
        # Representación legible del objeto para depuración
        return f"<Producto(id={self.id}, nombre={self.nombre}, cantidad={self.cantidad})>"


# Modelo para la tabla de platos (los productos que se venden)
class Plato(Base):
    __tablename__ = "platos"  # Nombre de la tabla

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)  # ID único del plato
    nombre: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)  # Nombre del plato (ej: Pizza)

    # Relación con sus ingredientes: si borras un plato, se borran sus entradas en la receta (cascade)
    ingredientes: Mapped[List["PlatoIngrediente"]] = relationship(
        back_populates="plato",
        cascade="all, delete-orphan"
    )
    # Relación con las órdenes de venta que incluyen este plato
    ordenes: Mapped[List["Orden"]] = relationship(back_populates="plato")

    def __repr__(self):
        return f"<Plato(id={self.id}, nombre={self.nombre})>"


# Tabla intermedia que define la receta (qué lleva cada plato y en qué cantidad)
class PlatoIngrediente(Base):
    """Tabla intermedia que define la receta de cada plato"""
    __tablename__ = "plato_ingredientes"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)  # ID único de la entrada en la receta
    # Llave foránea que apunta al plato (si el plato se borra, se borra esta línea)
    plato_id: Mapped[int] = mapped_column(ForeignKey("platos.id", ondelete="CASCADE"))
    # Llave foránea que apunta al producto (si el producto se borra, se borra esta línea)
    producto_id: Mapped[int] = mapped_column(ForeignKey("productos.id", ondelete="CASCADE"))
    cantidad: Mapped[float] = mapped_column(Float, nullable=False)  # Cuánto de este producto lleva el plato

    # Referencias de acceso directo a los objetos Plato y Producto
    plato: Mapped["Plato"] = relationship(back_populates="ingredientes")
    producto: Mapped["Producto"] = relationship(back_populates="en_platos")

    def __repr__(self):
        return f"<PlatoIngrediente(plato_id={self.plato_id}, producto_id={self.producto_id}, cantidad={self.cantidad})>"


# Modelo para registrar las órdenes o ventas realizadas
class Orden(Base):
    __tablename__ = "ordenes"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)  # ID único de la orden
    plato_id: Mapped[int] = mapped_column(ForeignKey("platos.id"))  # Qué plato se vendió
    cantidad: Mapped[int] = mapped_column(Integer, nullable=False)  # Cuántas unidades se vendieron
    # Fecha de creación: la asigna el servidor (func.now) y está indexada para mayor velocidad
    creado_en: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), index=True)

    # Referencia al objeto Plato vendido en esta orden
    plato: Mapped["Plato"] = relationship(back_populates="ordenes")

    def __repr__(self):
        return f"<Orden(id={self.id}, plato_id={self.plato_id}, cantidad={self.cantidad})>"
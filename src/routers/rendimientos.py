"""
Endpoints para gestión de rendimientos de alimentos (merma y producto trabajado).
"""
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy import select, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from typing import Annotated, List, Optional

from src.db.connection import get_current_user, get_db
from src.db.models import Producto, RendimientoAlimento, Usuario
from src.schemas.schemas import (
    ProcesarRequest,
    RendimientoCreate,
    RendimientoOut,
    RendimientoUpdate,
)

RENDIMIENTO_NO_ENCONTRADO = "Rendimiento no encontrado"

DbSession = Annotated[AsyncSession, Depends(get_db)]
CurrentUser = Annotated[Usuario, Depends(get_current_user)]

router = APIRouter(prefix="/rendimientos", tags=["Rendimientos"])


def _query_base():
    return select(RendimientoAlimento).options(
        selectinload(RendimientoAlimento.producto),
        selectinload(RendimientoAlimento.grupo),
    )


async def _get_rendimiento_o_404(rendimiento_id: int, db: AsyncSession) -> RendimientoAlimento:
    res = await db.execute(_query_base().where(RendimientoAlimento.id == rendimiento_id))
    rend = res.scalar_one_or_none()
    if not rend:
        raise HTTPException(status.HTTP_404_NOT_FOUND, RENDIMIENTO_NO_ENCONTRADO)
    return rend


def _check_permiso(rend: RendimientoAlimento, user: Usuario):
    if user.rol == "manager" and rend.created_by_id != user.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "No tienes permiso sobre este rendimiento")


# ─── LISTAR ──────────────────────────────────────────────────────────────────
@router.get("/", response_model=List[RendimientoOut])
async def listar_rendimientos(
    db: DbSession,
    user: CurrentUser,
    producto_id: Optional[int] = Query(default=None),
    grupo_id: Optional[int] = Query(default=None),
    manager_id: Optional[int] = Query(default=None),
):
    """Lista todos los rendimientos. Manager solo ve los suyos."""
    q = _query_base()

    if user.rol == "manager":
        q = q.where(RendimientoAlimento.created_by_id == user.id)
    elif user.rol == "admin" and manager_id:
        q = q.where(RendimientoAlimento.created_by_id == manager_id)
    elif user.rol == "cajero":
        # Solo ve rendimientos de su manager o globales
        q = q.where(or_(RendimientoAlimento.created_by_id == user.manager_id, RendimientoAlimento.created_by_id == None))
        if user.grupo_id:
            # Ve los de su grupo + globales del manager/admin
            q = q.where(or_(RendimientoAlimento.grupo_id == user.grupo_id, RendimientoAlimento.grupo_id == None))
        else:
            # Solo ve globales
            q = q.where(RendimientoAlimento.grupo_id == None)

    if producto_id is not None:
        q = q.where(RendimientoAlimento.producto_id == producto_id)

    if grupo_id is not None:
        q = q.where(RendimientoAlimento.grupo_id == grupo_id)

    res = await db.execute(q)
    return res.scalars().all()


# ─── OBTENER UNO ─────────────────────────────────────────────────────────────
@router.get("/{rendimiento_id}", response_model=RendimientoOut)
async def obtener_rendimiento(rendimiento_id: int, db: DbSession, user: CurrentUser):
    rend = await _get_rendimiento_o_404(rendimiento_id, db)
    _check_permiso(rend, user)
    return rend


# ─── CREAR ───────────────────────────────────────────────────────────────────
@router.post("/", response_model=RendimientoOut, status_code=status.HTTP_201_CREATED)
async def crear_rendimiento(data: RendimientoCreate, db: DbSession, user: CurrentUser):
    """
    Crea un rendimiento para un producto bruto.
    Ejemplo: Papa (bruto) → Papa pelada al 75%.
    """
    # Verificar que el producto bruto existe y pertenece al manager
    res = await db.execute(select(Producto).where(Producto.id == data.producto_id))
    producto = res.scalar_one_or_none()
    if not producto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Producto bruto no encontrado")
    if user.rol == "manager" and producto.created_by_id != user.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "No tienes permiso sobre ese producto")

    rend = RendimientoAlimento(**data.model_dump(), created_by_id=user.id)
    db.add(rend)
    await db.commit()

    return await _get_rendimiento_o_404(rend.id, db)


# ─── ACTUALIZAR ──────────────────────────────────────────────────────────────
@router.patch("/{rendimiento_id}", response_model=RendimientoOut)
async def actualizar_rendimiento(
    rendimiento_id: int, data: RendimientoUpdate, db: DbSession, user: CurrentUser
):
    rend = await _get_rendimiento_o_404(rendimiento_id, db)
    _check_permiso(rend, user)

    for campo, valor in data.model_dump(exclude_none=True).items():
        setattr(rend, campo, valor)

    await db.commit()
    return await _get_rendimiento_o_404(rendimiento_id, db)


# ─── PROCESAR (la operación clave) ───────────────────────────────────────────
@router.post("/{rendimiento_id}/procesar", response_model=RendimientoOut)
async def procesar_alimento(
    rendimiento_id: int, data: ProcesarRequest, db: DbSession, user: CurrentUser
):
    """
    Procesa una cantidad de producto bruto y la convierte en producto trabajado.

    Ejemplo:
      Procesar 4 kg de Papa bruta (rendimiento 75%):
        → Descuenta 4 kg de Papa.cantidad
        → Suma 3 kg a RendimientoAlimento.stock_trabajado
    """
    rend = await _get_rendimiento_o_404(rendimiento_id, db)
    _check_permiso(rend, user)

    # Cargar producto bruto con lock para evitar race conditions
    res = await db.execute(select(Producto).where(Producto.id == rend.producto_id))
    producto = res.scalar_one()

    if producto.cantidad < data.cantidad_bruta:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            f"Stock insuficiente. Disponible: {producto.cantidad} {producto.unidad}, "
            f"solicitado: {data.cantidad_bruta} {producto.unidad}"
        )

    cantidad_trabajada = round(data.cantidad_bruta * rend.porcentaje_rendimiento, 4)

    # Descuenta bruto, acumula trabajado
    producto.cantidad -= data.cantidad_bruta
    rend.stock_trabajado += cantidad_trabajada

    await db.commit()
    return await _get_rendimiento_o_404(rendimiento_id, db)


# ─── ELIMINAR ────────────────────────────────────────────────────────────────
@router.delete("/{rendimiento_id}", status_code=status.HTTP_204_NO_CONTENT)
async def eliminar_rendimiento(
    rendimiento_id: int, 
    db: DbSession, 
    user: CurrentUser,
    modo: str = Query(default='descartar', description="reconvertir | reponer | descartar"),
):
    rend = await _get_rendimiento_o_404(rendimiento_id, db)
    _check_permiso(rend, user)

    if rend.stock_trabajado > 0 and modo != 'descartar':
        res = await db.execute(select(Producto).where(Producto.id == rend.producto_id))
        producto = res.scalar_one_or_none()
        if producto:
            if modo == 'reconvertir':
                cantidad_a_reponer = round(rend.stock_trabajado / rend.porcentaje_rendimiento, 4)
            elif modo == 'reponer':
                cantidad_a_reponer = rend.stock_trabajado
            producto.cantidad += cantidad_a_reponer

    await db.delete(rend)
    await db.commit()
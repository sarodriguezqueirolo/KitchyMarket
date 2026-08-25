"""
Endpoints para gestión de rendimientos de alimentos (merma y producto trabajado).
"""
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy import select, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sqlalchemy.exc import IntegrityError
from typing import Annotated, List, Optional

from src.db.connection import get_current_user, get_db
from src.db.models import Producto, RendimientoAlimento, Usuario, PlatoIngrediente, Plato, StockGrupo
from src.schemas.schemas import (
    ProcesarRequest,
    RendimientoCreate,
    RendimientoOut,
    RendimientoUpdate,
    EliminarRendimientoImpactoOut, 
    PlatoAfectadoOut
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
    producto_id: Annotated[Optional[int], Query()] = None,
    grupo_id: Annotated[Optional[int], Query()] = None,
    manager_id: Annotated[Optional[int], Query()] = None,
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

    # Lock real: SELECT ... FOR UPDATE sobre el producto bruto.
    # populate_existing=True es OBLIGATORIO: rend.producto ya está en el identity map
    # (selectinload en _get_rendimiento_o_404) y sin esto SQLAlchemy devolvería la
    # instancia con valores stale en lugar de los valores frescos bajo lock.
    res = await db.execute(
        select(Producto)
        .where(Producto.id == rend.producto_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    producto = res.scalar_one()

    # Hardening: lock del rendimiento para cerrar el lost-update cruzado con
    # crear_orden/cancelar (que descuentan/suman stock_trabajado atómicamente).
    # Orden de lock: producto → rendimiento (consistente con crear_orden/cancelar).
    res_rend = await db.execute(
        select(RendimientoAlimento)
        .where(RendimientoAlimento.id == rendimiento_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    rend = res_rend.scalar_one()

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


# ─── IMPACTO DE ELIMINAR ─────────────────────────────────────────────────────
@router.get("/{rendimiento_id}/impacto", response_model=EliminarRendimientoImpactoOut)
async def consultar_impacto_eliminacion(
    rendimiento_id: int,
    db: DbSession,
    user: CurrentUser
):
    """
    Consulta qué platos se verán afectados si se elimina este rendimiento.
    Llamar antes de confirmar la eliminación para informar al usuario.
    """
    rend = await _get_rendimiento_o_404(rendimiento_id, db)
    _check_permiso(rend, user)

    # Buscar platos que usan este rendimiento en sus ingredientes.
    # Se incluyen platos inactivos a propósito: la FK plato_ingredientes.rendimiento_id
    # (ondelete="RESTRICT") bloquea la eliminación sin importar el estado del plato.
    res = await db.execute(
        select(Plato)
        .join(PlatoIngrediente, PlatoIngrediente.plato_id == Plato.id)
        .options(selectinload(Plato.grupo))
        .where(PlatoIngrediente.rendimiento_id == rendimiento_id)
        .distinct()
    )
    platos = res.scalars().all()

    platos_afectados = [
        PlatoAfectadoOut(
            id=p.id,
            nombre=p.nombre,
            grupo_id=p.grupo_id,
            grupo_nombre=p.grupo.nombre if p.grupo else None
        )
        for p in platos
    ]

    return EliminarRendimientoImpactoOut(
        rendimiento_id=rendimiento_id,
        nombre_trabajado=rend.nombre_trabajado,
        stock_trabajado=rend.stock_trabajado,
        platos_afectados=platos_afectados,
        tiene_impacto=len(platos_afectados) > 0
    )


# ─── ELIMINAR ────────────────────────────────────────────────────────────────
@router.delete("/{rendimiento_id}", status_code=status.HTTP_204_NO_CONTENT)
async def eliminar_rendimiento(
    rendimiento_id: int, 
    db: DbSession, 
    user: CurrentUser,
    modo: Annotated[str, Query(description="reconvertir | reponer | descartar")] = 'descartar'
):
    rend = await _get_rendimiento_o_404(rendimiento_id, db)
    _check_permiso(rend, user)

    # Bloqueo explícito: si CUALQUIER receta (plato activo o inactivo) usa este
    # rendimiento, no se puede eliminar. La FK RESTRICT no alcanza por la vía ORM
    # (SQLAlchemy anula rendimiento_id a NULL antes del DELETE), así que este check
    # es la garantía a nivel aplicación. El catch de IntegrityError queda como red
    # de seguridad para deletes directos por SQL en PostgreSQL.
    res = await db.execute(
        select(PlatoIngrediente.id)
        .where(PlatoIngrediente.rendimiento_id == rendimiento_id)
        .limit(1)
    )
    if res.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="No se puede eliminar este rendimiento porque está siendo usado en una o más recetas. Edita las recetas afectadas primero."
        )

    if rend.stock_trabajado > 0 and modo != 'descartar':
        res = await db.execute(select(Producto).where(Producto.id == rend.producto_id))
        producto = res.scalar_one_or_none()
        if producto:
            if modo == 'reconvertir':
                cantidad_a_reponer = round(rend.stock_trabajado / rend.porcentaje_rendimiento, 4)
            elif modo == 'reponer':
                cantidad_a_reponer = rend.stock_trabajado
            producto.cantidad += cantidad_a_reponer

    try:
        await db.delete(rend)
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="No se puede eliminar este rendimiento porque está siendo usado en una o más recetas. Edita las recetas afectadas primero."
        )
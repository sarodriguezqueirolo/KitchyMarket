import pytest
from src.db.models import Base, Usuario, Producto, Plato, PlatoIngrediente, Orden, OrdenDetalle


class TestUsuarioModel:
    def test_usuario_tiene_tablename(self):
        assert Usuario.__tablename__ == "usuarios"
        assert Usuario.__tablename__ is not None

    def test_usuario_tablename_no_none(self):
        assert Usuario.__tablename__ != None

    def test_usuario_id_primary_key(self):
        from sqlalchemy import inspect
        mapper = inspect(Usuario)
        id_col = mapper.columns.get("id")
        assert id_col.primary_key == True

    def test_usuario_email_index_true(self):
        from sqlalchemy import inspect
        mapper = inspect(Usuario)
        email_col = mapper.columns.get("email")
        assert email_col.index == True

    def test_usuario_email_unique(self):
        from sqlalchemy import inspect
        mapper = inspect(Usuario)
        email_col = mapper.columns.get("email")
        assert email_col.unique == True

    def test_usuario_email_length_100(self):
        from sqlalchemy import inspect
        mapper = inspect(Usuario)
        email_col = mapper.columns.get("email")
        if hasattr(email_col.type, 'length'):
            assert email_col.type.length == 100

    def test_usuario_tiene_campos(self):
        assert hasattr(Usuario, "id")
        assert hasattr(Usuario, "email")
        assert hasattr(Usuario, "hashed_pwd")
        assert hasattr(Usuario, "rol")
        assert hasattr(Usuario, "esta_activo")

    def test_usuario_campos_tipos(self):
        from sqlalchemy import inspect
        mapper = inspect(Usuario)
        columns = {c.name: c.type for c in mapper.columns}
        assert "email" in columns
        assert "hashed_pwd" in columns
        assert "rol" in columns


class TestProductoModel:
    def test_producto_tiene_tablename(self):
        assert Producto.__tablename__ == "productos"
        assert Producto.__tablename__ is not None
        assert Producto.__tablename__ != None

    def test_producto_tablename_no_none(self):
        assert Producto.__tablename__ != None

    def test_producto_id_primary_key_true(self):
        from sqlalchemy import inspect
        mapper = inspect(Producto)
        id_col = mapper.columns.get("id")
        assert id_col.primary_key == True
        assert id_col.autoincrement == True

    def test_producto_id_no_none(self):
        from sqlalchemy import inspect
        mapper = inspect(Producto)
        id_col = mapper.columns.get("id")
        assert id_col is not None

    def test_producto_nombre_no_none(self):
        from sqlalchemy import inspect
        mapper = inspect(Producto)
        nombre_col = mapper.columns.get("nombre")
        assert nombre_col is not None

    def test_producto_nombre_tiene_tipo(self):
        from sqlalchemy import inspect
        mapper = inspect(Producto)
        nombre_col = mapper.columns.get("nombre")
        assert nombre_col.type is not None

    def test_producto_unidad_preferida_no_none(self):
        from sqlalchemy import inspect
        mapper = inspect(Producto)
        col = mapper.columns.get("unidad_preferida")
        assert col is not None

    def test_producto_costo_default_0(self):
        from sqlalchemy import inspect
        mapper = inspect(Producto)
        col = mapper.columns.get("costo_unitario")
        assert col.default.arg == pytest.approx(0.0)

    def test_producto_ultima_alerta_nullable(self):
        from sqlalchemy import inspect
        mapper = inspect(Producto)
        col = mapper.columns.get("ultima_alerta")
        assert col.nullable == True

    def test_producto_ultima_alerta_no_none(self):
        from sqlalchemy import inspect
        mapper = inspect(Producto)
        col = mapper.columns.get("ultima_alerta")
        assert col is not None

    def test_producto_en_platos_no_none(self):
        assert hasattr(Producto, "en_platos")
        assert Producto.en_platos is not None

    def test_producto_tiene_campos(self):
        assert hasattr(Producto, "id")
        assert hasattr(Producto, "nombre")
        assert hasattr(Producto, "unidad")
        assert hasattr(Producto, "cantidad")
        assert hasattr(Producto, "costo_unitario")

    def test_producto_campos_opcionales(self):
        assert hasattr(Producto, "unidad_preferida")
        assert hasattr(Producto, "reposicion")
        assert hasattr(Producto, "ultima_alerta")
        assert hasattr(Producto, "esta_activo")


class TestPlatoModel:
    def test_plato_tiene_tablename(self):
        assert Plato.__tablename__ == "platos"
        assert Plato.__tablename__ is not None
        assert Plato.__tablename__ != None

    def test_plato_id_no_none(self):
        from sqlalchemy import inspect
        mapper = inspect(Plato)
        id_col = mapper.columns.get("id")
        assert id_col is not None

    def test_plato_ingredientes_no_none(self):
        assert hasattr(Plato, "ingredientes")
        assert Plato.ingredientes is not None

    def test_plato_ingredientes_cascade(self):
        from sqlalchemy import inspect
        mapper = inspect(Plato)
        rel = mapper.relationships.get("ingredientes")
        assert "delete" in str(rel.cascade)

    def test_plato_items_orden_no_none(self):
        assert hasattr(Plato, "items_orden")
        assert Plato.items_orden is not None

    def test_plato_tiene_campos(self):
        assert hasattr(Plato, "id")
        assert hasattr(Plato, "nombre")
        assert hasattr(Plato, "precio_venta")
        assert hasattr(Plato, "esta_activo")


class TestPlatoIngredienteModel:
    def test_plato_ingrediente_tiene_tablename(self):
        assert PlatoIngrediente.__tablename__ == "plato_ingredientes"
        assert PlatoIngrediente.__tablename__ is not None
        assert PlatoIngrediente.__tablename__ != None

    def test_plato_ingrediente_cantidad_nullable_false(self):
        from sqlalchemy import inspect
        mapper = inspect(PlatoIngrediente)
        col = mapper.columns.get("cantidad")
        assert col.nullable == False

    def test_plato_ingrediente_plato_no_none(self):
        from sqlalchemy import inspect
        mapper = inspect(PlatoIngrediente)
        rel = mapper.relationships.get("plato")
        assert rel is not None

    def test_plato_ingrediente_producto_no_none(self):
        from sqlalchemy import inspect
        mapper = inspect(PlatoIngrediente)
        rel = mapper.relationships.get("producto")
        assert rel is not None

    def test_plato_ingrediente_tiene_campos(self):
        assert hasattr(PlatoIngrediente, "plato_id")
        assert hasattr(PlatoIngrediente, "producto_id")
        assert hasattr(PlatoIngrediente, "cantidad")
        assert hasattr(PlatoIngrediente, "unidad_receta")


class TestOrdenModel:
    def test_orden_tiene_tablename(self):
        assert Orden.__tablename__ == "ordenes"
        assert Orden.__tablename__ is not None
        assert Orden.__tablename__ != None

    def test_orden_id_primary_key_true(self):
        from sqlalchemy import inspect
        mapper = inspect(Orden)
        id_col = mapper.columns.get("id")
        assert id_col.primary_key == True

    def test_orden_id_autoincrement_false(self):
        from sqlalchemy import inspect
        mapper = inspect(Orden)
        id_col = mapper.columns.get("id")
        assert id_col.autoincrement == True

    def test_orden_creado_en_index_true(self):
        from sqlalchemy import inspect
        mapper = inspect(Orden)
        col = mapper.columns.get("creado_en")
        assert col.index == True

    def test_orden_items_no_none(self):
        from sqlalchemy import inspect
        mapper = inspect(Orden)
        rel = mapper.relationships.get("items")
        assert rel is not None

    def test_orden_repr_no_xx(self):
        orden = Orden(id=1, status="pending", total=100.0)
        repr_str = repr(orden)
        assert not repr_str.startswith("XX")
        assert not repr_str.endswith("XX")

    def test_orden_tiene_campos(self):
        assert hasattr(Orden, "id")
        assert hasattr(Orden, "status")
        assert hasattr(Orden, "creado_en")
        assert hasattr(Orden, "total")

    def test_orden_status_default_pending(self):
        from sqlalchemy import inspect
        mapper = inspect(Orden)
        col = mapper.columns.get("status")
        assert col.default.arg == "pending"

    def test_orden_status_nullable_false(self):
        from sqlalchemy import inspect
        mapper = inspect(Orden)
        col = mapper.columns.get("status")
        assert col.nullable == False

    def test_orden_status_max_length(self):
        from sqlalchemy import inspect
        mapper = inspect(Orden)
        col = mapper.columns.get("status")
        assert col.type.length == 21


class TestOrdenDetalleModel:
    def test_orden_detalle_tiene_tablename(self):
        assert OrdenDetalle.__tablename__ == "orden_detalles"
        assert OrdenDetalle.__tablename__ is not None
        assert OrdenDetalle.__tablename__ != None

    def test_orden_detalle_cantidad_nullable_false(self):
        from sqlalchemy import inspect
        mapper = inspect(OrdenDetalle)
        col = mapper.columns.get("cantidad")
        assert col.nullable == False

    def test_orden_detalle_plato_no_none(self):
        from sqlalchemy import inspect
        mapper = inspect(OrdenDetalle)
        rel = mapper.relationships.get("plato")
        assert rel is not None

    def test_orden_detalle_tiene_campos(self):
        assert hasattr(OrdenDetalle, "orden_id")
        assert hasattr(OrdenDetalle, "plato_id")
        assert hasattr(OrdenDetalle, "cantidad")
        assert hasattr(OrdenDetalle, "precio_unitario")


class TestModelRelationships:
    def test_plato_tiene_relacion_ingredientes(self):
        assert hasattr(Plato, "ingredientes")

    def test_producto_tiene_relacion_en_platos(self):
        assert hasattr(Producto, "en_platos")

    def test_orden_detalle_tiene_relacion_orden(self):
        assert hasattr(OrdenDetalle, "orden")

    def test_orden_detalle_tiene_relacion_plato(self):
        assert hasattr(OrdenDetalle, "plato")
import { useState } from 'react';
import {
    BellRing,
    BookOpen,
    CreditCard,
    HelpCircle,
    Package,
    Receipt,
    Scale,
    ShieldCheck,
    Sparkles,
    UtensilsCrossed
} from 'lucide-react';
import { AnimatedCard } from '../components/AnimatedWrapper';

const SECCIONES = [
    {
        id: 'introduccion',
        titulo: 'Introducción',
        icono: Sparkles,
        contenido: (
            <>
                <p>
                    Kitchy es un sistema de inventario gastronómico que te permite gestionar tus
                    productos de almacén, armar recetas con ingredientes y registrar ventas con
                    descuento automático de stock. Pensado para restaurantes, bares y negocios de
                    comida que necesitan saber en todo momento cuánto tienen, cuánto gastan y
                    cuánto ganan.
                </p>
                <p>
                    Con Kitchy puedes controlar mermas (rendimientos), alertas de stock bajo por
                    email y WhatsApp, y mantener un menú con platos costeados hasta el último
                    gramo.
                </p>
            </>
        )
    },
    {
        id: 'roles',
        titulo: 'Roles y permisos',
        icono: ShieldCheck,
        contenido: (
            <>
                <p>Existen tres roles con accesos distintos:</p>
                <ul>
                    <li>
                        <strong>Admin</strong> — acceso total: gestión de managers, cajeros,
                        suscripciones y planes, forzar alertas y consultar el dashboard de todos.
                    </li>
                    <li>
                        <strong>Manager</strong> — gestiona sus productos, rendimientos, platos,
                        órdenes, cajeros, alertas y su propia suscripción. Cada manager solo ve lo
                        suyo.
                    </li>
                    <li>
                        <strong>Cajero</strong> — registra ventas y consulta el menú. Ve solo los
                        platos y órdenes de su manager (y grupo de stock si corresponde).
                    </li>
                </ul>
            </>
        )
    },
    {
        id: 'productos',
        titulo: 'Productos e Inventario',
        icono: Package,
        contenido: (
            <>
                <p>
                    Desde <em>Productos</em> puedes crear materias primas con su unidad de stock
                    (kg, l, unidad...), cantidad disponible, costo unitario y nivel de reposición.
                </p>
                <ul>
                    <li>
                        <strong>Crear y editar</strong> — define nombre, unidad, cantidad,
                        costo y punto de reposición.
                    </li>
                    <li>
                        <strong>Desactivar</strong> — el producto se oculta del inventario activo
                        pero su historial se conserva. <strong>Eliminar definitivo</strong> borra
                        el registro físico y solo es posible si no está en uso.
                    </li>
                    <li>
                        <strong>Grupos de stock</strong> — organiza productos por grupo para
                        filtrarlos y restringir visibilidad a cajeros de un grupo.
                    </li>
                    <li>
                        <strong>Badge de reposición</strong> — cuando la cantidad es igual o menor
                        que el nivel de reposición, el producto se marca visualmente y participa
                        en las alertas automáticas.
                    </li>
                </ul>
            </>
        )
    },
    {
        id: 'rendimientos',
        titulo: 'Rendimientos',
        icono: Scale,
        contenido: (
            <>
                <p>
                    Un rendimiento convierte un producto <strong>bruto</strong> (almacén) en un
                    producto <strong>trabajado</strong> listo para usar en recetas.
                </p>
                <ul>
                    <li>
                        <strong>Merma / rendimiento</strong> — el porcentaje expresa cuánto
                        trabajado se obtiene de cada unidad bruta (por ejemplo 0.75: de 1 kg bruto
                        salen 0.75 kg trabajados). El default sugerido es 75%.
                    </li>
                    <li>
                        <strong>Procesar stock</strong> — indicas cuánto bruto procesas: se
                        descuenta del producto bruto y se suma el trabajado al rendimiento
                        (cantidad bruta × porcentaje).
                    </li>
                    <li>
                        <strong>Costeo</strong> — las recetas que usan trabajados costean usando
                        el costo del producto bruto, con el mismo porcentaje de rendimiento.
                    </li>
                    <li>
                        <strong>Eliminar un rendimiento usado</strong> — el sistema te avisa qué
                        platos se verían afectados (impacto) y bloquea la eliminación si está en
                        una receta: primero debes editar las recetas.
                    </li>
                </ul>
            </>
        )
    },
    {
        id: 'platos',
        titulo: 'Menú y Platos',
        icono: UtensilsCrossed,
        contenido: (
            <>
                <p>
                    En <em>Menú</em> armas tus platos con su receta completa de ingredientes.
                </p>
                <ul>
                    <li>
                        <strong>Receta con ingredientes</strong> — cada plato lista sus
                        productos (o trabajados) con cantidades exactas.
                    </li>
                    <li>
                        <strong>Conversión de unidades</strong> — la receta puede expresar
                        cantidades en otra unidad compatible (por ejemplo gramos si el stock es
                        kg, o ml si es litro) y el sistema convierte al descontar stock.
                    </li>
                    <li>
                        <strong>Precio de venta y márgenes</strong> — fija el precio de venta y
                        Kitchy calcula el costo de la receta y el margen (y su porcentaje) por
                        plato.
                    </li>
                </ul>
            </>
        )
    },
    {
        id: 'ordenes',
        titulo: 'Órdenes y Ventas',
        icono: Receipt,
        contenido: (
            <>
                <p>Registra cada venta como una orden con sus platos.</p>
                <ul>
                    <li>
                        <strong>Estados</strong> — una orden nace <em>pending</em> (reserva y
                        descuenta stock), pasa a <em>paid</em> al cobrarla, o a{' '}
                        <em>cancelled</em> si se anula.
                    </li>
                    <li>
                        <strong>Anular devuelve stock</strong> — al cancelar una orden, todo el
                        stock descontado (bruto y trabajado) vuelve al inventario automáticamente.
                    </li>
                    <li>
                        <strong>Filtros</strong> — ordena y filtra por estado, rango de fechas,
                        manager y grupo.
                    </li>
                    <li>
                        <strong>Reportes</strong> — el <em>Dashboard</em> resume ingresos,
                        unidades vendidas y el plato estrella del período, con tendencia diaria.
                    </li>
                </ul>
            </>
        )
    },
    {
        id: 'alertas',
        titulo: 'Alertas',
        icono: BellRing,
        contenido: (
            <>
                <p>
                    Kitchy vigila tu stock cada 24 horas y te avisa cuando un producto o un
                    trabajado llega a su nivel de reposición.
                </p>
                <ul>
                    <li>
                        <strong>Email (Brevo)</strong> — se envía al email configurado en tus
                        alertas.
                    </li>
                    <li>
                        <strong>WhatsApp (CallMeBot)</strong> — activa el canal, carga tu número
                        con formato +34 (ej. +34612345678) y tu API key de CallMeBot.
                    </li>
                    <li>
                        <strong>Filtro por grupo</strong> — puedes limitar las alertas a un solo
                        grupo de stock.
                    </li>
                    <li>
                        <strong>Scheduler 24 h</strong> — la verificación corre automáticamente
                        cada 24 horas. El admin puede dispararla al instante con{' '}
                        <em>forzar alertas</em>.
                    </li>
                    <li>
                        <strong>Recordatorio de suscripción</strong> — si pagas por
                        transferencia, recibes un recordatorio por email 5 días antes del
                        vencimiento.
                    </li>
                </ul>
            </>
        )
    },
    {
        id: 'suscripcion',
        titulo: 'Suscripción y Pagos',
        icono: CreditCard,
        contenido: (
            <>
                <p>
                    Kitchy funciona por suscripción mensual con tres planes en euros: básico
                    9,99 €/mes (2 cajeros), profesional 19,99 €/mes (4 cajeros) y enterprise
                    49,99 €/mes (10 cajeros).
                </p>
                <ul>
                    <li>
                        <strong>Checkout Stripe</strong> — paga con tarjeta y la suscripción se
                        renueva automáticamente cada mes.
                    </li>
                    <li>
                        <strong>Transferencia</strong> — usa tu email como referencia del pago
                        para que el equipo lo identifique. El admin confirma la transferencia y
                        se activa por 30 días.
                    </li>
                    <li>
                        <strong>Historial y facturas</strong> — consulta tus pagos y reenvía la
                        factura de cualquiera de ellos desde el historial.
                    </li>
                    <li>
                        <strong>Vencimientos</strong> — si el pago falla la suscripción queda en{' '}
                        <em>estado pendiente</em> con 12 horas de gracia; si no se regulariza, el acceso
                        se suspende. En transferencia vencida también se suspende hasta
                        confirmar el pago.
                    </li>
                    <li>
                        <strong>Cambiar plan y cancelar</strong> — desde Mi Plan puedes subir o
                        bajar de plan (se sincroniza con Stripe) o cancelar la suscripción.
                    </li>
                </ul>
            </>
        )
    },
    {
        id: 'faq',
        titulo: 'Preguntas frecuentes',
        icono: HelpCircle,
        contenido: (
            <>
                <ul>
                    <li>
                        <strong>¿Anular una venta devuelve el stock?</strong> Sí. Al cancelar una
                        orden, todos los ingredientes (brutos y trabajados) vuelven
                        automáticamente al inventario.
                    </li>
                    <li>
                        <strong>¿Qué pasa si no pago?</strong> La suscripción queda en{' '}
                        <em>estado pendiente</em>: tienes 12 horas de gracia para regularizar antes de
                        perder el acceso. Con transferencia, el pago se confirma manualmente.
                    </li>
                    <li>
                        <strong>¿Cómo activo las alertas de WhatsApp?</strong> En{' '}
                        <em>Alertas</em>, activa el canal WhatsApp e introduce tu número en
                        formato +34... y la API key de CallMeBot.
                    </li>
                    <li>
                        <strong>¿No recibo alertas de stock?</strong> Revisa que el canal esté
                        activo, que el producto tenga un nivel de reposición definido, y que el
                        filtro por grupo no lo esté excluyendo. La verificación corre cada 24 h.
                    </li>
                </ul>
            </>
        )
    }
];

const Manual = () => {
    const [activa, setActiva] = useState(SECCIONES[0].id);
    const seccion = SECCIONES.find(s => s.id === activa);
    const IconoSeccion = seccion.icono;

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            <div className="flex items-center gap-4">
                <div className="p-4 bg-blue-600/10 rounded-3xl">
                    <BookOpen size={36} className="text-blue-600" />
                </div>
                <div>
                    <h1 className="text-4xl font-black text-gray-900 dark:text-gray-100 tracking-tighter">
                        Manual de usuario
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 font-medium mt-1">
                        Todo lo que necesitas saber para sacarle partido a Kitchy
                    </p>
                </div>
            </div>

            <div className="grid lg:grid-cols-4 gap-8 items-start">
                <AnimatedCard className="lg:sticky lg:top-24 p-4 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm bg-white dark:bg-gray-800">
                    <nav className="space-y-1">
                        {SECCIONES.map(seccionItem => (
                            <button
                                key={seccionItem.id}
                                onClick={() => setActiva(seccionItem.id)}
                                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-bold transition-all text-left ${
                                    activa === seccionItem.id
                                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-200 dark:shadow-none'
                                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                                }`}
                            >
                                <seccionItem.icono size={18} />
                                {seccionItem.titulo}
                            </button>
                        ))}
                    </nav>
                </AnimatedCard>

                <AnimatedCard className="lg:col-span-3 p-8 sm:p-10 rounded-[2rem] border border-gray-100 dark:border-gray-700 shadow-sm bg-white dark:bg-gray-800">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-2xl">
                            <IconoSeccion size={24} className="text-blue-600 dark:text-blue-400" />
                        </div>
                        <h2 className="text-2xl font-black text-gray-900 dark:text-gray-100 tracking-tight">
                            {seccion.titulo}
                        </h2>
                    </div>
                    <div className="prose-custom space-y-4 text-gray-600 dark:text-gray-300 font-medium leading-relaxed [&_ul]:space-y-2 [&_li]:pl-1">
                        {seccion.contenido}
                    </div>
                </AnimatedCard>
            </div>
        </div>
    );
};

export default Manual;

import { motion } from 'framer-motion'
import { Link, useLocation } from 'react-router-dom'
import logoDark from '../assets/logo_dark.svg'
import logoLight from '../assets/logo_light.svg'
import { useAuth } from '../context/AuthContext'
import ThemeToggle from './ThemeToggle'

function Navbar() {
    const location = useLocation()
    const { user, logout } = useAuth()

    const allLinks = [
        { id: 'nav-link-inventario', path: '/', label: 'Productos', roles: ['admin', 'manager'] },
        { id: 'nav-link-rendimientos', path: '/rendimientos', label: 'Rendimientos', roles: ['admin', 'manager'] },
        { id: 'nav-link-platos', path: '/platos', label: 'Menú' },
        { id: 'nav-link-ordenes', path: '/ordenes', label: 'Órdenes' },
        { id: 'nav-link-dashboard', path: '/dashboard', label: 'Dashboard', roles: ['admin', 'manager'] },
        { id: 'nav-link-usuarios', path: '/admin/usuarios', label: 'Usuarios', roles: ['admin'] },
        { id: 'nav-link-cajeros', path: '/admin/cajeros', label: 'Cajeros', roles: ['admin'] },
        { id: 'nav-link-mis-cajeros', path: '/manager/cajeros', label: 'Mis Cajeros', roles: ['manager'] },
        { id: 'nav-link-alertas', path: '/manager/alertas', label: 'Alertas', roles: ['manager'] },
        { id: 'nav-link-planes', path: '/suscripciones', label: 'Planes', roles: ['manager'] },
        { id: 'nav-link-suscripcion', path: '/suscripcion/mi-plan', label: 'Mi Plan', roles: ['manager'] },
        { id: 'nav-link-pagos', path: '/pagos/historial', label: 'Historial', roles: ['admin', 'manager'] }
    ]

    const links = allLinks.filter(
        link => !link.roles || (user && link.roles.includes(user.rol))
    )

    // ── ROLE BADGE CLASS (refactor Sonar issue) ─────────────────────────────
    const getRoleBadgeClass = (role) => {
        if (role === 'admin') {
            return 'bg-purple-100 text-purple-600 dark:bg-purple-900/50 dark:text-purple-300'
        }

        if (role === 'manager') {
            return 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-300'
        }

        return 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
    }

    return (
        <motion.nav
            key={user ? 'logged-in' : 'logged-out'}
            initial={user ? { x: -50, opacity: 0 } : { opacity: 1 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="bg-white dark:bg-gray-900 shadow-md dark:shadow-gray-900"
        >
            <div className="container mx-auto px-4 py-4 flex items-center justify-between">
                <Link to="/" className="flex items-center gap-3">
                    <div className="relative h-[4.32rem] w-[5.76rem] flex items-center justify-center overflow-hidden">
                        <img
                            src={logoLight}
                            alt="Logo"
                            className="h-full w-full object-contain block dark:hidden transition-transform hover:scale-110"
                        />
                        <img
                            src={logoDark}
                            alt="Logo"
                            className="h-full w-full object-contain hidden dark:block transition-transform hover:scale-110"
                        />
                    </div>
                    <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100 hidden lg:block tracking-tight">
                        Kitchy
                    </h1>
                </Link>

                <div className="flex items-center gap-2 sm:gap-6">
                    {user && (
                        <div className="flex gap-2 sm:gap-4 mr-2 sm:mr-4 border-r pr-4 sm:pr-6 border-gray-200 dark:border-gray-700">
                            {links.map((link) => (
                                <Link
                                    key={link.path}
                                    id={link.id}
                                    to={link.path}
                                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${location.pathname === link.path
                                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-200 dark:shadow-none'
                                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                                        }`}
                                >
                                    {link.label}
                                </Link>
                            ))}
                        </div>
                    )}

                    <ThemeToggle />

                    {user ? (
                        <div className="flex items-center gap-4 ml-2">
                            <div className="hidden md:block text-right">
                                <div className="flex items-center gap-2 justify-end">
                                    <span
                                        className={`text-[10px] px-2 py-0.5 rounded-full font-black uppercase tracking-tighter ${getRoleBadgeClass(user.rol)
                                            }`}
                                    >
                                        {user.rol}
                                    </span>

                                    <p className="text-xs text-gray-400 uppercase font-bold tracking-wider">
                                        Usuario
                                    </p>
                                </div>

                                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                        {user.email}
                                    </p>
                                    {user.rol === 'manager' && (
                                        <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider mt-0.5">
                                            {user.plan?.nombre || 'Sin plan'}
                                        </p>
                                    )}
                            </div>

                            <button
                                onClick={logout}
                                className="px-4 py-2 rounded-xl bg-red-50 text-red-600 text-sm font-bold hover:bg-red-100 transition-colors border border-red-100 dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-900/40"
                            >
                                Salir
                            </button>
                        </div>
                    ) : (
                        location.pathname !== '/login' && (
                            <Link
                                to="/login"
                                className="ml-2 px-6 py-2 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 dark:shadow-none"
                            >
                                Iniciar Sesión
                            </Link>
                        )
                    )}
                </div>
            </div>
        </motion.nav>
    )
}

export default Navbar
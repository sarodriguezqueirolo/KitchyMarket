import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link, useLocation } from 'react-router-dom'
import logoDark from '../assets/logo_dark.svg'
import logoLight from '../assets/logo_light.svg'
import { useAuth } from '../context/AuthContext'
import ThemeToggle from './ThemeToggle'

function Navbar() {
    const location = useLocation()
    const { user, logout } = useAuth()
    const [mobileOpen, setMobileOpen] = useState(false)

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
        { id: 'nav-link-suscripciones', path: '/admin/suscripciones', label: 'Suscripciones', roles: ['admin'] },
        { id: 'nav-link-pagos', path: '/pagos/historial', label: 'Pagos', roles: ['admin', 'manager'] },
        { id: 'nav-link-manual', path: '/manual', label: 'Manual' },
    ]

    const links = allLinks.filter(
        link => !link.roles || (user && link.roles.includes(user.rol))
    )

    const getRoleBadgeClass = (role) => {
        if (role === 'admin') {
            return 'bg-purple-100 text-purple-600 dark:bg-purple-900/50 dark:text-purple-300'
        }
        if (role === 'manager') {
            return 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-300'
        }
        return 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
    }

    const isActive = (path) => location.pathname === path

    return (
        <motion.nav
            key={user ? 'logged-in' : 'logged-out'}
            initial={user ? { x: -50, opacity: 0 } : { opacity: 1 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="bg-white dark:bg-gray-900 shadow-md dark:shadow-gray-900 sticky top-0 z-50"
        >
            <div className="container mx-auto px-4 sm:px-6">
                <div className="flex items-center justify-between h-16">

                    {/* ── LOGO ─────────────────────────────────────── */}
                    <Link to="/" className="flex items-center gap-3 shrink-0">
                        <div className="relative h-10 w-14 flex items-center justify-center overflow-hidden">
                            <img
                                src={logoLight}
                                alt="Kitchy — Gestión de Restaurante"
                                className="h-full w-full object-contain block dark:hidden transition-transform hover:scale-110"
                            />
                            <img
                                src={logoDark}
                                alt="Kitchy — Gestión de Restaurante"
                                className="h-full w-full object-contain hidden dark:block transition-transform hover:scale-110"
                            />
                        </div>
                        <h1 className="text-xl font-black text-gray-900 dark:text-gray-100 hidden lg:block tracking-tight">
                            Kitchy
                        </h1>
                    </Link>

                    {/* ── DESKTOP LINKS ─────────────────────────────── */}
                    {user && (
                        <div className="hidden lg:flex items-center justify-center flex-1 px-6">
                            <div className="flex items-center gap-1 xl:gap-2">
                                {links.map((link) => (
                                    <Link
                                        key={link.path}
                                        id={link.id}
                                        to={link.path}
                                        className={`px-3 xl:px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${isActive(link.path)
                                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-200 dark:shadow-none'
                                            : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                                            }`}
                                    >
                                        {link.label}
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* ── RIGHT SECTION ────────────────────────────── */}
                    <div className="flex items-center gap-2 sm:gap-4 shrink-0">

                        <ThemeToggle />

                        {user ? (
                            <>
                                {/* Desktop user info */}
                                <div className="hidden md:flex items-center gap-3">
                                    <div className="text-right">
                                        <div className="flex items-center gap-2 justify-end">
                                            <span
                                                className={`text-[10px] px-2 py-0.5 rounded-full font-black uppercase tracking-tighter ${getRoleBadgeClass(user.rol)}`}
                                            >
                                                {user.rol}
                                            </span>
                                        </div>
                                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 leading-tight">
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

                                {/* Hamburger (mobile) */}
                                <button
                                    onClick={() => setMobileOpen(!mobileOpen)}
                                    className="lg:hidden p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                                    aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
                                    aria-expanded={mobileOpen}
                                >
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        {mobileOpen ? (
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        ) : (
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                        )}
                                    </svg>
                                </button>
                            </>
                        ) : (
                            location.pathname !== '/login' && (
                                <Link
                                    to="/login"
                                    className="px-6 py-2 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 dark:shadow-none"
                                >
                                    Iniciar Sesión
                                </Link>
                            )
                        )}
                    </div>
                </div>
            </div>

            {/* ── MOBILE MENU ──────────────────────────────────────── */}
            <AnimatePresence>
                {user && mobileOpen && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: 'easeInOut' }}
                        className="lg:hidden overflow-hidden border-t border-gray-200 dark:border-gray-700"
                    >
                        <div className="container mx-auto px-4 sm:px-6 py-3 space-y-1">
                            {links.map((link) => (
                                <Link
                                    key={link.path}
                                    id={link.id}
                                    to={link.path}
                                    onClick={() => setMobileOpen(false)}
                                    className={`block px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive(link.path)
                                        ? 'bg-blue-600 text-white'
                                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                                        }`}
                                >
                                    {link.label}
                                </Link>
                            ))}

                            {/* Mobile user info + logout */}
                            <div className="border-t border-gray-200 dark:border-gray-700 pt-3 mt-3 space-y-3">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <span
                                            className={`text-[10px] px-2 py-0.5 rounded-full font-black uppercase tracking-tighter ${getRoleBadgeClass(user.rol)}`}
                                        >
                                            {user.rol}
                                        </span>
                                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mt-1">
                                            {user.email}
                                        </p>
                                    </div>
                                    <ThemeToggle />
                                </div>
                                <button
                                    onClick={() => { logout(); setMobileOpen(false) }}
                                    className="w-full px-4 py-2.5 rounded-xl bg-red-50 text-red-600 text-sm font-bold hover:bg-red-100 transition-colors border border-red-100 dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-900/40"
                                >
                                    Cerrar sesión
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.nav>
    )
}

export default Navbar

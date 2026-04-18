import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Navbar() {
    const location = useLocation()
    const { user, logout } = useAuth()

    const allLinks = [
        { path: '/', label: 'Productos' },
        { path: '/platos', label: 'Platos' },
        { path: '/ordenes', label: 'Órdenes' },
        { path: '/dashboard', label: 'Dashboard', roles: ['admin', 'manager'] },
    ]

    const links = allLinks.filter(link => !link.roles || (user && link.roles.includes(user.rol)))

    return (
        <nav className="bg-white shadow-md">
            <div className="container mx-auto px-4 py-4 flex items-center justify-between">
                <Link to="/" className="flex items-center gap-2">
                    <span className="text-2xl">🍽️</span>
                    <h1 className="text-xl font-bold text-gray-800 hidden sm:block">
                        Inventario Gastronómico
                    </h1>
                </Link>

                <div className="flex items-center gap-2 sm:gap-6">
                    {user && (
                        <div className="flex gap-2 sm:gap-4 mr-2 sm:mr-4 border-r pr-4 sm:pr-6 border-gray-200">
                            {links.map((link) => (
                                <Link
                                    key={link.path}
                                    to={link.path}
                                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                                        location.pathname === link.path
                                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-200'
                                        : 'text-gray-600 hover:bg-gray-100'
                                    }`}
                                >
                                    {link.label}
                                </Link>
                            ))}
                        </div>
                    )}

                    {user ? (
                        <div className="flex items-center gap-4">
                            <div className="hidden md:block text-right">
                                <div className="flex items-center gap-2 justify-end">
                                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-black uppercase tracking-tighter ${
                                        user.rol === 'admin' ? 'bg-purple-100 text-purple-600' :
                                        user.rol === 'manager' ? 'bg-indigo-100 text-indigo-600' :
                                        'bg-gray-100 text-gray-600'
                                    }`}>
                                        {user.rol}
                                    </span>
                                    <p className="text-xs text-gray-400 uppercase font-bold tracking-wider">Usuario</p>
                                </div>
                                <p className="text-sm font-medium text-gray-700">{user.email}</p>
                            </div>
                            <button
                                onClick={logout}
                                className="px-4 py-2 rounded-xl bg-red-50 text-red-600 text-sm font-bold hover:bg-red-100 transition-colors border border-red-100"
                            >
                                Salir
                            </button>
                        </div>
                    ) : (
                        location.pathname !== '/login' && (
                            <Link
                                to="/login"
                                className="px-6 py-2 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
                            >
                                Iniciar Sesión
                            </Link>
                        )
                    )}
                </div>
            </div>
        </nav>
    )
}

export default Navbar
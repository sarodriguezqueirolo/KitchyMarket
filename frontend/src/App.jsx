import { AnimatePresence, motion } from 'framer-motion'
import { Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import AdminCajeros from './pages/AdminCajeros'
import AdminUsuarios from './pages/AdminUsuarios'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import Manual from './pages/Manual'
import ManagerAlertas from './pages/ManagerAlertas'
import ManagerCajeros from './pages/ManagerCajeros'
import Ordenes from './pages/Ordenes'
import Platos from './pages/Platos'
import Productos from './pages/Productos'
import Rendimientos from './pages/Rendimientos'
import VerificarEmail from './pages/VerificarEmail'
import ResetearPassword from './pages/ResetearPassword'
import Suscripciones from './pages/Suscripciones'
import SuscripcionExito from './pages/SuscripcionExito'
import SuscripcionCancelar from './pages/SuscripcionCancelar'
import MiPlan from './pages/MiPlan'
import TransferenciaBancaria from './pages/TransferenciaBancaria'
import HistorialPagos from './pages/HistorialPagos'
import AdminSuscripciones from './pages/AdminSuscripciones'
import OAuthCallback from './pages/OAuthCallback'
import { TutorialProvider } from './context/TutorialContext'
import TutorialOverlay from './components/TutorialOverlay'
import RestartTutorialButton from './components/RestartTutorialButton'

function App() {
  const location = useLocation()

  return (
    <AuthProvider>
      <TutorialProvider>
        <div className="min-h-screen bg-gray-100 dark:bg-gray-900 overflow-x-hidden">
          <Navbar />
          <div className="container mx-auto px-4 py-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
              >
                <Routes location={location}>
                  <Route path="/login" element={<Login />} />
                  <Route path="/suscripciones" element={<ProtectedRoute allowedRoles={['manager']}><Suscripciones /></ProtectedRoute>} />
                  <Route path="/suscripcion/exito" element={<SuscripcionExito />} />
                  <Route path="/suscripcion/cancelar" element={<SuscripcionCancelar />} />
                  <Route path="/verificar-email" element={<VerificarEmail />} />
                  <Route path="/resetear-password" element={<ResetearPassword />} />
                  <Route path="/auth/callback" element={<OAuthCallback />} />
                  <Route
                    path="/"
                    element={
                      <ProtectedRoute allowedRoles={['admin', 'manager']}>
                        <Productos />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/platos"
                    element={
                      <ProtectedRoute>
                        <Platos />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/rendimientos"
                    element={
                      <ProtectedRoute allowedRoles={['admin', 'manager']}>
                        <Rendimientos />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/ordenes"
                    element={
                      <ProtectedRoute>
                        <Ordenes />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute allowedRoles={['admin', 'manager']}>
                        <Dashboard />
                      </ProtectedRoute>
                    }
                  />
                    <Route
                        path="/manual"
                        element={
                            <ProtectedRoute>
                                <Manual />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/admin/usuarios"
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <AdminUsuarios />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/cajeros"
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <AdminCajeros />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/manager/cajeros"
                    element={
                      <ProtectedRoute allowedRoles={['manager']}>
                        <ManagerCajeros />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/manager/alertas"
                    element={
                      <ProtectedRoute allowedRoles={['manager']}>
                        <ManagerAlertas />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/suscripcion/mi-plan"
                    element={
                      <ProtectedRoute allowedRoles={['manager']}>
                        <MiPlan />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/suscripcion/transferencia"
                    element={
                      <ProtectedRoute allowedRoles={['manager']}>
                        <TransferenciaBancaria />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/pagos/historial"
                    element={
                      <ProtectedRoute allowedRoles={['admin', 'manager']}>
                        <HistorialPagos />
                      </ProtectedRoute>
                    }
                  />
                    <Route
                      path="/admin/suscripciones"
                      element={
                        <ProtectedRoute allowedRoles={['admin']}>
                          <AdminSuscripciones />
                        </ProtectedRoute>
                      }
                    />
                </Routes>
              </motion.div>
            </AnimatePresence>
          </div>
          <TutorialOverlay />
          <RestartTutorialButton />
        </div>
      </TutorialProvider>
    </AuthProvider>
  )
}

export default App
import { AnimatePresence, motion } from 'framer-motion'
import { Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import ErrorBoundary from './components/ErrorBoundary'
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
                  {/* ── Auth ── */}
                  <Route path="/login" element={<ErrorBoundary name="Auth"><Login /></ErrorBoundary>} />
                  <Route path="/suscripcion/exito" element={<ErrorBoundary name="Auth"><SuscripcionExito /></ErrorBoundary>} />
                  <Route path="/suscripcion/cancelar" element={<ErrorBoundary name="Auth"><SuscripcionCancelar /></ErrorBoundary>} />
                  <Route path="/verificar-email" element={<ErrorBoundary name="Auth"><VerificarEmail /></ErrorBoundary>} />
                  <Route path="/resetear-password" element={<ErrorBoundary name="Auth"><ResetearPassword /></ErrorBoundary>} />
                  <Route path="/auth/callback" element={<ErrorBoundary name="Auth"><OAuthCallback /></ErrorBoundary>} />

                  {/* ── Dashboard ── */}
                  <Route
                    path="/"
                    element={
                      <ErrorBoundary name="Dashboard">
                        <ProtectedRoute allowedRoles={['admin', 'manager']}>
                          <Productos />
                        </ProtectedRoute>
                      </ErrorBoundary>
                    }
                  />
                  <Route
                    path="/dashboard"
                    element={
                      <ErrorBoundary name="Dashboard">
                        <ProtectedRoute allowedRoles={['admin', 'manager']}>
                          <Dashboard />
                        </ProtectedRoute>
                      </ErrorBoundary>
                    }
                  />

                  {/* ── Operaciones ── */}
                  <Route
                    path="/platos"
                    element={
                      <ErrorBoundary name="Operaciones">
                        <ProtectedRoute>
                          <Platos />
                        </ProtectedRoute>
                      </ErrorBoundary>
                    }
                  />
                  <Route
                    path="/ordenes"
                    element={
                      <ErrorBoundary name="Operaciones">
                        <ProtectedRoute>
                          <Ordenes />
                        </ProtectedRoute>
                      </ErrorBoundary>
                    }
                  />

                  {/* ── Manager ── */}
                  <Route
                    path="/suscripciones"
                    element={
                      <ErrorBoundary name="Gestión">
                        <ProtectedRoute allowedRoles={['manager']}>
                          <Suscripciones />
                        </ProtectedRoute>
                      </ErrorBoundary>
                    }
                  />
                  <Route
                    path="/rendimientos"
                    element={
                      <ErrorBoundary name="Gestión">
                        <ProtectedRoute allowedRoles={['admin', 'manager']}>
                          <Rendimientos />
                        </ProtectedRoute>
                      </ErrorBoundary>
                    }
                  />
                  <Route
                    path="/manual"
                    element={
                      <ErrorBoundary name="Gestión">
                        <ProtectedRoute>
                          <Manual />
                        </ProtectedRoute>
                      </ErrorBoundary>
                    }
                  />
                  <Route
                    path="/manager/cajeros"
                    element={
                      <ErrorBoundary name="Gestión">
                        <ProtectedRoute allowedRoles={['manager']}>
                          <ManagerCajeros />
                        </ProtectedRoute>
                      </ErrorBoundary>
                    }
                  />
                  <Route
                    path="/manager/alertas"
                    element={
                      <ErrorBoundary name="Gestión">
                        <ProtectedRoute allowedRoles={['manager']}>
                          <ManagerAlertas />
                        </ProtectedRoute>
                      </ErrorBoundary>
                    }
                  />
                  <Route
                    path="/suscripcion/mi-plan"
                    element={
                      <ErrorBoundary name="Gestión">
                        <ProtectedRoute allowedRoles={['manager']}>
                          <MiPlan />
                        </ProtectedRoute>
                      </ErrorBoundary>
                    }
                  />
                  <Route
                    path="/suscripcion/transferencia"
                    element={
                      <ErrorBoundary name="Gestión">
                        <ProtectedRoute allowedRoles={['manager']}>
                          <TransferenciaBancaria />
                        </ProtectedRoute>
                      </ErrorBoundary>
                    }
                  />
                  <Route
                    path="/pagos/historial"
                    element={
                      <ErrorBoundary name="Gestión">
                        <ProtectedRoute allowedRoles={['admin', 'manager']}>
                          <HistorialPagos />
                        </ProtectedRoute>
                      </ErrorBoundary>
                    }
                  />

                  {/* ── Admin ── */}
                  <Route
                    path="/admin/usuarios"
                    element={
                      <ErrorBoundary name="Admin">
                        <ProtectedRoute allowedRoles={['admin']}>
                          <AdminUsuarios />
                        </ProtectedRoute>
                      </ErrorBoundary>
                    }
                  />
                  <Route
                    path="/admin/cajeros"
                    element={
                      <ErrorBoundary name="Admin">
                        <ProtectedRoute allowedRoles={['admin']}>
                          <AdminCajeros />
                        </ProtectedRoute>
                      </ErrorBoundary>
                    }
                  />
                  <Route
                    path="/admin/suscripciones"
                    element={
                      <ErrorBoundary name="Admin">
                        <ProtectedRoute allowedRoles={['admin']}>
                          <AdminSuscripciones />
                        </ProtectedRoute>
                      </ErrorBoundary>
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
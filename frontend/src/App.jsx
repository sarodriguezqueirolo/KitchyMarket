import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Productos from './pages/Productos'
import Platos from './pages/Platos'
import Ordenes from './pages/Ordenes'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import AdminUsuarios from './pages/AdminUsuarios'
import AdminCajeros from './pages/AdminCajeros'
import ManagerCajeros from './pages/ManagerCajeros'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'

function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-gray-100 dark:bg-gray-900">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route 
              path="/" 
              element={
                <ProtectedRoute>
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
          </Routes>
        </div>
      </div>
    </AuthProvider>
  )
}

export default App
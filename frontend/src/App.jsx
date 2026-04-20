import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Productos from './pages/Productos'
import Platos from './pages/Platos'
import Ordenes from './pages/Ordenes'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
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
          </Routes>
        </div>
      </div>
    </AuthProvider>
  )
}

export default App
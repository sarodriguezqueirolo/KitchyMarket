import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Productos from './pages/Productos'
import Platos from './pages/Platos'
import Ordenes from './pages/Ordenes'

function App() {
  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={<Productos />} />
          <Route path="/platos" element={<Platos />} />
          <Route path="/ordenes" element={<Ordenes />} />
        </Routes>
      </div>
    </div>
  )
}

export default App
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Layout from './components/layout/Layout.jsx'
import Login from './pages/auth/Login.jsx'
import POS from './pages/ventas/POS.jsx'
import Facturas from './pages/ventas/Facturas.jsx'
import FacturaDetalle from './pages/ventas/FacturaDetalle.jsx'
import Menu from './pages/productos/Menu.jsx'
import ProductoForm from './pages/productos/ProductoForm.jsx'
import Recetas from './pages/productos/Recetas.jsx'
import Insumos from './pages/inventario/Insumos.jsx'
import AlertasStock from './pages/inventario/AlertasStock.jsx'
import Proveedores from './pages/compras/Proveedores.jsx'
import Compras from './pages/compras/Compras.jsx'
import CompraForm from './pages/compras/CompraForm.jsx'
import CuentasPorPagar from './pages/compras/CuentasPorPagar.jsx'
import EnConstruccion from './pages/EnConstruccion.jsx'
import Caja from './pages/caja/Caja.jsx'
import Dashboard from './pages/dashboard/Dashboard.jsx'
import Empleados from './pages/rrhh/Empleados.jsx'
import Planilla from './pages/rrhh/Planilla.jsx'
import BoletaPago from './pages/rrhh/BoletaPago.jsx'
import NoAutorizado from './pages/NoAutorizado.jsx'
import NoEncontrado from './pages/NoEncontrado.jsx'


function Inicio() {
  const { usuario } = useAuth()

  if (usuario.rol === 'gerente') {
    return <Dashboard />
  }
  if (usuario.rol === 'barista') {
    return <Navigate to="/inventario" replace />
  }
  return <Navigate to="/pos" replace />
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route index element={<Inicio />} />
          <Route path="no-autorizado" element={<NoAutorizado />} />

          {/* Ventas - P5 */}
          <Route element={<ProtectedRoute roles={['cajero', 'gerente']} />}>
            <Route path="pos" element={<POS />} />
            <Route path="facturas" element={<Facturas />} />
            <Route path="facturas/:id" element={<FacturaDetalle />} />
          </Route>

          {/* Productos, inventario y compras - P6 */}
          <Route element={<ProtectedRoute roles={['gerente']} />}>
            <Route path="menu" element={<Menu />} />
            <Route path="menu/nuevo" element={<ProductoForm />} />
            <Route path="recetas" element={<Recetas />} />
            <Route path="proveedores" element={<Proveedores />} />
            <Route path="compras" element={<Compras />} />
            <Route path="compras/nueva" element={<CompraForm />} />
            <Route path="compras/cuentas-por-pagar" element={<CuentasPorPagar />} />
          </Route>
          <Route element={<ProtectedRoute roles={['gerente', 'barista']} />}>
            <Route path="inventario" element={<Insumos />} />
            <Route path="alertas" element={<AlertasStock />} />
          </Route>

          {/* Caja y RRHH - P7 */}
          <Route element={<ProtectedRoute roles={['cajero', 'gerente']} />}>
            <Route path="caja" element={<Caja />} />
          </Route>
          <Route element={<ProtectedRoute roles={['gerente']} />}>
            <Route path="empleados" element={<Empleados />} />
            <Route path="planilla" element={<Planilla />} />
            <Route path="planilla/:planillaId/boleta/:empleadoId" element={<BoletaPago />} />
          </Route>

          <Route path="*" element={<NoEncontrado />} />
        </Route>
      </Route>
    </Routes>
  )
}

export default App

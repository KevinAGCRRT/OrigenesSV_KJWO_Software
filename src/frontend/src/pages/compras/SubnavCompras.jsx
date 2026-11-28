import { NavLink } from 'react-router-dom'

function SubnavCompras() {
  const clase = ({ isActive }) => (isActive ? 'activo' : '')
  return (
    <nav className="subnav" aria-label="Secciones de compras">
      <NavLink to="/compras" end className={clase}>
        Historial de compras
      </NavLink>
      <NavLink to="/compras/nueva" className={clase}>
        Registrar factura
      </NavLink>
      <NavLink to="/compras/cuentas-por-pagar" className={clase}>
        Cuentas por pagar
      </NavLink>
    </nav>
  )
}

export default SubnavCompras

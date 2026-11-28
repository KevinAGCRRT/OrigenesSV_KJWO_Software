import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { getAlertas, EVENTO_STOCK } from '../api/inventario.api.js'
import '../styles/catalogos.css'

const CADA_MINUTO = 60000

function StockBadge() {
  const { usuario } = useAuth()
  const [total, setTotal] = useState(null)
  const [sinPermiso, setSinPermiso] = useState(false)

  useEffect(() => {
    let activo = true

    const consultar = async () => {
      try {
        const { total } = await getAlertas(usuario.sucursal_id)
        if (activo) setTotal(total)
      } catch (err) {
        if (activo && err.status === 403) setSinPermiso(true)
      }
    }

    consultar()
    const timer = setInterval(consultar, CADA_MINUTO)
    window.addEventListener(EVENTO_STOCK, consultar)
    return () => {
      activo = false
      clearInterval(timer)
      window.removeEventListener(EVENTO_STOCK, consultar)
    }
  }, [usuario.sucursal_id])

  if (sinPermiso || total === null) return null

  const hayAlertas = total > 0
  return (
    <Link
      to="/alertas"
      className={`stock-badge ${hayAlertas ? 'stock-badge-alerta' : ''}`}
      title="Insumos en o debajo del stock mínimo"
    >
      <span className="stock-badge-punto" aria-hidden="true" />
      {hayAlertas ? `${total} ${total === 1 ? 'alerta' : 'alertas'} de stock` : 'Stock al día'}
    </Link>
  )
}

export default StockBadge

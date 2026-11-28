import { Badge } from 'reactstrap'

const ESTADOS = {
  ok: { texto: 'Suficiente', color: 'success' },
  bajo: { texto: 'Bajo mínimo', color: 'warning' },
  agotado: { texto: 'Agotado', color: 'danger' }
}

const formatoCantidad = (n) => Number(n).toLocaleString('es-SV', { maximumFractionDigits: 2 })

export function EstadoStock({ estado }) {
  const info = ESTADOS[estado]
  if (!info) return null
  return (
    <Badge color={info.color} pill className={estado === 'bajo' ? 'text-dark' : ''}>
      {info.texto}
    </Badge>
  )
}

function IndicadorStock({ stock, minimo, unidad, estado }) {
  const tope = Math.max(minimo * 2, stock, 1)
  const ancho = Math.min((stock / tope) * 100, 100)

  return (
    <div className={`stock stock-${estado}`}>
      <div className="stock-cifras">
        <span>
          <strong>{formatoCantidad(stock)}</strong> {unidad}
        </span>
        <span className="text-secondary">mín. {formatoCantidad(minimo)}</span>
      </div>
      <div className="stock-barra" role="presentation">
        <span style={{ width: `${ancho}%` }} />
      </div>
    </div>
  )
}

export { formatoCantidad }
export default IndicadorStock

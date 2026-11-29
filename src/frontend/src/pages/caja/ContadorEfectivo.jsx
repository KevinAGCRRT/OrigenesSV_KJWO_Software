import { useState } from 'react'
import { Input } from 'reactstrap'
import { dinero } from '../../utils/formato.js'
import { redondear } from '../../utils/impuestos.js'

const DENOMINACIONES = [
  { valor: 20, texto: '$20' },
  { valor: 10, texto: '$10' },
  { valor: 5, texto: '$5' },
  { valor: 1, texto: '$1' },
  { valor: 0.25, texto: '25¢' },
  { valor: 0.1, texto: '10¢' },
  { valor: 0.05, texto: '5¢' },
  { valor: 0.01, texto: '1¢' }
]

function ContadorEfectivo({ onTotal }) {
  const [cantidades, setCantidades] = useState({})

  const cambiar = (valor, texto) => {
    const cantidad = Math.max(0, Math.floor(Number(texto) || 0))
    const nuevas = { ...cantidades, [valor]: cantidad }
    setCantidades(nuevas)
    const total = DENOMINACIONES.reduce((suma, d) => suma + d.valor * (nuevas[d.valor] || 0), 0)
    onTotal(redondear(total))
  }

  return (
    <div className="contador">
      {DENOMINACIONES.map((d) => (
        <label key={d.valor} className="contador-fila">
          <span className="contador-denominacion">{d.texto}</span>
          <span aria-hidden="true">×</span>
          <Input
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            bsSize="sm"
            value={cantidades[d.valor] ?? ''}
            onChange={(e) => cambiar(d.valor, e.target.value)}
            aria-label={`Cantidad de ${d.texto}`}
          />
          <span className="contador-subtotal">{dinero(d.valor * (cantidades[d.valor] || 0))}</span>
        </label>
      ))}
    </div>
  )
}

export default ContadorEfectivo

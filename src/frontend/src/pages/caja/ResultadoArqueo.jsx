import { Badge } from 'reactstrap'
import { dinero, fechaHora } from '../../utils/formato.js'

const NOMBRES_METODO = {
  efectivo: 'Efectivo',
  tarjeta: 'Tarjeta',
  bitcoin: 'Bitcoin',
  chivo_wallet: 'Chivo Wallet'
}

export const RESULTADOS = {
  cuadrado: { texto: 'Cuadrado', color: 'success' },
  sobrante: { texto: 'Sobrante', color: 'warning' },
  faltante: { texto: 'Faltante', color: 'danger' },
  abierto: { texto: 'Abierto', color: 'primary' }
}

export function BadgeResultado({ resultado }) {
  const r = RESULTADOS[resultado] || RESULTADOS.abierto
  return (
    <Badge color={r.color} pill className={r.color === 'warning' ? 'text-dark' : ''}>
      {r.texto}
    </Badge>
  )
}

function diferenciaConSigno(valor) {
  if (valor === 0) return dinero(0)
  return `${valor > 0 ? '+' : '−'}${dinero(Math.abs(valor))}`
}

function ResultadoArqueo({ turno }) {
  const totalEsperado = turno.arqueo.reduce((suma, a) => suma + a.esperado, 0)
  const totalDeclarado = turno.arqueo.reduce((suma, a) => suma + a.declarado, 0)

  const titulo = {
    cuadrado: 'La caja cuadró',
    sobrante: `Sobran ${dinero(turno.diferencia_total)}`,
    faltante: `Faltan ${dinero(Math.abs(turno.diferencia_total))}`
  }[turno.resultado]

  return (
    <div className="arqueo">
      <div className={`arqueo-veredicto arqueo-${turno.resultado}`}>
        <BadgeResultado resultado={turno.resultado} />
        <p className="arqueo-titulo">{titulo}</p>
        <p className="arqueo-meta">
          Turno {turno.id} de {turno.cajero}: del {fechaHora(turno.apertura)} al {fechaHora(turno.cierre)} (
          {turno.ventas_registradas} {turno.ventas_registradas === 1 ? 'venta' : 'ventas'})
        </p>
      </div>

      <table className="arqueo-tabla">
        <thead>
          <tr>
            <th>Método</th>
            <th className="text-end">Esperado</th>
            <th className="text-end">Declarado</th>
            <th className="text-end">Diferencia</th>
          </tr>
        </thead>
        <tbody>
          {turno.arqueo.map((a) => (
            <tr key={a.metodo}>
              <td>{NOMBRES_METODO[a.metodo]}</td>
              <td className="text-end">{dinero(a.esperado)}</td>
              <td className="text-end">{dinero(a.declarado)}</td>
              <td className={`text-end diferencia ${a.diferencia < 0 ? 'negativa' : a.diferencia > 0 ? 'positiva' : ''}`}>
                {diferenciaConSigno(a.diferencia)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>Total</td>
            <td className="text-end">{dinero(totalEsperado)}</td>
            <td className="text-end">{dinero(totalDeclarado)}</td>
            <td className={`text-end diferencia ${turno.diferencia_total < 0 ? 'negativa' : turno.diferencia_total > 0 ? 'positiva' : ''}`}>
              {diferenciaConSigno(turno.diferencia_total)}
            </td>
          </tr>
        </tfoot>
      </table>

      <p className="caja-ayuda mb-0">
        El efectivo esperado incluye el fondo inicial de {dinero(turno.monto_inicial)}.
      </p>
      {turno.observaciones && <p className="arqueo-observaciones">Observaciones: {turno.observaciones}</p>}
    </div>
  )
}

export default ResultadoArqueo

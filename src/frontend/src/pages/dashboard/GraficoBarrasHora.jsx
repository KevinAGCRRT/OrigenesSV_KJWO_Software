import { useState } from 'react'
import { dinero } from '../../utils/formato.js'

const facturas = (n) => `${n} ${n === 1 ? 'factura' : 'facturas'}`

// Gráfico hecho con CSS; cada barra es un botón para recorrerlo con Tab
function GraficoBarrasHora({ datos }) {
  const [activo, setActivo] = useState(null)
  const maximo = Math.max(...datos.map((d) => d.total), 0)

  const paso = maximo > 0 ? Math.ceil(maximo / 3 / 5) * 5 : 5
  const tope = paso * 3
  const guias = [tope, paso * 2, paso, 0]

  return (
    <div className="grafico-horas">
      <div className="grafico-eje" aria-hidden="true">
        {guias.map((g) => (
          <span key={g}>{dinero(g).replace('.00', '')}</span>
        ))}
      </div>

      <div className="grafico-area" onMouseLeave={() => setActivo(null)}>
        {guias.slice(0, 3).map((g) => (
          <div key={g} className="grafico-guia" style={{ bottom: `${(g / tope) * 100}%` }} aria-hidden="true" />
        ))}

        {datos.map((d, i) => {
          const alto = tope ? (d.total / tope) * 100 : 0
          return (
          <button
            key={d.hora}
            type="button"
            className={`grafico-columna ${activo === i ? 'activa' : ''}`}
            onMouseEnter={() => setActivo(i)}
            onFocus={() => setActivo(i)}
            onBlur={() => setActivo(null)}
            aria-label={`De ${d.hora}:00 a ${d.hora + 1}:00, ${dinero(d.total)} en ${facturas(d.facturas)}`}
          >
            <span className="grafico-barra" style={{ height: `${alto}%` }} />
            {activo === i && (
              <span className="grafico-tooltip" role="presentation" style={{ bottom: `calc(${alto}% + 8px)` }}>
                <strong>{dinero(d.total)}</strong>
                <span>{d.hora}:00 a {d.hora + 1}:00, {facturas(d.facturas)}</span>
              </span>
            )}
          </button>
          )
        })}
      </div>

      <div className="grafico-x" aria-hidden="true">
        {datos.map((d) => (
          <span key={d.hora}>{d.hora % 2 === 1 ? `${d.hora}h` : ''}</span>
        ))}
      </div>

      <details className="grafico-datos">
        <summary>Ver datos en tabla</summary>
        <table className="grafico-tabla">
          <thead>
            <tr><th>Hora</th><th className="text-end">Facturas</th><th className="text-end">Total</th></tr>
          </thead>
          <tbody>
            {datos.map((d) => (
              <tr key={d.hora}>
                <td>{d.hora}:00 a {d.hora + 1}:00</td>
                <td className="text-end">{d.facturas}</td>
                <td className="text-end">{dinero(d.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}

export default GraficoBarrasHora

import { Button, Input } from 'reactstrap'
import { dinero } from '../../utils/formato.js'
import { redondear } from '../../utils/impuestos.js'

export const nuevaLinea = () => ({ llave: crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`, id_insumo: '', cantidad: '' })

function RecetaForm({ ingredientes, onCambiar, insumos }) {
  const porId = new Map(insumos.map((i) => [String(i.id), i]))

  const cambiar = (llave, campo, valor) =>
    onCambiar(ingredientes.map((linea) => (linea.llave === llave ? { ...linea, [campo]: valor } : linea)))

  const quitar = (llave) => onCambiar(ingredientes.filter((linea) => linea.llave !== llave))

  const agregar = () => onCambiar([...ingredientes, nuevaLinea()])

  const costoLinea = (linea) => {
    const insumo = porId.get(String(linea.id_insumo))
    return insumo ? redondear((Number(linea.cantidad) || 0) * insumo.precio) : 0
  }
  const costoTotal = redondear(ingredientes.reduce((suma, linea) => suma + costoLinea(linea), 0))

  const usados = (llave) => new Set(ingredientes.filter((l) => l.llave !== llave).map((l) => String(l.id_insumo)))

  return (
    <div>
      <table className="lineas-tabla">
        <thead>
          <tr>
            <th style={{ width: '50%' }}>Insumo</th>
            <th>Cantidad</th>
            <th>Unidad</th>
            <th className="text-end">Costo</th>
            <th aria-label="Quitar" />
          </tr>
        </thead>
        <tbody>
          {ingredientes.map((linea, i) => {
            const insumo = porId.get(String(linea.id_insumo))
            const ocupados = usados(linea.llave)
            return (
              <tr key={linea.llave}>
                <td>
                  <Input
                    type="select"
                    bsSize="sm"
                    value={linea.id_insumo}
                    onChange={(e) => cambiar(linea.llave, 'id_insumo', e.target.value)}
                    aria-label={`Insumo ${i + 1}`}
                  >
                    <option value="">Elige un insumo</option>
                    {insumos.map((op) => (
                      <option key={op.id} value={op.id} disabled={ocupados.has(String(op.id))}>
                        {op.nombre}
                      </option>
                    ))}
                  </Input>
                </td>
                <td>
                  <Input
                    type="number"
                    bsSize="sm"
                    min="0.01"
                    step="0.01"
                    value={linea.cantidad}
                    onChange={(e) => cambiar(linea.llave, 'cantidad', e.target.value)}
                    aria-label={`Cantidad del insumo ${i + 1}`}
                  />
                </td>
                <td className="text-secondary small">{insumo?.unidad || '—'}</td>
                <td className="linea-importe">{dinero(costoLinea(linea))}</td>
                <td className="text-end">
                  <button
                    type="button"
                    className="btn-quitar-linea"
                    onClick={() => quitar(linea.llave)}
                    disabled={ingredientes.length === 1}
                    aria-label={`Quitar insumo ${i + 1}`}
                  >
                    ×
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <div className="d-flex justify-content-between align-items-center mt-2">
        <Button color="primary" outline size="sm" onClick={agregar} disabled={ingredientes.length >= insumos.length}>
          + Agregar insumo
        </Button>
        <span className="small">
          Costo de la receta: <strong className="cifra">{dinero(costoTotal)}</strong>
        </span>
      </div>
    </div>
  )
}

export default RecetaForm

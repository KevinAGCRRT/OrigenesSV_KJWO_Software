import { useEffect, useState } from 'react'
import { Col, Input, Label, Row } from 'reactstrap'
import { getKardex, calcularSaldos } from '../../api/inventario.api.js'
import { fechaHora } from '../../utils/formato.js'
import Tabla from '../../components/common/Tabla.jsx'
import { EsqueletoTabla } from '../../components/common/Esqueleto.jsx'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import { formatoCantidad } from '../../components/inventario/IndicadorStock.jsx'

function Kardex({ sucursalId, insumos, idInicial }) {
  const [idInsumo, setIdInsumo] = useState(idInicial || insumos[0]?.id || '')
  const [movimientos, setMovimientos] = useState([])
  const [tipo, setTipo] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState(null)

  const insumo = insumos.find((i) => String(i.id) === String(idInsumo))

  useEffect(() => {
    if (idInicial) setIdInsumo(idInicial)
  }, [idInicial])

  const cargar = async () => {
    if (!idInsumo) return
    setCargando(true)
    setError(null)
    try {
      setMovimientos(await getKardex(sucursalId, idInsumo))
    } catch (err) {
      setMovimientos([])
      setError(err)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargar()
  }, [idInsumo, sucursalId])

  const conSaldo = calcularSaldos(movimientos, insumo?.stock ?? 0)
  const visibles = conSaldo.filter((m) => !tipo || m.tipo === tipo)
  const entradas = movimientos.reduce((s, m) => s + m.entrada, 0)
  const salidas = movimientos.reduce((s, m) => s + m.salida, 0)
  const unidad = insumo?.unidad || ''

  const columnas = [
    { titulo: 'Fecha', render: (m) => fechaHora(m.fecha) },
    { titulo: 'Movimiento', campo: 'texto' },
    { titulo: 'Referencia', render: (m) => (m.referencia ? `#${m.referencia}` : '—') },
    { titulo: 'Entrada', alinear: 'end', render: (m) => (m.entrada ? <span className="kardex-entrada">+{formatoCantidad(m.entrada)}</span> : '') },
    { titulo: 'Salida', alinear: 'end', render: (m) => (m.salida ? <span className="kardex-salida">−{formatoCantidad(m.salida)}</span> : '') },
    { titulo: `Saldo (${unidad})`, alinear: 'end', render: (m) => <strong className="cifra">{formatoCantidad(m.saldo)}</strong> }
  ]

  const sinEndpoint = error?.codigo === 'KARDEX_NO_DISPONIBLE'

  return (
    <div>
      <div className="filtros">
        <Row className="g-3 align-items-end">
          <Col md="6">
            <Label for="kardex-insumo" size="sm">Insumo</Label>
            <Input id="kardex-insumo" type="select" bsSize="sm" value={idInsumo} onChange={(e) => setIdInsumo(e.target.value)}>
              {insumos.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.nombre}
                </option>
              ))}
            </Input>
          </Col>
          <Col md="3">
            <Label for="kardex-tipo" size="sm">Tipo de movimiento</Label>
            <Input id="kardex-tipo" type="select" bsSize="sm" value={tipo} onChange={(e) => setTipo(e.target.value)}>
              <option value="">Todos</option>
              <option value="ENTRADA_COMPRA">Entradas por compra</option>
              <option value="SALIDA_VENTA">Salidas por venta</option>
              <option value="AJUSTE">Ajustes / reintegros</option>
              <option value="MERMA">Mermas</option>
            </Input>
          </Col>
        </Row>
      </div>

      {sinEndpoint ? (
        <div className="aviso-pendiente">
          <strong>El backend todavía no expone el kardex.</strong> Esta vista consulta{' '}
          <code>GET /api/inventario/{sucursalId}/kardex?id_insumo={idInsumo}</code>, que debe devolver las filas de{' '}
          <code>movimientos_inventario</code> de ese insumo y sucursal. Está pedido al Participante 1.
        </div>
      ) : (
        <>
          <ErrorBox error={error} onReintentar={cargar} />
          {!error && (
            <div className="resumen">
              <p>
                <span>{formatoCantidad(entradas)}</span> {unidad} de entradas
              </p>
              <p>
                <span>{formatoCantidad(salidas)}</span> {unidad} de salidas
              </p>
              <p>
                <span>{formatoCantidad(insumo?.stock ?? 0)}</span> {unidad} en stock hoy
              </p>
            </div>
          )}
          {cargando ? (
            <EsqueletoTabla columnas={6} />
          ) : (
            !error && <Tabla columnas={columnas} datos={visibles} vacio="Este insumo no tiene movimientos." />
          )}
        </>
      )}
    </div>
  )
}

export default Kardex

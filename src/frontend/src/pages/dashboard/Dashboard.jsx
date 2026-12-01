import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Input, Label, Row, Col, Badge } from 'reactstrap'
import { getDashboard } from '../../api/reportes.api.js'
import { getSucursales } from '../../api/rrhh.api.js'
import { dinero, fecha, hoyISO, METODOS_PAGO } from '../../utils/formato.js'
import NumeroAnimado from '../../components/common/NumeroAnimado.jsx'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import Loader from '../../components/common/Loader.jsx'
import GraficoBarrasHora from './GraficoBarrasHora.jsx'
import './dashboard.css'

function hora(iso) {
  return new Date(iso).toLocaleTimeString('es-SV', { hour: '2-digit', minute: '2-digit' })
}

// Sin porcentaje: el día de hoy todavía no termina
function comparacion(ayer) {
  if (ayer === null || ayer === undefined) return null
  return `Ayer se vendieron ${dinero(ayer)} en todo el día`
}

function Dashboard() {
  const [filtros, setFiltros] = useState({ fecha: hoyISO(), sucursal_id: '' })
  const [sucursales, setSucursales] = useState([])
  const [datos, setDatos] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  const cargar = async () => {
    setCargando(true)
    setError(null)
    try {
      setDatos(await getDashboard(filtros.fecha, filtros.sucursal_id))
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargar()
  }, [filtros])

  useEffect(() => {
    getSucursales().then(setSucursales).catch(() => setSucursales([]))
  }, [])

  const cambiarFiltro = (e) => setFiltros({ ...filtros, [e.target.name]: e.target.value })

  if (!datos) {
    return (
      <div>
        <h1 className="pagina-titulo">Dashboard</h1>
        {error ? <ErrorBox error={error} onReintentar={cargar} /> : <Loader texto="Cargando el resumen del día..." />}
      </div>
    )
  }

  const { resumen } = datos
  const totalMetodos = datos.por_metodo.reduce((suma, m) => suma + m.total, 0)
  const maxProducto = Math.max(...datos.top_productos.map((p) => p.cantidad), 1)
  const esHoy = filtros.fecha === hoyISO()

  return (
    <div className="dashboard">
      <div className="pagina-encabezado">
        <div>
          <h1 className="pagina-titulo">Dashboard</h1>
          <p className="text-secondary mb-0">
            {esHoy ? 'Hoy, ' : ''}
            {fecha(`${filtros.fecha}T12:00:00`)}
            {filtros.sucursal_id ? `, ${sucursales.find((s) => String(s.id) === filtros.sucursal_id)?.nombre ?? ''}` : ', todas las sucursales'}
          </p>
        </div>
      </div>

      <div className="filtros">
        <Row className="g-3 align-items-end">
          <Col xs="6" md="3">
            <Label for="d-fecha" size="sm">Fecha</Label>
            <Input id="d-fecha" name="fecha" type="date" bsSize="sm" max={hoyISO()} value={filtros.fecha} onChange={cambiarFiltro} />
          </Col>
          <Col xs="6" md="3">
            <Label for="d-sucursal" size="sm">Sucursal</Label>
            <Input id="d-sucursal" name="sucursal_id" type="select" bsSize="sm" value={filtros.sucursal_id} onChange={cambiarFiltro}>
              <option value="">Todas</option>
              {sucursales.map((s) => (
                <option key={s.id} value={s.id}>{s.nombre}</option>
              ))}
            </Input>
          </Col>
        </Row>
      </div>

      <ErrorBox error={error} onReintentar={cargar} />

      <div className={`dashboard-contenido ${cargando ? 'recargando' : ''}`} aria-busy={cargando}>
        <section className="dash-kpis" aria-label="Resumen del día">
          <div className="dash-kpi dash-kpi-principal">
            <p className="dash-kpi-etiqueta">Ventas del día</p>
            <p className="dash-kpi-valor"><NumeroAnimado valor={resumen.total} formato={dinero} duracion={700} /></p>
            {comparacion(resumen.total_ayer) && <p className="dash-kpi-nota">{comparacion(resumen.total_ayer)}</p>}
          </div>
          <div className="dash-kpi">
            <p className="dash-kpi-etiqueta">Facturas emitidas</p>
            <p className="dash-kpi-valor"><NumeroAnimado valor={resumen.facturas} formato={(n) => Math.round(n)} /></p>
            {resumen.anuladas > 0 && <p className="dash-kpi-nota">{resumen.anuladas} {resumen.anuladas === 1 ? 'anulada' : 'anuladas'}</p>}
          </div>
          <div className="dash-kpi">
            <p className="dash-kpi-etiqueta">Ticket promedio</p>
            <p className="dash-kpi-valor"><NumeroAnimado valor={resumen.ticket_promedio} formato={dinero} /></p>
          </div>
          <div className="dash-kpi">
            <p className="dash-kpi-etiqueta">Cajas abiertas</p>
            <p className="dash-kpi-valor">{datos.turnos_abiertos.length}</p>
            {datos.turnos_abiertos.length > 0 && (
              <p className="dash-kpi-nota">{datos.turnos_abiertos.map((t) => t.cajero.split(' ')[0]).join(', ')}</p>
            )}
          </div>
        </section>

        <div className="dashboard-grid">
          <section className="dash-panel dash-panel-ancho">
            <h2 className="dash-panel-titulo">Ventas por hora</h2>
            {resumen.facturas === 0 ? (
              <p className="dash-panel-vacio">No hubo ventas en esta fecha.</p>
            ) : (
              <GraficoBarrasHora datos={datos.por_hora} />
            )}
          </section>

          <section className="dash-panel">
            <h2 className="dash-panel-titulo">Métodos de pago</h2>
            <ul className="barras-h">
              {datos.por_metodo.map((m) => {
                const porcentaje = totalMetodos ? Math.round((m.total / totalMetodos) * 100) : 0
                return (
                  <li key={m.metodo}>
                    <div className="barras-h-texto">
                      <span>{METODOS_PAGO[m.metodo]}</span>
                      <span className="monto">{dinero(m.total)} <small>{porcentaje}%</small></span>
                    </div>
                    <div className="barras-h-pista">
                      <span className="barras-h-barra" style={{ width: `${porcentaje}%` }} />
                    </div>
                  </li>
                )
              })}
            </ul>

            {datos.por_sucursal.length > 1 && (
              <>
                <h2 className="dash-panel-titulo mt-4">Por sucursal</h2>
                <table className="dash-panel-tabla">
                  <tbody>
                    {datos.por_sucursal.map((s) => (
                      <tr key={s.sucursal_id}>
                        <td>{s.sucursal}</td>
                        <td className="text-end text-secondary">{s.facturas} {s.facturas === 1 ? 'factura' : 'facturas'}</td>
                        <td className="text-end monto">{dinero(s.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </section>

          <section className="dash-panel">
            <h2 className="dash-panel-titulo">Productos más vendidos</h2>
            {datos.top_productos.length === 0 ? (
              <p className="dash-panel-vacio">Sin ventas todavía.</p>
            ) : (
              <table className="dash-panel-tabla">
                <tbody>
                  {datos.top_productos.map((p) => (
                    <tr key={p.producto}>
                      <td>
                        {p.producto}
                        <span className="mini-barra" style={{ width: `${(p.cantidad / maxProducto) * 100}%` }} aria-hidden="true" />
                      </td>
                      <td className="text-end monto">{p.cantidad}</td>
                      <td className="text-end monto text-secondary">{dinero(p.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className="dash-panel">
            <h2 className="dash-panel-titulo">
              Alertas de stock
              {datos.alertas_stock.length > 0 && <Badge color="danger" pill className="ms-2">{datos.alertas_stock.length}</Badge>}
            </h2>
            {datos.alertas_stock.length === 0 ? (
              <p className="dash-panel-vacio">Todos los insumos están sobre el mínimo.</p>
            ) : (
              <ul className="alertas">
                {datos.alertas_stock.map((a) => (
                  <li key={`${a.insumo}-${a.sucursal}`}>
                    <span className="fw-semibold">{a.insumo}</span>
                    <span className="dato-chico">
                      {a.stock === 0 ? 'Agotado' : `Quedan ${a.stock.toLocaleString('es-SV')} ${a.unidad}`} de un mínimo de{' '}
                      {a.minimo.toLocaleString('es-SV')} {a.unidad}, {a.sucursal}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <Link to="/alertas" className="dash-panel-enlace">Ver inventario</Link>
          </section>

          <section className="dash-panel">
            <h2 className="dash-panel-titulo">Consumo de insumos</h2>
            {datos.consumo_insumos.length === 0 ? (
              <p className="dash-panel-vacio">Sin consumo registrado.</p>
            ) : (
              <table className="dash-panel-tabla">
                <tbody>
                  {datos.consumo_insumos.map((c) => (
                    <tr key={`${c.insumo}-${c.unidad}`}>
                      <td>{c.insumo}</td>
                      <td className="text-end monto">{c.cantidad.toLocaleString('es-SV')} {c.unidad}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          {datos.turnos_abiertos.length > 0 && (
            <section className="dash-panel">
              <h2 className="dash-panel-titulo">Cajas abiertas</h2>
              <table className="dash-panel-tabla">
                <tbody>
                  {datos.turnos_abiertos.map((t) => (
                    <tr key={t.id}>
                      <td>{t.cajero}</td>
                      <td className="text-secondary">{t.sucursal}</td>
                      <td className="text-end">desde {hora(t.apertura)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Link to="/caja" className="dash-panel-enlace">Ver historial de caja</Link>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard

import { useEffect, useState } from 'react'
import { Badge, Button, Col, Input, Label, Row } from 'reactstrap'
import { getCuentasPorPagar, registrarAbono, METODOS_ABONO } from '../../api/compras.api.js'
import { dinero, fecha, hoyISO } from '../../utils/formato.js'
import Tabla from '../../components/common/Tabla.jsx'
import Modal from '../../components/common/Modal.jsx'
import NumeroAnimado from '../../components/common/NumeroAnimado.jsx'
import { EsqueletoTabla } from '../../components/common/Esqueleto.jsx'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import Alerta from '../../components/common/Alerta.jsx'
import SubnavCompras from './SubnavCompras.jsx'
import '../../styles/catalogos.css'

const ESTADOS = {
  PENDIENTE: { texto: 'Pendiente', color: 'warning' },
  PARCIAL: { texto: 'Abono parcial', color: 'info' },
  PAGADA: { texto: 'Pagada', color: 'success' }
}

const dia = (valor) => String(valor).slice(0, 10)
const UN_DIA = 86400000

function diasParaVencer(vencimiento) {
  return Math.round((new Date(dia(vencimiento)) - new Date(hoyISO())) / UN_DIA)
}

function textoVencimiento(cuenta) {
  if (cuenta.estado === 'PAGADA') return 'Liquidada'
  const dias = diasParaVencer(cuenta.vencimiento)
  if (dias < 0) return `Vencida hace ${-dias} ${dias === -1 ? 'día' : 'días'}`
  if (dias === 0) return 'Vence hoy'
  return `Vence en ${dias} ${dias === 1 ? 'día' : 'días'}`
}

const abonoVacio = { monto: '', metodo: 'TRANSFERENCIA', referencia: '', observaciones: '' }

function CuentasPorPagar() {
  const [cuentas, setCuentas] = useState([])
  const [estado, setEstado] = useState('abiertas')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [aviso, setAviso] = useState(null)

  const [cuenta, setCuenta] = useState(null)
  const [abono, setAbono] = useState(abonoVacio)
  const [errorAbono, setErrorAbono] = useState(null)
  const [guardando, setGuardando] = useState(false)

  const cargar = async () => {
    setCargando(true)
    setError(null)
    try {
      setCuentas(await getCuentasPorPagar())
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargar()
  }, [])

  const abrirAbono = (c) => {
    setCuenta(c)
    setAbono(abonoVacio)
    setErrorAbono(null)
  }

  const guardarAbono = async () => {
    const monto = Number(abono.monto)
    if (!(monto > 0)) return setErrorAbono('El abono debe ser mayor que $0.00.')
    if (monto > cuenta.saldo) return setErrorAbono(`El abono no puede pasar del saldo pendiente (${dinero(cuenta.saldo)}).`)

    setGuardando(true)
    setErrorAbono(null)
    try {
      const r = await registrarAbono({ idCuenta: cuenta.id, ...abono })
      setCuentas(cuentas.map((c) => (c.id === cuenta.id ? { ...c, saldo: Number(r.saldo_pendiente), estado: r.estado } : c)))
      setAviso(r.estado === 'PAGADA' ? `Factura ${cuenta.factura} liquidada.` : `Abono de ${dinero(monto)} registrado. Saldo: ${dinero(r.saldo_pendiente)}.`)
      setCuenta(null)
    } catch (err) {
      setErrorAbono(err)
    } finally {
      setGuardando(false)
    }
  }

  const abiertas = cuentas.filter((c) => c.estado !== 'PAGADA')
  const saldoTotal = abiertas.reduce((s, c) => s + c.saldo, 0)
  const vencidas = abiertas.filter((c) => diasParaVencer(c.vencimiento) < 0)
  const saldoVencido = vencidas.reduce((s, c) => s + c.saldo, 0)
  const proximas = abiertas.filter((c) => {
    const d = diasParaVencer(c.vencimiento)
    return d >= 0 && d <= 7
  })

  const visibles = cuentas.filter((c) => {
    if (estado === 'abiertas') return c.estado !== 'PAGADA'
    if (estado === 'vencidas') return c.estado !== 'PAGADA' && diasParaVencer(c.vencimiento) < 0
    if (estado === 'todas') return true
    return c.estado === estado
  })

  const columnas = [
    { titulo: 'Factura', render: (c) => <span className="correlativo">{c.factura}</span> },
    { titulo: 'Fecha de compra', render: (c) => fecha(dia(c.fechaCompra) + 'T12:00:00') },
    {
      titulo: 'Vencimiento',
      render: (c) => {
        const vencida = c.estado !== 'PAGADA' && diasParaVencer(c.vencimiento) < 0
        return (
          <div>
            <div>{fecha(dia(c.vencimiento) + 'T12:00:00')}</div>
            <div className={`small ${vencida ? 'margen-bajo fw-semibold' : 'text-secondary'}`}>{textoVencimiento(c)}</div>
          </div>
        )
      }
    },
    { titulo: 'Estado', render: (c) => <Badge color={ESTADOS[c.estado]?.color} pill className={c.estado === 'PENDIENTE' ? 'text-dark' : ''}>{ESTADOS[c.estado]?.texto || c.estado}</Badge> },
    {
      titulo: 'Pagado',
      render: (c) => {
        const pagado = c.original - c.saldo
        return (
          <div className="stock" style={{ minWidth: 120 }}>
            <div className="stock-cifras">
              <span className="cifra">{dinero(pagado)}</span>
              <span className="text-secondary">de {dinero(c.original)}</span>
            </div>
            <div className="stock-barra">
              <span style={{ width: `${(pagado / c.original) * 100}%` }} />
            </div>
          </div>
        )
      }
    },
    { titulo: 'Saldo', alinear: 'end', render: (c) => <strong className="cifra">{dinero(c.saldo)}</strong> },
    {
      titulo: '',
      alinear: 'end',
      render: (c) =>
        c.estado !== 'PAGADA' && (
          <Button size="sm" color="primary" outline onClick={() => abrirAbono(c)}>
            Abonar
          </Button>
        )
    }
  ]

  return (
    <div>
      <Alerta mensaje={aviso} onCerrar={() => setAviso(null)} />
      <div className="pagina-encabezado">
        <div>
          <h1 className="pagina-titulo">Cuentas por pagar</h1>
          <p className="text-secondary mb-0">Facturas de compra a crédito y sus abonos a proveedores.</p>
        </div>
      </div>

      <SubnavCompras />

      <div className="kpis">
        <div className="kpi">
          <p className="kpi-etiqueta">Saldo pendiente</p>
          <p className="kpi-valor"><NumeroAnimado valor={saldoTotal} formato={dinero} /></p>
        </div>
        <div className={`kpi ${vencidas.length ? 'kpi-alerta' : ''}`}>
          <p className="kpi-etiqueta">Vencido ({vencidas.length})</p>
          <p className="kpi-valor"><NumeroAnimado valor={saldoVencido} formato={dinero} /></p>
        </div>
        <div className="kpi">
          <p className="kpi-etiqueta">Vencen en 7 días</p>
          <p className="kpi-valor">{proximas.length}</p>
        </div>
        <div className="kpi">
          <p className="kpi-etiqueta">Cuentas abiertas</p>
          <p className="kpi-valor">{abiertas.length}</p>
        </div>
      </div>

      <div className="filtros">
        <Row className="g-3 align-items-end">
          <Col md="3">
            <Label for="cxp-estado" size="sm">Mostrar</Label>
            <Input id="cxp-estado" type="select" bsSize="sm" value={estado} onChange={(e) => setEstado(e.target.value)}>
              <option value="abiertas">Con saldo pendiente</option>
              <option value="vencidas">Vencidas</option>
              <option value="PENDIENTE">Sin abonos</option>
              <option value="PARCIAL">Con abono parcial</option>
              <option value="PAGADA">Pagadas</option>
              <option value="todas">Todas</option>
            </Input>
          </Col>
        </Row>
      </div>

      <ErrorBox error={error} onReintentar={cargar} />
      {cargando ? (
        <EsqueletoTabla columnas={7} />
      ) : (
        !error && <Tabla columnas={columnas} datos={visibles} vacio="No hay cuentas por pagar con este filtro." />
      )}

      <Modal
        abierto={Boolean(cuenta)}
        titulo={`Abono a factura ${cuenta?.factura || ''}`}
        onCerrar={() => setCuenta(null)}
        onConfirmar={guardarAbono}
        textoConfirmar="Registrar abono"
        cargando={guardando}
      >
        {cuenta && (
          <>
            <ErrorBox error={errorAbono} onCerrar={() => setErrorAbono(null)} />
            <p className="mb-3">
              Saldo pendiente: <strong className="cifra">{dinero(cuenta.saldo)}</strong> de {dinero(cuenta.original)}
            </p>
            <Row className="g-3">
              <Col xs="7">
                <Label for="abono-monto" size="sm">Monto ($)</Label>
                <Input id="abono-monto" type="number" min="0.01" step="0.01" max={cuenta.saldo} value={abono.monto} onChange={(e) => setAbono({ ...abono, monto: e.target.value })} />
              </Col>
              <Col xs="5" className="d-flex align-items-end">
                <Button color="secondary" outline size="sm" className="w-100 mb-1" onClick={() => setAbono({ ...abono, monto: cuenta.saldo.toFixed(2) })}>
                  Pagar todo
                </Button>
              </Col>
              <Col xs="6">
                <Label for="abono-metodo" size="sm">Método</Label>
                <Input id="abono-metodo" type="select" value={abono.metodo} onChange={(e) => setAbono({ ...abono, metodo: e.target.value })}>
                  {Object.entries(METODOS_ABONO).map(([valor, texto]) => (
                    <option key={valor} value={valor}>
                      {texto}
                    </option>
                  ))}
                </Input>
              </Col>
              <Col xs="6">
                <Label for="abono-referencia" size="sm">Referencia</Label>
                <Input id="abono-referencia" maxLength={100} placeholder="N.º de cheque o transferencia" value={abono.referencia} onChange={(e) => setAbono({ ...abono, referencia: e.target.value })} />
              </Col>
              <Col xs="12">
                <Label for="abono-obs" size="sm">Observaciones</Label>
                <Input id="abono-obs" maxLength={250} value={abono.observaciones} onChange={(e) => setAbono({ ...abono, observaciones: e.target.value })} />
              </Col>
            </Row>
          </>
        )}
      </Modal>
    </div>
  )
}

export default CuentasPorPagar

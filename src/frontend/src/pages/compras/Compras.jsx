import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge, Button, Col, Input, Label, Row, Table } from 'reactstrap'
import { getCompras, CONDICIONES, CLASIFICACIONES } from '../../api/compras.api.js'
import { dinero, fecha } from '../../utils/formato.js'
import Tabla from '../../components/common/Tabla.jsx'
import NumeroAnimado from '../../components/common/NumeroAnimado.jsx'
import { EsqueletoTabla } from '../../components/common/Esqueleto.jsx'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import Modal from '../../components/common/Modal.jsx'
import SubnavCompras from './SubnavCompras.jsx'
import '../../styles/catalogos.css'

const filtrosIniciales = { texto: '', condicion: '', tipo: '', desde: '', hasta: '' }

const dia = (valor) => String(valor).slice(0, 10)

const cantidad = (n) => Number(n).toLocaleString('es-SV', { maximumFractionDigits: 2 })

// "Harina, Aceite +2": primeros artículos de la factura para la tabla
function resumenArticulos(detalles) {
  if (detalles.length === 0) return '—'
  const nombres = detalles.slice(0, 2).map((d) => d.insumo).join(', ')
  return detalles.length > 2 ? `${nombres} +${detalles.length - 2}` : nombres
}

function Compras() {
  const navigate = useNavigate()
  const [compras, setCompras] = useState([])
  const [filtros, setFiltros] = useState(filtrosIniciales)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [detalle, setDetalle] = useState(null)

  const cargar = async () => {
    setCargando(true)
    setError(null)
    try {
      setCompras(await getCompras())
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargar()
  }, [])

  const cambiar = (e) => setFiltros({ ...filtros, [e.target.name]: e.target.value })

  const texto = filtros.texto.trim().toLowerCase()
  const visibles = compras.filter(
    (c) =>
      (c.factura.toLowerCase().includes(texto) || c.proveedor.toLowerCase().includes(texto)) &&
      (!filtros.condicion || c.condicion === filtros.condicion) &&
      (!filtros.tipo || c.tipo === filtros.tipo) &&
      (!filtros.desde || dia(c.fecha) >= filtros.desde) &&
      (!filtros.hasta || dia(c.fecha) <= filtros.hasta)
  )

  const registradas = visibles.filter((c) => c.estado !== 'ANULADA')
  const total = registradas.reduce((s, c) => s + c.total, 0)
  const ivaCredito = registradas.reduce((s, c) => s + c.iva, 0)
  const alCredito = registradas.filter((c) => c.condicion === 'CREDITO').reduce((s, c) => s + c.total, 0)

  const columnas = [
    { titulo: 'Factura', render: (c) => <span className="correlativo">{c.factura}</span> },
    { titulo: 'Fecha', render: (c) => fecha(dia(c.fecha) + 'T12:00:00') },
    { titulo: 'Proveedor', campo: 'proveedor' },
    {
      titulo: 'Artículos',
      render: (c) => <span className="text-secondary" title={c.detalles.map((d) => d.insumo).join(', ')}>{resumenArticulos(c.detalles)}</span>
    },
    { titulo: 'Clasificación', render: (c) => CLASIFICACIONES[c.tipo] || c.tipo },
    {
      titulo: 'Condición',
      render: (c) => (
        <Badge color={c.condicion === 'CREDITO' ? 'warning' : 'success'} pill className={c.condicion === 'CREDITO' ? 'text-dark' : ''}>
          {CONDICIONES[c.condicion]}
        </Badge>
      )
    },
    { titulo: 'IVA', alinear: 'end', render: (c) => <span className="cifra">{dinero(c.iva)}</span> },
    {
      titulo: 'Total',
      alinear: 'end',
      render: (c) => <strong className={`cifra ${c.estado === 'ANULADA' ? 'text-decoration-line-through text-secondary' : ''}`}>{dinero(c.total)}</strong>
    }
  ]

  return (
    <div>
      <div className="pagina-encabezado">
        <div>
          <h1 className="pagina-titulo">Compras</h1>
          <p className="text-secondary mb-0">Facturas de compra de insumos de tu sucursal.</p>
        </div>
        <Button color="primary" onClick={() => navigate('/compras/nueva')}>
          Registrar factura
        </Button>
      </div>

      <SubnavCompras />

      <div className="filtros">
        <Row className="g-3 align-items-end">
          <Col md="3">
            <Label for="c-texto" size="sm">Factura o proveedor</Label>
            <Input id="c-texto" name="texto" type="search" bsSize="sm" value={filtros.texto} onChange={cambiar} />
          </Col>
          <Col xs="6" md="2">
            <Label for="c-condicion" size="sm">Condición</Label>
            <Input id="c-condicion" name="condicion" type="select" bsSize="sm" value={filtros.condicion} onChange={cambiar}>
              <option value="">Todas</option>
              <option value="CONTADO">Contado</option>
              <option value="CREDITO">Crédito</option>
            </Input>
          </Col>
          <Col xs="6" md="2">
            <Label for="c-tipo" size="sm">Clasificación</Label>
            <Input id="c-tipo" name="tipo" type="select" bsSize="sm" value={filtros.tipo} onChange={cambiar}>
              <option value="">Todas</option>
              <option value="COSTO">Costo</option>
              <option value="GASTO">Gasto</option>
              <option value="MIXTA">Mixta</option>
            </Input>
          </Col>
          <Col xs="6" md="2">
            <Label for="c-desde" size="sm">Desde</Label>
            <Input id="c-desde" name="desde" type="date" bsSize="sm" value={filtros.desde} onChange={cambiar} />
          </Col>
          <Col xs="6" md="2">
            <Label for="c-hasta" size="sm">Hasta</Label>
            <Input id="c-hasta" name="hasta" type="date" bsSize="sm" value={filtros.hasta} onChange={cambiar} />
          </Col>
          <Col md="1">
            <Button color="link" size="sm" className="text-secondary px-0" onClick={() => setFiltros(filtrosIniciales)}>
              Limpiar
            </Button>
          </Col>
        </Row>
      </div>

      <div className="resumen">
        <p>
          <span><NumeroAnimado valor={registradas.length} formato={(n) => Math.round(n)} /></span> facturas
        </p>
        <p>
          <span><NumeroAnimado valor={total} formato={dinero} /></span> comprado
        </p>
        <p>
          <span><NumeroAnimado valor={ivaCredito} formato={dinero} /></span> de IVA crédito fiscal
        </p>
        <p>
          <span><NumeroAnimado valor={alCredito} formato={dinero} /></span> a crédito
        </p>
      </div>

      <ErrorBox error={error} onReintentar={cargar} />
      {cargando ? (
        <EsqueletoTabla columnas={8} />
      ) : (
        !error && (
          <Tabla
            columnas={columnas}
            datos={visibles}
            vacio="No hay compras registradas con estos filtros."
            onFila={setDetalle}
          />
        )
      )}

      <Modal
        abierto={Boolean(detalle)}
        titulo={`Factura ${detalle?.factura ?? ''} · ${detalle?.proveedor ?? ''}`}
        onCerrar={() => setDetalle(null)}
        textoConfirmar={null}
      >
        {detalle && (
          <>
            <Table size="sm" responsive className="mb-3">
              <thead>
                <tr>
                  <th>Insumo</th>
                  <th className="text-end">Cantidad</th>
                  <th className="text-end">Precio</th>
                  <th className="text-end">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {detalle.detalles.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-secondary">Esta factura no tiene artículos registrados.</td>
                  </tr>
                ) : (
                  detalle.detalles.map((d) => (
                    <tr key={d.id}>
                      <td>
                        {d.insumo}
                        {d.clasificacion === 'GASTO' && <Badge color="secondary" pill className="ms-2">Gasto</Badge>}
                      </td>
                      <td className="text-end cifra">{cantidad(d.cantidad)} {d.unidad}</td>
                      <td className="text-end cifra">{dinero(d.precio)}</td>
                      <td className="text-end cifra">{dinero(d.subtotal)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
            <dl className="row mb-0 text-end">
              <dt className="col-8 fw-normal text-secondary">Subtotal</dt>
              <dd className="col-4 cifra mb-1">{dinero(detalle.subtotal)}</dd>
              <dt className="col-8 fw-normal text-secondary">IVA</dt>
              <dd className="col-4 cifra mb-1">{dinero(detalle.iva)}</dd>
              <dt className="col-8">Total</dt>
              <dd className="col-4 cifra mb-0"><strong>{dinero(detalle.total)}</strong></dd>
            </dl>
          </>
        )}
      </Modal>
    </div>
  )
}

export default Compras

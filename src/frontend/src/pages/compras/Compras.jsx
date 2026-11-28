import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge, Button, Col, Input, Label, Row } from 'reactstrap'
import { getCompras, CONDICIONES, CLASIFICACIONES } from '../../api/compras.api.js'
import { dinero, fecha } from '../../utils/formato.js'
import Tabla from '../../components/common/Tabla.jsx'
import NumeroAnimado from '../../components/common/NumeroAnimado.jsx'
import { EsqueletoTabla } from '../../components/common/Esqueleto.jsx'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import SubnavCompras from './SubnavCompras.jsx'
import '../../styles/catalogos.css'

const filtrosIniciales = { texto: '', condicion: '', tipo: '', desde: '', hasta: '' }

const dia = (valor) => String(valor).slice(0, 10)

function Compras() {
  const navigate = useNavigate()
  const [compras, setCompras] = useState([])
  const [filtros, setFiltros] = useState(filtrosIniciales)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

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
        <EsqueletoTabla columnas={7} />
      ) : (
        !error && <Tabla columnas={columnas} datos={visibles} vacio="No hay compras registradas con estos filtros." />
      )}
    </div>
  )
}

export default Compras

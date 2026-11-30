import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button, Col, Input, Label, Row } from 'reactstrap'
import { useAuth } from '../../context/AuthContext.jsx'
import { getExistencias, avisarCambioStock } from '../../api/inventario.api.js'
import { dinero } from '../../utils/formato.js'
import Tabla from '../../components/common/Tabla.jsx'
import TabsDeslizantes from '../../components/common/TabsDeslizantes.jsx'
import NumeroAnimado from '../../components/common/NumeroAnimado.jsx'
import { EsqueletoTabla } from '../../components/common/Esqueleto.jsx'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import Alerta from '../../components/common/Alerta.jsx'
import IndicadorStock, { EstadoStock } from '../../components/inventario/IndicadorStock.jsx'
import InsumoForm from './InsumoForm.jsx'
import Kardex from './Kardex.jsx'
import '../../styles/catalogos.css'

const VISTAS = [
  { valor: 'existencias', texto: 'Existencias' },
  { valor: 'kardex', texto: 'Kardex' }
]

const filtrosIniciales = { texto: '', estado: '', tipo: '' }

function Insumos() {
  const { usuario, tieneRol } = useAuth()
  const [params, setParams] = useSearchParams()
  const [insumos, setInsumos] = useState([])
  const [filtros, setFiltros] = useState(filtrosIniciales)
  const [modal, setModal] = useState(false)
  const [aviso, setAviso] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  const vista = params.get('vista') === 'kardex' ? 'kardex' : 'existencias'
  const idKardex = params.get('insumo')

  const cargar = async () => {
    setCargando(true)
    setError(null)
    try {
      setInsumos(await getExistencias(usuario.sucursal_id))
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargar()
  }, [usuario.sucursal_id])

  const cambiarFiltro = (e) => setFiltros({ ...filtros, [e.target.name]: e.target.value })

  const texto = filtros.texto.trim().toLowerCase()
  const visibles = insumos.filter(
    (i) =>
      i.nombre.toLowerCase().includes(texto) &&
      (!filtros.estado || i.estado === filtros.estado) &&
      (!filtros.tipo || (filtros.tipo === 'reventa' ? i.esReventa : !i.esReventa))
  )

  const bajos = insumos.filter((i) => i.estado === 'bajo').length
  const agotados = insumos.filter((i) => i.estado === 'agotado').length
  const valorInventario = insumos.reduce((suma, i) => suma + i.stock * i.precio, 0)

  const verKardex = (insumo) => setParams({ vista: 'kardex', insumo: insumo.id })

  const alGuardar = (mensaje) => {
    setModal(false)
    setAviso(mensaje)
    avisarCambioStock()
    cargar()
  }

  const columnas = [
    {
      titulo: 'Insumo',
      render: (i) => (
        <div>
          <div className="fw-semibold">{i.nombre}</div>
          <div className="small text-secondary">{i.esReventa ? 'Empacado de reventa' : 'Materia prima'}</div>
        </div>
      )
    },
    { titulo: 'Stock', render: (i) => <IndicadorStock stock={i.stock} minimo={i.minimo} unidad={i.unidad} estado={i.estado} /> },
    { titulo: 'Estado', render: (i) => <EstadoStock estado={i.estado} /> },
    { titulo: 'Costo unitario', alinear: 'end', render: (i) => <span className="cifra">{dinero(i.precio)}</span> },
    { titulo: 'Valor en bodega', alinear: 'end', render: (i) => <span className="cifra">{dinero(i.stock * i.precio)}</span> }
  ]

  return (
    <div>
      <Alerta mensaje={aviso} onCerrar={() => setAviso(null)} />
      <div className="pagina-encabezado">
        <div>
          <h1 className="pagina-titulo">Inventario</h1>
          <p className="text-secondary mb-0">Insumos de la sucursal {usuario.sucursal} y su historial de movimientos.</p>
        </div>
        {tieneRol('gerente') && (
          <Button color="primary" onClick={() => setModal(true)}>
            Nuevo insumo
          </Button>
        )}
      </div>

      <div className="mb-3">
        <TabsDeslizantes
          opciones={VISTAS}
          activo={vista}
          onCambiar={(v) => setParams(v === 'kardex' ? { vista: 'kardex' } : {})}
          variante="pildora"
          etiqueta="Vista del inventario"
        />
      </div>

      <ErrorBox error={error} onReintentar={cargar} />

      {vista === 'kardex' ? (
        !cargando && !error && <Kardex sucursalId={usuario.sucursal_id} insumos={insumos} idInicial={idKardex} />
      ) : (
        <>
          <div className="kpis">
            <div className="kpi">
              <p className="kpi-etiqueta">Insumos</p>
              <p className="kpi-valor">{insumos.length}</p>
            </div>
            <div className={`kpi ${bajos ? 'kpi-alerta' : ''}`}>
              <p className="kpi-etiqueta">Bajo el mínimo</p>
              <p className="kpi-valor">{bajos}</p>
            </div>
            <div className={`kpi ${agotados ? 'kpi-alerta' : ''}`}>
              <p className="kpi-etiqueta">Agotados</p>
              <p className="kpi-valor">{agotados}</p>
            </div>
            <div className="kpi">
              <p className="kpi-etiqueta">Valor del inventario</p>
              <p className="kpi-valor">
                <NumeroAnimado valor={valorInventario} formato={dinero} />
              </p>
            </div>
          </div>

          <div className="filtros">
            <Row className="g-3 align-items-end">
              <Col md="5">
                <Label for="texto" size="sm">Buscar insumo</Label>
                <Input id="texto" name="texto" type="search" bsSize="sm" value={filtros.texto} onChange={cambiarFiltro} />
              </Col>
              <Col xs="6" md="3">
                <Label for="estado" size="sm">Estado</Label>
                <Input id="estado" name="estado" type="select" bsSize="sm" value={filtros.estado} onChange={cambiarFiltro}>
                  <option value="">Todos</option>
                  <option value="ok">Suficiente</option>
                  <option value="bajo">Bajo mínimo</option>
                  <option value="agotado">Agotado</option>
                </Input>
              </Col>
              <Col xs="6" md="3">
                <Label for="tipo" size="sm">Tipo</Label>
                <Input id="tipo" name="tipo" type="select" bsSize="sm" value={filtros.tipo} onChange={cambiarFiltro}>
                  <option value="">Todos</option>
                  <option value="materia">Materia prima</option>
                  <option value="reventa">Reventa</option>
                </Input>
              </Col>
              <Col md="1">
                <Button color="link" size="sm" className="text-secondary px-0" onClick={() => setFiltros(filtrosIniciales)}>
                  Limpiar
                </Button>
              </Col>
            </Row>
          </div>

          {cargando ? (
            <EsqueletoTabla columnas={5} />
          ) : (
            !error && (
              <>
                <Tabla columnas={columnas} datos={visibles} vacio="No hay insumos con estos filtros." onFila={verKardex} />
                <p className="small text-secondary mt-2">Haz clic en un insumo para ver su kardex.</p>
              </>
            )
          )}
        </>
      )}

      <InsumoForm abierto={modal} onCerrar={() => setModal(false)} onGuardado={alGuardar} />
    </div>
  )
}

export default Insumos

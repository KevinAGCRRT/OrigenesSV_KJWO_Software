import { useEffect, useState } from 'react'
import { Button, Input, Label, Row, Col } from 'reactstrap'
import { useAuth } from '../../context/AuthContext.jsx'
import { getTurnos } from '../../api/caja.api.js'
import { dinero, fechaHora, hoyISO } from '../../utils/formato.js'
import Tabla from '../../components/common/Tabla.jsx'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import Modal from '../../components/common/Modal.jsx'
import { EsqueletoTabla } from '../../components/common/Esqueleto.jsx'
import ResultadoArqueo, { BadgeResultado } from './ResultadoArqueo.jsx'

function haceDias(dias) {
  const fecha = new Date()
  fecha.setDate(fecha.getDate() - dias)
  fecha.setMinutes(fecha.getMinutes() - fecha.getTimezoneOffset())
  return fecha.toISOString().slice(0, 10)
}

const filtrosIniciales = { desde: haceDias(7), hasta: hoyISO(), estado: '' }

function HistorialTurnos() {
  const { tieneRol, usuario } = useAuth()
  const esGerente = tieneRol('gerente')

  const [turnos, setTurnos] = useState([])
  const [filtros, setFiltros] = useState(filtrosIniciales)
  const [cajero, setCajero] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [detalle, setDetalle] = useState(null)

  const cargar = async () => {
    setCargando(true)
    setError(null)
    try {
      setTurnos(await getTurnos(filtros, usuario))
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargar()
  }, [filtros])

  const cambiarFiltro = (e) => setFiltros({ ...filtros, [e.target.name]: e.target.value })

  const cajeros = [...new Map(turnos.map((t) => [t.cajero_id, t.cajero])).entries()]
  const visibles = cajero ? turnos.filter((t) => t.cajero_id === Number(cajero)) : turnos

  const cerrados = visibles.filter((t) => t.estado === 'cerrado')
  const faltantes = cerrados.filter((t) => t.diferencia_total < 0).reduce((suma, t) => suma + t.diferencia_total, 0)
  const sobrantes = cerrados.filter((t) => t.diferencia_total > 0).reduce((suma, t) => suma + t.diferencia_total, 0)

  const columnas = [
    {
      titulo: 'Turno',
      render: (t) =>
        t.estado === 'cerrado' ? (
          <button type="button" className="enlace-tabla" onClick={(e) => { e.stopPropagation(); setDetalle(t) }}>
            #{t.id}
          </button>
        ) : (
          `#${t.id}`
        )
    },
    ...(esGerente ? [{ titulo: 'Cajero', campo: 'cajero' }, { titulo: 'Sucursal', campo: 'sucursal' }] : []),
    { titulo: 'Apertura', render: (t) => fechaHora(t.apertura) },
    { titulo: 'Cierre', render: (t) => (t.cierre ? fechaHora(t.cierre) : 'En curso') },
    { titulo: 'Ventas', alinear: 'end', render: (t) => t.ventas_registradas ?? 0 },
    {
      titulo: 'Diferencia',
      alinear: 'end',
      render: (t) =>
        t.estado === 'cerrado' ? (
          <span className={`diferencia ${t.diferencia_total < 0 ? 'negativa' : t.diferencia_total > 0 ? 'positiva' : ''}`}>
            {dinero(t.diferencia_total)}
          </span>
        ) : (
          '—'
        )
    },
    { titulo: 'Resultado', render: (t) => <BadgeResultado resultado={t.estado === 'abierto' ? 'abierto' : t.resultado} /> }
  ]

  return (
    <div>
      <div className="filtros">
        <Row className="g-3 align-items-end">
          <Col xs="6" md="3">
            <Label for="h-desde" size="sm">Desde</Label>
            <Input id="h-desde" name="desde" type="date" bsSize="sm" value={filtros.desde} onChange={cambiarFiltro} />
          </Col>
          <Col xs="6" md="3">
            <Label for="h-hasta" size="sm">Hasta</Label>
            <Input id="h-hasta" name="hasta" type="date" bsSize="sm" value={filtros.hasta} onChange={cambiarFiltro} />
          </Col>
          <Col xs="6" md="2">
            <Label for="h-estado" size="sm">Estado</Label>
            <Input id="h-estado" name="estado" type="select" bsSize="sm" value={filtros.estado} onChange={cambiarFiltro}>
              <option value="">Todos</option>
              <option value="abierto">Abiertos</option>
              <option value="cerrado">Cerrados</option>
            </Input>
          </Col>
          {esGerente && (
            <Col xs="6" md="3">
              <Label for="h-cajero" size="sm">Cajero</Label>
              <Input id="h-cajero" type="select" bsSize="sm" value={cajero} onChange={(e) => setCajero(e.target.value)}>
                <option value="">Todos</option>
                {cajeros.map(([id, nombre]) => (
                  <option key={id} value={id}>{nombre}</option>
                ))}
              </Input>
            </Col>
          )}
          <Col md="1">
            <Button color="link" size="sm" className="text-secondary px-0" onClick={() => { setFiltros(filtrosIniciales); setCajero('') }}>
              Quitar filtros
            </Button>
          </Col>
        </Row>
      </div>

      <div className="resumen">
        <p><span>{cerrados.length}</span> turnos cerrados</p>
        <p><span>{cerrados.filter((t) => t.resultado === 'cuadrado').length}</span> cuadrados</p>
        <p><span className="diferencia negativa">{dinero(faltantes)}</span> en faltantes</p>
        <p><span className="diferencia positiva">{dinero(sobrantes)}</span> en sobrantes</p>
      </div>

      {error?.codigo === 'HISTORIAL_NO_DISPONIBLE' ? (
        <div className="historial-vacio">
          <p className="fw-semibold mb-1">El historial todavía no está disponible</p>
          <p className="text-secondary mb-0">
            El backend aún no tiene la ruta para listar cajas (GET /api/cajas). El cierre de tu turno sí funciona y su
            resultado se ve al cerrar.
          </p>
        </div>
      ) : (
        <ErrorBox error={error} onReintentar={cargar} />
      )}
      {cargando ? (
        <EsqueletoTabla columnas={esGerente ? 8 : 6} />
      ) : (
        !error && (
          <Tabla
            columnas={columnas}
            datos={visibles}
            vacio="No hay turnos en estas fechas. Prueba con un rango más amplio."
            onFila={(t) => t.estado === 'cerrado' && setDetalle(t)}
          />
        )
      )}

      <Modal abierto={Boolean(detalle)} titulo={`Arqueo del turno #${detalle?.id ?? ''}`} onCerrar={() => setDetalle(null)} textoConfirmar={null}>
        {detalle && <ResultadoArqueo turno={detalle} />}
      </Modal>
    </div>
  )
}

export default HistorialTurnos

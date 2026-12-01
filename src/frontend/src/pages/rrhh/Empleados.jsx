import { useEffect, useState } from 'react'
import { Button, Input, Label, Row, Col, Badge } from 'reactstrap'
import { getEmpleados, desactivarEmpleado } from '../../api/rrhh.api.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { dinero, fecha } from '../../utils/formato.js'
import Tabla from '../../components/common/Tabla.jsx'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import Alerta from '../../components/common/Alerta.jsx'
import Modal from '../../components/common/Modal.jsx'
import { EsqueletoTabla } from '../../components/common/Esqueleto.jsx'
import EmpleadoForm from './EmpleadoForm.jsx'
import './rrhh.css'

function Empleados() {
  const { usuario } = useAuth()
  const [empleados, setEmpleados] = useState([])
  const [estado, setEstado] = useState('activos')
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [aviso, setAviso] = useState('')

  // undefined = cerrado, null = nuevo, objeto = editar
  const [editando, setEditando] = useState(undefined)
  const [dandoDeBaja, setDandoDeBaja] = useState(null)
  const [guardandoBaja, setGuardandoBaja] = useState(false)

  const cargar = async () => {
    setCargando(true)
    setError(null)
    try {
      setEmpleados(await getEmpleados())
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargar()
  }, [])

  const texto = busqueda.trim().toLowerCase()
  const visibles = empleados.filter((e) => {
    if (estado === 'activos' && !e.activo) return false
    if (estado === 'baja' && e.activo) return false
    return !texto || e.nombre_completo.toLowerCase().includes(texto) || e.correo.includes(texto)
  })

  const alGuardar = (empleado, accion) => {
    setEditando(undefined)
    setAviso(accion === 'creado' ? `${empleado.nombre_completo} se agregó a la planilla.` : `Se guardaron los cambios de ${empleado.nombre_completo}.`)
    cargar()
  }

  const confirmarBaja = async () => {
    setGuardandoBaja(true)
    try {
      await desactivarEmpleado(dandoDeBaja.id)
      setAviso(`${dandoDeBaja.nombre_completo} se dio de baja.`)
      cargar()
    } catch (err) {
      setError(err)
    } finally {
      setDandoDeBaja(null)
      setGuardandoBaja(false)
    }
  }

  const columnas = [
    {
      titulo: 'Empleado',
      render: (e) => (
        <div>
          <span className="fw-semibold">{e.nombre_completo}</span>
          <span className="dato-secundario">{e.correo}</span>
        </div>
      )
    },
    { titulo: 'Cargo', render: (e) => e.cargo || '—' },
    { titulo: 'Teléfono', render: (e) => e.telefono || '—' },
    { titulo: 'Salario mensual', alinear: 'end', render: (e) => <span className="monto">{dinero(e.salario_base)}</span> },
    { titulo: 'Contratación', render: (e) => (e.fecha_contratacion ? fecha(`${e.fecha_contratacion}T12:00:00`) : '—') },
    {
      titulo: 'Estado',
      render: (e) => (
        <Badge color={e.activo ? 'success' : 'secondary'} pill>
          {e.activo ? 'Activo' : 'De baja'}
        </Badge>
      )
    },
    {
      titulo: 'Acciones',
      alinear: 'end',
      render: (e) =>
        e.activo && (
          <div className="d-flex gap-1 justify-content-end">
            <Button size="sm" color="secondary" outline onClick={() => setEditando(e)}>
              Editar
            </Button>
            {e.id !== usuario.id_empleado && (
              <Button size="sm" color="danger" outline onClick={() => setDandoDeBaja(e)}>
                Dar de baja
              </Button>
            )}
          </div>
        )
    }
  ]

  return (
    <div>
      <Alerta mensaje={aviso} onCerrar={() => setAviso('')} />

      <div className="pagina-encabezado">
        <div>
          <h1 className="pagina-titulo">Empleados</h1>
          <p className="text-secondary mb-0">Personal de la sucursal {usuario.sucursal}.</p>
        </div>
        <Button color="primary" onClick={() => setEditando(null)}>
          Nuevo empleado
        </Button>
      </div>

      <div className="filtros">
        <Row className="g-3 align-items-end">
          <Col md="5">
            <Label for="emp-buscar" size="sm">Nombre o correo</Label>
            <Input id="emp-buscar" type="search" bsSize="sm" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </Col>
          <Col xs="6" md="3">
            <Label for="f-activo" size="sm">Estado</Label>
            <Input id="f-activo" type="select" bsSize="sm" value={estado} onChange={(e) => setEstado(e.target.value)}>
              <option value="activos">Activos</option>
              <option value="baja">De baja</option>
              <option value="todos">Todos</option>
            </Input>
          </Col>
          <Col xs="6" md="2">
            <Button color="link" size="sm" className="text-secondary px-0" onClick={() => { setEstado('activos'); setBusqueda('') }}>
              Quitar filtros
            </Button>
          </Col>
        </Row>
      </div>

      <ErrorBox error={error} onReintentar={!error?.status || error.status >= 500 ? cargar : undefined} onCerrar={() => setError(null)} />
      {cargando ? (
        <EsqueletoTabla columnas={6} />
      ) : (
        <Tabla columnas={columnas} datos={visibles} vacio="No hay empleados con estos filtros." />
      )}

      <EmpleadoForm
        abierto={editando !== undefined}
        empleado={editando}
        sucursal={usuario.sucursal}
        onCerrar={() => setEditando(undefined)}
        onGuardado={alGuardar}
      />

      <Modal
        abierto={Boolean(dandoDeBaja)}
        titulo={`¿Dar de baja a ${dandoDeBaja?.nombre_completo}?`}
        onCerrar={() => setDandoDeBaja(null)}
        onConfirmar={confirmarBaja}
        textoConfirmar="Dar de baja"
        textoCancelar="Cancelar"
        colorConfirmar="danger"
        cargando={guardandoBaja}
      >
        Ya no podrá iniciar sesión ni aparecerá en las próximas planillas. Sus nóminas anteriores se conservan. No se puede dar de
        baja a alguien con una caja abierta.
      </Modal>
    </div>
  )
}

export default Empleados

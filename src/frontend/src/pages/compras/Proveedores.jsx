import { useEffect, useState } from 'react'
import { Badge, Button, Col, Input, Label, Row } from 'reactstrap'
import {
  getProveedores,
  crearProveedor,
  actualizarProveedor,
  cambiarEstadoProveedor
} from '../../api/compras.api.js'
import Tabla from '../../components/common/Tabla.jsx'
import Modal from '../../components/common/Modal.jsx'
import { EsqueletoTabla } from '../../components/common/Esqueleto.jsx'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import Alerta from '../../components/common/Alerta.jsx'
import '../../styles/catalogos.css'

const vacio = { nombre: '', nit: '', nrc: '', contacto: '', telefono: '', correo: '', direccion: '' }

const CAMPOS = [
  { nombre: 'nombre', texto: 'Nombre o razón social', max: 100, col: 12 },
  { nombre: 'nit', texto: 'NIT', max: 20, col: 6, ayuda: '0614-010190-101-1' },
  { nombre: 'nrc', texto: 'NRC', max: 20, col: 6, ayuda: '123456-7' },
  { nombre: 'contacto', texto: 'Persona de contacto', max: 100, col: 6 },
  { nombre: 'telefono', texto: 'Teléfono', max: 20, col: 6, ayuda: '2222-3333' },
  { nombre: 'correo', texto: 'Correo', max: 100, col: 12, tipo: 'email' },
  { nombre: 'direccion', texto: 'Dirección', max: 250, col: 12 }
]

function validar(form) {
  const errores = []
  if (!form.nombre.trim()) errores.push('El nombre del proveedor es obligatorio.')
  if (form.nit && !/^[0-9-]+$/.test(form.nit.trim())) errores.push('El NIT solo lleva números y guiones.')
  if (form.nrc && !/^[0-9-]+$/.test(form.nrc.trim())) errores.push('El NRC solo lleva números y guiones.')
  if (form.correo && !/^\S+@\S+\.\S+$/.test(form.correo.trim())) errores.push('El correo no tiene un formato válido.')
  return errores
}

function Proveedores() {
  const [proveedores, setProveedores] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [estado, setEstado] = useState('activos')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [aviso, setAviso] = useState(null)

  const [editando, setEditando] = useState(null)
  const [form, setForm] = useState(vacio)
  const [errorForm, setErrorForm] = useState(null)
  const [guardando, setGuardando] = useState(false)

  const [porCambiar, setPorCambiar] = useState(null)

  const cargar = async () => {
    setCargando(true)
    setError(null)
    try {
      setProveedores(await getProveedores())
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargar()
  }, [])

  const abrirNuevo = () => {
    setForm(vacio)
    setErrorForm(null)
    setEditando({ id: null })
  }

  const abrirEditar = (p) => {
    setForm({ nombre: p.nombre, nit: p.nit, nrc: p.nrc, contacto: p.contacto, telefono: p.telefono, correo: p.correo, direccion: p.direccion })
    setErrorForm(null)
    setEditando({ id: p.id })
  }

  const guardar = async () => {
    const errores = validar(form)
    if (errores.length) {
      setErrorForm({ message: 'Revisa el formulario', detalles: errores })
      return
    }
    setGuardando(true)
    setErrorForm(null)
    try {
      if (editando.id) {
        const actualizado = await actualizarProveedor(editando.id, form)
        setProveedores(proveedores.map((p) => (p.id === actualizado.id ? actualizado : p)))
        setAviso('Proveedor actualizado.')
      } else {
        const nuevo = await crearProveedor(form)
        setProveedores([nuevo, ...proveedores])
        setAviso(`"${nuevo.nombre}" se agregó a los proveedores.`)
      }
      setEditando(null)
    } catch (err) {
      setErrorForm(err)
    } finally {
      setGuardando(false)
    }
  }

  const confirmarCambioEstado = async () => {
    setGuardando(true)
    try {
      const actualizado = await cambiarEstadoProveedor(porCambiar.id, !porCambiar.activo)
      setProveedores(proveedores.map((p) => (p.id === actualizado.id ? actualizado : p)))
      setAviso(actualizado.activo ? 'Proveedor reactivado.' : 'Proveedor desactivado: ya no aparece al registrar compras.')
      setPorCambiar(null)
    } catch (err) {
      setError(err)
      setPorCambiar(null)
    } finally {
      setGuardando(false)
    }
  }

  const texto = busqueda.trim().toLowerCase()
  const visibles = proveedores
    .filter((p) => estado === 'todos' || (estado === 'activos' ? p.activo : !p.activo))
    .filter((p) => [p.nombre, p.nit, p.nrc, p.contacto].some((campo) => campo.toLowerCase().includes(texto)))

  const columnas = [
    {
      titulo: 'Proveedor',
      render: (p) => (
        <div>
          <div className="fw-semibold">{p.nombre}</div>
          <div className="small text-secondary">{p.direccion || 'Sin dirección'}</div>
        </div>
      )
    },
    { titulo: 'NIT / NRC', render: (p) => <span className="cifra small">{p.nit || '—'}<br />{p.nrc || '—'}</span> },
    {
      titulo: 'Contacto',
      render: (p) => (
        <div className="small">
          <div>{p.contacto || '—'}</div>
          <div className="text-secondary">{[p.telefono, p.correo].filter(Boolean).join(' · ')}</div>
        </div>
      )
    },
    {
      titulo: 'Estado',
      render: (p) => (
        <Badge color={p.activo ? 'success' : 'secondary'} pill>
          {p.activo ? 'Activo' : 'Inactivo'}
        </Badge>
      )
    },
    {
      titulo: 'Acciones',
      alinear: 'end',
      render: (p) => (
        <div className="d-flex gap-1 justify-content-end">
          <Button size="sm" color="primary" outline onClick={() => abrirEditar(p)}>
            Editar
          </Button>
          <Button size="sm" color={p.activo ? 'danger' : 'success'} outline onClick={() => setPorCambiar(p)}>
            {p.activo ? 'Desactivar' : 'Activar'}
          </Button>
        </div>
      )
    }
  ]

  return (
    <div>
      <Alerta mensaje={aviso} onCerrar={() => setAviso(null)} />
      <div className="pagina-encabezado">
        <div>
          <h1 className="pagina-titulo">Proveedores</h1>
          <p className="text-secondary mb-0">Empresas a las que se les compran los insumos.</p>
        </div>
        <Button color="primary" onClick={abrirNuevo}>
          Nuevo proveedor
        </Button>
      </div>

      <div className="filtros">
        <Row className="g-3 align-items-end">
          <Col md="6">
            <Label for="buscar-proveedor" size="sm">Nombre, NIT, NRC o contacto</Label>
            <Input id="buscar-proveedor" type="search" bsSize="sm" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </Col>
          <Col md="3">
            <Label for="estado-proveedor" size="sm">Estado</Label>
            <Input id="estado-proveedor" type="select" bsSize="sm" value={estado} onChange={(e) => setEstado(e.target.value)}>
              <option value="activos">Activos</option>
              <option value="inactivos">Inactivos</option>
              <option value="todos">Todos</option>
            </Input>
          </Col>
        </Row>
      </div>

      <ErrorBox error={error} onReintentar={cargar} />
      {cargando ? <EsqueletoTabla columnas={5} /> : !error && <Tabla columnas={columnas} datos={visibles} vacio="No hay proveedores con estos filtros." />}

      <Modal
        abierto={Boolean(editando)}
        titulo={editando?.id ? 'Editar proveedor' : 'Nuevo proveedor'}
        onCerrar={() => setEditando(null)}
        onConfirmar={guardar}
        textoConfirmar="Guardar"
        cargando={guardando}
      >
        <ErrorBox error={errorForm} onCerrar={() => setErrorForm(null)} />
        <Row className="g-3">
          {CAMPOS.map((c) => (
            <Col key={c.nombre} xs={c.col}>
              <Label for={`prov-${c.nombre}`} size="sm">{c.texto}</Label>
              <Input
                id={`prov-${c.nombre}`}
                name={c.nombre}
                type={c.tipo || 'text'}
                maxLength={c.max}
                placeholder={c.ayuda}
                value={form[c.nombre]}
                onChange={(e) => setForm({ ...form, [e.target.name]: e.target.value })}
              />
            </Col>
          ))}
        </Row>
      </Modal>

      <Modal
        abierto={Boolean(porCambiar)}
        titulo={porCambiar?.activo ? 'Desactivar proveedor' : 'Activar proveedor'}
        onCerrar={() => setPorCambiar(null)}
        onConfirmar={confirmarCambioEstado}
        textoConfirmar={porCambiar?.activo ? 'Desactivar' : 'Activar'}
        colorConfirmar={porCambiar?.activo ? 'danger' : 'success'}
        cargando={guardando}
      >
        {porCambiar?.activo
          ? `"${porCambiar?.nombre}" ya no se podrá elegir al registrar compras. Sus compras anteriores se conservan.`
          : `"${porCambiar?.nombre}" se podrá elegir de nuevo al registrar compras.`}
      </Modal>
    </div>
  )
}

export default Proveedores

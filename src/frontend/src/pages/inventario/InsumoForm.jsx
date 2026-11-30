import { useState } from 'react'
import { Col, FormGroup, Input, Label, Row } from 'reactstrap'
import { crearInsumo } from '../../api/inventario.api.js'
import Modal from '../../components/common/Modal.jsx'
import ErrorBox from '../../components/common/ErrorBox.jsx'

const UNIDADES = ['gramos', 'ml', 'unidades', 'libras', 'litros', 'onzas']

const vacio = { nombre: '', unidad: 'gramos', esReventa: false, minimo: '', precio: '' }

function validar(form) {
  const errores = []
  if (!form.nombre.trim()) errores.push('Escribe el nombre del insumo.')
  if (form.nombre.trim().length > 60) errores.push('El nombre no puede pasar de 60 caracteres.')
  if (!(Number(form.precio) > 0)) errores.push('El precio unitario debe ser mayor que $0.00.')
  if (Number(form.minimo) < 0) errores.push('El stock mínimo no puede ser negativo.')
  return errores
}

function InsumoForm({ abierto, onCerrar, onGuardado }) {
  const [form, setForm] = useState(vacio)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)

  const cambiar = (e) => {
    const { name, value, type, checked } = e.target
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value })
  }

  const cerrar = () => {
    setForm(vacio)
    setError(null)
    onCerrar()
  }

  const guardar = async () => {
    const errores = validar(form)
    if (errores.length) {
      setError({ message: 'Revisa el formulario', detalles: errores })
      return
    }
    setGuardando(true)
    setError(null)
    try {
      await crearInsumo(form)
      onGuardado(`"${form.nombre.trim()}" se creó con stock 0 en todas las sucursales.`)
      setForm(vacio)
    } catch (err) {
      setError(err)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal abierto={abierto} titulo="Nuevo insumo" onCerrar={cerrar} onConfirmar={guardar} textoConfirmar="Guardar insumo" cargando={guardando}>
      <ErrorBox error={error} onCerrar={() => setError(null)} />
      <Row className="g-3">
        <Col xs="12">
          <FormGroup className="mb-0">
            <Label for="insumo-nombre" size="sm">Nombre</Label>
            <Input id="insumo-nombre" name="nombre" maxLength={60} value={form.nombre} onChange={cambiar} placeholder="Ej. Leche Entera" />
          </FormGroup>
        </Col>
        <Col xs="6">
          <Label for="insumo-unidad" size="sm">Unidad de medida</Label>
          <Input id="insumo-unidad" name="unidad" type="select" value={form.unidad} onChange={cambiar}>
            {UNIDADES.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </Input>
        </Col>
        <Col xs="6">
          <Label for="insumo-precio" size="sm">Costo por unidad ($)</Label>
          <Input id="insumo-precio" name="precio" type="number" min="0.01" step="0.01" value={form.precio} onChange={cambiar} />
        </Col>
        <Col xs="6">
          <Label for="insumo-minimo" size="sm">Stock mínimo</Label>
          <Input id="insumo-minimo" name="minimo" type="number" min="0" step="0.01" value={form.minimo} onChange={cambiar} />
        </Col>
        <Col xs="6" className="d-flex align-items-end">
          <FormGroup check className="mb-2">
            <Input id="insumo-reventa" name="esReventa" type="checkbox" checked={form.esReventa} onChange={cambiar} />
            <Label for="insumo-reventa" check>
              Es producto empacado de reventa
            </Label>
          </FormGroup>
        </Col>
      </Row>
      <p className="small text-secondary mt-3 mb-0">
        Si el stock de una sucursal queda en o debajo del mínimo, el insumo aparece en Alertas de stock.
      </p>
    </Modal>
  )
}

export default InsumoForm

import { useEffect, useState } from 'react'
import { Input, Label, Row, Col, FormFeedback, FormText } from 'reactstrap'
import { crearEmpleado, actualizarEmpleado, getCargos } from '../../api/rrhh.api.js'
import { dinero, hoyISO } from '../../utils/formato.js'
import Modal from '../../components/common/Modal.jsx'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import { SALARIO_MINIMO } from './periodo.js'

const vacio = { nombre: '', apellido: '', correo: '', telefono: '', salario_base: '', fecha_contratacion: hoyISO(), id_cargo: '' }

function validar(form) {
  const errores = {}
  if (!form.nombre.trim()) errores.nombre = 'Escribe el nombre.'
  else if (form.nombre.trim().length > 60) errores.nombre = 'Máximo 60 caracteres.'
  if (!form.apellido.trim()) errores.apellido = 'Escribe el apellido.'
  else if (form.apellido.trim().length > 60) errores.apellido = 'Máximo 60 caracteres.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo.trim())) errores.correo = 'Escribe un correo válido, por ejemplo nombre@origenes.sv.'
  const tel = form.telefono.trim()
  if (tel && (tel.length > 15 || !/^[0-9+\-\s()]+$/.test(tel))) errores.telefono = 'Solo números, espacios, guiones y paréntesis.'
  if (!/^\d+(\.\d{1,2})?$/.test(String(form.salario_base).trim()) || !(Number(form.salario_base) > 0)) {
    errores.salario_base = 'Escribe el salario mensual, con máximo dos decimales.'
  }
  if (!form.fecha_contratacion) errores.fecha_contratacion = 'Indica la fecha de contratación.'
  if (!form.id_cargo) errores.id_cargo = 'Elige el tipo de empleado.'
  return errores
}

function EmpleadoForm({ abierto, empleado, sucursal, onCerrar, onGuardado }) {
  const [form, setForm] = useState(vacio)
  const [tocado, setTocado] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)
  const [cargos, setCargos] = useState([])

  // Trae la lista de cargos (cocinero, cajero, etc.) cuando se abre el formulario
  useEffect(() => {
    if (!abierto) return
    getCargos()
      .then(setCargos)
      .catch(setError)
  }, [abierto])

  useEffect(() => {
    if (!abierto) return
    setForm(empleado ? { ...vacio, ...empleado, salario_base: String(empleado.salario_base ?? '') } : vacio)
    setTocado(false)
    setError(null)
  }, [abierto, empleado])

  const errores = validar(form)
  const hayErrores = Object.keys(errores).length > 0
  const salario = Number(form.salario_base)

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const guardar = async () => {
    setTocado(true)
    if (hayErrores) return

    setGuardando(true)
    setError(null)
    try {
      const guardado = empleado ? await actualizarEmpleado(empleado.id, form) : await crearEmpleado(form)
      onGuardado(guardado, empleado ? 'actualizado' : 'creado')
    } catch (err) {
      setError(err)
    } finally {
      setGuardando(false)
    }
  }

  const invalido = (campo) => tocado && Boolean(errores[campo])

  return (
    <Modal
      abierto={abierto}
      titulo={empleado ? `Editar a ${empleado.nombre_completo}` : 'Nuevo empleado'}
      onCerrar={onCerrar}
      onConfirmar={guardar}
      textoConfirmar={empleado ? 'Guardar cambios' : 'Agregar empleado'}
      cargando={guardando}
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          guardar()
        }}
      >
        <ErrorBox error={error} onCerrar={() => setError(null)} />

        <Row className="g-3">
          <Col sm="6">
            <Label for="emp-nombre">Nombre</Label>
            <Input id="emp-nombre" name="nombre" maxLength={60} value={form.nombre} onChange={cambiar} invalid={invalido('nombre')} autoFocus />
            <FormFeedback>{errores.nombre}</FormFeedback>
          </Col>
          <Col sm="6">
            <Label for="emp-apellido">Apellido</Label>
            <Input id="emp-apellido" name="apellido" maxLength={60} value={form.apellido} onChange={cambiar} invalid={invalido('apellido')} />
            <FormFeedback>{errores.apellido}</FormFeedback>
          </Col>
          <Col sm="7">
            <Label for="emp-correo">Correo</Label>
            <Input id="emp-correo" name="correo" type="email" maxLength={100} value={form.correo} onChange={cambiar} invalid={invalido('correo')} />
            <FormFeedback>{errores.correo}</FormFeedback>
          </Col>
          <Col sm="5">
            <Label for="emp-telefono">Teléfono (opcional)</Label>
            <Input id="emp-telefono" name="telefono" inputMode="tel" placeholder="7000-0000" maxLength={15} value={form.telefono} onChange={cambiar} invalid={invalido('telefono')} />
            <FormFeedback>{errores.telefono}</FormFeedback>
          </Col>
          <Col sm="6">
            <Label for="emp-salario">Salario base mensual</Label>
            <Input
              id="emp-salario"
              name="salario_base"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={form.salario_base}
              onChange={cambiar}
              invalid={invalido('salario_base')}
            />
            <FormFeedback>{errores.salario_base}</FormFeedback>
            {salario > 0 && salario < SALARIO_MINIMO && (
              <FormText className="aviso-minimo">
                Está por debajo del salario mínimo de comercio y servicios ({dinero(SALARIO_MINIMO)}).
              </FormText>
            )}
          </Col>
          <Col sm="6">
            <Label for="emp-ingreso">Fecha de contratación</Label>
            <Input id="emp-ingreso" name="fecha_contratacion" type="date" value={form.fecha_contratacion} onChange={cambiar} invalid={invalido('fecha_contratacion')} />
            <FormFeedback>{errores.fecha_contratacion}</FormFeedback>
          </Col>
          <Col sm="6">
            <Label for="emp-cargo">Tipo de empleado</Label>
            <Input id="emp-cargo" name="id_cargo" type="select" value={form.id_cargo} onChange={cambiar} invalid={invalido('id_cargo')}>
              <option value="">Selecciona un cargo...</option>
              {cargos.map((c) => (
                <option key={c.id_cargo} value={c.id_cargo}>
                  {c.nombre}
                </option>
              ))}
            </Input>
            <FormFeedback>{errores.id_cargo}</FormFeedback>
          </Col>
        </Row>
        {!empleado && sucursal && <p className="text-secondary small mt-3 mb-0">Se agregará a la sucursal {sucursal}.</p>}
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  )
}

export default EmpleadoForm

import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Col, FormGroup, Input, Label, Row, Spinner } from 'reactstrap'
import { crearProducto } from '../../api/productos.api.js'
import { getInsumos } from '../../api/inventario.api.js'
import { dinero } from '../../utils/formato.js'
import { TASA_IVA, redondear } from '../../utils/impuestos.js'
import TabsDeslizantes from '../../components/common/TabsDeslizantes.jsx'
import Loader from '../../components/common/Loader.jsx'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import RecetaForm, { nuevaLinea } from './RecetaForm.jsx'
import '../../styles/catalogos.css'

const TIPOS = [
  { valor: 'elaborado', texto: 'Elaborado (con receta)' },
  { valor: 'reventa', texto: 'Empacado de reventa' }
]

function validar(form) {
  const errores = []
  if (!form.nombre.trim()) errores.push('Escribe el nombre del producto.')
  if (form.nombre.trim().length > 100) errores.push('El nombre no puede pasar de 100 caracteres.')
  if (!(Number(form.precio) > 0)) errores.push('El precio de venta debe ser mayor que $0.00.')

  if (form.tipo === 'elaborado') {
    const completas = form.ingredientes.filter((l) => l.id_insumo && Number(l.cantidad) > 0)
    if (completas.length === 0) errores.push('La receta necesita al menos un insumo con cantidad.')
    if (completas.length !== form.ingredientes.length) errores.push('Hay filas de la receta sin insumo o sin cantidad.')
  } else if (!form.idInsumoReventa) {
    errores.push('Elige qué insumo empacado se descuenta al vender.')
  }
  return errores
}

function ProductoForm() {
  const navigate = useNavigate()
  const [insumos, setInsumos] = useState([])
  const [form, setForm] = useState({
    nombre: '',
    precio: '',
    tipo: 'elaborado',
    idInsumoReventa: '',
    ingredientes: [nuevaLinea()]
  })
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const cargar = async () => {
      try {
        setInsumos(await getInsumos())
      } catch (err) {
        setError(err)
      } finally {
        setCargando(false)
      }
    }
    cargar()
  }, [])

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const materiaPrima = insumos.filter((i) => !i.esReventa)
  const empacados = insumos.filter((i) => i.esReventa)

  const precio = Number(form.precio) || 0
  const precios = new Map(insumos.map((i) => [String(i.id), i.precio]))
  const costo =
    form.tipo === 'elaborado'
      ? redondear(form.ingredientes.reduce((s, l) => s + (Number(l.cantidad) || 0) * (precios.get(String(l.id_insumo)) || 0), 0))
      : precios.get(String(form.idInsumoReventa)) || 0
  const margen = precio > 0 ? ((precio - costo) / precio) * 100 : 0

  const guardar = async (e) => {
    e.preventDefault()
    const errores = validar(form)
    if (errores.length > 0) {
      setError({ message: 'Revisa el formulario', detalles: errores })
      return
    }

    setGuardando(true)
    setError(null)
    try {
      await crearProducto(form)
      navigate('/menu', { state: { mensaje: `"${form.nombre.trim()}" se agregó al menú.` } })
    } catch (err) {
      setError(err)
    } finally {
      setGuardando(false)
    }
  }

  if (cargando) return <Loader texto="Cargando insumos..." />

  return (
    <form onSubmit={guardar} noValidate>
      <Link to="/menu" className="volver">
        ← Volver al menú
      </Link>
      <div className="pagina-encabezado mt-2">
        <div>
          <h1 className="pagina-titulo">Nuevo producto</h1>
          <p className="text-secondary mb-0">El precio se guarda sin IVA; en caja se le suma el 13%.</p>
        </div>
      </div>

      <ErrorBox error={error} onCerrar={() => setError(null)} />

      <Row className="g-3">
        <Col lg="8">
          <div className="panel">
            <h2 className="panel-titulo">Datos del producto</h2>
            <TabsDeslizantes
              opciones={TIPOS}
              activo={form.tipo}
              onCambiar={(tipo) => setForm({ ...form, tipo })}
              etiqueta="Tipo de producto"
            />
            <Row className="g-3 mt-1">
              <Col md="8">
                <FormGroup className="mb-0">
                  <Label for="nombre" size="sm">Nombre</Label>
                  <Input id="nombre" name="nombre" maxLength={100} value={form.nombre} onChange={cambiar} placeholder="Ej. Latte Grande 16oz" />
                </FormGroup>
              </Col>
              <Col md="4">
                <FormGroup className="mb-0">
                  <Label for="precio" size="sm">Precio sin IVA ($)</Label>
                  <Input id="precio" name="precio" type="number" min="0.01" step="0.01" value={form.precio} onChange={cambiar} />
                </FormGroup>
              </Col>
            </Row>
          </div>

          {form.tipo === 'elaborado' ? (
            <div className="panel">
              <h2 className="panel-titulo">Receta</h2>
              <p className="small text-secondary">
                Al vender una unidad, el backend descuenta estas cantidades del inventario de la sucursal.
              </p>
              <RecetaForm
                ingredientes={form.ingredientes}
                onCambiar={(ingredientes) => setForm({ ...form, ingredientes })}
                insumos={materiaPrima}
              />
            </div>
          ) : (
            <div className="panel">
              <h2 className="panel-titulo">Insumo que se descuenta</h2>
              <Label for="idInsumoReventa" size="sm">Producto empacado</Label>
              <Input id="idInsumoReventa" name="idInsumoReventa" type="select" value={form.idInsumoReventa} onChange={cambiar}>
                <option value="">Elige un insumo de reventa</option>
                {empacados.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.nombre} — costo {dinero(i.precio)}
                  </option>
                ))}
              </Input>
              {empacados.length === 0 && (
                <p className="small text-secondary mt-2 mb-0">
                  No hay insumos de reventa. Créalo primero en <Link to="/inventario">Inventario</Link>.
                </p>
              )}
            </div>
          )}
        </Col>

        <Col lg="4">
          <div className="panel">
            <h2 className="panel-titulo">Resumen</h2>
            <dl className="totales-compra mx-0" style={{ maxWidth: 'none' }}>
              <div>
                <dt>Precio sin IVA</dt>
                <dd>{dinero(precio)}</dd>
              </div>
              <div>
                <dt>IVA 13%</dt>
                <dd>{dinero(redondear(precio * TASA_IVA))}</dd>
              </div>
              <div className="total">
                <dt>Precio en caja</dt>
                <dd>{dinero(redondear(precio * (1 + TASA_IVA)))}</dd>
              </div>
              <div className="mt-3">
                <dt>Costo de insumos</dt>
                <dd>{dinero(costo)}</dd>
              </div>
              <div>
                <dt>Margen bruto</dt>
                <dd className={margen >= 30 ? 'margen-positivo' : 'margen-bajo'}>{margen.toFixed(1)}%</dd>
              </div>
            </dl>
          </div>
          <div className="formulario-acciones">
            <Button color="link" className="text-secondary" onClick={() => navigate('/menu')} disabled={guardando}>
              Cancelar
            </Button>
            <Button color="primary" type="submit" disabled={guardando}>
              {guardando && <Spinner size="sm" className="me-2" />}
              Guardar producto
            </Button>
          </div>
        </Col>
      </Row>
    </form>
  )
}

export default ProductoForm

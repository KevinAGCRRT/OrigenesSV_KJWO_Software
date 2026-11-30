import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Col, FormGroup, Input, Label, Row, Spinner } from 'reactstrap'
import { getProveedores, registrarCompra, totalesCompra, CONDICIONES } from '../../api/compras.api.js'
import { getInsumos } from '../../api/inventario.api.js'
import { dinero, hoyISO } from '../../utils/formato.js'
import { redondear } from '../../utils/impuestos.js'
import TabsDeslizantes from '../../components/common/TabsDeslizantes.jsx'
import Loader from '../../components/common/Loader.jsx'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import SubnavCompras from './SubnavCompras.jsx'
import '../../styles/catalogos.css'

const nuevaLinea = () => ({
  llave: crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`,
  id_insumo: '',
  cantidad: '',
  precio_unitario: '',
  clasificacion: 'COSTO'
})

const formInicial = () => ({
  idProveedor: '',
  factura: '',
  fecha: hoyISO(),
  condicion: 'CONTADO',
  vencimiento: '',
  exenta: false,
  observaciones: '',
  lineas: [nuevaLinea()]
})

const OPCIONES_CONDICION = Object.entries(CONDICIONES).map(([valor, texto]) => ({ valor, texto }))

function validar(form) {
  const errores = []
  if (!form.idProveedor) errores.push('Elige el proveedor.')
  if (!form.factura.trim()) errores.push('Escribe el número de factura.')
  if (form.factura.trim().length > 50) errores.push('El número de factura no puede pasar de 50 caracteres.')
  if (!form.fecha) errores.push('Indica la fecha de la factura.')
  if (form.fecha > hoyISO()) errores.push('La fecha de compra no puede ser futura.')
  if (form.condicion === 'CREDITO') {
    if (!form.vencimiento) errores.push('Las compras a crédito necesitan fecha de vencimiento.')
    else if (form.vencimiento < form.fecha) errores.push('El vencimiento no puede ser antes de la fecha de compra.')
  }
  const incompletas = form.lineas.filter(
    (l) => !l.id_insumo || !(Number(l.cantidad) > 0) || !(Number(l.precio_unitario) > 0)
  )
  if (incompletas.length) errores.push('Cada línea necesita insumo, cantidad y precio mayores que cero.')
  const ids = form.lineas.map((l) => l.id_insumo).filter(Boolean)
  if (new Set(ids).size !== ids.length) errores.push('Hay un insumo repetido: súmalo en una sola línea.')
  return errores
}

function CompraForm() {
  const [proveedores, setProveedores] = useState([])
  const [insumos, setInsumos] = useState([])
  const [form, setForm] = useState(formInicial)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)
  const [registrada, setRegistrada] = useState(null)

  const cargar = async () => {
    setCargando(true)
    setError(null)
    try {
      const [listaProveedores, listaInsumos] = await Promise.all([getProveedores(), getInsumos()])
      setProveedores(listaProveedores.filter((p) => p.activo))
      setInsumos(listaInsumos)
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargar()
  }, [])

  const porId = new Map(insumos.map((i) => [String(i.id), i]))
  const { subtotal, iva, total } = totalesCompra(form.lineas, form.exenta)
  const costos = redondear(form.lineas.filter((l) => l.clasificacion === 'COSTO').reduce((s, l) => s + (Number(l.cantidad) || 0) * (Number(l.precio_unitario) || 0), 0))
  const gastos = redondear(subtotal - costos)

  const cambiar = (e) => {
    const { name, value, type, checked } = e.target
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value })
  }

  const cambiarLinea = (llave, campo, valor) => {
    const lineas = form.lineas.map((l) => {
      if (l.llave !== llave) return l
      const linea = { ...l, [campo]: valor }
      if (campo === 'id_insumo' && porId.get(valor) && !l.precio_unitario) {
        linea.precio_unitario = String(porId.get(valor).precio)
      }
      return linea
    })
    setForm({ ...form, lineas })
  }

  const quitarLinea = (llave) => setForm({ ...form, lineas: form.lineas.filter((l) => l.llave !== llave) })
  const agregarLinea = () => setForm({ ...form, lineas: [...form.lineas, nuevaLinea()] })

  const guardar = async (e) => {
    e.preventDefault()
    const errores = validar(form)
    if (errores.length) {
      setError({ message: 'Revisa la factura', detalles: errores })
      return
    }
    setGuardando(true)
    setError(null)
    try {
      const respuesta = await registrarCompra(form)
      const proveedor = proveedores.find((p) => String(p.id) === String(form.idProveedor))
      setRegistrada({ ...respuesta, factura: form.factura.trim(), proveedor: proveedor?.nombre, lineas: form.lineas.length })
      setForm(formInicial())
    } catch (err) {
      setError(err)
    } finally {
      setGuardando(false)
    }
  }

  if (cargando) return <Loader texto="Cargando proveedores e insumos..." />

  return (
    <div>
      <div className="pagina-encabezado">
        <div>
          <h1 className="pagina-titulo">Registrar factura de compra</h1>
          <p className="text-secondary mb-0">Al guardarla, el stock de la sucursal sube y, si es a crédito, se crea la cuenta por pagar.</p>
        </div>
      </div>

      <SubnavCompras />

      {registrada && (
        <div className="panel" style={{ borderColor: 'var(--ok)' }}>
          <h2 className="panel-titulo" style={{ color: 'var(--ok)' }}>Compra registrada</h2>
          <p className="mb-2">
            Factura <strong className="correlativo">{registrada.factura}</strong> de {registrada.proveedor} por{' '}
            <strong>{dinero(registrada.total)}</strong>. Entraron {registrada.lineas}{' '}
            {registrada.lineas === 1 ? 'insumo' : 'insumos'} al inventario.
          </p>
          {registrada.cuenta_por_pagar_creada && <p className="mb-2">Se creó la cuenta por pagar con el total de la factura.</p>}
          <div className="d-flex gap-2 flex-wrap">
            <Button size="sm" color="primary" outline tag={Link} to="/inventario">
              Ver inventario
            </Button>
            {registrada.cuenta_por_pagar_creada && (
              <Button size="sm" color="primary" outline tag={Link} to="/compras/cuentas-por-pagar">
                Ver cuentas por pagar
              </Button>
            )}
            <Button size="sm" color="link" onClick={() => setRegistrada(null)}>
              Registrar otra
            </Button>
          </div>
        </div>
      )}

      <form onSubmit={guardar} noValidate>
        <ErrorBox error={error} onCerrar={() => setError(null)} />

        <div className="panel">
          <h2 className="panel-titulo">Encabezado</h2>
          <Row className="g-3">
            <Col md="5">
              <Label for="idProveedor" size="sm">Proveedor</Label>
              <Input id="idProveedor" name="idProveedor" type="select" value={form.idProveedor} onChange={cambiar}>
                <option value="">Elige un proveedor</option>
                {proveedores.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                    {p.nrc ? ` (NRC ${p.nrc})` : ''}
                  </option>
                ))}
              </Input>
              {proveedores.length === 0 && (
                <p className="small text-secondary mt-1 mb-0">
                  No hay proveedores activos. <Link to="/proveedores">Crea uno</Link>.
                </p>
              )}
            </Col>
            <Col md="4">
              <Label for="factura" size="sm">Número de factura</Label>
              <Input id="factura" name="factura" maxLength={50} value={form.factura} onChange={cambiar} placeholder="Ej. CCF-00451" />
            </Col>
            <Col md="3">
              <Label for="fecha" size="sm">Fecha de la factura</Label>
              <Input id="fecha" name="fecha" type="date" max={hoyISO()} value={form.fecha} onChange={cambiar} />
            </Col>
            <Col md="5">
              <Label size="sm" className="d-block">Condición de pago</Label>
              <TabsDeslizantes
                opciones={OPCIONES_CONDICION}
                activo={form.condicion}
                onCambiar={(condicion) => setForm({ ...form, condicion })}
                etiqueta="Condición de pago"
              />
            </Col>
            {form.condicion === 'CREDITO' && (
              <Col md="3">
                <Label for="vencimiento" size="sm">Vence el</Label>
                <Input id="vencimiento" name="vencimiento" type="date" min={form.fecha} value={form.vencimiento} onChange={cambiar} />
              </Col>
            )}
            <Col md={form.condicion === 'CREDITO' ? 4 : 7} className="d-flex align-items-end">
              <FormGroup check className="mb-2">
                <Input id="exenta" name="exenta" type="checkbox" checked={form.exenta} onChange={cambiar} />
                <Label for="exenta" check>
                  Factura exenta de IVA
                </Label>
              </FormGroup>
            </Col>
          </Row>
        </div>

        <div className="panel">
          <h2 className="panel-titulo">Insumos comprados</h2>
          <div className="table-responsive">
            <table className="lineas-tabla">
              <thead>
                <tr>
                  <th style={{ minWidth: 240 }}>Insumo</th>
                  <th style={{ width: 120 }}>Cantidad</th>
                  <th style={{ width: 130 }}>Precio unitario</th>
                  <th style={{ width: 120 }}>Clasificación</th>
                  <th className="text-end" style={{ width: 110 }}>Importe</th>
                  <th aria-label="Quitar" />
                </tr>
              </thead>
              <tbody>
                {form.lineas.map((l, i) => {
                  const insumo = porId.get(String(l.id_insumo))
                  const importe = redondear((Number(l.cantidad) || 0) * (Number(l.precio_unitario) || 0))
                  return (
                    <tr key={l.llave}>
                      <td>
                        <Input type="select" bsSize="sm" value={l.id_insumo} onChange={(e) => cambiarLinea(l.llave, 'id_insumo', e.target.value)} aria-label={`Insumo de la línea ${i + 1}`}>
                          <option value="">Elige un insumo</option>
                          {insumos.map((op) => (
                            <option key={op.id} value={op.id}>
                              {op.nombre} ({op.unidad})
                            </option>
                          ))}
                        </Input>
                      </td>
                      <td>
                        <Input type="number" bsSize="sm" min="0.01" step="0.01" value={l.cantidad} onChange={(e) => cambiarLinea(l.llave, 'cantidad', e.target.value)} aria-label={`Cantidad de la línea ${i + 1}`} />
                        {insumo && <div className="small text-secondary">{insumo.unidad}</div>}
                      </td>
                      <td>
                        <Input type="number" bsSize="sm" min="0.01" step="0.01" value={l.precio_unitario} onChange={(e) => cambiarLinea(l.llave, 'precio_unitario', e.target.value)} aria-label={`Precio unitario de la línea ${i + 1}`} />
                      </td>
                      <td>
                        <Input type="select" bsSize="sm" value={l.clasificacion} onChange={(e) => cambiarLinea(l.llave, 'clasificacion', e.target.value)} aria-label={`Clasificación de la línea ${i + 1}`}>
                          <option value="COSTO">Costo</option>
                          <option value="GASTO">Gasto</option>
                        </Input>
                      </td>
                      <td className="linea-importe">{dinero(importe)}</td>
                      <td className="text-end">
                        <button type="button" className="btn-quitar-linea" onClick={() => quitarLinea(l.llave)} disabled={form.lineas.length === 1} aria-label={`Quitar línea ${i + 1}`}>
                          ×
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <Button color="primary" outline size="sm" className="mt-2" onClick={agregarLinea} disabled={form.lineas.length >= 100}>
            + Agregar línea
          </Button>
          <p className="small text-secondary mt-2 mb-0">
            <strong>Costo</strong>: insumos que se usan para fabricar o revender. <strong>Gasto</strong>: compras que no forman parte del producto (limpieza, papelería).
          </p>
        </div>

        <Row className="g-3">
          <Col md="7">
            <div className="panel h-100">
              <Label for="observaciones" size="sm">Observaciones (opcional)</Label>
              <Input id="observaciones" name="observaciones" type="textarea" rows="3" maxLength={250} value={form.observaciones} onChange={cambiar} />
            </div>
          </Col>
          <Col md="5">
            <div className="panel">
              <dl className="totales-compra mx-0" style={{ maxWidth: 'none' }}>
                <div>
                  <dt>Costos</dt>
                  <dd>{dinero(costos)}</dd>
                </div>
                <div>
                  <dt>Gastos</dt>
                  <dd>{dinero(gastos)}</dd>
                </div>
                <div>
                  <dt>Subtotal</dt>
                  <dd>{dinero(subtotal)}</dd>
                </div>
                <div>
                  <dt>IVA {form.exenta ? '(exenta)' : '13%'}</dt>
                  <dd>{dinero(iva)}</dd>
                </div>
                <div className="total">
                  <dt>Total</dt>
                  <dd>{dinero(total)}</dd>
                </div>
              </dl>
            </div>
            <div className="formulario-acciones">
              <Button color="link" className="text-secondary" onClick={() => setForm(formInicial())} disabled={guardando}>
                Limpiar
              </Button>
              <Button color="primary" type="submit" disabled={guardando || subtotal <= 0}>
                {guardando && <Spinner size="sm" className="me-2" />}
                Registrar compra
              </Button>
            </div>
          </Col>
        </Row>
      </form>
    </div>
  )
}

export default CompraForm

import { useState } from 'react'
import { Button, Input, Label, Spinner } from 'reactstrap'
import { registrarMovimiento, METODOS_CAJA } from '../../api/caja.api.js'
import { dinero, METODOS_PAGO } from '../../utils/formato.js'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import TabsDeslizantes from '../../components/common/TabsDeslizantes.jsx'

const vacio = { tipo: 'egreso', metodo: 'efectivo', monto: '', descripcion: '' }

function hora(iso) {
  return new Date(iso).toLocaleTimeString('es-SV', { hour: '2-digit', minute: '2-digit' })
}

function MovimientosCaja({ turno, onRegistrado }) {
  const [form, setForm] = useState(vacio)
  const [abierto, setAbierto] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value })
  const montoValido = Number(form.monto) > 0

  const registrar = async (e) => {
    e.preventDefault()
    if (!montoValido) return
    setEnviando(true)
    setError(null)
    try {
      await registrarMovimiento(turno.id, form)
      setForm(vacio)
      setAbierto(false)
      onRegistrado?.()
    } catch (err) {
      setError(err)
    } finally {
      setEnviando(false)
    }
  }

  const movimientos = [...(turno.movimientos || [])].reverse()

  return (
    <div className="movimientos">
      <div className="movimientos-encabezado">
        <h3>Movimientos</h3>
        {!abierto && (
          <Button size="sm" color="secondary" outline onClick={() => setAbierto(true)}>
            Registrar ingreso o egreso
          </Button>
        )}
      </div>

      {abierto && (
        <form className="movimiento-form" onSubmit={registrar} noValidate>
          <ErrorBox error={error} onCerrar={() => setError(null)} />
          <TabsDeslizantes
            etiqueta="Tipo de movimiento"
            opciones={[
              { valor: 'egreso', texto: 'Egreso (sale dinero)' },
              { valor: 'ingreso', texto: 'Ingreso (entra dinero)' }
            ]}
            activo={form.tipo}
            onCambiar={(tipo) => setForm({ ...form, tipo })}
          />
          <div className="movimiento-campos">
            <div>
              <Label for="mov-metodo" size="sm">Método</Label>
              <Input id="mov-metodo" name="metodo" type="select" bsSize="sm" value={form.metodo} onChange={cambiar}>
                {METODOS_CAJA.map((m) => (
                  <option key={m} value={m}>{METODOS_PAGO[m]}</option>
                ))}
              </Input>
            </div>
            <div>
              <Label for="mov-monto" size="sm">Monto</Label>
              <Input id="mov-monto" name="monto" type="number" min="0.01" step="0.01" inputMode="decimal" bsSize="sm" value={form.monto} onChange={cambiar} />
            </div>
          </div>
          <Label for="mov-descripcion" size="sm">Motivo</Label>
          <Input
            id="mov-descripcion"
            name="descripcion"
            bsSize="sm"
            maxLength={250}
            placeholder={form.tipo === 'egreso' ? 'Ej. pago de gas a proveedor' : 'Ej. sencillo extra para cambio'}
            value={form.descripcion}
            onChange={cambiar}
          />
          <div className="d-flex gap-2 mt-2">
            <Button size="sm" color="primary" type="submit" disabled={!montoValido || enviando}>
              {enviando && <Spinner size="sm" className="me-1" />}
              Registrar {form.tipo}
            </Button>
            <Button size="sm" color="link" className="text-secondary" onClick={() => { setAbierto(false); setError(null) }}>
              Cancelar
            </Button>
          </div>
        </form>
      )}

      {movimientos.length === 0 ? (
        <p className="caja-ayuda mb-0">Todavía no hay movimientos en este turno.</p>
      ) : (
        <ul className="movimientos-lista" tabIndex={0} aria-label="Movimientos del turno">
          {movimientos.map((m) => (
            <li key={m.id}>
              <span className="movimiento-hora">{hora(m.fecha)}</span>
              <span className="movimiento-texto">
                {m.descripcion || (m.tipo === 'ingreso' ? 'Ingreso' : 'Egreso')}
                <small>{METODOS_PAGO[m.metodo]}</small>
              </span>
              <span className={`movimiento-monto ${m.tipo}`}>
                {m.tipo === 'egreso' ? '−' : '+'}
                {dinero(m.monto)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default MovimientosCaja

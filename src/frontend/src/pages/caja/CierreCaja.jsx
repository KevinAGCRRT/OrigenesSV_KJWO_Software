import { useState } from 'react'
import { Button, Input, Label, Row, Col } from 'reactstrap'
import { useAuth } from '../../context/AuthContext.jsx'
import { cerrarTurno, METODOS_CAJA } from '../../api/caja.api.js'
import { dinero, fechaHora } from '../../utils/formato.js'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import Modal from '../../components/common/Modal.jsx'
import ContadorEfectivo from './ContadorEfectivo.jsx'
import MovimientosCaja from './MovimientosCaja.jsx'

const vacio = { efectivo: '', tarjeta: '', bitcoin: '', chivo_wallet: '' }

// Arqueo a ciegas: el cajero declara sin ver lo que espera el sistema
function CierreCaja({ turno, onCerrado, onActualizar }) {
  const { usuario } = useAuth()
  const [form, setForm] = useState(vacio)
  const [contar, setContar] = useState(false)
  const [confirmar, setConfirmar] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const montos = METODOS_CAJA.map((campo) => Number(form[campo]))
  const completo = METODOS_CAJA.every((campo) => form[campo] !== '' && Number(form[campo]) >= 0)
  const totalDeclarado = montos.reduce((suma, m) => suma + (m || 0), 0)

  const cerrar = async () => {
    setEnviando(true)
    setError(null)
    try {
      const resultado = await cerrarTurno(turno.id, form, usuario)
      setConfirmar(false)
      onCerrado(resultado)
    } catch (err) {
      setError(err)
      setConfirmar(false)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="caja-grid">
      <section className="caja-tarjeta caja-turno">
        <h2 className="caja-subtitulo">Turno abierto</h2>
        <dl className="caja-datos">
          <div>
            <dt>Cajero</dt>
            <dd>{turno.cajero}</dd>
          </div>
          <div>
            <dt>Abierto desde</dt>
            <dd>{fechaHora(turno.apertura)}</dd>
          </div>
          <div>
            <dt>Fondo inicial</dt>
            <dd>{dinero(turno.monto_inicial)}</dd>
          </div>
          <div>
            <dt>Ventas registradas</dt>
            <dd>{turno.ventas_registradas ?? 0}</dd>
          </div>
        </dl>

        <MovimientosCaja turno={turno} onRegistrado={onActualizar} />
      </section>

      <form
        className="caja-tarjeta"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (completo) setConfirmar(true)
        }}
      >
        <h2 className="caja-subtitulo">Cerrar turno</h2>
        <p className="caja-ayuda">
          Cuenta lo que tienes y escríbelo tal cual. El sistema te mostrará si sobra o falta después de cerrar.
        </p>

        <ErrorBox error={error} onCerrar={() => setError(null)} />

        <Label for="efectivo">Efectivo en la gaveta (incluye el fondo inicial)</Label>
        <div className="caja-monto">
          <span aria-hidden="true">$</span>
          <Input id="efectivo" name="efectivo" type="number" min="0" step="0.01" inputMode="decimal" value={form.efectivo} onChange={cambiar} readOnly={contar} />
        </div>
        <Button type="button" color="link" className="px-0 mb-2" onClick={() => setContar(!contar)}>
          {contar ? 'Escribir el efectivo directamente' : 'Contar por billetes y monedas'}
        </Button>
        {contar && <ContadorEfectivo onTotal={(total) => setForm((f) => ({ ...f, efectivo: String(total) }))} />}

        <Row className="g-3 mt-1 align-items-end">
          <Col sm="6">
            <Label for="tarjeta">Tarjeta (total de vouchers)</Label>
            <div className="caja-monto">
              <span aria-hidden="true">$</span>
              <Input id="tarjeta" name="tarjeta" type="number" min="0" step="0.01" inputMode="decimal" value={form.tarjeta} onChange={cambiar} />
            </div>
          </Col>
          <Col sm="6">
            <Label for="bitcoin">Bitcoin (en dólares)</Label>
            <div className="caja-monto">
              <span aria-hidden="true">$</span>
              <Input id="bitcoin" name="bitcoin" type="number" min="0" step="0.01" inputMode="decimal" value={form.bitcoin} onChange={cambiar} />
            </div>
          </Col>
          <Col sm="6">
            <Label for="chivo_wallet">Chivo Wallet (en dólares)</Label>
            <div className="caja-monto">
              <span aria-hidden="true">$</span>
              <Input id="chivo_wallet" name="chivo_wallet" type="number" min="0" step="0.01" inputMode="decimal" value={form.chivo_wallet} onChange={cambiar} />
            </div>
          </Col>
        </Row>

        <Button color="primary" size="lg" className="w-100 mt-3" type="submit" disabled={!completo}>
          Cerrar caja
        </Button>
        {!completo && <p className="caja-ayuda mt-2 mb-0">Escribe los cuatro montos, aunque alguno sea $0.</p>}
      </form>

      <Modal
        abierto={confirmar}
        titulo="¿Cerrar el turno?"
        onCerrar={() => setConfirmar(false)}
        onConfirmar={cerrar}
        textoConfirmar="Cerrar turno"
        textoCancelar="Seguir contando"
        cargando={enviando}
      >
        <p>
          Vas a declarar <strong>{dinero(totalDeclarado)}</strong> en total. Después de cerrar ya no podrás vender con este
          turno ni cambiar los montos.
        </p>
      </Modal>
    </div>
  )
}

export default CierreCaja

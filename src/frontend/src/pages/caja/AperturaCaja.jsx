import { useState } from 'react'
import { Button, Input, Label, Spinner } from 'reactstrap'
import { useAuth } from '../../context/AuthContext.jsx'
import { abrirTurno } from '../../api/caja.api.js'
import { dinero, fechaHora } from '../../utils/formato.js'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import ContadorEfectivo from './ContadorEfectivo.jsx'

const FONDOS_COMUNES = [25, 50, 100]

function AperturaCaja({ onAbierto }) {
  const { usuario } = useAuth()
  const [monto, setMonto] = useState('')
  const [contar, setContar] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)

  const valor = Number(monto)
  const montoValido = monto !== '' && !Number.isNaN(valor) && valor >= 0

  const abrir = async (e) => {
    e.preventDefault()
    if (!montoValido) return
    setEnviando(true)
    setError(null)
    try {
      const turno = await abrirTurno(valor, usuario)
      onAbierto(turno)
    } catch (err) {
      if (err.codigo === 'TURNO_ABIERTO') onAbierto(undefined)
      setError(err)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form className="caja-tarjeta" onSubmit={abrir} noValidate>
      <h2 className="caja-subtitulo">Abrir turno</h2>
      <p className="text-secondary">
        {usuario.nombre}, sucursal {usuario.sucursal}. {fechaHora(new Date())}
      </p>

      <ErrorBox error={error} onCerrar={() => setError(null)} />

      <Label for="monto-inicial">Fondo inicial en efectivo</Label>
      <div className="caja-monto">
        <span aria-hidden="true">$</span>
        <Input
          id="monto-inicial"
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          value={monto}
          onChange={(e) => setMonto(e.target.value)}
          readOnly={contar}
          aria-describedby="ayuda-fondo"
        />
      </div>
      <p id="ayuda-fondo" className="caja-ayuda">
        Es el efectivo con el que empiezas para dar cambio. Se suma a lo esperado al cerrar.
      </p>

      {!contar && (
        <div className="billetes mb-3">
          {FONDOS_COMUNES.map((f) => (
            <button key={f} type="button" onClick={() => setMonto(String(f))}>
              {dinero(f)}
            </button>
          ))}
        </div>
      )}

      <Button type="button" color="link" className="px-0 mb-2" onClick={() => setContar(!contar)}>
        {contar ? 'Escribir el monto directamente' : 'Contar por billetes y monedas'}
      </Button>
      {contar && <ContadorEfectivo onTotal={(total) => setMonto(String(total))} />}

      <Button color="primary" size="lg" className="w-100 mt-3" type="submit" disabled={!montoValido || enviando}>
        {enviando && <Spinner size="sm" className="me-2" />}
        Abrir caja {montoValido && `con ${dinero(valor)}`}
      </Button>
    </form>
  )
}

export default AperturaCaja

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Button } from 'reactstrap'
import { useAuth } from '../../context/AuthContext.jsx'
import { getTurnoActual } from '../../api/caja.api.js'
import TabsDeslizantes from '../../components/common/TabsDeslizantes.jsx'
import Loader from '../../components/common/Loader.jsx'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import AperturaCaja from './AperturaCaja.jsx'
import CierreCaja from './CierreCaja.jsx'
import HistorialTurnos from './HistorialTurnos.jsx'
import ResultadoArqueo from './ResultadoArqueo.jsx'
import './caja.css'

// sin turno -> AperturaCaja | abierto -> CierreCaja | recién cerrado -> ResultadoArqueo
function Caja() {
  const { usuario } = useAuth()
  const [vista, setVista] = useState('turno')
  const [turno, setTurno] = useState(null)
  const [cerrado, setCerrado] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [abiertaEnOtroLado, setAbiertaEnOtroLado] = useState(false)

  const cargarTurno = async (silencioso = false) => {
    if (!silencioso) setCargando(true)
    setError(null)
    try {
      const respuesta = await getTurnoActual(usuario)
      setTurno(respuesta.turno ?? null)
      return respuesta.turno
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarTurno()
  }, [])

  const alAbrir = async (nuevo) => {
    if (nuevo !== undefined) {
      setTurno(nuevo)
      return
    }
    const encontrada = await cargarTurno()
    setAbiertaEnOtroLado(!encontrada)
  }

  const alCerrar = (resultado) => {
    setCerrado(resultado)
    setTurno(null)
  }

  let contenido
  if (cargando) {
    contenido = <Loader texto="Revisando tu turno..." />
  } else if (error) {
    contenido = <ErrorBox error={error} onReintentar={() => cargarTurno()} />
  } else if (cerrado) {
    contenido = (
      <div className="caja-tarjeta caja-resultado">
        <ResultadoArqueo turno={cerrado} />
        <div className="d-flex gap-2 mt-3 no-imprimir">
          <Button color="secondary" outline onClick={() => window.print()}>
            Imprimir arqueo
          </Button>
          <Button color="primary" onClick={() => setCerrado(null)}>
            Abrir otro turno
          </Button>
        </div>
      </div>
    )
  } else if (turno) {
    contenido = <CierreCaja turno={turno} onCerrado={alCerrar} onActualizar={() => cargarTurno(true)} />
  } else {
    contenido = (
      <>
        {abiertaEnOtroLado && (
          <Alert color="warning" className="caja-aviso">
            Ya tienes una caja abierta en esta sucursal, pero se abrió desde otro navegador y este no la tiene
            registrada. Ciérrala desde donde la abriste. Cuando el backend agregue la ruta GET /api/cajas/actual,
            aparecerá aquí sola.
          </Alert>
        )}
        <AperturaCaja onAbierto={alAbrir} />
      </>
    )
  }

  return (
    <div className="caja">
      <div className="pagina-encabezado">
        <div>
          <h1 className="pagina-titulo">Caja</h1>
          <p className="text-secondary mb-0">
            {turno ? (
              <>
                Tu turno está abierto. <Link to="/pos">Ir al punto de venta</Link>
              </>
            ) : (
              'Abre tu turno antes de vender y ciérralo al terminar.'
            )}
          </p>
        </div>
        <TabsDeslizantes
          etiqueta="Sección de caja"
          opciones={[
            { valor: 'turno', texto: 'Mi turno' },
            { valor: 'historial', texto: 'Historial' }
          ]}
          activo={vista}
          onCambiar={setVista}
        />
      </div>

      {vista === 'turno' ? contenido : <HistorialTurnos />}
    </div>
  )
}

export default Caja

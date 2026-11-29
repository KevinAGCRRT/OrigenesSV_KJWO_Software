import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button } from 'reactstrap'
import { getPlanilla } from '../../api/rrhh.api.js'
import { dinero, fecha } from '../../utils/formato.js'
import Loader from '../../components/common/Loader.jsx'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import { leerPeriodo, periodoTexto } from './periodo.js'
import './rrhh.css'

function BoletaPago() {
  const { planillaId, empleadoId } = useParams()
  const periodo = leerPeriodo(planillaId)
  const [planilla, setPlanilla] = useState(null)
  const [cargando, setCargando] = useState(Boolean(periodo))
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!periodo) return
    const cargar = async () => {
      setCargando(true)
      setError(null)
      try {
        setPlanilla(await getPlanilla(periodo.anio, periodo.mes, periodo.quincena))
      } catch (err) {
        setError(err)
      } finally {
        setCargando(false)
      }
    }
    cargar()
  }, [planillaId])

  if (cargando) return <Loader texto="Cargando boleta..." />

  const linea = planilla?.detalle.find((d) => d.empleado_id === Number(empleadoId))
  if (error || !linea) {
    return (
      <div>
        <ErrorBox error={error || 'Este empleado no aparece en la planilla de esa quincena.'} />
        <Link to="/planilla">Volver a la planilla</Link>
      </div>
    )
  }

  return (
    <div className="boleta-pagina">
      <div className="pagina-encabezado no-imprimir">
        <Link to="/planilla" className="volver">Volver a la planilla</Link>
        <Button color="secondary" outline onClick={() => window.print()}>
          Imprimir boleta
        </Button>
      </div>

      <article className="boleta">
        <header className="boleta-cabecera">
          <div>
            <p className="comprobante-empresa">Restaurante Orígenes SV</p>
            <p>Boleta de pago</p>
          </div>
          <div className="text-end">
            <p className="boleta-periodo">{periodoTexto(planilla.anio, planilla.mes, planilla.quincena)}</p>
            <p>Nómina #{linea.nomina_id}</p>
          </div>
        </header>

        <section className="boleta-empleado">
          <p><span>Empleado</span>{linea.nombre}</p>
          <p><span>Código</span>{String(linea.empleado_id).padStart(4, '0')}</p>
          <p><span>Estado</span>{linea.estado === 'pagada' ? `Pagada el ${fecha(linea.fecha_pago)}` : 'Por pagar'}</p>
        </section>

        <div className="boleta-columnas">
          <section>
            <h2>Ingresos</h2>
            <dl>
              <div><dt>Salario de la quincena</dt><dd>{dinero(linea.salario)}</dd></div>
            </dl>
          </section>
          <section>
            <h2>Descuentos</h2>
            <dl>
              <div><dt>ISSS (3%)</dt><dd>{dinero(linea.isss)}</dd></div>
              <div><dt>AFP (7.25%)</dt><dd>{dinero(linea.afp)}</dd></div>
              <div><dt>Impuesto sobre la renta</dt><dd>{dinero(linea.renta)}</dd></div>
              <div className="boleta-subtotal"><dt>Total descuentos</dt><dd>{dinero(linea.total_descuentos)}</dd></div>
            </dl>
          </section>
        </div>

        <div className="boleta-liquido">
          <span>Líquido a recibir</span>
          <strong>{dinero(linea.liquido)}</strong>
        </div>

        <footer className="boleta-firmas">
          <div>Firma del empleado</div>
          <div>Firma y sello de la empresa</div>
        </footer>
      </article>
    </div>
  )
}

export default BoletaPago

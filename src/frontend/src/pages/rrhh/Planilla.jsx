import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Input, Label, Row, Col, Badge, Alert } from 'reactstrap'
import { getPlanilla, empleadosSinNomina, generarPlanilla, pagarPlanilla } from '../../api/rrhh.api.js'
import { dinero, fechaHora } from '../../utils/formato.js'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import Modal from '../../components/common/Modal.jsx'
import Alerta from '../../components/common/Alerta.jsx'
import NumeroAnimado from '../../components/common/NumeroAnimado.jsx'
import { EsqueletoTabla } from '../../components/common/Esqueleto.jsx'
import TabsDeslizantes from '../../components/common/TabsDeslizantes.jsx'
import { MESES, periodoTexto, quincenaActual, descuentosQuincena } from './periodo.js'
import './rrhh.css'

const actual = quincenaActual()
const anios = [actual.anio - 1, actual.anio]
const QUINCENAS = [
  { valor: 1, texto: 'Del 1 al 15' },
  { valor: 2, texto: 'Del 16 a fin de mes' }
]
const ejemplo = descuentosQuincena(1200)

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`

function Planilla() {
  const [periodo, setPeriodo] = useState(actual)
  const [planilla, setPlanilla] = useState(null)
  const [pendientes, setPendientes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [confirmar, setConfirmar] = useState(null) // 'generar' | 'pagar'
  const [trabajando, setTrabajando] = useState(false)
  const [fallidos, setFallidos] = useState([])
  const [aviso, setAviso] = useState('')

  const cargar = async () => {
    setCargando(true)
    setError(null)
    try {
      const deLaQuincena = await getPlanilla(periodo.anio, periodo.mes, periodo.quincena)
      setPlanilla(deLaQuincena)
      setPendientes(await empleadosSinNomina(deLaQuincena))
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    setFallidos([])
    cargar()
  }, [periodo])

  const generar = async () => {
    setTrabajando(true)
    setError(null)
    try {
      const resultado = await generarPlanilla(periodo.anio, periodo.mes, periodo.quincena, pendientes)
      setFallidos(resultado.fallidos)
      if (resultado.creadas) setAviso(`Se calculó la nómina de ${plural(resultado.creadas, 'empleado', 'empleados')}.`)
      await cargar()
    } catch (err) {
      setError(err)
    } finally {
      setTrabajando(false)
      setConfirmar(null)
    }
  }

  const pagar = async () => {
    setTrabajando(true)
    setError(null)
    try {
      const pagadas = await pagarPlanilla(planilla)
      setAviso(`Se marcaron como pagadas ${plural(pagadas, 'nómina', 'nóminas')}.`)
      await cargar()
    } catch (err) {
      setError(err)
      cargar()
    } finally {
      setTrabajando(false)
      setConfirmar(null)
    }
  }

  const textoPeriodo = periodoTexto(periodo.anio, periodo.mes, periodo.quincena)
  const porPagar = planilla ? planilla.detalle.filter((l) => l.estado === 'calculada').length : 0

  return (
    <div className="planilla">
      <Alerta mensaje={aviso} onCerrar={() => setAviso('')} />

      <div className="pagina-encabezado no-imprimir">
        <div>
          <h1 className="pagina-titulo">Planilla quincenal</h1>
          <p className="text-secondary mb-0">Salario, descuentos de ley y líquido a pagar de cada empleado activo.</p>
        </div>
        {planilla && (
          <div className="d-flex gap-2">
            {porPagar > 0 && (
              <Button color="primary" onClick={() => setConfirmar('pagar')}>
                Marcar como pagada
              </Button>
            )}
            <Button color="secondary" outline onClick={() => window.print()}>
              Imprimir planilla
            </Button>
          </div>
        )}
      </div>

      <div className="filtros no-imprimir">
        <Row className="g-3 align-items-end">
          <Col xs="6" md="2">
            <Label for="p-anio" size="sm">Año</Label>
            <Input id="p-anio" type="select" bsSize="sm" value={periodo.anio} onChange={(e) => setPeriodo({ ...periodo, anio: Number(e.target.value) })}>
              {anios.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </Input>
          </Col>
          <Col xs="6" md="3">
            <Label for="p-mes" size="sm">Mes</Label>
            <Input id="p-mes" type="select" bsSize="sm" value={periodo.mes} onChange={(e) => setPeriodo({ ...periodo, mes: Number(e.target.value) })}>
              {MESES.map((nombre, i) => (
                <option key={nombre} value={i + 1}>{nombre[0].toUpperCase() + nombre.slice(1)}</option>
              ))}
            </Input>
          </Col>
          <Col md="5">
            <span className="form-label col-form-label-sm d-block">Quincena</span>
            <TabsDeslizantes
              opciones={QUINCENAS}
              activo={periodo.quincena}
              onCambiar={(quincena) => setPeriodo({ ...periodo, quincena })}
              etiqueta="Quincena"
            />
          </Col>
        </Row>
      </div>

      <ErrorBox error={error} onReintentar={!error?.status || error.status >= 500 ? cargar : undefined} onCerrar={() => setError(null)} />
      {fallidos.length > 0 && (
        <Alert color="warning" className="no-imprimir" toggle={() => setFallidos([])}>
          No se pudo calcular la nómina de {fallidos.map((f) => `${f.nombre} (${f.mensaje})`).join(', ')}.
        </Alert>
      )}

      {cargando ? (
        <EsqueletoTabla columnas={8} />
      ) : !planilla ? (
        <div className="planilla-vacia">
          <h2 className="planilla-vacia-titulo">Todavía no hay planilla de {textoPeriodo}</h2>
          <p className="text-secondary">
            Al generarla se calculan el ISSS, la AFP y la renta de {plural(pendientes.length, 'empleado activo', 'empleados activos')}.
            Cada nómina queda guardada y no se vuelve a calcular.
          </p>
          <Button color="primary" disabled={!pendientes.length} onClick={() => setConfirmar('generar')}>
            Generar planilla
          </Button>
        </div>
      ) : (
        <>
          <h2 className="planilla-periodo">
            Planilla de {textoPeriodo}
            <span>
              {planilla.pagada ? 'Pagada' : `Calculada el ${fechaHora(planilla.fecha_generacion)}`}
            </span>
          </h2>

          {pendientes.length > 0 && (
            <div className="planilla-faltan no-imprimir">
              <span>
                {plural(pendientes.length, 'empleado activo no está', 'empleados activos no están')} en esta planilla:{' '}
                {pendientes.map((e) => e.nombre_completo).join(', ')}.
              </span>
              <Button size="sm" color="primary" outline onClick={() => setConfirmar('generar')}>
                Agregarlos
              </Button>
            </div>
          )}

          <div className="resumen">
            <p><span><NumeroAnimado valor={planilla.total_bruto} formato={dinero} /></span> en salarios</p>
            <p><span><NumeroAnimado valor={planilla.total_isss + planilla.total_afp + planilla.total_renta} formato={dinero} /></span> en descuentos</p>
            <p><span><NumeroAnimado valor={planilla.total_liquido} formato={dinero} /></span> a pagar</p>
          </div>

          <div className="tabla-contenedor">
            <table className="table tabla planilla-tabla mb-0">
              <thead>
                <tr>
                  <th>Empleado</th>
                  <th className="text-end">Salario quincenal</th>
                  <th className="text-end">ISSS 3%</th>
                  <th className="text-end">AFP 7.25%</th>
                  <th className="text-end">Renta</th>
                  <th className="text-end">Descuentos</th>
                  <th className="text-end">Líquido</th>
                  <th className="no-imprimir"><span className="visually-hidden">Boleta</span></th>
                </tr>
              </thead>
              <tbody>
                {planilla.detalle.map((linea) => (
                  <tr key={linea.nomina_id}>
                    <td>
                      <span className="fw-semibold">{linea.nombre}</span>
                      <Badge color={linea.estado === 'pagada' ? 'success' : 'warning'} pill className={`ms-2 no-imprimir${linea.estado === 'pagada' ? '' : ' text-dark'}`}>
                        {linea.estado === 'pagada' ? 'Pagada' : 'Por pagar'}
                      </Badge>
                    </td>
                    <td className="text-end monto">{dinero(linea.salario)}</td>
                    <td className="text-end monto">{dinero(linea.isss)}</td>
                    <td className="text-end monto">{dinero(linea.afp)}</td>
                    <td className="text-end monto">{dinero(linea.renta)}</td>
                    <td className="text-end monto">{dinero(linea.total_descuentos)}</td>
                    <td className="text-end monto fw-semibold">{dinero(linea.liquido)}</td>
                    <td className="text-end no-imprimir">
                      <Link to={`/planilla/${planilla.id}/boleta/${linea.empleado_id}`}>Ver boleta</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>Totales ({plural(planilla.empleados, 'empleado', 'empleados')})</td>
                  <td className="text-end monto">{dinero(planilla.total_bruto)}</td>
                  <td className="text-end monto">{dinero(planilla.total_isss)}</td>
                  <td className="text-end monto">{dinero(planilla.total_afp)}</td>
                  <td className="text-end monto">{dinero(planilla.total_renta)}</td>
                  <td className="text-end monto">{dinero(planilla.total_isss + planilla.total_afp + planilla.total_renta)}</td>
                  <td className="text-end monto">{dinero(planilla.total_liquido)}</td>
                  <td className="no-imprimir" />
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}

      <details className="como-se-calcula no-imprimir">
        <summary>¿Cómo se calculan los descuentos?</summary>
        <ol>
          <li>Salario de la quincena = salario mensual ÷ 2.</li>
          <li>ISSS = 3% del salario de la quincena.</li>
          <li>AFP = 7.25% del salario de la quincena.</li>
          <li>Base para la renta = salario de la quincena − ISSS − AFP.</li>
          <li>Renta = se busca la base en la tabla de retención quincenal vigente desde mayo de 2025:</li>
        </ol>
        <table className="tabla-renta">
          <thead>
            <tr>
              <th>Tramo</th>
              <th>Base desde</th>
              <th>Hasta</th>
              <th>Retención</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>I</td><td>$0.01</td><td>$275.00</td><td>Sin retención</td></tr>
            <tr><td>II</td><td>$275.01</td><td>$447.62</td><td>10% sobre el exceso de $275.00 + $8.83</td></tr>
            <tr><td>III</td><td>$447.63</td><td>$1,019.05</td><td>20% sobre el exceso de $447.62 + $30.00</td></tr>
            <tr><td>IV</td><td>$1,019.06</td><td>En adelante</td><td>30% sobre el exceso de $1,019.05 + $144.28</td></tr>
          </tbody>
        </table>
        <p className="text-secondary small mb-0">
          Líquido = salario de la quincena − ISSS − AFP − renta. Todo lo calcula la API al generar la planilla. Por ejemplo, con un
          salario de {dinero(1200)} al mes, la quincena es {dinero(ejemplo.salario)} y el líquido {dinero(ejemplo.liquido)}.
        </p>
      </details>

      <Modal
        abierto={confirmar === 'generar'}
        titulo={planilla ? '¿Agregar a los que faltan?' : '¿Generar la planilla?'}
        onCerrar={() => setConfirmar(null)}
        onConfirmar={generar}
        textoConfirmar={planilla ? 'Agregar a la planilla' : 'Generar planilla'}
        cargando={trabajando}
      >
        Se calculará la nómina de {textoPeriodo} para {plural(pendientes.length, 'empleado', 'empleados')}. Después no se puede volver
        a calcular para la misma quincena.
      </Modal>

      <Modal
        abierto={confirmar === 'pagar'}
        titulo="¿Marcar la planilla como pagada?"
        onCerrar={() => setConfirmar(null)}
        onConfirmar={pagar}
        textoConfirmar="Marcar como pagada"
        cargando={trabajando}
      >
        Se registrará el pago de {plural(porPagar, 'nómina', 'nóminas')} de {textoPeriodo}, por {planilla && dinero(planilla.detalle.filter((l) => l.estado === 'calculada').reduce((s, l) => s + l.liquido, 0))}.
      </Modal>
    </div>
  )
}

export default Planilla

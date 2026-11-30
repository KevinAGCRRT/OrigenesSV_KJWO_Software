import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from 'reactstrap'
import { useAuth } from '../../context/AuthContext.jsx'
import { getAlertas } from '../../api/inventario.api.js'
import Tabla from '../../components/common/Tabla.jsx'
import { EsqueletoTabla } from '../../components/common/Esqueleto.jsx'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import IndicadorStock, { EstadoStock, formatoCantidad } from '../../components/inventario/IndicadorStock.jsx'
import '../../styles/catalogos.css'

function AlertasStock() {
  const { usuario, tieneRol } = useAuth()
  const navigate = useNavigate()
  const [alertas, setAlertas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  const cargar = async () => {
    setCargando(true)
    setError(null)
    try {
      const datos = await getAlertas(usuario.sucursal_id)
      setAlertas(datos.alertas)
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargar()
  }, [usuario.sucursal_id])

  const agotados = alertas.filter((a) => a.estado === 'agotado')

  const columnas = [
    { titulo: 'Insumo', render: (a) => <span className="fw-semibold">{a.nombre}</span> },
    { titulo: 'Stock actual', render: (a) => <IndicadorStock stock={a.stock} minimo={a.minimo} unidad={a.unidad} estado={a.estado} /> },
    { titulo: 'Estado', render: (a) => <EstadoStock estado={a.estado} /> },
    {
      titulo: 'Falta para el mínimo',
      alinear: 'end',
      render: (a) => (
        <strong className="kardex-salida">
          {formatoCantidad(a.deficit)} {a.unidad}
        </strong>
      )
    }
  ]

  return (
    <div>
      <div className="pagina-encabezado">
        <div>
          <h1 className="pagina-titulo">Alertas de stock</h1>
          <p className="text-secondary mb-0">Insumos de la sucursal {usuario.sucursal} en o debajo de su stock mínimo.</p>
        </div>
        <div className="d-flex gap-2">
          <Button color="secondary" outline onClick={cargar} disabled={cargando}>
            Actualizar
          </Button>
          {tieneRol('gerente') && (
            <Button color="primary" onClick={() => navigate('/compras/nueva')}>
              Registrar compra
            </Button>
          )}
        </div>
      </div>

      <div className="kpis">
        <div className={`kpi ${alertas.length ? 'kpi-alerta' : 'kpi-ok'}`}>
          <p className="kpi-etiqueta">Insumos en alerta</p>
          <p className="kpi-valor">{alertas.length}</p>
        </div>
        <div className={`kpi ${agotados.length ? 'kpi-alerta' : ''}`}>
          <p className="kpi-etiqueta">Agotados</p>
          <p className="kpi-valor">{agotados.length}</p>
        </div>
      </div>

      <ErrorBox error={error} onReintentar={cargar} />

      {cargando ? (
        <EsqueletoTabla columnas={4} />
      ) : (
        !error && (
          <>
            <Tabla
              columnas={columnas}
              datos={alertas}
              vacio="Todo en orden: ningún insumo está debajo de su mínimo."
              onFila={(a) => navigate(`/inventario?vista=kardex&insumo=${a.id}`)}
            />
            {alertas.length > 0 && (
              <p className="small text-secondary mt-2">
                Haz clic en un insumo para ver su kardex. Al registrar la compra en <Link to="/compras/nueva">Compras</Link>, el stock
                sube y la alerta desaparece.
              </p>
            )}
          </>
        )
      )}
    </div>
  )
}

export default AlertasStock

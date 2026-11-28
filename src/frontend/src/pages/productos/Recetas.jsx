import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button, Input } from 'reactstrap'
import { useAuth } from '../../context/AuthContext.jsx'
import { getProductos, costoReceta } from '../../api/productos.api.js'
import { getExistencias } from '../../api/inventario.api.js'
import { dinero } from '../../utils/formato.js'
import { redondear } from '../../utils/impuestos.js'
import Tabla from '../../components/common/Tabla.jsx'
import Loader from '../../components/common/Loader.jsx'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import { formatoCantidad } from '../../components/inventario/IndicadorStock.jsx'
import '../../styles/catalogos.css'

function Recetas() {
  const { usuario } = useAuth()
  const [params, setParams] = useSearchParams()
  const [productos, setProductos] = useState([])
  const [existencias, setExistencias] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  const cargar = async () => {
    setCargando(true)
    setError(null)
    try {
      const [lista, stock] = await Promise.all([getProductos(), getExistencias(usuario.sucursal_id)])
      setProductos(lista.filter((p) => p.tipo === 'elaborado'))
      setExistencias(stock)
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargar()
  }, [usuario.sucursal_id])

  if (cargando) return <Loader texto="Cargando recetas..." />

  const porInsumo = new Map(existencias.map((i) => [i.id, i]))
  const precios = new Map(existencias.map((i) => [i.id, i.precio]))

  const texto = busqueda.trim().toLowerCase()
  const visibles = productos.filter((p) => p.nombre.toLowerCase().includes(texto))
  const idElegido = Number(params.get('producto')) || productos[0]?.id
  const elegido = productos.find((p) => p.id === idElegido)

  const filas = (elegido?.receta || []).map((r) => {
    const insumo = porInsumo.get(r.id_insumo)
    const stock = insumo?.stock ?? 0
    return {
      ...r,
      precio: insumo?.precio ?? 0,
      costo: redondear(r.cantidad * (insumo?.precio ?? 0)),
      stock,
      alcanza: Math.floor(stock / r.cantidad)
    }
  })
  const porciones = filas.length ? Math.min(...filas.map((f) => f.alcanza)) : 0
  const limitante = filas.find((f) => f.alcanza === porciones)
  const costo = elegido ? costoReceta(elegido.receta, precios) : 0
  const margen = elegido ? ((elegido.precio - costo) / elegido.precio) * 100 : 0

  const columnas = [
    { titulo: 'Insumo', campo: 'insumo' },
    { titulo: 'Cantidad', alinear: 'end', render: (f) => <span className="cifra">{formatoCantidad(f.cantidad)} {f.unidad}</span> },
    { titulo: 'Costo unitario', alinear: 'end', render: (f) => <span className="cifra">{dinero(f.precio)}</span> },
    { titulo: 'Costo', alinear: 'end', render: (f) => <span className="cifra">{dinero(f.costo)}</span> },
    { titulo: 'Stock en sucursal', alinear: 'end', render: (f) => <span className="cifra">{formatoCantidad(f.stock)} {f.unidad}</span> },
    {
      titulo: 'Alcanza para',
      alinear: 'end',
      render: (f) => (
        <strong className={f.id_insumo === limitante?.id_insumo ? 'margen-bajo' : ''}>{f.alcanza}</strong>
      )
    }
  ]

  return (
    <div>
      <div className="pagina-encabezado">
        <div>
          <h1 className="pagina-titulo">Recetas</h1>
          <p className="text-secondary mb-0">
            Lo que descuenta del inventario cada producto elaborado al venderse.
          </p>
        </div>
        <Button color="primary" tag={Link} to="/menu/nuevo">
          Nuevo producto con receta
        </Button>
      </div>

      <ErrorBox error={error} onReintentar={cargar} />

      {!error && (
        <div className="recetas">
          <div>
            <Input
              type="search"
              bsSize="sm"
              className="mb-2"
              placeholder="Buscar producto"
              aria-label="Buscar producto"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
            <div className="recetas-lista">
              {visibles.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={p.id === idElegido ? 'activo' : ''}
                  onClick={() => setParams({ producto: p.id })}
                >
                  {p.nombre}
                </button>
              ))}
              {visibles.length === 0 && <p className="small text-secondary p-3 mb-0">Sin resultados.</p>}
            </div>
          </div>

          {elegido ? (
            <div>
              <div className="panel">
                <h2 className="panel-titulo mb-1">{elegido.nombre}</h2>
                <div className="kpis mt-3 mb-0">
                  <div className="kpi">
                    <p className="kpi-etiqueta">Precio sin IVA</p>
                    <p className="kpi-valor">{dinero(elegido.precio)}</p>
                  </div>
                  <div className="kpi">
                    <p className="kpi-etiqueta">Costo de la receta</p>
                    <p className="kpi-valor">{dinero(costo)}</p>
                  </div>
                  <div className={`kpi ${margen >= 30 ? 'kpi-ok' : 'kpi-alerta'}`}>
                    <p className="kpi-etiqueta">Margen bruto</p>
                    <p className="kpi-valor">{margen.toFixed(1)}%</p>
                  </div>
                  <div className={`kpi ${porciones > 0 ? '' : 'kpi-alerta'}`}>
                    <p className="kpi-etiqueta">Porciones con el stock actual</p>
                    <p className="kpi-valor">{porciones}</p>
                  </div>
                </div>
              </div>

              <Tabla columnas={columnas} datos={filas} llave="id_insumo" vacio="Este producto no tiene receta registrada." />

              {limitante && (
                <p className="small text-secondary mt-2">
                  El insumo que primero se acaba es <strong>{limitante.insumo}</strong>: alcanza para {porciones}{' '}
                  {porciones === 1 ? 'porción' : 'porciones'}.
                </p>
              )}
            </div>
          ) : (
            <p className="text-secondary">No hay productos elaborados registrados.</p>
          )}
        </div>
      )}
    </div>
  )
}

export default Recetas

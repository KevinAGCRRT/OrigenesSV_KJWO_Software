import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Badge, Button, Input } from 'reactstrap'
import { getProductos } from '../../api/productos.api.js'
import { getInsumos } from '../../api/inventario.api.js'
import { dinero } from '../../utils/formato.js'
import TabsDeslizantes from '../../components/common/TabsDeslizantes.jsx'
import { EsqueletoProductos } from '../../components/common/Esqueleto.jsx'
import ErrorBox from '../../components/common/ErrorBox.jsx'
import Alerta from '../../components/common/Alerta.jsx'
import '../../styles/catalogos.css'

const MINIMO_ELABORADOS = 12

const FILTROS = [
  { valor: 'todos', texto: 'Todos' },
  { valor: 'elaborado', texto: 'Elaborados' },
  { valor: 'reventa', texto: 'Reventa' }
]

function Menu() {
  const navigate = useNavigate()
  const location = useLocation()
  const [aviso, setAviso] = useState(location.state?.mensaje || null)
  const [productos, setProductos] = useState([])
  const [nombresInsumo, setNombresInsumo] = useState(new Map())
  const [filtro, setFiltro] = useState('todos')
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  const cargar = async () => {
    setCargando(true)
    setError(null)
    try {
      const [lista, insumos] = await Promise.all([getProductos(), getInsumos().catch(() => [])])
      setProductos(lista)
      setNombresInsumo(new Map(insumos.map((i) => [i.id, i.nombre])))
    } catch (err) {
      setError(err)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargar()
  }, [])

  const elaborados = productos.filter((p) => p.tipo === 'elaborado')
  const reventa = productos.filter((p) => p.tipo === 'reventa')
  const precioPromedio = productos.length
    ? productos.reduce((suma, p) => suma + p.precioConIva, 0) / productos.length
    : 0

  const texto = busqueda.trim().toLowerCase()
  const visibles = productos
    .filter((p) => filtro === 'todos' || p.tipo === filtro)
    .filter((p) => p.nombre.toLowerCase().includes(texto))

  const cumpleMinimo = elaborados.length >= MINIMO_ELABORADOS

  return (
    <div>
      <Alerta mensaje={aviso} onCerrar={() => setAviso(null)} />
      <div className="pagina-encabezado">
        <div>
          <h1 className="pagina-titulo">Menú de productos</h1>
          <p className="text-secondary mb-0">Productos elaborados con receta y productos empacados de reventa.</p>
        </div>
        <Button color="primary" onClick={() => navigate('/menu/nuevo')}>
          Nuevo producto
        </Button>
      </div>

      <div className="kpis">
        <div className="kpi">
          <p className="kpi-etiqueta">Productos activos</p>
          <p className="kpi-valor">{productos.length}</p>
        </div>
        <div className={`kpi ${cumpleMinimo ? 'kpi-ok' : 'kpi-alerta'}`}>
          <p className="kpi-etiqueta">Elaborados (mínimo {MINIMO_ELABORADOS})</p>
          <p className="kpi-valor">{elaborados.length}</p>
        </div>
        <div className="kpi">
          <p className="kpi-etiqueta">De reventa</p>
          <p className="kpi-valor">{reventa.length}</p>
        </div>
        <div className="kpi">
          <p className="kpi-etiqueta">Precio promedio con IVA</p>
          <p className="kpi-valor">{dinero(precioPromedio)}</p>
        </div>
      </div>

      {!cargando && !error && !cumpleMinimo && (
        <p className="meta-minimo meta-pendiente">
          Faltan {MINIMO_ELABORADOS - elaborados.length} productos elaborados para cumplir el menú mínimo.
        </p>
      )}

      <div className="filtros d-flex flex-wrap gap-3 align-items-center">
        <TabsDeslizantes opciones={FILTROS} activo={filtro} onCambiar={setFiltro} etiqueta="Tipo de producto" />
        <Input
          type="search"
          bsSize="sm"
          placeholder="Buscar producto"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          style={{ maxWidth: 260 }}
          aria-label="Buscar producto"
        />
      </div>

      <ErrorBox error={error} onReintentar={cargar} />

      {cargando ? (
        <EsqueletoProductos />
      ) : (
        !error && (
          <>
            {visibles.length === 0 && <p className="text-secondary">No hay productos con ese filtro.</p>}
            <div className="menu-grid">
              {visibles.map((p) => (
                <article key={p.id} className="menu-tarjeta">
                  <div className="d-flex justify-content-between align-items-start gap-2">
                    <h3>{p.nombre}</h3>
                    <Badge color={p.tipo === 'elaborado' ? 'primary' : 'secondary'} pill>
                      {p.tipo === 'elaborado' ? 'Elaborado' : 'Reventa'}
                    </Badge>
                  </div>
                  <div className="menu-precio">
                    {dinero(p.precioConIva)}
                    <small>{dinero(p.precio)} sin IVA</small>
                  </div>
                  <div className="menu-meta">
                    {p.tipo === 'elaborado' ? (
                      <Link to={`/recetas?producto=${p.id}`}>
                        Receta de {p.receta.length} {p.receta.length === 1 ? 'insumo' : 'insumos'}
                      </Link>
                    ) : (
                      <span>Descuenta 1 unidad de {nombresInsumo.get(p.idInsumoReventa) || `insumo #${p.idInsumoReventa}`}</span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </>
        )
      )}
    </div>
  )
}

export default Menu

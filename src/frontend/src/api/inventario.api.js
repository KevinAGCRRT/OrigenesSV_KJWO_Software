import client from './client.js'

export const EVENTO_STOCK = 'origenes:stock-actualizado'
export const avisarCambioStock = () => window.dispatchEvent(new Event(EVENTO_STOCK))

export function estadoStock(stock, minimo) {
  if (stock <= 0) return 'agotado'
  if (stock <= minimo) return 'bajo'
  return 'ok'
}

function normalizarInsumo(i) {
  const stock = i.stock_actual != null ? Number(i.stock_actual) : null
  const minimo = Number(i.stock_minimo) || 0
  return {
    id: i.id_insumo,
    nombre: i.insumo || i.nombre,
    unidad: i.unidad_medida,
    esReventa: Boolean(i.es_reventa),
    minimo,
    precio: Number(i.precio_unitario),
    stock,
    estado: stock != null ? estadoStock(stock, minimo) : null
  }
}

export async function getInsumos() {
  const datos = await client.get('/insumos')
  return datos.map(normalizarInsumo)
}

export function crearInsumo(insumo) {
  return client.post('/insumos', {
    nombre: insumo.nombre.trim(),
    unidad_medida: insumo.unidad,
    es_reventa: insumo.esReventa,
    stock_minimo: Number(insumo.minimo) || 0,
    precio_unitario: Number(insumo.precio)
  })
}

export async function getExistencias(sucursalId) {
  const datos = await client.get(`/inventario/${sucursalId}`)
  return datos.map(normalizarInsumo)
}

export async function getAlertas(sucursalId) {
  const datos = await client.get(`/inventario/${sucursalId}/alertas`)
  return {
    total: datos.total_alertas ?? datos.alertas?.length ?? 0,
    alertas: (datos.alertas || []).map((a) => ({
      ...normalizarInsumo(a),
      deficit: Number(a.deficit)
    }))
  }
}

export const TIPOS_MOVIMIENTO = {
  ENTRADA_COMPRA: { texto: 'Entrada por compra', signo: 1 },
  SALIDA_VENTA: { texto: 'Salida por venta', signo: -1 },
  MERMA: { texto: 'Merma', signo: -1 },
  AJUSTE: { texto: 'Ajuste / reintegro', signo: 1 }
}

export function calcularSaldos(movimientos, stockActual) {
  const ordenados = [...movimientos].sort((a, b) => new Date(b.fecha) - new Date(a.fecha) || b.id - a.id)
  let saldo = stockActual
  const conSaldo = ordenados.map((m) => {
    const fila = { ...m, saldo }
    saldo -= m.entrada - m.salida
    return fila
  })
  return conSaldo
}

export async function getKardex(sucursalId, idInsumo) {
  try {
    const datos = await client.get(`/inventario/${sucursalId}/kardex?id_insumo=${idInsumo}`)
    const lista = Array.isArray(datos) ? datos : datos.movimientos || []
    return lista.map((m) => {
      const tipo = TIPOS_MOVIMIENTO[m.tipo_movimiento] || { texto: m.tipo_movimiento, signo: 1 }
      const cantidad = Number(m.cantidad)
      return {
        id: m.id_movimiento,
        fecha: m.fecha,
        tipo: m.tipo_movimiento,
        texto: tipo.texto,
        entrada: tipo.signo > 0 ? cantidad : 0,
        salida: tipo.signo < 0 ? cantidad : 0,
        referencia: m.referencia_id
      }
    })
  } catch (err) {
    if (err.status === 404) err.codigo = 'KARDEX_NO_DISPONIBLE'
    throw err
  }
}

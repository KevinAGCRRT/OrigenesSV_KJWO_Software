import client from './client.js'
import { TASA_IVA, redondear } from '../utils/impuestos.js'

export function normalizarProducto(p) {
  const precio = Number(p.precio_venta)
  return {
    id: p.id_producto,
    nombre: p.nombre,
    precio,
    precioConIva: redondear(precio * (1 + TASA_IVA)),
    tipo: p.es_elaborado ? 'elaborado' : 'reventa',
    idInsumoReventa: p.id_insumo_reventa ?? null,
    categoria: p.categoria || null,
    receta: (p.receta || []).map((r) => ({
      id_insumo: r.id_insumo,
      insumo: r.insumo,
      cantidad: Number(r.cantidad_requerida),
      unidad: r.unidad_medida
    }))
  }
}

export async function getProductos() {
  const datos = await client.get('/productos')
  return datos.map(normalizarProducto)
}

export function crearProducto(producto) {
  const esElaborado = producto.tipo === 'elaborado'
  return client.post('/productos', {
    nombre: producto.nombre.trim(),
    precio_venta: Number(producto.precio),
    es_elaborado: esElaborado,
    id_insumo_reventa: esElaborado ? null : Number(producto.idInsumoReventa),
    ingredientes: esElaborado
      ? producto.ingredientes.map((i) => ({ id_insumo: Number(i.id_insumo), cantidad_requerida: Number(i.cantidad) }))
      : []
  })
}

export function costoReceta(receta, precios) {
  return redondear(receta.reduce((suma, r) => suma + r.cantidad * (precios.get(r.id_insumo) || 0), 0))
}

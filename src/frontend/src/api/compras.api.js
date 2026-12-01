import client from './client.js'
import { redondear, TASA_IVA } from '../utils/impuestos.js'
import { avisarCambioStock } from './inventario.api.js'

function normalizarProveedor(p) {
  return {
    id: p.id_proveedor,
    nombre: p.nombre,
    nit: p.nit || '',
    nrc: p.nrc || '',
    contacto: p.contacto || '',
    telefono: p.telefono || '',
    correo: p.correo || '',
    direccion: p.direccion || '',
    activo: Boolean(p.activo)
  }
}

function proveedorParaApi(p) {
  const limpio = (v) => (v && v.trim() ? v.trim() : null)
  return {
    nombre: p.nombre.trim(),
    nit: limpio(p.nit),
    nrc: limpio(p.nrc),
    contacto: limpio(p.contacto),
    telefono: limpio(p.telefono),
    correo: limpio(p.correo),
    direccion: limpio(p.direccion)
  }
}

export async function getProveedores() {
  const datos = await client.get('/proveedores')
  return datos.map(normalizarProveedor)
}

export async function crearProveedor(proveedor) {
  const respuesta = await client.post('/proveedores', proveedorParaApi(proveedor))
  return normalizarProveedor(respuesta.proveedor)
}

export async function actualizarProveedor(id, proveedor) {
  const respuesta = await client.put(`/proveedores/${id}`, proveedorParaApi(proveedor))
  return normalizarProveedor(respuesta.proveedor)
}

export async function cambiarEstadoProveedor(id, activo) {
  const respuesta = await client.patch(`/proveedores/${id}/estado`, { activo })
  return normalizarProveedor(respuesta.proveedor)
}

export const CONDICIONES = { CONTADO: 'Contado', CREDITO: 'Crédito' }
export const CLASIFICACIONES = { COSTO: 'Costo', GASTO: 'Gasto', MIXTA: 'Mixta' }

export function totalesCompra(lineas, exenta = false) {
  const subtotal = redondear(
    lineas.reduce((suma, l) => suma + (Number(l.cantidad) || 0) * (Number(l.precio_unitario) || 0), 0)
  )
  const iva = exenta ? 0 : redondear(subtotal * TASA_IVA)
  return { subtotal, iva, total: redondear(subtotal + iva) }
}

function normalizarCompra(c) {
  return {
    id: c.id_compra,
    factura: c.numero_factura,
    fecha: c.fecha_compra,
    vencimiento: c.fecha_vencimiento,
    tipo: c.tipo_compra,
    condicion: c.condicion_pago,
    subtotal: Number(c.subtotal),
    iva: Number(c.iva),
    total: Number(c.total),
    estado: c.estado,
    proveedor: c.proveedor,
    detalles: (c.detalles || []).map((d) => ({
      id: d.id_detalle_compra,
      idInsumo: d.id_insumo,
      insumo: d.insumo,
      unidad: d.unidad_medida,
      cantidad: Number(d.cantidad),
      precio: Number(d.precio_unitario),
      subtotal: Number(d.subtotal),
      clasificacion: d.clasificacion
    }))
  }
}

export async function getCompras() {
  const datos = await client.get('/compras')
  return datos.map(normalizarCompra)
}

export async function registrarCompra(compra) {
  const { subtotal, iva } = totalesCompra(compra.lineas, compra.exenta)
  const respuesta = await client.post('/compras', {
    id_proveedor: Number(compra.idProveedor),
    numero_factura: compra.factura.trim(),
    fecha_compra: compra.fecha,
    fecha_vencimiento: compra.condicion === 'CREDITO' ? compra.vencimiento : null,
    condicion_pago: compra.condicion,
    subtotal,
    iva,
    observaciones: compra.observaciones?.trim() || null,
    detalles: compra.lineas.map((l) => ({
      id_insumo: Number(l.id_insumo),
      cantidad: Number(l.cantidad),
      precio_unitario: Number(l.precio_unitario),
      clasificacion: l.clasificacion
    }))
  })
  avisarCambioStock()
  return respuesta
}

export const METODOS_ABONO = {
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia',
  TARJETA: 'Tarjeta',
  CHEQUE: 'Cheque'
}

function normalizarCuenta(c) {
  return {
    id: c.id_cuenta_por_pagar,
    idCompra: c.id_compra,
    factura: c.numero_factura,
    fechaCompra: c.fecha_compra,
    original: Number(c.monto_original),
    saldo: Number(c.saldo_pendiente),
    vencimiento: c.fecha_vencimiento,
    estado: c.estado
  }
}

export async function getCuentasPorPagar() {
  const datos = await client.get('/compras/cuentas-por-pagar')
  return datos.map(normalizarCuenta)
}

export function registrarAbono(abono) {
  return client.post('/compras/abonos', {
    id_cuenta_por_pagar: abono.idCuenta,
    monto_pagado: redondear(Number(abono.monto)),
    metodo_pago: abono.metodo,
    referencia: abono.referencia?.trim() || null,
    observaciones: abono.observaciones?.trim() || null
  })
}

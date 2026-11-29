import client, { ApiError } from './client.js'
import { obtenerCajaAbierta, recordarCaja } from './cajaActual.js'

// Todavía no existen en el backend: GET /cajas/actual y GET /cajas

export const METODOS_CAJA = ['efectivo', 'tarjeta', 'bitcoin', 'chivo_wallet']

const numero = (valor) => (valor === null || valor === undefined ? null : Number(valor))

function resultadoDe(diferencia) {
  if (diferencia === null) return null
  if (diferencia === 0) return 'cuadrado'
  return diferencia > 0 ? 'sobrante' : 'faltante'
}

export function normalizarCaja(respuesta, usuario = null) {
  const caja = respuesta.caja ?? respuesta
  if (caja.id !== undefined && caja.apertura !== undefined) return caja

  const movimientos = (respuesta.movimientos || []).map((m) => ({
    id: m.id_movimiento,
    tipo: m.tipo_movimiento.toLowerCase(),
    metodo: m.metodo_pago.toLowerCase(),
    monto: Number(m.monto),
    descripcion: m.descripcion || '',
    fecha: m.fecha_movimiento
  }))

  const arqueo = (respuesta.arqueos || []).map((a) => ({
    metodo: a.metodo_pago.toLowerCase(),
    esperado: Number(a.monto_esperado),
    declarado: Number(a.monto_declarado),
    diferencia: Number(a.diferencia)
  }))
  arqueo.sort((a, b) => METODOS_CAJA.indexOf(a.metodo) - METODOS_CAJA.indexOf(b.metodo))

  const esMia = usuario && usuario.id_empleado === caja.id_empleado
  const diferencia = numero(caja.diferencia)

  return {
    id: caja.id_caja,
    estado: caja.estado === 'ABIERTA' ? 'abierto' : 'cerrado',
    cajero_id: caja.id_empleado,
    cajero: caja.empleado || caja.nombre_empleado || (esMia ? usuario.nombre : `Empleado ${caja.id_empleado}`),
    sucursal: caja.sucursal || String(caja.id_sucursal),
    apertura: caja.fecha_apertura,
    cierre: caja.fecha_cierre,
    monto_inicial: Number(caja.monto_inicial),
    movimientos,
    ventas_registradas: movimientos.filter((m) => m.tipo === 'ingreso' && /^ingreso por venta/i.test(m.descripcion)).length,
    arqueo,
    diferencia_total: diferencia,
    resultado: resultadoDe(diferencia)
  }
}

export async function getTurnoActual(usuario) {
  const abierta = await obtenerCajaAbierta(usuario.id)
  return { turno: abierta ? normalizarCaja(abierta, usuario) : abierta }
}

export async function abrirTurno(montoInicial, usuario) {
  try {
    const respuesta = await client.post('/cajas/abrir', { monto_inicial: montoInicial })
    recordarCaja(usuario.id, respuesta.id_caja)
    return getTurno(respuesta.id_caja, usuario)
  } catch (err) {
    if (err.status === 409) err.codigo = err.codigo || 'TURNO_ABIERTO'
    throw err
  }
}

export async function getTurno(id, usuario) {
  return normalizarCaja(await client.get(`/cajas/${id}`), usuario)
}

export async function cerrarTurno(turnoId, declarado, usuario) {
  try {
    await client.post(`/cajas/${turnoId}/cerrar`, {
      declaraciones: METODOS_CAJA.map((metodo) => ({
        metodo_pago: metodo.toUpperCase(),
        monto_declarado: Number(declarado[metodo])
      }))
    })
  } catch (err) {
    if (err.status === 409) err.codigo = err.codigo || 'TURNO_CERRADO'
    throw err
  }
  return getTurno(turnoId, usuario)
}

export function registrarMovimiento(turnoId, movimiento) {
  return client.post(`/cajas/${turnoId}/movimientos`, {
    tipo_movimiento: movimiento.tipo.toUpperCase(),
    metodo_pago: movimiento.metodo.toUpperCase(),
    monto: Number(movimiento.monto),
    descripcion: movimiento.descripcion?.trim() || undefined
  })
}

export async function getTurnos(filtros = {}, usuario = null) {
  const params = new URLSearchParams()
  Object.entries(filtros).forEach(([clave, valor]) => {
    if (valor) params.append(clave, clave === 'estado' ? (valor === 'abierto' ? 'ABIERTA' : 'CERRADA') : valor)
  })
  const query = params.toString()
  try {
    const lista = await client.get(query ? `/cajas?${query}` : '/cajas')
    return lista.map((c) => normalizarCaja(c, usuario))
  } catch (err) {
    if (err.status === 404 || err.status === 400) {
      throw new ApiError(
        'El historial de cajas todavía no está disponible en el servidor (falta la ruta GET /api/cajas).',
        err.status,
        null,
        'HISTORIAL_NO_DISPONIBLE'
      )
    }
    throw err
  }
}

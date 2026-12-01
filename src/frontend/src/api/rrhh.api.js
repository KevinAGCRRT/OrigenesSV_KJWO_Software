import client from './client.js'
import { redondear } from '../utils/impuestos.js'
import { limitesQuincena } from '../pages/rrhh/periodo.js'

export function getSucursales() {
  return client.get('/sucursales')
}

export function normalizarEmpleado(e) {
  return {
    id: e.id_empleado,
    nombre: e.nombre,
    apellido: e.apellido,
    nombre_completo: `${e.nombre} ${e.apellido}`.trim(),
    correo: e.correo,
    telefono: e.telefono || '',
    sucursal_id: e.id_sucursal,
    salario_base: e.salario_base == null ? null : Number(e.salario_base),
    id_cargo: e.id_cargo == null ? '' : String(e.id_cargo),
    cargo: e.cargo || '',
    fecha_contratacion: e.fecha_contratacion ? String(e.fecha_contratacion).slice(0, 10) : '',
    activo: Boolean(e.activo)
  }
}

export function getCargos() {
  return client.get('/empleados/cargos')
}

export async function getEmpleados() {
  const lista = await client.get('/empleados')
  return lista.map(normalizarEmpleado)
}

function cuerpoEmpleado(form) {
  return {
    nombre: form.nombre.trim(),
    apellido: form.apellido.trim(),
    correo: form.correo.trim(),
    telefono: form.telefono.trim(),
    fecha_contratacion: form.fecha_contratacion,
    salario_base: Number(form.salario_base),
    id_cargo: Number(form.id_cargo)
  }
}

export async function crearEmpleado(form) {
  const respuesta = await client.post('/empleados', cuerpoEmpleado(form))
  return normalizarEmpleado(respuesta.empleado)
}

export async function actualizarEmpleado(id, form) {
  const respuesta = await client.put(`/empleados/${id}`, cuerpoEmpleado(form))
  return respuesta.empleado ? normalizarEmpleado(respuesta.empleado) : { ...form, id }
}

export async function desactivarEmpleado(id) {
  const respuesta = await client.patch(`/empleados/${id}/desactivar`)
  return respuesta.empleado ? normalizarEmpleado(respuesta.empleado) : null
}

function lineaDeNomina(n) {
  return {
    nomina_id: n.id_nomina,
    empleado_id: n.id_empleado,
    nombre: `${n.nombre ?? ''} ${n.apellido ?? ''}`.trim(),
    salario: Number(n.salario_periodo),
    isss: Number(n.monto_isss),
    afp: Number(n.monto_afp),
    renta: Number(n.monto_isr),
    total_descuentos: Number(n.total_deducciones),
    liquido: Number(n.salario_neto),
    estado: n.estado === 'PAGADA' ? 'pagada' : 'calculada',
    fecha_registro: n.fecha_registro,
    fecha_pago: n.fecha_pago
  }
}

const sumar = (lineas, campo) => redondear(lineas.reduce((s, l) => s + l[campo], 0))

export async function getPlanilla(anio, mes, quincena) {
  const { inicio } = limitesQuincena(anio, mes, quincena)
  const todas = await client.get('/nomina')
  const delMes = todas.filter((n) => String(n.fecha_inicio).slice(0, 10) === inicio)
  if (!delMes.length) return null

  const detalle = delMes.map(lineaDeNomina).sort((a, b) => a.nombre.localeCompare(b.nombre))
  return {
    id: `${anio}-${mes}-${quincena}`,
    anio,
    mes,
    quincena,
    fecha_generacion: detalle.map((l) => l.fecha_registro).sort().at(-1),
    pagada: detalle.every((l) => l.estado === 'pagada'),
    empleados: detalle.length,
    total_bruto: sumar(detalle, 'salario'),
    total_isss: sumar(detalle, 'isss'),
    total_afp: sumar(detalle, 'afp'),
    total_renta: sumar(detalle, 'renta'),
    total_liquido: sumar(detalle, 'liquido'),
    detalle
  }
}

export async function empleadosSinNomina(planilla) {
  const conNomina = new Set((planilla?.detalle || []).map((l) => l.empleado_id))
  const empleados = await getEmpleados()
  return empleados.filter((e) => e.activo && !conNomina.has(e.id))
}

export async function generarPlanilla(anio, mes, quincena, pendientes) {
  const { inicio, fin } = limitesQuincena(anio, mes, quincena)
  const fallidos = []
  let creadas = 0
  for (const empleado of pendientes) {
    try {
      await client.post('/nomina', {
        id_empleado: empleado.id,
        fecha_inicio: inicio,
        fecha_fin: fin
      })
      creadas++
    } catch (err) {
      if (err.status !== 409) fallidos.push({ nombre: empleado.nombre_completo, mensaje: err.message })
    }
  }
  return { creadas, fallidos }
}

export async function pagarPlanilla(planilla) {
  const pendientes = planilla.detalle.filter((l) => l.estado === 'calculada')
  for (const linea of pendientes) {
    await client.patch(`/nomina/${linea.nomina_id}/pagar`)
  }
  return pendientes.length
}

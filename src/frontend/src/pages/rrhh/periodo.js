import { redondear } from '../../utils/impuestos.js'

export const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
]

export const SALARIO_MINIMO = 408.8

// Quincena 1: del 1 al 15. Quincena 2: del 16 a fin de mes
export function periodoTexto(anio, mes, quincena) {
  return `${quincena === 1 ? 'primera' : 'segunda'} quincena de ${MESES[mes - 1]} de ${anio}`
}

export function quincenaActual() {
  const hoy = new Date()
  return { anio: hoy.getFullYear(), mes: hoy.getMonth() + 1, quincena: hoy.getDate() <= 15 ? 1 : 2 }
}

export function limitesQuincena(anio, mes, quincena) {
  const mm = String(mes).padStart(2, '0')
  if (quincena === 1) return { inicio: `${anio}-${mm}-01`, fin: `${anio}-${mm}-15` }
  const ultimoDia = new Date(anio, mes, 0).getDate()
  return { inicio: `${anio}-${mm}-16`, fin: `${anio}-${mm}-${ultimoDia}` }
}

export function leerPeriodo(texto) {
  const [anio, mes, quincena] = String(texto).split('-').map(Number)
  return anio && mes >= 1 && mes <= 12 && (quincena === 1 || quincena === 2) ? { anio, mes, quincena } : null
}

// Tabla de retención quincenal (Decreto Ejecutivo No. 10)
// [desde, hasta, porcentaje, sobre el exceso de, cuota fija]
export const TABLA_RENTA_QUINCENAL = [
  [0.01, 275.0, 0, 0, 0],
  [275.01, 447.62, 0.1, 275.0, 8.83],
  [447.63, 1019.05, 0.2, 447.62, 30.0],
  [1019.06, Infinity, 0.3, 1019.05, 144.28]
]

export function descuentosQuincena(salarioMensual) {
  const salario = redondear(salarioMensual / 2)
  const isss = redondear(salario * 0.03)
  const afp = redondear(salario * 0.0725)
  const base = redondear(salario - isss - afp)
  const tramo = TABLA_RENTA_QUINCENAL.find(([desde, hasta]) => base >= desde && base <= hasta)
  const renta = !tramo || tramo[2] === 0 ? 0 : redondear((base - tramo[3]) * tramo[2] + tramo[4])
  return { salario, isss, afp, base, renta, liquido: redondear(salario - isss - afp - renta) }
}

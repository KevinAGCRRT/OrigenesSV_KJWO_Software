import client from './client.js'

export function getDashboard(fecha, sucursalId = '') {
  const params = new URLSearchParams({ fecha })
  if (sucursalId) params.append('sucursal_id', sucursalId)
  return client.get(`/reportes/dashboard?${params.toString()}`)
}

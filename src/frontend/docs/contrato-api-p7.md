# API que consume el frontend de P7

Caja (**P3**), empleados y nómina (**P4**) y dashboard (**P1**).
Rutas reales de `develop` revisadas el 26-nov-2026 (PR #8 de caja, PR #9 de empleados y nómina y PR #10 de seguridad y nómina quincenal).
Las reglas generales son las de `contrato-api-p5.md`: token `Authorization: Bearer <token>` y errores con `{ mensaje }`.

Toda la conversión de formatos está en `src/api/caja.api.js` y `src/api/rrhh.api.js`; las pantallas no ven la forma del backend.

---

## Caja (P3) — `/api/cajas`, listo con pendientes

La sucursal y el empleado salen del token. Un cajero solo ve y opera su caja; el gerente puede operar cualquiera de su sucursal.
Métodos de pago: `EFECTIVO`, `TARJETA`, `BITCOIN`, `CHIVO_WALLET`.

### `POST /cajas/abrir`
```json
{ "monto_inicial": 50 }
```
**201** `{ mensaje, id_caja, monto_inicial, estado: "ABIERTA" }`. **409** si el empleado ya tiene una caja abierta en esa sucursal.
El frontend guarda el `id_caja` en `localStorage` (ver `cajaActual.js`) y luego pide `GET /cajas/:id`.

### `GET /cajas/:id`
```json
{
  "caja": { "id_caja": 1, "id_sucursal": 1, "id_empleado": 2, "fecha_apertura": "...", "fecha_cierre": null,
            "monto_inicial": 50, "monto_esperado": null, "monto_declarado": null, "diferencia": null, "estado": "ABIERTA" },
  "movimientos": [{ "id_movimiento": 1, "tipo_movimiento": "INGRESO", "metodo_pago": "EFECTIVO", "monto": 7.35,
                    "descripcion": "Ingreso por venta 1", "fecha_movimiento": "..." }],
  "arqueos": []
}
```
Las ventas registran un ingreso `"Ingreso por venta N"` y las anulaciones un egreso `"Reversión de venta N"`. El frontend cuenta las ventas del turno por esa descripción.

### `POST /cajas/:id/movimientos`
```json
{ "tipo_movimiento": "EGRESO", "metodo_pago": "EFECTIVO", "monto": 5, "descripcion": "Compra de hielo" }
```
**201** `{ mensaje, id_movimiento, ... }`. No deja sacar más efectivo del que hay.

### `POST /cajas/:id/cerrar`
Pide la declaración de **los cuatro** métodos:
```json
{ "declaraciones": [
  { "metodo_pago": "EFECTIVO", "monto_declarado": 55 }, { "metodo_pago": "TARJETA", "monto_declarado": 0 },
  { "metodo_pago": "BITCOIN", "monto_declarado": 0 }, { "metodo_pago": "CHIVO_WALLET", "monto_declarado": 0 } ] }
```
**200**:
```json
{ "id_caja": 1, "total_esperado": 54.35, "total_declarado": 55, "diferencia_total": 0.65, "estado": "CERRADA",
  "arqueos": [{ "metodo_pago": "EFECTIVO", "monto_esperado": 54.35, "monto_declarado": 55, "diferencia": 0.65 }] }
```
El esperado en efectivo es fondo inicial + ingresos − egresos. Diferencia positiva = sobrante, negativa = faltante.

### Pendientes de caja

1. **`GET /cajas/actual`** → `{ caja, movimientos, arqueos }` de la caja abierta del usuario, o `{ caja: null }`. Hoy responde 400. Sin ella, si la caja se abrió en otra computadora el frontend no sabe cuál es.
2. **`GET /cajas?desde=YYYY-MM-DD&hasta=YYYY-MM-DD&estado=CERRADA&id_empleado=2`** → lista de cajas con `nombre` y `apellido` del cajero y `arqueos`. Hoy responde 404; la pestaña "Historial" muestra un aviso.
3. El nombre del cajero en `GET /cajas/:id` (hoy solo viene `id_empleado`).

---

## Empleados (P4) — `/api/empleados`, solo gerente, listo

Solo ve y administra los empleados **de la sucursal del gerente** (sale del token).

### `GET /empleados`
```json
[{ "id_empleado": 2, "nombre": "Carlos", "apellido": "Rivas", "correo": "carlos@origenes.sv", "telefono": "7788-1020",
   "id_sucursal": 1, "fecha_contratacion": "2023-06-15", "salario_base": 520, "activo": true }]
```
Devuelve activos e inactivos; el filtro de estado lo hace el frontend.

### `POST /empleados` y `PUT /empleados/:id`
```json
{ "nombre": "Rebeca", "apellido": "Molina", "correo": "rebeca@origenes.sv", "telefono": "7444-1212",
  "fecha_contratacion": "2026-11-26", "salario_base": 450 }
```
- Rechaza cualquier otro campo (400 "campos no permitidos"). Por eso el formulario no tiene DUI, cargo ni sucursal.
- Nombre y apellido hasta 60 caracteres; correo obligatorio y único (409 si se repite); teléfono opcional; salario con máximo dos decimales.
- En el `PUT` la fecha es obligatoria y solo se editan empleados activos.
- Responden `{ mensaje, empleado }`.

### `PATCH /empleados/:id/desactivar`
- Desactiva al empleado y su usuario.
- **409** si tiene una caja abierta.
- **400** si el gerente intenta desactivarse a sí mismo; por eso el frontend no muestra ese botón en su fila.
- No hay ruta para reactivar.

### Pendientes de empleados
- El **cargo o rol** (sale de `usuarios.rol`) en `GET /empleados`, para mostrarlo en la tabla.
- El **nombre de la sucursal** (en el login o con `GET /sucursales`).

---

## Nómina (P4) — `/api/nomina`, solo gerente, listo

La nómina es **quincenal** (desde el PR #10) y se guarda **una por empleado y quincena**. La pantalla "Planilla" agrupa las de la misma quincena.

### `POST /nomina`
```json
{ "id_empleado": 2, "fecha_inicio": "2026-11-16", "fecha_fin": "2026-11-30" }
```
- El período tiene que ser del 1 al 15 o del 16 al último día del mes.
- **El backend calcula todo:**
  - salario de la quincena = salario base ÷ 2;
  - ISSS 3%;
  - AFP 7.25%;
  - renta, con la tabla de retención quincenal del Decreto Ejecutivo No. 10, sobre salario − ISSS − AFP.
- El frontend ya no manda `monto_isr`.
- **409** si ya existe la nómina de ese empleado y quincena.
- **201** `{ mensaje, nomina: { id_nomina, salario_periodo, monto_isss, monto_afp, monto_isr, total_deducciones, salario_neto, estado: "CALCULADA", ... } }`.

"Generar planilla" manda un `POST /nomina` por cada empleado activo que todavía no tenga nómina esa quincena. Si después se contrata a alguien, la pantalla avisa y permite agregarlo.

`descuentosQuincena()` en `src/pages/rrhh/periodo.js` repite el cálculo del backend solo para el ejemplo de "¿Cómo se calculan los descuentos?".

### `GET /nomina` y `GET /nomina/:id`
Lista con `nombre` y `apellido` del empleado. El frontend filtra por `fecha_inicio` para armar la planilla de la quincena.

### `PATCH /nomina/:id/pagar`
Pasa la nómina de `CALCULADA` a `PAGADA` con `fecha_pago`. "Marcar como pagada" lo hace con cada nómina pendiente de la quincena.

### Pendientes de nómina
1. **ISSS sin tope.** La ley cotiza ISSS hasta $1,000 al mes ($500 por quincena, máximo $15). Con un salario de $1,200 el backend descuenta $18 en la quincena.
2. Una ruta para generar la nómina de todos en una sola transacción (`POST /nomina/generar { fecha_inicio, fecha_fin }`) evitaría planillas a medias si falla la red.

---

## Dashboard (P1) — solo gerente, no existe todavía

Hoy `GET /reportes/dashboard` y `GET /sucursales` responden 404; la pantalla muestra el error.

### `GET /reportes/dashboard?fecha=YYYY-MM-DD&sucursal_id=1`
Si no se manda `sucursal_id`, son todas las sucursales.

```json
{
  "fecha": "2026-11-22",
  "resumen": { "total": 120.15, "facturas": 14, "ticket_promedio": 8.58, "anuladas": 1, "total_ayer": 828.25 },
  "por_hora": [{ "hora": 7, "total": 18.5, "facturas": 2 }],
  "por_metodo": [{ "metodo": "efectivo", "total": 56.9, "facturas": 7 }],
  "por_sucursal": [{ "sucursal_id": 1, "sucursal": "Orígenes Escalón", "total": 27.25, "facturas": 3 }],
  "top_productos": [{ "producto": "Pupusa de queso con loroco", "cantidad": 17, "total": 21.25 }],
  "consumo_insumos": [{ "insumo": "Café en grano", "unidad": "g", "cantidad": 450 }],
  "alertas_stock": [{ "insumo": "Vaso Desechable 16oz", "unidad": "unidades", "stock": 45, "minimo": 100, "sucursal": "Orígenes Escalón" }],
  "turnos_abiertos": [{ "id": 1, "cajero": "Carlos Rivas", "sucursal": "Orígenes Escalón", "apertura": "..." }]
}
```

- `por_hora` va de las 7 a las 21 horas, incluyendo las horas en $0.
- `total_ayer` es `null` cuando la fecha no es hoy.
- `consumo_insumos` sale de las recetas de los productos vendidos.
- `alertas_stock` son los insumos por debajo del mínimo (dato de P6).

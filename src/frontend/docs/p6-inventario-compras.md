# Participante 6 — Catálogos, inventario y compras

**Responsable:** Walter Flores · **Rama:** `feat/fe-inventario-compras` · **Carga:** 32 %
**Consume la API de:** P1 (productos, insumos, inventario y alertas) y P3 (proveedores, compras y cuentas por pagar).

Este documento explica qué hace cada pantalla, qué endpoint usa, cómo se cumple cada requisito técnico y qué le falta al backend.

---

## 1. Archivos

| Archivo | Qué es |
|---|---|
| `api/productos.api.js` | Menú y alta de productos con receta. Calcula el precio con IVA y el costo de una receta |
| `api/inventario.api.js` | Insumos, existencias, alertas y kardex. Calcula el estado del stock y el saldo del kardex |
| `api/compras.api.js` | Proveedores, facturas de compra, cuentas por pagar y abonos. Calcula subtotal, IVA y total de la compra |
| `pages/productos/Menu.jsx` | Catálogo de productos (`/menu`) |
| `pages/productos/ProductoForm.jsx` | Alta de producto elaborado o de reventa (`/menu/nuevo`) |
| `pages/productos/RecetaForm.jsx` | Componente de filas dinámicas de insumos (se usa dentro de ProductoForm) |
| `pages/productos/Recetas.jsx` | Consulta de recetas: costo, margen y porciones que alcanzan (`/recetas`) |
| `pages/inventario/Insumos.jsx` | Existencias de la sucursal, con pestaña de kardex (`/inventario`) |
| `pages/inventario/InsumoForm.jsx` | Modal para crear un insumo |
| `pages/inventario/Kardex.jsx` | Historial de entradas y salidas de un insumo |
| `pages/inventario/AlertasStock.jsx` | Insumos en o debajo del mínimo (`/alertas`) |
| `pages/compras/Proveedores.jsx` | CRUD de proveedores (`/proveedores`) |
| `pages/compras/Compras.jsx` | Historial de facturas de compra (`/compras`) |
| `pages/compras/CompraForm.jsx` | Factura de compra con varias líneas (`/compras/nueva`) |
| `pages/compras/CuentasPorPagar.jsx` | Saldos con proveedores y abonos (`/compras/cuentas-por-pagar`) |
| `pages/compras/SubnavCompras.jsx` | Pestañas del módulo de compras |
| `components/StockBadge.jsx` | Aviso de alertas de stock en la Navbar |
| `components/inventario/IndicadorStock.jsx` | Barra de stock contra el mínimo y la etiqueta de estado |
| `styles/catalogos.css` | Estilos de estos módulos (usa la paleta de `index.css`) |

Archivos de P5 que se tocaron, solo en lo que indicaba su README:
- `App.jsx`: se cambiaron los `<EnConstruccion>` de P6 por las páginas y se agregaron 3 rutas hijas.
- `Navbar.jsx`: se puso el `<StockBadge />` donde estaba el comentario.

## 2. Rutas

| Ruta | Página | Roles |
|---|---|---|
| `/menu` | Menu | gerente |
| `/menu/nuevo` | ProductoForm | gerente |
| `/recetas` | Recetas | gerente |
| `/inventario` | Insumos (+ Kardex con `?vista=kardex&insumo=ID`) | gerente, barista |
| `/alertas` | AlertasStock | gerente, barista |
| `/proveedores` | Proveedores | gerente |
| `/compras` | Compras | gerente |
| `/compras/nueva` | CompraForm | gerente |
| `/compras/cuentas-por-pagar` | CuentasPorPagar | gerente |

## 3. Endpoints que se consumen

Todas las llamadas pasan por `client.js`: agrega el token, convierte a JSON y lanza `ApiError` con el `mensaje` del backend.

| Método y ruta | Dueño | Lo usa | Estado |
|---|---|---|---|
| `GET /productos` | P1 | Menu, Recetas | ✅ |
| `POST /productos` | P1 | ProductoForm | ✅ |
| `GET /insumos` | P1 | Menu, ProductoForm, CompraForm | ✅ |
| `POST /insumos` | P1 | InsumoForm | ✅ |
| `GET /inventario/:idSucursal` | P1 | Insumos, Recetas | ✅ (sin barista, ver §6) |
| `GET /inventario/:idSucursal/alertas` | P1 | AlertasStock, StockBadge | ✅ (sin barista) |
| `GET /inventario/:idSucursal/kardex?id_insumo=` | P1 | Kardex | ❌ no existe (ver §6) |
| `GET /proveedores` | P3 | Proveedores, CompraForm | ✅ |
| `POST /proveedores` · `PUT /proveedores/:id` | P3 | Proveedores | ✅ |
| `PATCH /proveedores/:id/estado` | P3 | Proveedores | ✅ |
| `GET /compras` | P3 | Compras | ✅ |
| `POST /compras` | P3 | CompraForm | ⚠️ error 500 (ver §6) |
| `GET /compras/cuentas-por-pagar` | P3 | CuentasPorPagar | ✅ |
| `POST /compras/abonos` | P3 | CuentasPorPagar | ✅ |

## 4. Pantallas

> Las capturas se tomaron con datos del `Seed_Restaurante.sql`, servidos por una API de prueba que responde igual que el backend. Así se pudieron sacar sin SQL Server. Las del kardex y de registrar compra muestran cómo funcionan cuando P1 y P3 corrijan lo de la sección 6.

### Menú de productos — `/menu`
Muestra los productos con precio sin IVA y con IVA. Se puede filtrar por tipo y buscar por nombre. Revisa que haya al menos **12 elaborados**: hoy hay 17 en el seed.

![Menú](capturas-p6/01-menu.png)

### Nuevo producto con receta — `/menu/nuevo`
Tiene dos tipos: elaborado (con receta) o empacado de reventa. La receta tiene filas dinámicas para agregar o quitar insumos. Mientras se llena, calcula el costo de cada línea, el costo total, el precio en caja con IVA y el margen bruto.

![Nuevo producto](capturas-p6/02-producto-nuevo.png)
![Producto guardado](capturas-p6/03-producto-guardado.png)

### Recetas — `/recetas`
Muestra la explosión de la receta: cada insumo con su cantidad, costo y stock en la sucursal. También dice para cuántas porciones alcanza: manda el insumo que primero se acaba (en el Latte Grande son los vasos de 16 oz).

![Recetas](capturas-p6/04-recetas.png)

### Inventario — `/inventario`
Muestra las existencias de la sucursal con una barra contra el mínimo. Tiene filtros por estado y tipo, y el valor del inventario (stock × costo). Al hacer clic en un insumo se abre su kardex.

![Inventario](capturas-p6/05-inventario.png)
![Nuevo insumo](capturas-p6/07-insumo-nuevo.png)

### Kardex — `/inventario?vista=kardex`
Mientras P1 no cree el endpoint, la pantalla muestra un aviso claro en lugar de un error:

![Kardex pendiente](capturas-p6/06a-kardex-pendiente.png)

Con el endpoint, se ve así. El saldo se reconstruye hacia atrás desde el stock actual:

![Kardex](capturas-p6/06b-kardex-con-endpoint.png)

### Alertas de stock — `/alertas` y aviso en la Navbar
En el seed hay 3 insumos bajo el mínimo en la sucursal 1. Al registrar una compra de esos insumos, el aviso de la barra baja de 3 a 1 sin recargar la página.

![Alertas](capturas-p6/08-alertas.png)
![Alertas después de la compra](capturas-p6/13-alertas-despues.png)

### Proveedores — `/proveedores`
Tiene alta, edición y activar/desactivar con confirmación. Valida antes de enviar. Si el NIT o el NRC ya existen, muestra el 409 del backend.

![Proveedores](capturas-p6/09-proveedores.png)
![Validación](capturas-p6/10-proveedor-validacion.png)

### Registrar factura de compra — `/compras/nueva`
- Encabezado: proveedor activo, número de factura, fecha, contado o crédito (con vencimiento) y si es exenta.
- Líneas dinámicas: insumo, cantidad, precio y clasificación costo/gasto.
- Totales: separa costos y gastos y calcula el IVA 13%.

![Factura de compra](capturas-p6/11-compra-form.png)
![Compra registrada](capturas-p6/12-compra-registrada.png)

### Historial de compras — `/compras`
![Compras](capturas-p6/14-compras.png)

### Cuentas por pagar — `/compras/cuentas-por-pagar`
- Muestra el saldo pendiente, lo vencido y lo que vence en 7 días.
- Cada cuenta tiene una barra de lo pagado.
- El abono no deja pagar más que el saldo.

![Cuentas por pagar](capturas-p6/15-cuentas-por-pagar.png)
![Abono](capturas-p6/16-abono.png)
![Abono registrado](capturas-p6/17-abono-registrado.png)

## 5. Requisitos técnicos y dónde se ven

| Requisito | Dónde mostrarlo |
|---|---|
| `let` y `const` | `calcularSaldos()` en `inventario.api.js` (`let saldo` va cambiando, lo demás es `const`) |
| Funciones y métodos | `totalesCompra()`, `costoReceta()`, `estadoStock()`, `validar()` en cada formulario |
| string, number, boolean, object | Formularios: `nombre` (string), `Number(precio)`, `esReventa` / `activo` (boolean), cada producto es un objeto |
| Arreglos con `.map()`, `.filter()`, `.reduce()` | Menu (filtros y tarjetas), Insumos (KPIs con `reduce`), RecetaForm (filas), CompraForm (líneas y totales) |
| `useState` | En todas las páginas: datos, filtros, formulario, carga y error |
| `useEffect` | Carga al montar cada página. StockBadge consulta cada minuto y escucha el evento de cambio de stock, con limpieza en el `return` |
| Componentes y Reactstrap | `Button`, `Input`, `Badge`, `Row/Col`, más `Tabla`, `Modal`, `ErrorBox`, `TabsDeslizantes` |
| React Router | Rutas en `App.jsx`. Se usan `useNavigate` (tras guardar), `useSearchParams` (`?producto=`, `?vista=kardex`), `NavLink` (SubnavCompras) y `useLocation` (mensaje al volver) |
| Promesas y async | `async/await` en todas las llamadas. `Promise.all` para pedir en paralelo (Menu, Recetas, CompraForm) |
| REST y HTTP | GET para leer, POST para crear, PUT para editar proveedor, PATCH para cambiar estado. Los status se manejan: 400/409 muestran el mensaje, 403 oculta el aviso, 404 marca el kardex pendiente |
| `try/catch` | En cada carga y cada guardado, con `ErrorBox` visible y botón de reintentar |

## 6. Pendientes del backend (avisar a P1 y P3)

1. **P3 — `POST /compras` responde 500.** `registrarCompra` hace `SELECT id_insumo FROM dbo.insumos WHERE activo=1`, pero la tabla `insumos` **no tiene columna `activo`**. Hay dos formas de arreglarlo:
   - quitar el `WHERE activo=1`, o
   - agregar una migración `ALTER TABLE insumos ADD activo BIT NOT NULL DEFAULT 1`.

   Hasta que se corrija, el formulario muestra "Error interno del servidor".
2. **P1 — kardex.** Falta `GET /api/inventario/:idSucursal/kardex?id_insumo=ID`, que debe devolver las filas de `movimientos_inventario` de ese insumo y sucursal:
   ```json
   [{ "id_movimiento": 1, "fecha": "2026-11-24T09:12:00", "tipo_movimiento": "SALIDA_VENTA", "cantidad": 250, "referencia_id": 1 }]
   ```
3. **P1 — el barista no puede ver el inventario.** `inventario.routes.js` autoriza `gerente` y `cajero`, pero el frontend le da `/inventario` y `/alertas` al barista. Hay que agregar `"barista"` a `autorizarRoles`. Mientras tanto, el barista ve "No tienes permisos" y el aviso de la Navbar no aparece.
4. **P1 — editar y desactivar.** Productos e insumos solo tienen `GET` y `POST`. Faltan `PUT /productos/:id` (con la receta), `PATCH /productos/:id/estado` y `PUT /insumos/:id`. Cuando existan, se agregan los botones Editar en Menu, Recetas e Inventario.

## 7. Flujos para la defensa

**Registrar una compra (de punta a punta)**
1. `CompraForm` carga en paralelo los proveedores activos y los insumos (`Promise.all`).
2. Cada línea vive en el arreglo `form.lineas` (`useState`). Agregar es `[...lineas, nuevaLinea()]` y quitar es `lineas.filter(...)`.
3. `totalesCompra()` calcula el subtotal (suma de cantidad × precio) y el IVA (13 % o 0 si es exenta).
4. `validar()` revisa lo mismo que el backend: fechas, vencimiento a crédito, líneas completas y sin insumos repetidos.
5. `registrarCompra()` hace `POST /compras`. El backend, en una transacción:
   - guarda el encabezado y los detalles;
   - suma el stock y escribe `ENTRADA_COMPRA` en el kardex;
   - si es a crédito, crea la cuenta por pagar.
6. El frontend lanza el evento `origenes:stock-actualizado`, y `StockBadge` vuelve a consultar las alertas.

**Alta de producto con receta**
1. `ProductoForm` guarda el formulario en `useState`. `RecetaForm` recibe las filas y avisa cambios con `onCambiar`.
2. Cada fila tiene una `llave` única para que React no confunda filas al quitar una del medio.
3. Un insumo ya usado se deshabilita en las otras filas, porque la tabla `recetas` tiene `UNIQUE (id_producto, id_insumo)`.
4. `POST /productos` manda `ingredientes: [{ id_insumo, cantidad_requerida }]`. El backend inserta el producto y su receta en una transacción.

**Porciones que alcanzan**
`porciones = mínimo de ⌊stock ÷ cantidad⌋` entre los insumos de la receta.

**Saldo del kardex**
Se parte del stock actual y se recorren los movimientos del más nuevo al más viejo. El saldo de cada fila es el stock que quedó después de ese movimiento; para pasar a la fila anterior se le resta su entrada y se le suma su salida.

**Estado del stock**
`agotado` si es 0, `bajo` si está en o debajo del mínimo (la misma regla `stock_actual <= stock_minimo` que usa el endpoint de alertas) y `ok` si no.

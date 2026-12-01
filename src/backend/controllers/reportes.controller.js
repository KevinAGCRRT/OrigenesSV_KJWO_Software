const { sql, poolPromise } = require("../config/coneccionSQLserver");

// Horas del gráfico "Ventas por hora" (contrato: de las 7 a las 21).
const HORA_INICIO = 7;
const HORA_FIN = 21;

// Tamaño de los rankings del dashboard.
const LIMITE_TOP_PRODUCTOS = 5;
const LIMITE_TOP_INSUMOS = 10;

const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;

const redondear = (valor) =>
    Math.round((Number(valor) + Number.EPSILON) * 100) / 100;

function fechaValida(texto) {
    if (!FECHA_ISO.test(texto) || texto < "2000-01-01") {
        return false;
    }

    // Rechaza fechas inexistentes como 2026-02-31.
    const fecha = new Date(`${texto}T00:00:00Z`);

    return (
        !Number.isNaN(fecha.getTime()) &&
        fecha.toISOString().slice(0, 10) === texto
    );
}

/**
 * Todas las consultas van en un solo lote: una sola conexión del pool
 * y cada SELECT llega en result.recordsets, en este mismo orden.
 *
 * Reglas:
 *  - Solo cuentan las ventas "completada"; las "anulada" solo se cuentan aparte.
 *  - El rango de fecha usa [@desde, @hasta) para poder aprovechar índices.
 *  - @hoy sale del reloj de SQL Server, el mismo que graba ventas.fecha.
 */
const CONSULTA_DASHBOARD = `
    DECLARE @desde DATE = ISNULL(CONVERT(DATE, @fecha, 23), CAST(SYSDATETIME() AS DATE));
    DECLARE @hasta DATE = DATEADD(DAY, 1, @desde);
    DECLARE @hoy   DATE = CAST(SYSDATETIME() AS DATE);

    -- 0. Resumen del día
    SELECT
        CONVERT(VARCHAR(10), @desde, 23) AS fecha,
        CASE WHEN @desde = @hoy THEN 1 ELSE 0 END AS es_hoy,
        ISNULL(SUM(CASE WHEN v.estado = 'completada' THEN v.total END), 0) AS total,
        COUNT(CASE WHEN v.estado = 'completada' THEN 1 END) AS facturas,
        COUNT(CASE WHEN v.estado = 'anulada' THEN 1 END) AS anuladas
    FROM dbo.ventas v
    WHERE v.fecha >= @desde
      AND v.fecha <  @hasta
      AND (@sucursal IS NULL OR v.id_sucursal = @sucursal);

    -- 1. Total del día anterior
    SELECT ISNULL(SUM(v.total), 0) AS total_ayer
    FROM dbo.ventas v
    WHERE v.estado = 'completada'
      AND v.fecha >= DATEADD(DAY, -1, @desde)
      AND v.fecha <  @desde
      AND (@sucursal IS NULL OR v.id_sucursal = @sucursal);

    -- 2. Ventas por hora
    SELECT
        DATEPART(HOUR, v.fecha) AS hora,
        SUM(v.total) AS total,
        COUNT(*) AS facturas
    FROM dbo.ventas v
    WHERE v.estado = 'completada'
      AND v.fecha >= @desde
      AND v.fecha <  @hasta
      AND (@sucursal IS NULL OR v.id_sucursal = @sucursal)
    GROUP BY DATEPART(HOUR, v.fecha);

    -- 3. Por método de pago (ventas no guarda el método: sale del ingreso en caja)
    SELECT
        LOWER(mc.metodo_pago) AS metodo,
        SUM(mc.monto) AS total,
        COUNT(*) AS facturas
    FROM dbo.ventas v
    INNER JOIN dbo.movimientos_caja mc
        ON  mc.referencia_tipo = 'VENTA'
        AND mc.referencia_id = v.id_venta
        AND mc.tipo_movimiento = 'INGRESO'
    WHERE v.estado = 'completada'
      AND v.fecha >= @desde
      AND v.fecha <  @hasta
      AND (@sucursal IS NULL OR v.id_sucursal = @sucursal)
    GROUP BY LOWER(mc.metodo_pago)
    ORDER BY SUM(mc.monto) DESC;

    -- 4. Por sucursal (incluye sucursales activas sin ventas ese día)
    SELECT
        s.id_sucursal AS sucursal_id,
        s.nombre AS sucursal,
        ISNULL(SUM(v.total), 0) AS total,
        COUNT(v.id_venta) AS facturas
    FROM dbo.sucursales s
    LEFT JOIN dbo.ventas v
        ON  v.id_sucursal = s.id_sucursal
        AND v.estado = 'completada'
        AND v.fecha >= @desde
        AND v.fecha <  @hasta
    WHERE (@sucursal IS NULL OR s.id_sucursal = @sucursal)
    GROUP BY s.id_sucursal, s.nombre, s.estado_sucursal
    HAVING @sucursal IS NOT NULL
        OR s.estado_sucursal = 1
        OR COUNT(v.id_venta) > 0
    ORDER BY ISNULL(SUM(v.total), 0) DESC, s.nombre;

    -- 5. Productos más vendidos (importe sin IVA, como en detalle_ventas)
    SELECT TOP (${LIMITE_TOP_PRODUCTOS})
        p.nombre AS producto,
        SUM(d.cantidad) AS cantidad,
        SUM(d.importe) AS total
    FROM dbo.ventas v
    INNER JOIN dbo.detalle_ventas d ON d.id_venta = v.id_venta
    INNER JOIN dbo.productos p ON p.id_producto = d.id_producto
    WHERE v.estado = 'completada'
      AND v.fecha >= @desde
      AND v.fecha <  @hasta
      AND (@sucursal IS NULL OR v.id_sucursal = @sucursal)
    GROUP BY p.id_producto, p.nombre
    ORDER BY SUM(d.cantidad) DESC, SUM(d.importe) DESC, p.nombre;

    -- 6. Consumo de insumos: recetas de los productos elaborados vendidos
    --    + insumo asociado de los productos de reventa (igual que el descuento de stock)
    WITH vendidos AS (
        SELECT d.id_producto, SUM(d.cantidad) AS cantidad
        FROM dbo.ventas v
        INNER JOIN dbo.detalle_ventas d ON d.id_venta = v.id_venta
        WHERE v.estado = 'completada'
          AND v.fecha >= @desde
          AND v.fecha <  @hasta
          AND (@sucursal IS NULL OR v.id_sucursal = @sucursal)
        GROUP BY d.id_producto
    ),
    consumo AS (
        SELECT r.id_insumo, SUM(r.cantidad_requerida * vd.cantidad) AS cantidad
        FROM vendidos vd
        INNER JOIN dbo.productos p ON p.id_producto = vd.id_producto AND p.es_elaborado = 1
        INNER JOIN dbo.recetas r ON r.id_producto = vd.id_producto
        GROUP BY r.id_insumo

        UNION ALL

        SELECT p.id_insumo_reventa AS id_insumo, SUM(vd.cantidad) AS cantidad
        FROM vendidos vd
        INNER JOIN dbo.productos p ON p.id_producto = vd.id_producto
        WHERE p.es_elaborado = 0
          AND p.id_insumo_reventa IS NOT NULL
        GROUP BY p.id_insumo_reventa
    )
    SELECT TOP (${LIMITE_TOP_INSUMOS})
        i.nombre AS insumo,
        i.unidad_medida AS unidad,
        SUM(c.cantidad) AS cantidad
    FROM consumo c
    INNER JOIN dbo.insumos i ON i.id_insumo = c.id_insumo
    GROUP BY i.id_insumo, i.nombre, i.unidad_medida
    ORDER BY SUM(c.cantidad) DESC, i.nombre;

    -- 7. Alertas de stock (misma regla que /inventario/:id/alertas: stock <= mínimo)
    SELECT
        i.nombre AS insumo,
        i.unidad_medida AS unidad,
        inv.stock_actual AS stock,
        i.stock_minimo AS minimo,
        s.nombre AS sucursal
    FROM dbo.inventario_sucursal inv
    INNER JOIN dbo.insumos i ON i.id_insumo = inv.id_insumo
    INNER JOIN dbo.sucursales s ON s.id_sucursal = inv.id_sucursal
    WHERE inv.stock_actual <= i.stock_minimo
      AND (@sucursal IS NULL OR inv.id_sucursal = @sucursal)
      AND (@sucursal IS NOT NULL OR s.estado_sucursal = 1)
    ORDER BY (i.stock_minimo - inv.stock_actual) DESC, s.nombre, i.nombre;

    -- 8. Cajas abiertas en este momento
    SELECT
        c.id_caja AS id,
        e.nombre + ' ' + e.apellido AS cajero,
        s.nombre AS sucursal,
        -- Texto ISO sin "Z": el navegador lo toma como hora local.
        CONVERT(VARCHAR(19), c.fecha_apertura, 126) AS apertura
    FROM dbo.cajas c
    INNER JOIN dbo.empleados e ON e.id_empleado = c.id_empleado
    INNER JOIN dbo.sucursales s ON s.id_sucursal = c.id_sucursal
    WHERE c.estado = 'ABIERTA'
      AND (@sucursal IS NULL OR c.id_sucursal = @sucursal)
    ORDER BY c.fecha_apertura;
`;

// GET /api/reportes/dashboard?fecha=YYYY-MM-DD&sucursal_id=1
// Forma de la respuesta: src/frontend/docs/contrato-api-p7.md (Dashboard).
const obtenerDashboard = async (req, res) => {
    try {
        // Validación de parámetros: fecha y sucursal_id son opcionales.
        let fecha = null;

        if (req.query.fecha !== undefined) {
            fecha = String(req.query.fecha);

            if (!fechaValida(fecha)) {
                return res.status(400).json({
                    mensaje: "La fecha debe tener el formato YYYY-MM-DD"
                });
            }
        }

        let sucursalId = null;

        // reportes.api.js envía sucursal_id; idSucursal se acepta como alias.
        const filtroSucursal = req.query.sucursal_id ?? req.query.idSucursal;

        if (filtroSucursal !== undefined && filtroSucursal !== "") {
            sucursalId = Number(filtroSucursal);

            if (!Number.isInteger(sucursalId) || sucursalId <= 0) {
                return res.status(400).json({
                    mensaje: "La sucursal indicada no es válida"
                });
            }
        }

        // Ejecuta el lote SQL (una sola conexión).
        const pool = await poolPromise;

        const resultado = await pool.request()
            .input("fecha", sql.VarChar(10), fecha)
            .input("sucursal", sql.Int, sucursalId)
            .query(CONSULTA_DASHBOARD);

        const [
            resumenRows,
            ayerRows,
            horasRows,
            metodosRows,
            sucursalesRows,
            productosRows,
            insumosRows,
            alertasRows,
            turnosRows
        ] = resultado.recordsets;

        // Si pidieron una sucursal que no existe, no hay nada que mostrar.
        if (sucursalId !== null && sucursalesRows.length === 0) {
            return res.status(404).json({ mensaje: "Sucursal no encontrada" });
        }

        const resumen = resumenRows[0];
        const total = redondear(resumen.total);
        const facturas = Number(resumen.facturas);

        // Armado de la respuesta (forma definida en contrato-api-p7.md).
        const horasConVentas = new Map(
            horasRows.map((fila) => [Number(fila.hora), fila])
        );

        const porHora = [];

        for (let hora = HORA_INICIO; hora <= HORA_FIN; hora++) {
            const fila = horasConVentas.get(hora);

            porHora.push({
                hora,
                total: fila ? redondear(fila.total) : 0,
                facturas: fila ? Number(fila.facturas) : 0
            });
        }

        res.status(200).json({
            fecha: resumen.fecha,
            resumen: {
                total,
                facturas,
                ticket_promedio: facturas > 0 ? redondear(total / facturas) : 0,
                anuladas: Number(resumen.anuladas),
                // Solo tiene sentido comparar contra ayer cuando se mira "hoy".
                total_ayer: resumen.es_hoy ? redondear(ayerRows[0].total_ayer) : null
            },
            por_hora: porHora,
            por_metodo: metodosRows.map((fila) => ({
                metodo: fila.metodo,
                total: redondear(fila.total),
                facturas: Number(fila.facturas)
            })),
            por_sucursal: sucursalesRows.map((fila) => ({
                sucursal_id: fila.sucursal_id,
                sucursal: fila.sucursal,
                total: redondear(fila.total),
                facturas: Number(fila.facturas)
            })),
            top_productos: productosRows.map((fila) => ({
                producto: fila.producto,
                cantidad: Number(fila.cantidad),
                total: redondear(fila.total)
            })),
            consumo_insumos: insumosRows.map((fila) => ({
                insumo: fila.insumo,
                unidad: fila.unidad,
                cantidad: redondear(fila.cantidad)
            })),
            alertas_stock: alertasRows.map((fila) => ({
                insumo: fila.insumo,
                unidad: fila.unidad,
                stock: Number(fila.stock),
                minimo: Number(fila.minimo),
                sucursal: fila.sucursal
            })),
            turnos_abiertos: turnosRows.map((fila) => ({
                id: fila.id,
                cajero: fila.cajero,
                sucursal: fila.sucursal,
                apertura: fila.apertura
            }))
        });
    } catch (error) {
        console.error("Error al generar el dashboard:", error);

        res.status(error.status || 500).json({
            mensaje: error.status
                ? error.message
                : "Error al generar el dashboard"
        });
    }
};

module.exports = { obtenerDashboard };

const { sql, poolPromise } = require('../config/coneccionSQLserver.js');

const obtenerInventarioPorSucursal = async (req, res) => {
    try {
        const { idSucursal } = req.params;
        const pool = await poolPromise;

      const result = await pool.request()
            .input('idSucursal', sql.Int, idSucursal)
            .query(`
                SELECT 
                    inv.id_inventario,
                    i.id_insumo,
                    i.nombre AS insumo,
                    i.unidad_medida,
                    i.es_reventa,
                    inv.stock_actual,
                    i.stock_minimo,
                    i.precio_unitario
                FROM inventario_sucursal inv
                INNER JOIN insumos i ON inv.id_insumo = i.id_insumo
                WHERE inv.id_sucursal = @idSucursal
                ORDER BY i.nombre ASC
            `);
           res.status(200).json(result.recordset);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al consultar inventario', error: error.message });
    }
};

const obtenerAlertasStock = async (req, res) => {
    try {
        const { idSucursal } = req.params;
        const pool = await poolPromise;

        const result = await pool.request()
            .input('idSucursal', sql.Int, idSucursal)
            .query(`
                SELECT 
                    i.id_insumo,
                    i.nombre AS insumo,
                    i.unidad_medida,
                    inv.stock_actual,
                    i.stock_minimo,
                    (i.stock_minimo - inv.stock_actual) AS deficit
                FROM inventario_sucursal inv
                INNER JOIN insumos i ON inv.id_insumo = i.id_insumo
                WHERE inv.id_sucursal = @idSucursal 
                  AND inv.stock_actual <= i.stock_minimo
                ORDER BY deficit DESC
            `);

        res.status(200).json({
            total_alertas: result.recordset.length,
            alertas: result.recordset
        });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener alertas de stock', error: error.message });
    }
};

const obtenerInventarioGeneral = async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request().query(`
            SELECT
                s.id_sucursal,
                s.nombre AS sucursal,
                inv.id_inventario,
                i.id_insumo,
                i.nombre AS insumo,
                i.unidad_medida,
                i.es_reventa,
                inv.stock_actual,
                i.stock_minimo,
                i.precio_unitario
            FROM inventario_sucursal inv
            INNER JOIN sucursales s
                ON inv.id_sucursal = s.id_sucursal
            INNER JOIN insumos i
                ON inv.id_insumo = i.id_insumo
            ORDER BY s.id_sucursal, i.nombre ASC
        `);

        res.status(200).json(result.recordset);

    } catch (error) {
        res.status(500).json({
            mensaje: 'Error al consultar inventario general',
            error: error.message
        });
    }
};

// GET /api/inventario/:idSucursal/kardex
const obtenerKardexPorSucursal = async (req, res) => {
    try {
        const { idSucursal } = req.params;
        const idInsumo = Number.parseInt(req.query.id_insumo, 10) || null;
        const pool = await poolPromise;

        const result = await pool.request()
            .input("idSucursal", sql.Int, idSucursal)
            .input("idInsumo", sql.Int, idInsumo)
            .query(`
                SELECT 
                    m.*,
                    i.nombre AS insumo,
                    i.unidad_medida
                FROM movimientos_inventario m
                INNER JOIN insumos i ON m.id_insumo = i.id_insumo
                WHERE m.id_sucursal = @idSucursal
                  AND (@idInsumo IS NULL OR m.id_insumo = @idInsumo)
                ORDER BY m.id_movimiento DESC
            `);

        res.status(200).json(result.recordset);
    } catch (error) {
        res.status(500).json({ mensaje: "Error al obtener el kardex", error: error.message });
    }
};

module.exports = {
    obtenerInventarioGeneral,
    obtenerInventarioPorSucursal,
    obtenerAlertasStock,
    obtenerKardexPorSucursal
};
    
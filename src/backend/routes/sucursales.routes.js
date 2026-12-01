const { Router } = require("express");
const { poolPromise } = require("../config/coneccionSQLserver");
const { verificarToken } = require("../middlewares/auth.middleware");
const { autorizarRoles } = require("../middlewares/roles.middleware");

const router = Router();

router.use(verificarToken, autorizarRoles("gerente"));

router.get("/", async (req, res, next) => {
    try {
        const pool = await poolPromise;

        const resultado = await pool.request().query(`
            select id_sucursal as id, nombre, direccion, telefono
            from dbo.sucursales
            where estado_sucursal = 1
            order by nombre
        `);

        res.json(resultado.recordset);

    } catch (error) {
        next(error);
    }
});

module.exports = router;
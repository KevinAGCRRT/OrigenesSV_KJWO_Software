
const { Router } = require("express");

const {
    obtenerInventarioGeneral,
    obtenerInventarioPorSucursal,
    obtenerAlertasStock,
    obtenerKardexPorSucursal
} = require("../controllers/inventario.controllers");

const { verificarToken } = require("../middlewares/auth.middleware");
const { autorizarRoles } = require("../middlewares/roles.middleware");

const router = Router();

// Toda consulta requiere autenticación.
router.use(verificarToken);
router.use(autorizarRoles("gerente", "cajero","barista"));

router.get("/", obtenerInventarioGeneral);
router.get("/:idSucursal", obtenerInventarioPorSucursal);
router.get("/:idSucursal/alertas", obtenerAlertasStock);
router.get("/:idSucursal/kardex", obtenerKardexPorSucursal);

module.exports = router;

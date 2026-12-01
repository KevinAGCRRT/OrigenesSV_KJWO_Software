
const { Router } = require("express");

const {
    obtenerMenuConRecetas,
    crearProductoConReceta,
    actualizarProducto,
    cambiarEstadoProducto
} = require("../controllers/productos.controller");

const { verificarToken } = require("../middlewares/auth.middleware");
const { autorizarRoles } = require("../middlewares/roles.middleware");

const router = Router();

router.use(verificarToken);

// Consulta de productos
router.get("/", autorizarRoles("gerente", "cajero"), obtenerMenuConRecetas);

// Creación de productos
router.post("/", autorizarRoles("gerente"), crearProductoConReceta);
router.put("/:id", autorizarRoles("gerente"), actualizarProducto);
 router.patch("/:id/estado", autorizarRoles("gerente"), cambiarEstadoProducto);

module.exports = router;

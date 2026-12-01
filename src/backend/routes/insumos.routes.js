
const { Router } = require("express");

const {
    obtenerInsumos,
    crearInsumo,
    actualizarInsumo
} = require("../controllers/insumos.controller");

const { verificarToken } = require("../middlewares/auth.middleware");
const { autorizarRoles } = require("../middlewares/roles.middleware");

const router = Router();

router.use(verificarToken);
router.use(autorizarRoles("gerente"));

router.get("/", obtenerInsumos);
router.post("/", crearInsumo);
router.put("/:id", autorizarRoles("gerente"), actualizarInsumo);

module.exports = router;

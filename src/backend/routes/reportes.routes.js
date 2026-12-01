const { Router } = require("express");

const { obtenerDashboard } = require("../controllers/reportes.controller");

const { verificarToken } = require("../middlewares/auth.middleware");
const { autorizarRoles } = require("../middlewares/roles.middleware");

const router = Router();

// Los reportes son exclusivos del gerente.
router.use(verificarToken);
router.use(autorizarRoles("gerente"));

router.get("/dashboard", obtenerDashboard);

module.exports = router;

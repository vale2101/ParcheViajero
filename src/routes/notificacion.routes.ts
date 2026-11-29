import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  contarNoLeidas,
  listarNotificaciones,
  marcarNotificacionLeida,
  marcarNotificacionesLeidas,
  recordatorioViernes,
} from "../controller/notificacion.controller.js";

const router = Router();

router.post("/recordatorio-viernes", recordatorioViernes);
router.get("/no-leidas", requireAuth, contarNoLeidas);
router.put("/leidas", requireAuth, marcarNotificacionesLeidas);
router.get("/", requireAuth, listarNotificaciones);
router.put("/:id/leida", requireAuth, marcarNotificacionLeida);

export default router;

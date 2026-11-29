import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { validateSchema } from "../middleware/validateSchemas.middleware.js";
import { createSolicitudSchema } from "../schemas/solicitud.schemas.js";
import {
  aceptarSolicitud,
  cancelarSolicitud,
  createSolicitud,
  rechazarSolicitud,
} from "../controller/solicitud.controller.js";

const router = Router();

router.post(
  "/createSolicitud",
  requireAuth,
  validateSchema(createSolicitudSchema),
  createSolicitud,
);

router.put("/aceptar/:id", requireAuth, aceptarSolicitud);
router.put("/rechazar/:id", requireAuth, rechazarSolicitud);
router.put("/cancelar/:id", requireAuth, cancelarSolicitud);

export default router;

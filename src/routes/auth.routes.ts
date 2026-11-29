import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { validateSchema } from "../middleware/validateSchemas.middleware.js";
import { tokenPushSchema } from "../schemas/usuario.schemas.js";
import { registrarTokenPushHandler } from "../controller/notificacion.controller.js";

const router = Router();

router.put(
  "/token-push",
  requireAuth,
  validateSchema(tokenPushSchema),
  registrarTokenPushHandler,
);

export default router;

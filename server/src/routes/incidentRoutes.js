import { Router } from "express";
import { z } from "zod";
import authenticate from "../middleware/authenticate.js";
import validate from "../middleware/validate.js";
import { create, get, list, update } from "../controllers/incidentController.js";

const router = Router();
const empty = z.object({});
const idParams = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid incident ID") });
const pageQuery = z.object({
  q: z.string().trim().max(100).optional(),
  severity: z.enum(["low", "medium", "high", "critical"]).optional(),
  status: z.enum(["open", "investigating", "resolved"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
const createBody = z.object({
  title: z.string().trim().min(1).max(160),
  severity: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  description: z.string().trim().min(1).max(5000),
  resource: z.string().regex(/^[a-f\d]{24}$/i, "Invalid resource ID"),
});
const updateBody = z
  .object({
    title: z.string().trim().min(1).max(160).optional(),
    severity: z.enum(["low", "medium", "high", "critical"]).optional(),
    status: z.enum(["open", "investigating", "resolved"]).optional(),
    description: z.string().trim().min(1).max(5000).optional(),
    resolution: z.string().trim().max(5000).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field is required",
  });

router.use(authenticate);
router.get("/", validate(z.object({ body: empty, query: pageQuery, params: empty })), list);
router.post("/", validate(z.object({ body: createBody, query: empty, params: empty })), create);
router.get("/:id", validate(z.object({ body: empty, query: empty, params: idParams })), get);
router.patch(
  "/:id",
  validate(z.object({ body: updateBody, query: empty, params: idParams })),
  update,
);

export default router;

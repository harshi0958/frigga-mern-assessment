import { Router } from "express";
import { z } from "zod";
import authenticate from "../middleware/authenticate.js";
import validate from "../middleware/validate.js";
import { create, get, list, remove, summary, update } from "../controllers/resourceController.js";

const router = Router();
const empty = z.object({});
const idParams = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid resource ID") });
const pageQuery = z.object({
  q: z.string().trim().max(100).optional(),
  provider: z.enum(["AWS", "Azure", "GCP", "Other"]).optional(),
  environment: z.enum(["development", "staging", "production"]).optional(),
  status: z.enum(["active", "inactive", "maintenance"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
const resourceBody = z.object({
  name: z.string().trim().min(1).max(120),
  provider: z.enum(["AWS", "Azure", "GCP", "Other"]),
  region: z.string().trim().min(1).max(100),
  type: z.string().trim().min(1).max(100),
  environment: z.enum(["development", "staging", "production"]).default("development"),
  status: z.enum(["active", "inactive", "maintenance"]).default("active"),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
});
const updateBody = resourceBody.partial().refine((value) => Object.keys(value).length > 0, {
  message: "At least one field is required",
});

router.use(authenticate);
router.get("/summary", summary);
router.get("/", validate(z.object({ body: empty, query: pageQuery, params: empty })), list);
router.post("/", validate(z.object({ body: resourceBody, query: empty, params: empty })), create);
router.get("/:id", validate(z.object({ body: empty, query: empty, params: idParams })), get);
router.patch(
  "/:id",
  validate(z.object({ body: updateBody, query: empty, params: idParams })),
  update,
);
router.delete("/:id", validate(z.object({ body: empty, query: empty, params: idParams })), remove);

export default router;

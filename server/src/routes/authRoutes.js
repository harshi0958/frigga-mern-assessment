import { Router } from "express";
import { z } from "zod";
import { currentUser, login, logout, register } from "../controllers/authController.js";
import authenticate from "../middleware/authenticate.js";
import validate from "../middleware/validate.js";

const router = Router();

const registerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().transform((email) => email.toLowerCase()),
    password: z.string().min(8).max(128),
  }),
  query: z.object({}),
  params: z.object({}),
});

const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().email().transform((email) => email.toLowerCase()),
    password: z.string().min(1).max(128),
  }),
  query: z.object({}),
  params: z.object({}),
});

router.post("/register", validate(registerSchema), register);
router.post("/login", validate(loginSchema), login);
router.post("/logout", authenticate, logout);
router.get("/me", authenticate, currentUser);

export default router;

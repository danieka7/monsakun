import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import User from "../models/User.js";
import Problem from "../models/Problem.js";
import Attempt from "../models/Attempt.js";

const router = Router();
const RANKING_LIMIT = 20;

router.get("/", requireAuth, async (req, res) => {
  const { className } = req.query;
});

export default router;

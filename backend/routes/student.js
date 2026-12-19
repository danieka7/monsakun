import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getLevelsWithProgress } from "../utils/progress.js";
const router = Router();
router.get("/levels", requireAuth, requireRole("student"), async (req, res) => {
  res.json(await getLevelsWithProgress(req.user.userId));
});
export default router;

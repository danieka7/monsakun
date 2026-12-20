import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import User from "../models/User.js";
import Problem from "../models/Problem.js";
import Attempt from "../models/Attempt.js";

const router = Router();
const RANKING_LIMIT = 20;

router.get("/", requireAuth, async (req, res) => {
  const { className } = req.query;
  if (className !== undefined && typeof className !== "string")
    return res.status(400).json({ message: "Nama kelas tidak valid" });
  const studentFilter = { role: "student" };
  if (className) {
    studentFilter.className = className;
  }
  const studentIds = await User.distinct("_id", studentFilter);
  const publishedIds = await Problem.distinct("_id", { published: true });
  const ranking = await Attempt.aggregate([
    {
      $match: { userId: { $in: studentIds }, problemId: { $in: publishedIds } },
    },
    {
      $group: {
        _id: "$userId",
        solved: { $addToSet: { $cond: ["$isCorrect", "$problemId", null] } },
        tries: { $sum: 1 },
      },
    },
    {
      $project: {
        solvedCount: { $size: { $setDifference: ["$solved", [null]] } },
        tries: 1,
      },
    },
    { $match: { solvedCount: { $gt: 0 } } },
    { $sort: { solvedCount: -1, tries: 1, _id: 1 } },
    { $limit: RANKING_LIMIT },
    {
      $lookup: {
        from: "users",
        localField: "_id",
        foreignField: "_id",
        as: "user",
      },
    },
    { $unwind: "$user" },
    {
      $project: {
        _id: 0,
        userId: "$_id",
        name: "$user.name",
        className: "$user.className",
        solvedCount: 1,
        tries: 1,
      },
    },
  ]);
  res.json(ranking.map((row, index) => ({ rank: index + 1, ...row })));
});

export default router;

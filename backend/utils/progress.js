import Level from "../models/Level.js";
import Problem from "../models/Problem.js";
import Attempt from "../models/Attempt.js";

export async function getLevelsWithProgress(userId) {
  const levels = await Level.find().sort({ number: 1 });
  const problems = await Problem.find({ published: true }).select("levelId");
  const solved = await Attempt.distinct("problemId", {
    userId: userId,
    isCorrect: true,
  });
  const solvedIds = new Set(solved.map(String));
  let previousDone = true;
  return levels.map((level) => {
    const levelProblems = problems.filter(
      (p) => String(level._id) === String(p.levelId),
    );
    const total = levelProblems.length;
    const solvedCount = levelProblems.filter((p) =>
      solvedIds.has(String(p._id)),
    ).length;
    const unlocked = previousDone;
    previousDone = unlocked && total > 0 && solvedCount === total;
    return {
      id: level._id,
      number: level.number,
      title: level.title,
      description: level.description,
      grade: level.grade,
      total,
      solvedCount,
      unlocked,
    };
  });
}
export async function getLevelProgress(userId, levelId) {
  const levels = await getLevelsWithProgress(userId);
  return levels.find((level) => String(level.id) === String(levelId)) ?? null;
}

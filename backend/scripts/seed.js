import mongoose from "mongoose";
import dns from "node:dns";
import User from "../models/User.js";
import Level from "../models/Level.js";
import Problems from "../models/Problem.js";
import Levels from "../seed/Levels.js";

dns.setServers(["1.1.1.1", "8.8.8.8"]);
await mongoose.connect(process.env.MONGODB_URI);
const teacher = await User.findOne({ role: "teacher" });
for (const { problems, ...levelData } of Levels) {
  const level =
    (await Level.findOne({ number: levelData.number })) ?? new Level();
  level.set(levelData);
  await level.save();
  for (const problemData of problems) {
    const problem =
      (await Problems.findOne({
        levelId: level.id,
        order: problemData.order,
      })) ?? new Problems();
    problem.set({
      ...problemData,
      levelId: level._id,
      instruction: `Buatlah soal cerita yang dapat diselesaikan dengan ${problemData.expression}`,
      createdBy: teacher._id,
      published: true,
    });
    await problem.save();
  }
}
await mongoose.disconnect();

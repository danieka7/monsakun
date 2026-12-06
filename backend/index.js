import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dns from "node:dns";

dns.setServers(["1.1.1.1", "8.8.8.8"]);
const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ ok: true }));

await mongoose.connect(process.env.MONGODB_URI);
app.listen(process.env.PORT || 3000, () => console.log("API jalan"));